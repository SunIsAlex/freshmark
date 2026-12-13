#!/usr/bin/env python3
"""Two-stage semantic knowledge graph builder for Freshmark on Colab GPU:
Stage 1: Multi-chunk BAAI/bge-m3 bi-encoder retrieval (doc mean + chunk MaxSim)
Stage 2: Symmetric Query-Passage BAAI/bge-reranker-v2-m3 cross-encoder reranking
         (single sigmoid on raw logits, zero truncation) + UMAP 2D layout
"""

from collections import Counter, defaultdict
from datetime import datetime, timezone
import json
import math
from pathlib import Path
import subprocess
import sys


def ensure_packages():
    required = ["sentence_transformers", "umap", "sklearn"]
    missing = []
    for mod in required:
        try:
            __import__(mod)
        except ImportError:
            missing.append(mod)
    if missing:
        print(f"Installing missing packages: {missing}", flush=True)
        subprocess.check_call(
            [
                sys.executable,
                "-m",
                "pip",
                "install",
                "-q",
                "-U",
                "sentence-transformers",
                "umap-learn",
                "scikit-learn",
            ]
        )


def chunk_document(doc, chunk_size=900, stride=700, max_chunks=6):
    header = " | ".join(
        p
        for p in [
            doc.get("title", ""),
            " / ".join(doc.get("categories", [])),
            ", ".join(doc.get("tags", [])),
        ]
        if p
    )
    summary = doc.get("summary", "").strip()
    body = doc.get("text", "").strip()
    chunks = []
    lead = f"{header}\n{summary}".strip()
    if lead:
        chunks.append(lead[:chunk_size])
    if body:
        pos = 0
        while pos < len(body) and len(chunks) < max_chunks:
            piece = body[pos : pos + chunk_size].strip()
            if piece:
                chunks.append(f"{header}\n{piece}")
            if pos + chunk_size >= len(body):
                break
            pos += stride
    return chunks or [header or doc.get("slug", "")]


def rerank_query(doc):
    """Concise topic query (~120 tokens) matching bge-reranker-v2-m3 training format."""
    title = doc.get("title", "").strip()
    cats = " / ".join(doc.get("categories", []))
    tags = ", ".join(doc.get("tags", []))
    summary = doc.get("summary", "").strip()[:220]
    parts = [
        title,
        f"[{cats}]" if cats else "",
        f"({tags})" if tags else "",
        summary,
    ]
    return " ".join(p for p in parts if p)


def rerank_passage(doc):
    """Focused document passage (~400 tokens) so query + passage never truncates."""
    title = doc.get("title", "").strip()
    cats = " / ".join(doc.get("categories", []))
    tags = ", ".join(doc.get("tags", []))
    summary = doc.get("summary", "").strip()[:260]
    body = doc.get("text", "").strip()[:520]
    parts = [
        f"Title: {title}",
        f"Subject: {cats}" if cats else "",
        f"Tags: {tags}" if tags else "",
        f"Summary: {summary}" if summary else "",
        body,
    ]
    return "\n".join(p for p in parts if p)


def sigmoid(x):
    return 1.0 / (1.0 + math.exp(-max(-30.0, min(30.0, float(x)))))


def relax_points(pts, min_dist=0.045, steps=35):
    import numpy as np

    pts = pts.copy().astype(np.float64)
    n = len(pts)
    for _ in range(steps):
        for i in range(n):
            for j in range(i + 1, n):
                dx = pts[j, 0] - pts[i, 0]
                dy = pts[j, 1] - pts[i, 1]
                dist = math.hypot(dx, dy)
                if dist < 1e-4:
                    angle = ((i * 31 + j * 17) % 360) * math.pi / 180.0
                    dx, dy, dist = math.cos(angle) * 0.004, math.sin(angle) * 0.004, 0.004
                if dist < min_dist:
                    push = ((min_dist - dist) / dist) * 0.25
                    pts[i, 0] -= dx * push
                    pts[i, 1] -= dy * push
                    pts[j, 0] += dx * push
                    pts[j, 1] += dy * push
    mins = pts.min(axis=0)
    spans = np.maximum(pts.max(axis=0) - mins, 1e-6)
    return 0.08 + ((pts - mins) / spans) * 0.84


def main():
    ensure_packages()

    import numpy as np
    from sentence_transformers import CrossEncoder, SentenceTransformer
    from sklearn.cluster import KMeans
    import torch
    import umap

    corpus_path = Path(sys.argv[1]) if len(sys.argv) > 1 else Path("/content/corpus.json")
    output_path = Path(sys.argv[2]) if len(sys.argv) > 2 else Path("/content/knowledge-graph.json")
    embed_model_name = sys.argv[3] if len(sys.argv) > 3 else "BAAI/bge-m3"
    rerank_model_name = sys.argv[4] if len(sys.argv) > 4 else "BAAI/bge-reranker-v2-m3"

    device = "cuda" if torch.cuda.is_available() else "cpu"
    gpu_name = torch.cuda.get_device_name(0) if device == "cuda" else "CPU"
    print(f"Device: {device} ({gpu_name})", flush=True)

    with corpus_path.open("r", encoding="utf-8") as f:
        corpus = json.load(f)
    docs = corpus["documents"]
    print(f"Loaded {len(docs)} documents: {corpus.get('locales')}", flush=True)

    # Stage 1: Multi-chunk BGE-M3 encoding
    model_kwargs = {"torch_dtype": torch.float16} if device == "cuda" else {}
    print(f"[Stage 1] Loading bi-encoder {embed_model_name}...", flush=True)
    embedder = SentenceTransformer(embed_model_name, device=device, model_kwargs=model_kwargs)

    all_chunks = []
    doc_chunk_slices = []
    for doc in docs:
        chunks = chunk_document(doc)
        start = len(all_chunks)
        all_chunks.extend(chunks)
        doc_chunk_slices.append((start, len(all_chunks)))

    print(f"[Stage 1] Encoding {len(all_chunks)} chunks across {len(docs)} docs...", flush=True)
    chunk_embs = embedder.encode(
        all_chunks,
        batch_size=32,
        normalize_embeddings=True,
        show_progress_bar=False,
        convert_to_numpy=True,
    ).astype(np.float32)

    doc_embs = np.zeros((len(docs), chunk_embs.shape[1]), dtype=np.float32)
    for idx, (start, end) in enumerate(doc_chunk_slices):
        weights = np.ones(end - start, dtype=np.float32)
        weights[0] = 1.6
        mean_vec = (chunk_embs[start:end] * weights[:, None]).sum(axis=0)
        norm = float(np.linalg.norm(mean_vec)) or 1.0
        doc_embs[idx] = mean_vec / norm

    del embedder
    if device == "cuda":
        torch.cuda.empty_cache()

    # Stage 2: Cross-Encoder Reranker with raw logits (explicit Identity activation, single sigmoid)
    print(f"[Stage 2] Loading cross-encoder {rerank_model_name}...", flush=True)
    reranker = CrossEncoder(
        rerank_model_name,
        device=device,
        max_length=1024,
        activation_fn=torch.nn.Identity(),
        model_kwargs=model_kwargs,
    )

    queries = [rerank_query(doc) for doc in docs]
    passages = [rerank_passage(doc) for doc in docs]

    def build_locale_graph(locale_indices):
        locale_docs = [docs[i] for i in locale_indices]
        locale_doc_embs = doc_embs[locale_indices]
        n = len(locale_docs)

        doc_sim = np.clip(locale_doc_embs @ locale_doc_embs.T, 0.0, 1.0)
        chunk_max_sim = np.zeros((n, n), dtype=np.float32)
        local_chunk_vecs = [chunk_embs[doc_chunk_slices[g_idx][0] : doc_chunk_slices[g_idx][1]] for g_idx in locale_indices]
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

        top_k_candidates = min(14, max(1, n - 1))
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
        print(f"  Reranking {len(pair_list)} symmetric pairs ({len(pair_list) * 2} forward passes)...", flush=True)

        forward_inputs = []
        for a, b in pair_list:
            ga, gb = locale_indices[a], locale_indices[b]
            forward_inputs.append((queries[ga], passages[gb]))
            forward_inputs.append((queries[gb], passages[ga]))

        raw_logits = reranker.predict(forward_inputs, batch_size=32, show_progress_bar=False)
        logits_arr = np.asarray(raw_logits, dtype=np.float32)
        print(
            f"  Raw logit stats: min={logits_arr.min():.2f}, median={np.median(logits_arr):.2f}, "
            f"p90={np.quantile(logits_arr, 0.9):.2f}, max={logits_arr.max():.2f}",
            flush=True,
        )

        rerank_matrix = np.zeros((n, n), dtype=np.float32)
        for idx, (a, b) in enumerate(pair_list):
            p_ab = sigmoid(float(logits_arr[idx * 2]))
            p_ba = sigmoid(float(logits_arr[idx * 2 + 1]))
            # Geometric-arithmetic blend penalizes one-sided false positives while rewarding mutual matches
            sym_score = 0.5 * (p_ab + p_ba) * (0.7 + 0.3 * min(p_ab, p_ba) / max(1e-4, max(p_ab, p_ba)))
            rerank_matrix[a, b] = sym_score
            rerank_matrix[b, a] = sym_score

        # Combine refined cross-encoder probabilities with bi-encoder cosine for UMAP manifold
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
            reducer = umap.UMAP(
                n_neighbors=n_neighbors,
                min_dist=0.22,
                metric="precomputed",
                random_state=42,
            )
            raw_2d = reducer.fit_transform(dist_matrix)
        else:
            centered = locale_doc_embs - locale_doc_embs.mean(axis=0, keepdims=True)
            _, _, vt = np.linalg.svd(centered, full_matrices=False)
            raw_2d = centered @ vt[:2].T

        mins = raw_2d.min(axis=0)
        spans = np.maximum(raw_2d.max(axis=0) - mins, 1e-6)
        norm_2d = 0.08 + ((raw_2d - mins) / spans) * 0.84
        coords = relax_points(norm_2d, min_dist=min(0.06, 0.42 / max(1.0, math.sqrt(n))))

        n_clusters = max(2, min(8, len({d["subject"] for d in locale_docs}) + 1, n // 4 or 1))
        if n >= n_clusters and n_clusters >= 2:
            km = KMeans(n_clusters=n_clusters, n_init=10, random_state=42)
            cluster_ids = km.fit_predict(locale_doc_embs).tolist()
        else:
            cluster_ids = [0] * n

        cluster_members = defaultdict(list)
        for idx, cid in enumerate(cluster_ids):
            cluster_members[cid].append(idx)

        cluster_labels = {}
        clusters = []
        for cid, idxs in sorted(cluster_members.items()):
            subj_counts = Counter(locale_docs[i]["subjectLabel"] for i in idxs)
            tag_counts = Counter(t for i in idxs for t in locale_docs[i].get("tags", []))
            main_subj = subj_counts.most_common(1)[0][0]
            top_tag = tag_counts.most_common(1)[0][0] if tag_counts else ""
            label = f"{main_subj} · {top_tag}" if top_tag and top_tag != main_subj else main_subj
            cluster_labels[cid] = label
            clusters.append(
                {
                    "id": int(cid),
                    "label": label,
                    "x": round(float(np.mean([coords[i, 0] for i in idxs])), 4),
                    "y": round(float(np.mean([coords[i, 1] for i in idxs])), 4),
                    "count": len(idxs),
                }
            )

        related = {}
        edge_map = {}
        nodes = []

        for i, doc in enumerate(locale_docs):
            candidates = []
            for j, other in enumerate(locale_docs):
                if i == j:
                    continue
                if doc.get("translationKey") and doc["translationKey"] == other.get("translationKey"):
                    continue
                score = float(rerank_matrix[i, j])
                if score <= 0.0:
                    continue
                candidates.append((score, j, other))
            candidates.sort(key=lambda x: x[0], reverse=True)

            related[doc["slug"]] = [
                {
                    "slug": other["slug"],
                    "score": round(score, 4),
                    "sharedTerms": sorted(set(doc.get("tags", [])) & set(other.get("tags", [])))[:3],
                }
                for score, _, other in candidates[:4]
                if score >= 0.20
            ]

            for score, _, other in candidates[:3]:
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
        return {"nodes": nodes, "edges": edges, "clusters": clusters, "related": related}

    by_locale = defaultdict(list)
    for idx, doc in enumerate(docs):
        by_locale[doc["locale"]].append(idx)

    locale_graphs = {}
    for locale, idxs in by_locale.items():
        print(f"Building refined graph for [{locale}] ({len(idxs)} docs)...", flush=True)
        locale_graphs[locale] = build_locale_graph(idxs)
        print(
            f"[{locale}] {len(idxs)} nodes, "
            f"{len(locale_graphs[locale]['edges'])} edges, "
            f"{len(locale_graphs[locale]['clusters'])} clusters",
            flush=True,
        )

    result = {
        "version": 1,
        "model": f"BGE-M3 + BGE-Reranker-v2-M3 + UMAP (Colab {gpu_name})",
        "method": "bge-m3-rerank-umap",
        "generatedAt": datetime.now(timezone.utc).isoformat(),
        "locales": locale_graphs,
    }
    output_path.parent.mkdir(parents=True, exist_ok=True)
    with output_path.open("w", encoding="utf-8") as f:
        json.dump(result, f, ensure_ascii=False, indent=2)

    print(f"Saved {output_path} ({output_path.stat().st_size / 1024:.1f} KB)", flush=True)


if __name__ == "__main__":
    main()
