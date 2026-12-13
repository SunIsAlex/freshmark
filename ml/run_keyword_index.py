#!/usr/bin/env python3
"""Colab GPU Prerequisite-Aware Keyword Indexer for Freshmark.

Models both semantic authority and directed knowledge dependencies:
1. Extract candidate domain concepts from titles, frontmatter tags, and scientific patterns.
2. Zero-shot document role scoring (Theory/Primer vs. Practice/Exam) via BAAI/bge-reranker-v2-m3.
3. Canonical target selection favoring foundational/earlier theory explainers over exercise sets.
4. Directed prerequisite verification:
   - Practice/Exercise posts -> Theory/Explainer posts (never Theory -> Practice)
   - Newer posts -> Earlier foundational posts (temporal ordering)
   - Context-window cross-encoder verification via BAAI/bge-reranker-v2-m3.
"""

from collections import defaultdict
from datetime import datetime, timezone
import json
import math
from pathlib import Path
import re
import subprocess
import sys


ZH_STOPWORDS = {
    "数学", "物理", "化学", "生物", "语文", "英语", "技术", "科技", "笔记", "专题",
    "高考", "高考数学", "高考物理", "高考化学", "高考英语", "高考作文", "高中", "高中物理",
    "高中数学", "高中化学", "高中生物", "高中作文", "高三", "高二", "高一", "北京", "海淀",
    "海淀期中", "海淀期末", "期中", "期末", "一模", "二模", "一轮复习", "二轮复习", "复习",
    "复习系列", "专题练习", "周测试题", "题目整理", "模拟", "预赛", "竞赛", "刷题", "刷题班",
    "解析", "答案", "参考答案", "问题", "方法", "技巧", "应用", "推导", "性质", "总结",
    "概论", "概述", "基础", "导论", "实验", "化学实验", "物理实验", "生物实验", "精选",
    "写作", "英语写作", "考场作文", "议论文", "作文升格", "微写作", "审题与升格", "思辨写作",
    "思辨", "深度思辨", "阅读", "英语阅读", "阅读理解", "阅读笔记", "外刊精读", "地道表达",
    "近义辨析", "词汇精讲", "语言科普", "语篇衔接", "语法与语篇", "口语进阶", "生活口语",
    "日常对话", "交际口语", "书面表达", "演讲稿", "应用文", "交际写作", "职场英语", "商务沟通",
    "议论文素材", "批判性思维", "人工智能", "视频制作", "纪录片", "架构设计", "多模态模型",
    "计算机视觉", "盲测投票", "多选题", "压轴题", "新定义", "大兴一中", "人教版", "总索引",
    "总览地图", "电学", "力学", "光学", "电磁学", "热学", "有机化学", "无机化学", "解析几何",
    "三角函数", "解三角形", "数列", "函数", "导数", "微积分", "概率", "统计", "向量",
    "平面几何", "立体几何", "圆锥曲线", "化学竞赛", "物理竞赛", "数学竞赛", "元素", "化合物",
    "离子", "溶液", "反应", "方程", "定理", "公式", "不等式", "定义", "证明", "计算",
    "分析", "思路", "规律", "特点", "结构", "原理", "机制", "过程", "系统", "模型",
    "工具", "扩展", "网页游戏", "安全", "测试", "项目", "学习", "探索", "思考", "生活",
    "世界", "时间", "空间", "能量", "质量", "速度", "方向", "执行", "特征", "画面",
    "感悟", "思想", "人生", "历史", "文化", "艺术", "情感", "社会", "日常",
    "运动", "代数", "强基计划", "核心动作", "适配", "远望整齐", "出行旅游", "职场商务",
    "核心语法句型", "基础有机化学", "匀速圆", "下列说法",
    "AI", "ai", "Duolingo", "Biology", "English Reading", "Paper Reading",
}

EN_STOPWORDS = {
    "math", "mathematics", "physics", "chemistry", "biology", "english", "chinese", "notes",
    "technology", "science", "problem", "problems", "method", "methods", "example", "examples",
    "review", "guide", "reading", "writing", "essay", "exam", "test", "practice", "summary",
    "introduction", "overview", "concept", "concepts", "theory", "proof", "solution", "analysis",
    "system", "model", "models", "design", "study", "paper", "article", "note", "part", "series",
    "high school", "gaokao", "beijing", "haidian", "calculus", "algebra", "geometry", "function",
    "functions", "equation", "equations", "reaction", "reactions", "experiment", "experiments",
    "inequality", "basic organic chemistry",
    "ai", "llm", "python", "javascript", "node.js", "chrome", "android", "duolingo",
}

PRACTICE_TITLE_PATTERNS = [
    r"专题练习", r"难题精选", r"精选好题", r"小题荟萃", r"一试", r"预选赛", r"刷题",
    r"周测试题", r"期中.*试卷", r"期中.*汇编", r"联考", r"模拟.*题", r"压轴题",
    r"练习", r"试题", r"盲测", r"总览", r"总索引", r"第\s*\d+\s*篇", r"复习（[一二三四五六七八]）",
    r"midterm", r"final exam", r"olympiad", r"preliminary", r"practice", r"exercises",
    r"collection", r"index", r"selected problems",
]

SEQUEL_TITLE_PATTERNS = [
    r"最终章", r"进阶", r"应用\s*[2-9]", r"（[二三四五六七八]）", r"\((?:II|III|IV)\)", r"part\s*[2-9]",
]

ZH_CONCEPT_SUFFIX_RE = re.compile(
    r"([\u4e00-\u9fff]{1,6}(?:定理|公式|不等式|定律|方程|反应|分布|效应|原理|法则|模型|现象|法|圆周运动|圆|术|电源|电容器|弦|系))"
)
ZH_CLAUSE_SPLIT_RE = re.compile(r"(?:涉及|以及|包括|其中|[的与和及在把被将是为从于其这那所或但而若则即由因如当])+")
LATIN_CONCEPT_RE = re.compile(
    r"\b([A-Z][A-Za-z0-9-]*(?:-[A-Z][A-Za-z0-9-]*)+|[A-Z][a-z]+(?:\s+[A-Z][a-z]+){0,2}\s+(?:inequality|theorem|formula|reaction|distribution|circle|law|effect|method))\b",
    re.IGNORECASE,
)


def ensure_packages():
    required = ["sentence_transformers"]
    missing = []
    for mod in required:
        try:
            __import__(mod)
        except ImportError:
            missing.append(mod)
    if missing:
        print(f"Installing missing packages: {missing}", flush=True)
        subprocess.check_call(
            [sys.executable, "-m", "pip", "install", "-q", "-U", "sentence-transformers"]
        )


def sigmoid(x):
    return 1.0 / (1.0 + math.exp(-max(-30.0, min(30.0, float(x)))))


def has_practice_title(doc):
    title = doc.get("title", "")
    return any(re.search(pat, title, re.IGNORECASE) for pat in PRACTICE_TITLE_PATTERNS)


def has_sequel_title(doc):
    title = doc.get("title", "")
    return any(re.search(pat, title, re.IGNORECASE) for pat in SEQUEL_TITLE_PATTERNS)


def clean_title(title):
    t = re.sub(r"\[[^\]]*\]", " ", str(title or ""))
    t = re.sub(r"（[^）]*）|\([^)]*\)", " ", t)
    t = re.sub(r"^\s*(?:每日艺题|专题练习|一轮复习|高考|高三|高二|高中|20\d{2})\s*[:：\-—·]?\s*", "", t)
    t = re.sub(r"[《》“”\"'「」『』]", " ", t)
    t = re.sub(r"\s+", " ", t).strip()
    return t


def is_valid_term(term, locale):
    term = term.strip()
    if not term:
        return False
    if re.search(r"^第\s*\d+\s*篇$|^[A-Z]\d{2,}$|\bL\d+$", term, re.IGNORECASE):
        return False
    if locale == "zh":
        if term in ZH_STOPWORDS or term.lower() in EN_STOPWORDS:
            return False
        if re.fullmatch(r"[\d\s\-_.:/]+", term):
            return False
        han_count = len(re.findall(r"[\u4e00-\u9fff]", term))
        if han_count > 0:
            if len(term) < 2 or len(term) > 12:
                return False
            if re.match(r"^(?:的|与|和|从|把|用|在|对|关于|基于|一种|如何|为什么|怎么|浅谈|再谈|谈|说|论|解|求|做)", term):
                return False
            if re.search(r"(?:的|了|吗|呢|中|内|上|下|里|后|前|时|处|者|所|和|与|及|或|问题|难题|精选|要点|操作|技巧|大全|汇总|合集|总结|简介|概述|笔记|讲解|分析|应用\d*)$", term):
                return False
            if re.search(r"(?:涉及|以及|包括|在.+中|[的与和及])", term):
                return False
            return True
        if len(term) < 4 or len(term) > 28 or term.lower() in EN_STOPWORDS:
            return False
        return bool(re.match(r"^[A-Za-z][A-Za-z0-9 ._-]+$", term))
    else:
        low = term.lower()
        if low in EN_STOPWORDS or len(term) < 4 or len(term) > 36:
            return False
        if re.fullmatch(r"[\d\s\-_.:/]+", term):
            return False
        return bool(re.match(r"^[A-Za-z][A-Za-z0-9' -]+$", term))


def extract_candidates_for_doc(doc):
    locale = doc["locale"]
    title = doc.get("title", "")
    cleaned_title = clean_title(title)
    summary = doc.get("summary", "")
    text = doc.get("text", "")
    candidates = {}

    def add(raw_term, bonus):
        t = re.sub(r"\s+", " ", str(raw_term or "")).strip(" ·,:;，。：；!?！？-—")
        if not is_valid_term(t, locale):
            return
        if t not in candidates or bonus > candidates[t]:
            candidates[t] = bonus

    for tag in doc.get("tags", []):
        add(tag, 1.0)

    for seg in re.split(r"[:：—–\-|,/，、与和的]", cleaned_title):
        seg = seg.strip()
        if locale == "zh" and 2 <= len(seg) <= 10:
            add(seg, 1.15)
        elif locale == "en" and 4 <= len(seg) <= 32 and len(seg.split()) <= 4:
            add(seg, 1.15)

    if locale == "zh":
        for src_text, bonus in [(title, 1.25), (summary, 0.85)]:
            for clause in ZH_CLAUSE_SPLIT_RE.split(src_text):
                for m in ZH_CONCEPT_SUFFIX_RE.finditer(clause):
                    phrase = m.group(1)
                    add(phrase, bonus)
                    for prefix in ("高中物理", "高中数学", "高中化学", "高三物理", "高三数学", "圆锥曲线", "椭圆", "抛物线", "双曲线", "动能", "一阶", "二阶", "基础"):
                        if phrase.startswith(prefix) and len(phrase) - len(prefix) >= 2:
                            add(phrase[len(prefix) :], bonus * 0.96)
        for m in re.finditer(r"([A-Z][A-Za-z-]{2,24}\s*(?:反应|缩合|不等式|定理|公式|分布|循环|效应))", f"{title}\n{summary}"):
            add(m.group(1), 1.2)
        for m in re.finditer(r"\b([A-Z][A-Za-z0-9]{3,}|[a-z]+[A-Z][A-Za-z0-9]+)\b", title):
            add(m.group(1), 1.1)
        body_counts = defaultdict(int)
        for clause in ZH_CLAUSE_SPLIT_RE.split(text[:5000]):
            for m in ZH_CONCEPT_SUFFIX_RE.finditer(clause):
                phrase = m.group(1)
                if is_valid_term(phrase, "zh"):
                    body_counts[phrase] += 1
        for phrase, cnt in body_counts.items():
            if cnt >= 3:
                add(phrase, 0.7)
    else:
        for src_text, bonus in [(title, 1.2), (summary, 0.85)]:
            for m in LATIN_CONCEPT_RE.finditer(src_text):
                add(m.group(1), bonus)

    return candidates


def find_mention_context(text, term, locale, window=150):
    if locale == "zh" and re.search(r"[\u4e00-\u9fff]", term):
        idx = text.find(term)
        if idx < 0:
            return None
        start = max(0, idx - window)
        end = min(len(text), idx + len(term) + window)
        return text[start:end]
    else:
        pattern = re.compile(rf"(?<![A-Za-z0-9]){re.escape(term)}(?![A-Za-z0-9])", re.IGNORECASE)
        m = pattern.search(text)
        if not m:
            return None
        start = max(0, m.start() - window)
        end = min(len(text), m.end() + window)
        return text[start:end]


def doc_passage(doc, max_chars=700, focus_term=None):
    text = doc.get("text", "")
    body_head = text[:max_chars]
    focus_snippet = ""
    if focus_term:
        locale = doc.get("locale", "zh")
        if locale == "zh" and re.search(r"[\u4e00-\u9fff]", focus_term):
            idx = text.find(focus_term)
        else:
            m = re.search(rf"(?<![A-Za-z0-9]){re.escape(focus_term)}(?![A-Za-z0-9])", text, re.IGNORECASE)
            idx = m.start() if m else -1
        if idx >= max(240, max_chars - 120):
            body_head = text[: min(320, max_chars)]
            start = max(0, idx - 180)
            end = min(len(text), idx + len(focus_term) + 220)
            focus_snippet = f"[Mention of {focus_term}]: {text[start:end]}"
    parts = [
        f"Title: {doc.get('title', '')}",
        f"Date: {doc.get('date', '')}",
        f"Subject: {' / '.join(doc.get('categories', []))}",
        f"Tags: {', '.join(doc.get('tags', []))}" if doc.get("tags") else "",
        f"Summary: {doc.get('summary', '')[:240]}",
        body_head,
        focus_snippet,
    ]
    return "\n".join(p for p in parts if p)


def main():
    ensure_packages()

    import numpy as np
    from sentence_transformers import CrossEncoder, SentenceTransformer
    import torch

    corpus_path = Path(sys.argv[1]) if len(sys.argv) > 1 else Path("/content/corpus.json")
    output_path = Path(sys.argv[2]) if len(sys.argv) > 2 else Path("/content/keyword-index.json")

    device = "cuda" if torch.cuda.is_available() else "cpu"
    gpu_name = torch.cuda.get_device_name(0) if device == "cuda" else "CPU"
    print(f"Device: {device} ({gpu_name})", flush=True)

    with corpus_path.open("r", encoding="utf-8") as f:
        corpus = json.load(f)
    docs = corpus["documents"]
    print(f"Loaded {len(docs)} docs: {corpus.get('locales')}", flush=True)

    model_kwargs = {"torch_dtype": torch.float16} if device == "cuda" else {}

    # Stage 1: BGE-M3 KeyBERT semantic encoding
    print("[Stage 1] Loading BAAI/bge-m3...", flush=True)
    embedder = SentenceTransformer("BAAI/bge-m3", device=device, model_kwargs=model_kwargs)
    doc_texts = [doc_passage(d, 1200) for d in docs]
    doc_embs = embedder.encode(
        doc_texts, batch_size=32, normalize_embeddings=True, show_progress_bar=False, convert_to_numpy=True
    ).astype(np.float32)

    by_locale = defaultdict(list)
    for idx, d in enumerate(docs):
        by_locale[d["locale"]].append(idx)

    locale_candidates = {}
    unique_terms = set()
    for locale, idxs in by_locale.items():
        term_to_docs = defaultdict(dict)
        for i in idxs:
            for term, bonus in extract_candidates_for_doc(docs[i]).items():
                term_to_docs[term][i] = bonus
                unique_terms.add(term)
        locale_candidates[locale] = term_to_docs

    term_list = sorted(unique_terms)
    print(f"[Stage 1] Encoding {len(term_list)} candidate terms...", flush=True)
    term_embs = embedder.encode(
        term_list, batch_size=64, normalize_embeddings=True, show_progress_bar=False, convert_to_numpy=True
    ).astype(np.float32)
    term_emb_map = {t: term_embs[k] for k, t in enumerate(term_list)}

    del embedder
    if device == "cuda":
        torch.cuda.empty_cache()

    # Stage 2: Load Cross-Encoder for Role Classification + Prerequisite Authority + Context Verification
    print("[Stage 2] Loading BAAI/bge-reranker-v2-m3...", flush=True)
    reranker = CrossEncoder(
        "BAAI/bge-reranker-v2-m3",
        device=device,
        max_length=1024,
        activation_fn=torch.nn.Identity(),
        model_kwargs=model_kwargs,
    )

    doc_passages = [doc_passage(d, 600) for d in docs]

    # Stage 2A: Zero-shot document role classification (Theory/Explainer vs Practice/Exam)
    print("[Stage 2A] Classifying document roles (Theory vs Practice/Exam)...", flush=True)
    role_inputs = []
    for d, p in zip(docs, doc_passages):
        if d["locale"] == "zh":
            q_theory = "这是一篇系统讲解概念定义、公式推导、原理分析或核心思想的理论教程与深度讲解文章"
            q_practice = "这是一篇由多道习题、模拟试题、专题练习、周测试卷、竞赛真题或刷题汇编组成的练习题集"
        else:
            q_theory = "A conceptual tutorial, derivation, or theoretical explanation introducing principles and definitions"
            q_practice = "A collection of exam problems, practice exercises, test questions, or problem sets"
        role_inputs.append((q_theory, p))
        role_inputs.append((q_practice, p))

    raw_roles = reranker.predict(role_inputs, batch_size=32, show_progress_bar=False)
    doc_roles = []
    for i, d in enumerate(docs):
        t_prob = sigmoid(float(raw_roles[i * 2]))
        p_prob = sigmoid(float(raw_roles[i * 2 + 1]))
        title_practice = has_practice_title(d)
        title_sequel = has_sequel_title(d)
        # Blend zero-shot cross-encoder role probability with strong title signals
        if title_practice:
            p_prob = max(p_prob, 0.85)
            t_prob = min(t_prob, 0.30)
        is_practice = (p_prob > t_prob + 0.12) or title_practice
        role_label = "practice" if is_practice else "theory"
        doc_roles.append(
            {
                "role": role_label,
                "theoryProb": round(t_prob, 4),
                "practiceProb": round(p_prob, 4),
                "isPractice": is_practice,
                "isSequel": title_sequel,
            }
        )

    practice_count = sum(1 for r in doc_roles if r["isPractice"])
    print(f"  Classified {len(docs) - practice_count} theory/explainer docs, {practice_count} practice/exam docs", flush=True)

    # Debug check for the two physics crossed-fields / velocity-matching posts
    for i, d in enumerate(docs):
        if d["slug"] in ("physics/particle-in-crossed-fields", "physics/velocity-matching-and-compound-fields"):
            print(f"  [Role Check] {d['slug']} ({d['date']}): {doc_roles[i]}", flush=True)

    locales_out = {}

    for locale, idxs in by_locale.items():
        term_to_docs = locale_candidates[locale]
        print(f"\nProcessing locale [{locale}]: {len(idxs)} docs, {len(term_to_docs)} raw terms", flush=True)

        mention_map = defaultdict(list)
        active_terms = []
        for term, owner_map in term_to_docs.items():
            best_kb = max(float(term_emb_map[term] @ doc_embs[d_idx]) for d_idx in owner_map)
            if best_kb < 0.42:
                continue
            mentions = []
            for d_idx in idxs:
                mention_text = docs[d_idx].get("linkableText") or docs[d_idx].get("text", "")
                ctx = find_mention_context(mention_text, term, locale)
                if ctx:
                    mentions.append((d_idx, ctx))
            if len(mentions) < 2:
                continue
            if len(mentions) > max(12, int(len(idxs) * 0.25)):
                continue
            mention_map[term] = mentions
            active_terms.append(term)

        print(f"  [{locale}] {len(active_terms)} cross-referenced candidate terms", flush=True)

        # Stage 2B: Prerequisite-aware canonical target scoring
        # IMPORTANT: Include ALL docs mentioning the term (not only title/tag owners) so a theory
        # explainer whose title is broader (e.g. "粒子在正交复合场中的运动") can win "配速法" over a practice sheet!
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
                authority_pairs.append((q, doc_passage(docs[d_idx], 600, focus_term=term)))
                authority_meta.append((term, d_idx))

        authority_scores = defaultdict(list)
        if authority_pairs:
            raw_auth = reranker.predict(authority_pairs, batch_size=32, show_progress_bar=False)
            # Precompute relative chronological rank among candidate docs for each term
            dates_by_term = defaultdict(list)
            for term, d_idx in authority_meta:
                dates_by_term[term].append(docs[d_idx]["date"])
            for (term, d_idx), logit in zip(authority_meta, raw_auth):
                prob = sigmoid(float(logit))
                role = doc_roles[d_idx]
                title_hit = term.lower() in docs[d_idx]["title"].lower()
                summary_hit = term.lower() in docs[d_idx].get("summary", "").lower()

                # Role factor: strongly prefer Theory/Explainer over Practice/Exam sets
                if role["isPractice"]:
                    role_factor = 0.42
                else:
                    role_factor = 1.25 * (0.85 if role["isSequel"] else 1.0)

                # Temporal earliness factor: earlier foundational posts get a clear boost over later sequels
                term_dates = sorted(set(dates_by_term[term]))
                if len(term_dates) > 1:
                    rank = term_dates.index(docs[d_idx]["date"])
                    earliness_ratio = 1.0 - (rank / (len(term_dates) - 1))  # 1.0 = earliest, 0.0 = latest
                    temporal_factor = 0.88 + 0.24 * earliness_ratio
                else:
                    temporal_factor = 1.0

                # Title/summary salience (stronger for theory docs, muted for practice docs)
                if not role["isPractice"]:
                    salience = 1.18 if title_hit else (1.08 if summary_hit else 0.94)
                else:
                    salience = 1.04 if title_hit else 0.85

                kb_sim = float(term_emb_map[term] @ doc_embs[d_idx])
                combined = prob * role_factor * temporal_factor * salience * (0.75 + 0.25 * kb_sim)
                authority_scores[term].append((combined, prob, d_idx, title_hit, role["isPractice"]))

        canonical_terms = {}
        for term, entries in authority_scores.items():
            entries.sort(key=lambda x: x[0], reverse=True)
            best_combined, best_prob, target_idx, title_hit, target_is_practice = entries[0]
            # Never assign a pure practice/exam compilation as the canonical concept explainer
            # when it lacks a high dedicated authority score
            if target_is_practice:
                # Try picking the best theory candidate if a strong one exists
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

        print(f"  [{locale}] {len(canonical_terms)} terms passed theory + chronological authority check", flush=True)

        # Stage 3: Directed Prerequisite Context Verification
        ctx_pairs = []
        ctx_meta = []
        for term, info in canonical_terms.items():
            t_idx = info["targetIdx"]
            t_key = docs[t_idx].get("translationKey")
            t_date = docs[t_idx]["date"]
            t_role = doc_roles[t_idx]
            t_passage = doc_passage(docs[t_idx], 600, focus_term=term)

            for src_idx, snippet in mention_map[term]:
                if src_idx == t_idx:
                    continue
                if t_key and docs[src_idx].get("translationKey") == t_key:
                    continue
                s_date = docs[src_idx]["date"]
                s_role = doc_roles[src_idx]

                # Directed dependency rules:
                # 1. Never link from a Theory doc to a Practice doc (already prevented above, double guard)
                if not s_role["isPractice"] and t_role["isPractice"]:
                    continue
                # 2. Temporal prerequisite constraint:
                #    Normally target must be published on or before source (target_date <= source_date).
                #    Allow an earlier Practice/Exam post to link forward to a later dedicated Theory explainer,
                #    but NEVER allow an earlier Theory post to link forward to a later post!
                if t_date > s_date and not s_role["isPractice"]:
                    continue

                q = (
                    f"文章片段中提到「{term}」，是否需要回顾相关基础原理：{snippet}"
                    if locale == "zh"
                    else f"Does this excerpt mentioning '{term}' refer to the underlying concept: {snippet}"
                )
                ctx_pairs.append((q, t_passage))
                ctx_meta.append((src_idx, term, t_idx))

        print(f"  [{locale}] Verifying {len(ctx_pairs)} directed prerequisite mention contexts...", flush=True)
        verified_by_src = defaultdict(list)
        if ctx_pairs:
            raw_ctx = reranker.predict(ctx_pairs, batch_size=32, show_progress_bar=False)
            for (src_idx, term, t_idx), logit in zip(ctx_meta, raw_ctx):
                ctx_prob = sigmoid(float(logit))
                info = canonical_terms[term]
                src_is_practice = doc_roles[src_idx]["isPractice"]
                # Practice -> Theory is the canonical study flow; slightly gentler bar if context matches
                threshold = 0.30 if (src_is_practice or info["titleHit"]) else 0.45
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
                        "direction": f"{doc_roles[src_idx]['role']}→{info['targetRole']}",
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

        glossary = []
        for term, info in canonical_terms.items():
            if mention_counts[term] <= 0:
                continue
            glossary.append(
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
            )
        glossary.sort(key=lambda x: (-x["mentions"], -x["authority"], x["term"]))

        total_links = sum(len(v) for v in links_by_post.values())
        print(
            f"  [{locale}] Final: {len(glossary)} glossary terms, {total_links} directed links across {len(links_by_post)} posts",
            flush=True,
        )
        locales_out[locale] = {
            "glossary": glossary,
            "linksByPost": links_by_post,
        }

    result = {
        "version": 1,
        "model": f"BGE-M3 + BGE-Reranker-v2-M3 Prerequisite Keyword Indexer (Colab {gpu_name})",
        "method": "bge-m3-rerank-prerequisite-keywords",
        "generatedAt": datetime.now(timezone.utc).isoformat(),
        "locales": locales_out,
    }
    output_path.parent.mkdir(parents=True, exist_ok=True)
    with output_path.open("w", encoding="utf-8") as f:
        json.dump(result, f, ensure_ascii=False, indent=2)
    print(f"\nSaved {output_path} ({output_path.stat().st_size / 1024:.1f} KB)", flush=True)


if __name__ == "__main__":
    main()
