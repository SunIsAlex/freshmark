#!/usr/bin/env python3
"""Unified, cache-accelerated incremental AI indexer for Freshmark (CPU & GPU).

Builds both:
  1. data/knowledge-graph.json (two-stage BGE-M3 + BGE-Reranker-v2-M3 + UMAP)
  2. data/keyword-index.json   (prerequisite-aware Theory/Practice keyword auto-linking)

Loads each model only once and persists per-document chunk embeddings + pairwise
cross-encoder logits in `.freshmark-cache/ml/` so incremental CI updates only compute
newly added or modified posts.
"""

from collections import Counter, defaultdict
from datetime import datetime, timezone
import hashlib
import json
import math
import os
from pathlib import Path
import sys

# Reuse domain extraction & cleaning helpers from our dedicated keyword script
SCRIPT_DIR = Path(__file__).resolve().parent
sys.path.insert(0, str(SCRIPT_DIR))
import run_keyword_index as kw_mod  # noqa: E402
import run_knowledge_map as km_mod  # noqa: E402


def compute_corpus_fingerprint(docs):
    h = hashlib.sha256()
    for doc in sorted(docs, key=lambda d: d["id"]):
        h.update(doc["id"].encode("utf-8"))
        h.update(b"\0")
        h.update(str(doc.get("date", "")).encode("utf-8"))
        h.update(b"\0")
        h.update(str(doc.get("title", "")).encode("utf-8"))
        h.update(b"\0")
        h.update(",".join(doc.get("tags", [])).encode("utf-8"))
        h.update(b"\0")
        h.update(str(doc.get("summary", "")).encode("utf-8"))
        h.update(b"\0")
        h.update(str(doc.get("text", "")).encode("utf-8"))
        h.update(b"\n")
    return h.hexdigest()[:16]


def doc_content_hash(doc):
    h = hashlib.sha256()
    for field in ("title", "date", "summary", "text"):
        h.update(str(doc.get(field, "")).encode("utf-8"))
        h.update(b"\0")
    h.update(",".join(doc.get("tags", [])).encode("utf-8"))
    h.update(b"\0")
    h.update(",".join(doc.get("categories", [])).encode("utf-8"))
    return h.hexdigest()[:16]


def text_hash(text):
    return hashlib.sha256(str(text).encode("utf-8")).hexdigest()[:16]


class CachedReranker:
    """Wraps CrossEncoder with a persistent disk cache keyed by (kind, hash(a), hash(b))."""

    def __init__(self, model, cache_path: Path, batch_size: int = 24):
        self.model = model
        self.cache_path = cache_path
        self.batch_size = batch_size
        self.cache = {}
        self.hits = 0
        self.misses = 0
        if cache_path.exists():
            try:
                self.cache = json.loads(cache_path.read_text(encoding="utf-8"))
            except Exception:
                self.cache = {}

    def predict(self, kind: str, pairs):
        if not pairs:
            return []
        keys = [f"{kind}:{text_hash(a)}:{text_hash(b)}" for a, b in pairs]
        missing_indices = []
        missing_pairs = []
        for idx, (key, pair) in enumerate(zip(keys, pairs)):
            if key in self.cache:
                self.hits += 1
            else:
                self.misses += 1
                missing_indices.append(idx)
                missing_pairs.append(pair)

        if missing_pairs:
            raw = self.model.predict(missing_pairs, batch_size=self.batch_size, show_progress_bar=False)
            for idx, score in zip(missing_indices, raw):
                self.cache[keys[idx]] = round(float(score), 5)

        return [float(self.cache[key]) for key in keys]

    def save(self, active_keys=None):
        self.cache_path.parent.mkdir(parents=True, exist_ok=True)
        # Keep cache bounded to recent entries (max 25,000 entries)
        if active_keys and len(self.cache) > 25000:
            pruned = {k: v for k, v in self.cache.items() if k in active_keys}
            self.cache = pruned
        self.cache_path.write_text(json.dumps(self.cache), encoding="utf-8")


def main():
    import argparse
    import numpy as np
    from sentence_transformers import CrossEncoder, SentenceTransformer
    from sklearn.cluster import KMeans
    import torch
    import umap

    parser = argparse.ArgumentParser(description="Incrementally update Freshmark AI indexes.")
    parser.add_argument("--corpus", default="ml/corpus.json")
    parser.add_argument("--graph-out", default="data/knowledge-graph.json")
    parser.add_argument("--keyword-out", default="data/keyword-index.json")
    parser.add_argument("--cache-dir", default=".freshmark-cache/ml")
    parser.add_argument("--force", action="store_true")
    args = parser.parse_args()

    corpus_path = Path(args.corpus)
    graph_out = Path(args.graph_out)
    keyword_out = Path(args.keyword_out)
    cache_dir = Path(args.cache_dir)
    cache_dir.mkdir(parents=True, exist_ok=True)

    with corpus_path.open("r", encoding="utf-8") as f:
        corpus = json.load(f)
    docs = corpus["documents"]
    fingerprint = compute_corpus_fingerprint(docs)

    if not args.force and graph_out.exists() and keyword_out.exists():
        try:
            g_cur = json.loads(graph_out.read_text(encoding="utf-8"))
            k_cur = json.loads(keyword_out.read_text(encoding="utf-8"))
            if (
                g_cur.get("corpusFingerprint") == fingerprint
                and k_cur.get("corpusFingerprint") == fingerprint
                and g_cur.get("indexVersion") == 3
                and k_cur.get("indexVersion") == 3
            ):
                print(f"[AI Index] Up to date (v3, fingerprint={fingerprint}), skipping recomputation.", flush=True)
                return
        except Exception:
            pass

    device = "cuda" if torch.cuda.is_available() else "cpu"
    if device == "cpu":
        torch.set_num_threads(max(1, os.cpu_count() or 2))
    hw_label = torch.cuda.get_device_name(0) if device == "cuda" else f"GitHub Actions CPU ({os.cpu_count() or 2} threads)"
    print(f"[AI Index] Device: {device} ({hw_label}), docs={len(docs)}, fingerprint={fingerprint}", flush=True)

    model_kwargs = {"torch_dtype": torch.float16} if device == "cuda" else {}

    # ------------------------------------------------------------------
    # Stage 1: Cached multi-chunk + candidate term BGE-M3 embeddings
    # ------------------------------------------------------------------
    doc_hashes = [doc_content_hash(d) for d in docs]
    emb_cache_npz = cache_dir / "embeddings.npz"
    emb_cache_meta_path = cache_dir / "embeddings_meta.json"
    cached_chunks = {}
    cached_terms = {}
    if emb_cache_npz.exists() and emb_cache_meta_path.exists():
        try:
            meta = json.loads(emb_cache_meta_path.read_text(encoding="utf-8"))
            npz = np.load(emb_cache_npz)
            for key, arr_name in meta.get("docChunks", {}).items():
                if arr_name in npz:
                    cached_chunks[key] = npz[arr_name].astype(np.float32)
            for term, idx in meta.get("terms", {}).items():
                if "term_matrix" in npz and idx < npz["term_matrix"].shape[0]:
                    cached_terms[term] = npz["term_matrix"][idx].astype(np.float32)
        except Exception:
            cached_chunks, cached_terms = {}, {}

    by_locale = defaultdict(list)
    for idx, d in enumerate(docs):
        by_locale[d["locale"]].append(idx)

    locale_candidates = {}
    unique_terms = set()
    for locale, idxs in by_locale.items():
        term_to_docs = defaultdict(dict)
        for i in idxs:
            for term, bonus in kw_mod.extract_candidates_for_doc(docs[i]).items():
                term_to_docs[term][i] = bonus
                unique_terms.add(term)
        locale_candidates[locale] = term_to_docs

    missing_doc_indices = [i for i, h in enumerate(doc_hashes) if h not in cached_chunks]
    missing_terms = [t for t in sorted(unique_terms) if t not in cached_terms]
    print(
        f"[Stage 1] Cache status — docs: {len(docs) - len(missing_doc_indices)}/{len(docs)} hit, "
        f"terms: {len(unique_terms) - len(missing_terms)}/{len(unique_terms)} hit",
        flush=True,
    )

    if missing_doc_indices or missing_terms:
        print("[Stage 1] Loading BAAI/bge-m3...", flush=True)
        embedder = SentenceTransformer("BAAI/bge-m3", device=device, model_kwargs=model_kwargs)
        batch_sz = 32 if device == "cuda" else 8
        if missing_doc_indices:
            new_chunks = []
            slices = []
            for i in missing_doc_indices:
                chunks = km_mod.chunk_document(docs[i])
                s = len(new_chunks)
                new_chunks.extend(chunks)
                slices.append((i, s, len(new_chunks)))
            print(f"[Stage 1] Encoding {len(new_chunks)} chunks for {len(missing_doc_indices)} changed docs...", flush=True)
            encoded = embedder.encode(
                new_chunks,
                batch_size=batch_sz,
                normalize_embeddings=True,
                show_progress_bar=False,
                convert_to_numpy=True,
            ).astype(np.float32)
            for i, s, e in slices:
                cached_chunks[doc_hashes[i]] = encoded[s:e]
        if missing_terms:
            print(f"[Stage 1] Encoding {len(missing_terms)} new candidate terms...", flush=True)
            t_embs = embedder.encode(
                missing_terms,
                batch_size=batch_sz * 2,
                normalize_embeddings=True,
                show_progress_bar=False,
                convert_to_numpy=True,
            ).astype(np.float32)
            for t, vec in zip(missing_terms, t_embs):
                cached_terms[t] = vec
        del embedder
        if device == "cuda":
            torch.cuda.empty_cache()

    # Assemble active per-doc chunk lists & document mean vectors
    doc_chunk_vecs = [cached_chunks[h] for h in doc_hashes]
    dim = doc_chunk_vecs[0].shape[1]
    doc_embs = np.zeros((len(docs), dim), dtype=np.float32)
    for idx, vecs in enumerate(doc_chunk_vecs):
        weights = np.ones(len(vecs), dtype=np.float32)
        weights[0] = 1.6
        mean_vec = (vecs * weights[:, None]).sum(axis=0)
        norm = float(np.linalg.norm(mean_vec)) or 1.0
        doc_embs[idx] = mean_vec / norm

    # Persist pruned embedding cache
    active_hashes = set(doc_hashes)
    npz_payload = {}
    doc_chunk_meta = {}
    for idx_k, h in enumerate(sorted(active_hashes)):
        key_name = f"d_{idx_k}"
        npz_payload[key_name] = cached_chunks[h].astype(np.float16)
        doc_chunk_meta[h] = key_name
    active_term_list = sorted(unique_terms)
    if active_term_list:
        npz_payload["term_matrix"] = np.stack([cached_terms[t] for t in active_term_list]).astype(np.float16)
    np.savez_compressed(emb_cache_npz, **npz_payload)
    emb_cache_meta_path.write_text(
        json.dumps({"docChunks": doc_chunk_meta, "terms": {t: i for i, t in enumerate(active_term_list)}}),
        encoding="utf-8",
    )

    # ------------------------------------------------------------------
    # Stage 2: Load single CrossEncoder with persistent logit cache
    # ------------------------------------------------------------------
    print("[Stage 2] Initializing BAAI/bge-reranker-v2-m3 (with logit cache)...", flush=True)
    reranker_model = CrossEncoder(
        "BAAI/bge-reranker-v2-m3",
        device=device,
        max_length=1024,
        activation_fn=torch.nn.Identity(),
        model_kwargs=model_kwargs,
    )
    reranker = CachedReranker(
        reranker_model,
        cache_dir / "rerank_logits.json",
        batch_size=32 if device == "cuda" else 8,
    )

    queries = [km_mod.rerank_query(d) for d in docs]
    passages = [km_mod.rerank_passage(d) for d in docs]
    kw_passages = [kw_mod.doc_passage(d, 600) for d in docs]

    # ------------------------------------------------------------------
    # Build 1: Knowledge Graph (Semantic Related Notes + 2D Map)
    # ------------------------------------------------------------------
    graph_locales = {}
    for locale, locale_indices in by_locale.items():
        locale_docs = [docs[i] for i in locale_indices]
        locale_doc_embs = doc_embs[locale_indices]
        n = len(locale_docs)

        doc_sim = np.clip(locale_doc_embs @ locale_doc_embs.T, 0.0, 1.0)
        chunk_max_sim = np.zeros((n, n), dtype=np.float32)
        local_chunk_vecs = [doc_chunk_vecs[g_idx] for g_idx in locale_indices]
        for i in range(n):
            chunk_max_sim[i, i] = 1.0
            vi = local_chunk_vecs[i]
            for j in range(i + 1, n):
                vj = local_chunk_vecs[j]
                mat = vi @ vj.T
                s = 0.5 * (float(mat.max(axis=1).mean()) + float(mat.max(axis=0).mean()))
                s = max(0.0, min(1.0, s))
                chunk_max_sim[i, j] = s
                chunk_max_sim[j, i] = s

        stage1_sim = 0.65 * doc_sim + 0.35 * chunk_max_sim
        top_k_candidates = min(14 if device == "cuda" else 10, max(1, n - 1))
        candidate_pairs = set()
        for i in range(n):
            order = np.argsort(-stage1_sim[i])
            added = 0
            for j in order:
                j = int(j)
                if i == j:
                    continue
                if locale_docs[i].get("translationKey") and locale_docs[i]["translationKey"] == locale_docs[j].get("translationKey"):
                    continue
                a, b = (i, j) if i < j else (j, i)
                candidate_pairs.add((a, b))
                added += 1
                if added >= top_k_candidates:
                    break

        pair_list = sorted(candidate_pairs)
        forward_inputs = []
        for a, b in pair_list:
            ga, gb = locale_indices[a], locale_indices[b]
            forward_inputs.append((queries[ga], passages[gb]))
            forward_inputs.append((queries[gb], passages[ga]))

        logits_arr = reranker.predict("kg", forward_inputs)
        rerank_matrix = np.zeros((n, n), dtype=np.float32)
        for idx_p, (a, b) in enumerate(pair_list):
            p_ab = km_mod.sigmoid(logits_arr[idx_p * 2])
            p_ba = km_mod.sigmoid(logits_arr[idx_p * 2 + 1])
            sym_score = 0.5 * (p_ab + p_ba) * (0.7 + 0.3 * min(p_ab, p_ba) / max(1e-4, max(p_ab, p_ba)))
            rerank_matrix[a, b] = sym_score
            rerank_matrix[b, a] = sym_score

        blended_sim = np.clip(
            0.40 * stage1_sim + 0.60 * np.where(rerank_matrix > 0, rerank_matrix, stage1_sim * 0.35),
            0.0,
            1.0,
        )
        np.fill_diagonal(blended_sim, 1.0)
        dist_matrix = np.clip(1.0 - blended_sim, 0.0, 1.0).astype(np.float32)
        np.fill_diagonal(dist_matrix, 0.0)

        if n >= 6:
            n_neighbors = max(4, min(14, int(round(math.sqrt(n)))))
            raw_2d = umap.UMAP(
                n_neighbors=n_neighbors,
                min_dist=0.22,
                metric="precomputed",
                random_state=42,
            ).fit_transform(dist_matrix)
        else:
            centered = locale_doc_embs - locale_doc_embs.mean(axis=0, keepdims=True)
            _, _, vt = np.linalg.svd(centered, full_matrices=False)
            raw_2d = centered @ vt[:2].T

        mins = raw_2d.min(axis=0)
        spans = np.maximum(raw_2d.max(axis=0) - mins, 1e-6)
        norm_2d = 0.08 + ((raw_2d - mins) / spans) * 0.84
        coords = km_mod.relax_points(norm_2d, min_dist=min(0.06, 0.42 / max(1.0, math.sqrt(n))))

        n_clusters = max(2, min(8, len({d["subject"] for d in locale_docs}) + 1, n // 4 or 1))
        if n >= n_clusters and n_clusters >= 2:
            cluster_ids = KMeans(n_clusters=n_clusters, n_init=10, random_state=42).fit_predict(locale_doc_embs).tolist()
        else:
            cluster_ids = [0] * n

        cluster_members = defaultdict(list)
        for idx_c, cid in enumerate(cluster_ids):
            cluster_members[cid].append(idx_c)

        cluster_labels = {}
        clusters = []
        for cid, member_idxs in sorted(cluster_members.items()):
            subj_counts = Counter(locale_docs[i]["subjectLabel"] for i in member_idxs)
            tag_counts = Counter(t for i in member_idxs for t in locale_docs[i].get("tags", []))
            main_subj = subj_counts.most_common(1)[0][0]
            top_tag = tag_counts.most_common(1)[0][0] if tag_counts else ""
            label = f"{main_subj} · {top_tag}" if top_tag and top_tag != main_subj else main_subj
            cluster_labels[cid] = label
            clusters.append(
                {
                    "id": int(cid),
                    "label": label,
                    "x": round(float(np.mean([coords[i, 0] for i in member_idxs])), 4),
                    "y": round(float(np.mean([coords[i, 1] for i in member_idxs])), 4),
                    "count": len(member_idxs),
                }
            )

        related = {}
        edge_map = {}
        nodes = []
        for i, doc in enumerate(locale_docs):
            cands = []
            for j, other in enumerate(locale_docs):
                if i == j:
                    continue
                if doc.get("translationKey") and doc["translationKey"] == other.get("translationKey"):
                    continue
                score = float(rerank_matrix[i, j])
                if score > 0.0:
                    cands.append((score, j, other))
            cands.sort(key=lambda x: x[0], reverse=True)
            related[doc["slug"]] = [
                {
                    "slug": other["slug"],
                    "score": round(score, 4),
                    "sharedTerms": sorted(set(doc.get("tags", [])) & set(other.get("tags", [])))[:3],
                }
                for score, _, other in cands[:4]
                if score >= 0.20
            ]
            for score, _, other in cands[:3]:
                if score < 0.35:
                    continue
                a, b = sorted([doc["slug"], other["slug"]])
                key = f"{a}::{b}"
                if key not in edge_map or score > edge_map[key]["weight"]:
                    edge_map[key] = {"source": a, "target": b, "weight": round(score, 4)}
            cid = int(cluster_ids[i])
            nodes.append(
                {
                    "slug": doc["slug"],
                    "x": round(float(coords[i, 0]), 4),
                    "y": round(float(coords[i, 1]), 4),
                    "cluster": cid,
                    "clusterLabel": cluster_labels[cid],
                }
            )
        edges = sorted(edge_map.values(), key=lambda e: e["weight"], reverse=True)
        graph_locales[locale] = {"nodes": nodes, "edges": edges, "clusters": clusters, "related": related}
        print(f"[Graph:{locale}] {len(nodes)} nodes, {len(edges)} edges", flush=True)

    # ------------------------------------------------------------------
    # Build 2: Prerequisite-Aware Keyword Index
    # ------------------------------------------------------------------
    role_inputs = []
    for d, p in zip(docs, kw_passages):
        if d["locale"] == "zh":
            q_theory = "这是一篇系统讲解概念定义、公式推导、原理分析或核心思想的理论教程与深度讲解文章"
            q_practice = "这是一篇由多道习题、模拟试题、专题练习、周测试卷、竞赛真题或刷题汇编组成的练习题集"
        else:
            q_theory = "A conceptual tutorial, derivation, or theoretical explanation introducing principles and definitions"
            q_practice = "A collection of exam problems, practice exercises, test questions, or problem sets"
        role_inputs.append((q_theory, p))
        role_inputs.append((q_practice, p))

    raw_roles = reranker.predict("role", role_inputs)
    doc_roles = []
    for i, d in enumerate(docs):
        t_prob = kw_mod.sigmoid(raw_roles[i * 2])
        p_prob = kw_mod.sigmoid(raw_roles[i * 2 + 1])
        title_practice = kw_mod.has_practice_title(d)
        title_sequel = kw_mod.has_sequel_title(d)
        if title_practice:
            p_prob = max(p_prob, 0.85)
            t_prob = min(t_prob, 0.30)
        is_practice = (p_prob > t_prob + 0.12) or title_practice
        doc_roles.append(
            {
                "role": "practice" if is_practice else "theory",
                "isPractice": is_practice,
                "isSequel": title_sequel,
            }
        )

    keyword_locales = {}
    for locale, idxs in by_locale.items():
        term_to_docs = locale_candidates[locale]
        mention_map = defaultdict(list)
        active_terms = []
        for term, owner_map in term_to_docs.items():
            best_kb = max(float(cached_terms[term] @ doc_embs[d_idx]) for d_idx in owner_map)
            if best_kb < 0.42:
                continue
            mentions = []
            for d_idx in idxs:
                mention_text = docs[d_idx].get("linkableText") or docs[d_idx].get("text", "")
                ctx = kw_mod.find_mention_context(mention_text, term, locale)
                if ctx:
                    mentions.append((d_idx, ctx))
            if len(mentions) < 2 or len(mentions) > max(12, int(len(idxs) * 0.25)):
                continue
            mention_map[term] = mentions
            active_terms.append(term)

        authority_pairs = []
        authority_meta = []
        for term in active_terms:
            candidate_targets = set(term_to_docs[term].keys())
            for d_idx, _ in mention_map[term]:
                candidate_targets.add(d_idx)
            q = (
                f"从基础原理与数学推导系统讲解「{term}」本质的理论文章"
                if locale == "zh"
                else f"Foundational theoretical explanation and derivation of {term}"
            )
            for d_idx in sorted(candidate_targets):
                authority_pairs.append((q, kw_mod.doc_passage(docs[d_idx], 600, focus_term=term)))
                authority_meta.append((term, d_idx))

        authority_scores = defaultdict(list)
        if authority_pairs:
            raw_auth = reranker.predict("auth", authority_pairs)
            dates_by_term = defaultdict(list)
            for term, d_idx in authority_meta:
                dates_by_term[term].append(docs[d_idx]["date"])
            for (term, d_idx), logit in zip(authority_meta, raw_auth):
                prob = kw_mod.sigmoid(logit)
                role = doc_roles[d_idx]
                title_hit = term.lower() in docs[d_idx]["title"].lower()
                summary_hit = term.lower() in docs[d_idx].get("summary", "").lower()
                role_factor = 0.42 if role["isPractice"] else 1.25 * (0.85 if role["isSequel"] else 1.0)
                term_dates = sorted(set(dates_by_term[term]))
                if len(term_dates) > 1:
                    rank = term_dates.index(docs[d_idx]["date"])
                    earliness = 1.0 - (rank / (len(term_dates) - 1))
                    temporal_factor = 0.88 + 0.24 * earliness
                else:
                    temporal_factor = 1.0
                if not role["isPractice"]:
                    salience = 1.18 if title_hit else (1.08 if summary_hit else 0.94)
                else:
                    salience = 1.04 if title_hit else 0.85
                kb_sim = float(cached_terms[term] @ doc_embs[d_idx])
                combined = prob * role_factor * temporal_factor * salience * (0.75 + 0.25 * kb_sim)
                authority_scores[term].append((combined, prob, d_idx, title_hit, role["isPractice"]))

        canonical_terms = {}
        for term, entries in authority_scores.items():
            entries.sort(key=lambda x: x[0], reverse=True)
            best_combined, best_prob, target_idx, title_hit, target_is_practice = entries[0]
            if target_is_practice:
                theory_candidates = [e for e in entries if not e[4] and e[1] >= 0.35]
                if theory_candidates:
                    best_combined, best_prob, target_idx, title_hit, target_is_practice = theory_candidates[0]
                else:
                    continue
            if best_prob < 0.42 and not (title_hit and best_prob >= 0.28):
                continue
            canonical_terms[term] = {
                "targetIdx": target_idx,
                "targetSlug": docs[target_idx]["slug"],
                "targetTitle": docs[target_idx]["title"],
                "targetDate": docs[target_idx]["date"],
                "targetRole": doc_roles[target_idx]["role"],
                "subject": docs[target_idx]["subject"],
                "authorityScore": round(best_prob, 4),
                "titleHit": title_hit,
            }

        ctx_pairs = []
        ctx_meta = []
        for term, info in canonical_terms.items():
            t_idx = info["targetIdx"]
            t_key = docs[t_idx].get("translationKey")
            t_date = docs[t_idx]["date"]
            t_role = doc_roles[t_idx]
            t_passage = kw_mod.doc_passage(docs[t_idx], 600, focus_term=term)
            for src_idx, snippet in mention_map[term]:
                if src_idx == t_idx:
                    continue
                if t_key and docs[src_idx].get("translationKey") == t_key:
                    continue
                s_date = docs[src_idx]["date"]
                s_role = doc_roles[src_idx]
                if not s_role["isPractice"] and t_role["isPractice"]:
                    continue
                if t_date > s_date and not s_role["isPractice"]:
                    continue
                q = (
                    f"文章片段中提到「{term}」，是否需要回顾相关基础原理：{snippet}"
                    if locale == "zh"
                    else f"Does this excerpt mentioning '{term}' refer to the underlying concept: {snippet}"
                )
                ctx_pairs.append((q, t_passage))
                ctx_meta.append((src_idx, term, t_idx))

        verified_by_src = defaultdict(list)
        if ctx_pairs:
            raw_ctx = reranker.predict("ctx", ctx_pairs)
            for (src_idx, term, t_idx), logit in zip(ctx_meta, raw_ctx):
                ctx_prob = kw_mod.sigmoid(logit)
                info = canonical_terms[term]
                threshold = 0.30 if (doc_roles[src_idx]["isPractice"] or info["titleHit"]) else 0.45
                if ctx_prob < threshold:
                    continue
                verified_by_src[src_idx].append(
                    {
                        "term": term,
                        "targetSlug": info["targetSlug"],
                        "targetTitle": info["targetTitle"],
                        "subject": info["subject"],
                        "score": round(ctx_prob, 4),
                        "authority": info["authorityScore"],
                    }
                )

        links_by_post = {}
        mention_counts = defaultdict(int)
        for src_idx, items in verified_by_src.items():
            items.sort(
                key=lambda x: (
                    x["score"] + (min(0.06, len(x["term"]) * 0.012) if len(x["term"]) <= 6 else -0.02 * (len(x["term"]) - 6))
                ),
                reverse=True,
            )
            chosen = []
            used_targets = defaultdict(int)
            used_terms = []
            for item in items:
                max_per_target = 2 if item["score"] >= 0.75 else 1
                if used_targets[item["targetSlug"]] >= max_per_target:
                    continue
                t_low = item["term"].lower()
                if any(t_low in prev or prev in t_low for prev in used_terms):
                    continue
                used_targets[item["targetSlug"]] += 1
                used_terms.append(t_low)
                chosen.append(
                    {
                        "term": item["term"],
                        "targetSlug": item["targetSlug"],
                        "targetTitle": item["targetTitle"],
                        "subject": item["subject"],
                        "score": item["score"],
                    }
                )
                mention_counts[item["term"]] += 1
                if len(chosen) >= 10:
                    break
            if chosen:
                chosen.sort(key=lambda x: (-len(x["term"]), -x["score"]))
                links_by_post[docs[src_idx]["slug"]] = chosen

        glossary = [
            {
                "term": term,
                "targetSlug": info["targetSlug"],
                "targetTitle": info["targetTitle"],
                "targetDate": info["targetDate"],
                "targetRole": info["targetRole"],
                "subject": info["subject"],
                "authority": info["authorityScore"],
                "mentions": mention_counts[term],
            }
            for term, info in canonical_terms.items()
            if mention_counts[term] > 0
        ]
        glossary.sort(key=lambda x: (-x["mentions"], -x["authority"], x["term"]))
        keyword_locales[locale] = {"glossary": glossary, "linksByPost": links_by_post}
        print(
            f"[Keywords:{locale}] {len(glossary)} glossary terms, "
            f"{sum(len(v) for v in links_by_post.values())} directed links",
            flush=True,
        )

    reranker.save()
    print(f"[Reranker Cache] hits={reranker.hits}, misses={reranker.misses}", flush=True)

    now = datetime.now(timezone.utc).isoformat()
    graph_out.parent.mkdir(parents=True, exist_ok=True)
    graph_out.write_text(
        json.dumps(
            {
                "version": 1,
                "indexVersion": 3,
                "corpusFingerprint": fingerprint,
                "model": f"BGE-M3 + BGE-Reranker-v2-M3 + UMAP ({hw_label})",
                "method": "bge-m3-rerank-umap",
                "generatedAt": now,
                "locales": graph_locales,
            },
            ensure_ascii=False,
            indent=2,
        )
        + "\n",
        encoding="utf-8",
    )
    keyword_out.parent.mkdir(parents=True, exist_ok=True)
    keyword_out.write_text(
        json.dumps(
            {
                "version": 1,
                "indexVersion": 3,
                "corpusFingerprint": fingerprint,
                "model": f"BGE-M3 + BGE-Reranker-v2-M3 Prerequisite Keyword Indexer ({hw_label})",
                "method": "bge-m3-rerank-prerequisite-keywords",
                "generatedAt": now,
                "locales": keyword_locales,
            },
            ensure_ascii=False,
            indent=2,
        )
        + "\n",
        encoding="utf-8",
    )
    print(f"[AI Index] Wrote {graph_out} and {keyword_out} (fingerprint={fingerprint})", flush=True)


if __name__ == "__main__":
    main()
