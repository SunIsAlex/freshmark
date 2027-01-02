// Deterministic, zero-dependency build-time content indexer for Freshmark.
// Replaces the external Python/Colab GPU pipeline with:
//   1. Knowledge Graph & Related Posts: Explicit Markdown link graph + IDF-weighted
//      frontmatter tags + field-weighted BM25/TF-IDF cosine + Classical MDS 2D layout.
//   2. Prerequisite Keyword Auto-Linking: Theory-vs-Practice role detection + domain
//      concept extraction (frontmatter `terms`, titles, quoted concepts, STEM suffixes)
//      + subject-affinity and prerequisite direction guards.

import { KNOWLEDGE_GRAPH_SCHEMA_VERSION } from "./knowledge-graph.mjs";
import { linkableTextFromMarkdown } from "./keyword-links.mjs";
import { subjectLabel } from "./subjects.mjs";

const EN_STOPWORDS = new Set([
  "a", "about", "after", "all", "also", "an", "and", "any", "are", "as", "at", "be", "because",
  "been", "before", "being", "between", "both", "but", "by", "can", "could", "did", "do", "does",
  "each", "even", "for", "from", "get", "had", "has", "have", "he", "her", "here", "his", "how",
  "if", "in", "into", "is", "it", "its", "just", "like", "make", "many", "may", "more", "most",
  "much", "must", "my", "new", "no", "not", "now", "of", "on", "one", "only", "or", "other",
  "our", "out", "over", "part", "same", "see", "she", "should", "so", "some", "such", "than",
  "that", "the", "their", "them", "then", "there", "these", "they", "this", "those", "through",
  "to", "too", "under", "up", "use", "used", "using", "very", "was", "way", "we", "well", "were",
  "what", "when", "where", "which", "while", "who", "why", "will", "with", "would", "you", "your",
  "math", "mathematics", "physics", "chemistry", "biology", "english", "chinese", "notes",
  "technology", "science", "problem", "problems", "method", "methods", "example", "examples",
  "review", "guide", "reading", "writing", "essay", "exam", "test", "practice", "summary",
  "introduction", "overview", "concept", "concepts", "theory", "proof", "solution", "analysis",
  "system", "model", "models", "design", "study", "paper", "article", "note", "series",
  "high school", "gaokao", "beijing", "haidian", "calculus", "algebra", "geometry", "function",
  "functions", "equation", "equations", "reaction", "reactions", "experiment", "experiments",
  "inequality", "basic organic chemistry", "ai", "llm", "python", "javascript", "node.js",
  "chrome", "android", "duolingo", "sequence", "sequences", "solutions", "sleep", "final", "index",
]);

const ZH_STOPCHARS = new Set([
  ..."的了是在我有和就不人也都一个上也很到说要去你会着没有看好好这那为之与及于把被让给从对向而但并或则因所以如果虽然因为通过可以能够进行使用其中以及关于一个两个这个那个我们你们他们它们",
]);

const ZH_TERM_STOPWORDS = new Set([
  "数学", "物理", "化学", "生物", "语文", "英语", "技术", "科技", "笔记", "专题",
  "高考", "高考数学", "高考物理", "高考化学", "高考英语", "高考作文", "高中", "高中物理",
  "高中数学", "高中化学", "高中生物", "高中作文", "高三", "高二", "高一", "北京", "海淀",
  "海淀期中", "海淀期末", "期中", "期末", "一模", "二模", "一轮复习", "二轮复习", "复习",
  "复习系列", "专题练习", "周测试题", "题目整理", "模拟", "预赛", "竞赛", "刷题", "刷题班",
  "解析", "答案", "参考答案", "答案解析", "问题", "方法", "技巧", "应用", "推导", "性质", "总结",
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
  "感悟", "思想", "人生", "历史", "文化", "艺术", "情感", "社会", "日常", "教育",
  "运动", "代数", "强基计划", "核心动作", "适配", "远望整齐", "近观参差", "出行旅游",
  "职场商务", "核心语法句型", "基础有机化学", "匀速圆", "下列说法", "完形填空", "语法填空",
  "词汇", "范文", "跨学科", "美剧", "流行文化", "熟词生义", "历史文献", "心理学", "认知偏差",
  "语法", "算法", "写法", "想法", "做法", "看法", "说法", "用法", "办法", "步法",
  "受力", "审题", "切线", "椭圆", "双曲线", "抛物线", "直线",
]);

const PRACTICE_TITLE_RE = /专题练习|难题精选|精选好题|小题荟萃|一试|预选赛|刷题|周测试题|期中.*(?:试卷|汇编)|联考|模拟.*题|压轴题|练习题|答案解析|全题干与答案|试题|盲测|总览|总索引|第\s*\d+\s*篇|复习（[一二三四五六七八]）|midterm|final[- ]exam|olympiad|preliminary|practice|exercises|workbook|solutions|collection|selected problems/i;
const SEQUEL_TITLE_RE = /最终章|进阶|应用\s*[2-9]|（[二三四五六七八]）|\((?:II|III|IV)\)|part\s*[2-9]/i;

const ZH_CONCEPT_SUFFIX_RE = /([\u4e00-\u9fff]{1,7}(?:定理|公式|不等式|定律|方程|反应|缩合|重排|分布|效应|原理|法则|模型|定则|现象|圆周运动|电容器|级数|展开|链)|[\u4e00-\u9fff]{2,6}(?:法|圆))/g;
const ZH_CLAUSE_SPLIT_RE = /(?:涉及|以及|包括|其中|揭示|利用|通过|[的与和及在把被将是为从于其这那所或但而若则即由因如当])+/;
const GENERIC_CONCEPT_PREFIXES = [
  "高中物理", "高中数学", "高中化学", "高中生物", "高三物理", "高三数学", "高三化学",
  "圆锥曲线", "解析几何", "电磁学", "有机化学", "一阶", "二阶", "基础",
];
const LATIN_CONCEPT_RE = /\b([A-Z][A-Za-z0-9-]*(?:-[A-Z][A-Za-z0-9-]*)+|[A-Z][a-z]+(?:'s)?(?:\s+[A-Z][a-z]+){0,2}\s+(?:inequality|theorem|formula|reaction|condensation|distribution|circle|law|rule|effect|method|chain|principle|voice))\b/g;

const STEM_SUBJECTS = new Set(["math", "physics", "chemistry", "biology"]);
const MATH_PHYS_SUBJECTS = new Set(["math", "physics"]);

export function extractInternalPostLinks(markdown = "") {
  const slugs = new Set();
  const text = String(markdown || "");
  const linkPattern = /(?:https?:\/\/[^/\s)"']+)?(?:\/en)?\/posts\/([a-zA-Z0-9_/-]+?)\/?(?=[#?)"'\s>]|$)/g;
  for (const match of text.matchAll(linkPattern)) {
    const slug = match[1].replace(/^\/+|\/+$/g, "");
    if (slug) slugs.add(slug);
  }
  return [...slugs];
}

function tokenizeText(text, weight = 1, counts = new Map()) {
  const normalized = String(text || "").toLowerCase();
  const latinMatches = normalized.match(/[a-z][a-z0-9_-]{1,}/g) || [];
  for (const token of latinMatches) {
    if (EN_STOPWORDS.has(token) || token.length < 2) continue;
    counts.set(token, (counts.get(token) || 0) + weight);
  }
  const cjkRuns = normalized.match(/[\p{Script=Han}]{2,}/gu) || [];
  for (const run of cjkRuns) {
    for (let i = 0; i < run.length - 1; i += 1) {
      const bigram = run.slice(i, i + 2);
      if (ZH_STOPCHARS.has(bigram[0]) && ZH_STOPCHARS.has(bigram[1])) continue;
      counts.set(bigram, (counts.get(bigram) || 0) + weight);
    }
    if (run.length >= 3 && run.length <= 5 && !ZH_TERM_STOPWORDS.has(run)) {
      counts.set(run, (counts.get(run) || 0) + weight * 0.85);
    }
  }
  return counts;
}

function buildTfIdfVectors(docs) {
  const docTermCounts = docs.map((doc) => {
    const counts = new Map();
    tokenizeText(doc.title, 4.5, counts);
    tokenizeText(doc.headingsText || "", 2.6, counts);
    tokenizeText((doc.categories || []).join(" "), 2.2, counts);
    tokenizeText((doc.tags || []).join(" "), 3.6, counts);
    tokenizeText(doc.summary, 2.4, counts);
    tokenizeText((doc.searchText || "").slice(0, 4000), 1.0, counts);
    return counts;
  });

  const df = new Map();
  for (const counts of docTermCounts) {
    for (const term of counts.keys()) {
      df.set(term, (df.get(term) || 0) + 1);
    }
  }

  const n = docs.length;
  return docTermCounts.map((counts) => {
    const vector = new Map();
    let normSq = 0;
    for (const [term, tf] of counts) {
      const freq = df.get(term) || 1;
      if (freq > n * 0.82 && n > 12) continue;
      const idf = Math.log((n + 1) / (freq + 0.5)) + 1;
      const value = (1 + Math.log(tf)) * idf;
      vector.set(term, value);
      normSq += value * value;
    }
    const norm = Math.sqrt(normSq) || 1;
    for (const [term, value] of vector) {
      vector.set(term, value / norm);
    }
    return vector;
  });
}

function buildTagVectors(docs) {
  const df = new Map();
  for (const doc of docs) {
    const unique = new Set((doc.tags || []).map((t) => String(t).trim().toLowerCase()).filter(Boolean));
    for (const tag of unique) df.set(tag, (df.get(tag) || 0) + 1);
  }
  const n = docs.length;
  return docs.map((doc) => {
    const vec = new Map();
    let normSq = 0;
    const unique = new Set((doc.tags || []).map((t) => String(t).trim().toLowerCase()).filter(Boolean));
    for (const tag of unique) {
      const freq = df.get(tag) || 1;
      // Broad subject tags ("数学", "语文", "英语") appear in dozens of posts and get down-weighted;
      // narrow topic tags ("配速法", "点铁成金", "近义辨析") get high weight.
      const idf = Math.log((n + 1) / (freq + 0.5)) + 0.6;
      vec.set(tag, idf);
      normSq += idf * idf;
    }
    const norm = Math.sqrt(normSq) || 1;
    for (const [tag, val] of vec) vec.set(tag, val / norm);
    return vec;
  });
}

function sparseDot(a, b) {
  if (!a.size || !b.size) return 0;
  const [small, large] = a.size <= b.size ? [a, b] : [b, a];
  let sum = 0;
  for (const [term, weight] of small) {
    const other = large.get(term);
    if (other) sum += weight * other;
  }
  return sum;
}

function sharedDisplayTags(docA, docB, tagDf, limit = 3) {
  const setB = new Set((docB.tags || []).map((t) => t.trim().toLowerCase()));
  const shared = (docA.tags || [])
    .filter((t) => setB.has(t.trim().toLowerCase()))
    .sort((x, y) => (tagDf.get(x.trim().toLowerCase()) || 999) - (tagDf.get(y.trim().toLowerCase()) || 999));
  return shared.slice(0, limit);
}

// Deterministic Classical MDS + repulsion relaxation for 2D constellation coordinates
function projectSimilarityTo2D(similarityMatrix, subjects) {
  const n = similarityMatrix.length;
  if (n === 0) return [];
  if (n === 1) return [[0.5, 0.5]];

  const d2 = Array.from({ length: n }, () => new Float64Array(n));
  for (let i = 0; i < n; i += 1) {
    for (let j = i + 1; j < n; j += 1) {
      const sameSubjectBoost = subjects[i] === subjects[j] ? 0.14 : 0;
      const sim = Math.min(0.99, Math.max(0, similarityMatrix[i][j] + sameSubjectBoost));
      const dist = Math.sqrt(Math.max(0.02, 1 - sim));
      d2[i][j] = dist * dist;
      d2[j][i] = dist * dist;
    }
  }

  const rowMean = new Float64Array(n);
  let totalMean = 0;
  for (let i = 0; i < n; i += 1) {
    let sum = 0;
    for (let j = 0; j < n; j += 1) sum += d2[i][j];
    rowMean[i] = sum / n;
    totalMean += rowMean[i];
  }
  totalMean /= n;

  const bMat = Array.from({ length: n }, (_, i) => {
    const row = new Float64Array(n);
    for (let j = 0; j < n; j += 1) {
      row[j] = -0.5 * (d2[i][j] - rowMean[i] - rowMean[j] + totalMean);
    }
    return row;
  });

  const multiply = (vec) => {
    const out = new Float64Array(n);
    for (let i = 0; i < n; i += 1) {
      let s = 0;
      const row = bMat[i];
      for (let j = 0; j < n; j += 1) s += row[j] * vec[j];
      out[i] = s;
    }
    return out;
  };
  const dot = (u, v) => {
    let s = 0;
    for (let i = 0; i < n; i += 1) s += u[i] * v[i];
    return s;
  };
  const normalize = (v) => {
    const mag = Math.sqrt(dot(v, v)) || 1;
    const out = new Float64Array(n);
    for (let i = 0; i < n; i += 1) out[i] = v[i] / mag;
    return out;
  };
  const eig = (deflateVec = null, deflateVal = 0, seedOffset = 1) => {
    let v = new Float64Array(n);
    for (let i = 0; i < n; i += 1) {
      v[i] = Math.sin((i + 1) * (1.6180339 + seedOffset * 0.73)) + Math.cos((i + 2) * (0.4142 + seedOffset));
    }
    v = normalize(v);
    let eigenvalue = 0;
    for (let iter = 0; iter < 80; iter += 1) {
      const next = multiply(v);
      if (deflateVec) {
        const proj = dot(deflateVec, v) * deflateVal;
        for (let i = 0; i < n; i += 1) next[i] -= proj * deflateVec[i];
      }
      eigenvalue = dot(v, next);
      v = normalize(next);
    }
    return { vector: v, value: Math.max(0.0001, eigenvalue) };
  };

  const first = eig(null, 0, 1);
  const second = eig(first.vector, first.value, 2);
  const scaleX = Math.sqrt(first.value);
  const scaleY = Math.sqrt(second.value);
  const coords = Array.from({ length: n }, (_, i) => [first.vector[i] * scaleX, second.vector[i] * scaleY]);

  const normalizeCoords = (pts) => {
    let minX = Infinity;
    let maxX = -Infinity;
    let minY = Infinity;
    let maxY = -Infinity;
    for (const [x, y] of pts) {
      if (x < minX) minX = x;
      if (x > maxX) maxX = x;
      if (y < minY) minY = y;
      if (y > maxY) maxY = y;
    }
    const spanX = maxX - minX || 1;
    const spanY = maxY - minY || 1;
    return pts.map(([x, y]) => [
      0.08 + ((x - minX) / spanX) * 0.84,
      0.08 + ((y - minY) / spanY) * 0.84,
    ]);
  };

  let pts = normalizeCoords(coords);
  const minDistance = Math.min(0.062, 0.44 / Math.sqrt(n));
  for (let step = 0; step < 36; step += 1) {
    for (let i = 0; i < n; i += 1) {
      for (let j = i + 1; j < n; j += 1) {
        let dx = pts[j][0] - pts[i][0];
        let dy = pts[j][1] - pts[i][1];
        let dist = Math.hypot(dx, dy);
        if (dist < 1e-4) {
          const angle = ((i * 31 + j * 17) % 360) * (Math.PI / 180);
          dx = Math.cos(angle) * 0.005;
          dy = Math.sin(angle) * 0.005;
          dist = 0.005;
        }
        if (dist < minDistance) {
          const push = ((minDistance - dist) / dist) * 0.28;
          pts[i][0] -= dx * push;
          pts[i][1] -= dy * push;
          pts[j][0] += dx * push;
          pts[j][1] += dy * push;
        }
      }
    }
  }
  return normalizeCoords(pts);
}

function buildLocaleKnowledgeGraph(localeDocs) {
  // Sort deterministically by slug so MDS layout is stable across incremental edits
  const docs = [...localeDocs].sort((a, b) => (a.slug < b.slug ? -1 : a.slug > b.slug ? 1 : 0));
  const n = docs.length;
  const slugToIndex = new Map(docs.map((d, idx) => [d.slug, idx]));
  const textVectors = buildTfIdfVectors(docs);
  const tagVectors = buildTagVectors(docs);

  const tagDf = new Map();
  for (const d of docs) {
    for (const t of new Set((d.tags || []).map((x) => x.trim().toLowerCase()).filter(Boolean))) {
      tagDf.set(t, (tagDf.get(t) || 0) + 1);
    }
  }

  // Explicit Markdown internal link matrix
  const directedLinks = Array.from({ length: n }, () => new Set());
  for (let i = 0; i < n; i += 1) {
    for (const targetSlug of docs[i].internalLinks || []) {
      const j = slugToIndex.get(targetSlug);
      if (j !== undefined && j !== i) directedLinks[i].add(j);
    }
  }

  const sim = Array.from({ length: n }, () => new Float64Array(n));
  for (let i = 0; i < n; i += 1) {
    sim[i][i] = 1;
    for (let j = i + 1; j < n; j += 1) {
      const textSim = sparseDot(textVectors[i], textVectors[j]);
      const tagSim = sparseDot(tagVectors[i], tagVectors[j]);
      const sameSubject = docs[i].subject === docs[j].subject ? 0.05 : 0;
      const aToB = directedLinks[i].has(j);
      const bToA = directedLinks[j].has(i);
      const linkBoost = aToB && bToA ? 0.44 : (aToB || bToA ? 0.34 : 0);
      // Scale text + tag similarity smoothly into [0, 0.96]
      const raw = 0.56 * textSim + 0.34 * tagSim + sameSubject + linkBoost;
      const calibrated = Math.min(0.96, raw > 0 ? Math.pow(Math.min(1, raw), 0.78) * 0.95 : 0);
      sim[i][j] = calibrated;
      sim[j][i] = calibrated;
    }
  }

  const coords = projectSimilarityTo2D(sim, docs.map((d) => d.subject));

  const subjectIds = new Map();
  const clusterBuckets = new Map();
  for (let i = 0; i < n; i += 1) {
    const key = docs[i].subject;
    if (!subjectIds.has(key)) {
      subjectIds.set(key, subjectIds.size);
      clusterBuckets.set(key, { id: subjectIds.get(key), label: docs[i].subjectLabel, xs: [], ys: [] });
    }
    const bucket = clusterBuckets.get(key);
    bucket.xs.push(coords[i][0]);
    bucket.ys.push(coords[i][1]);
  }

  const clusters = [...clusterBuckets.values()].map((bucket) => ({
    id: bucket.id,
    label: bucket.label,
    x: Number((bucket.xs.reduce((a, b) => a + b, 0) / bucket.xs.length).toFixed(4)),
    y: Number((bucket.ys.reduce((a, b) => a + b, 0) / bucket.ys.length).toFixed(4)),
    count: bucket.xs.length,
  }));

  const related = {};
  const edgeMap = new Map();
  const nodes = [];

  for (let i = 0; i < n; i += 1) {
    const doc = docs[i];
    const candidates = [];
    for (let j = 0; j < n; j += 1) {
      if (i === j) continue;
      if (docs[j].translationKey && doc.translationKey && docs[j].translationKey === doc.translationKey) continue;
      const score = sim[i][j];
      if (score < 0.16) continue;
      candidates.push({ index: j, slug: docs[j].slug, score });
    }
    candidates.sort((a, b) => b.score - a.score);
    related[doc.slug] = candidates.slice(0, 4).map((item) => ({
      slug: item.slug,
      score: Number(item.score.toFixed(4)),
      sharedTerms: sharedDisplayTags(doc, docs[item.index], tagDf, 3),
    }));

    for (const item of candidates.slice(0, 3)) {
      if (item.score < 0.24 && item !== candidates[0]) continue;
      const [a, b] = doc.slug < item.slug ? [doc.slug, item.slug] : [item.slug, doc.slug];
      const edgeKey = `${a}::${b}`;
      const existing = edgeMap.get(edgeKey);
      if (!existing || item.score > existing.weight) {
        edgeMap.set(edgeKey, { source: a, target: b, weight: Number(item.score.toFixed(4)) });
      }
    }

    nodes.push({
      slug: doc.slug,
      x: Number(coords[i][0].toFixed(4)),
      y: Number(coords[i][1].toFixed(4)),
      cluster: subjectIds.get(doc.subject) ?? 0,
      clusterLabel: doc.subjectLabel,
    });
  }

  const edges = [...edgeMap.values()].sort((a, b) => b.weight - a.weight);
  return { nodes, edges, clusters, related };
}

// ---------------------------------------------------------------------------
// Deterministic Prerequisite-Aware Keyword Auto-Linker
// ---------------------------------------------------------------------------

function cleanTitleForConcepts(title = "") {
  return String(title)
    .replace(/\[[^\]]*\]/g, " ")
    .replace(/（[^）]*）|\([^)]*\)/g, " ")
    .replace(/^\s*(?:每日艺题|每日议论文素材\s*\d+|专题练习|一轮复习|高考|高三|高二|高中|20\d{2})\s*[:：\-—·｜|]?\s*/i, "")
    .replace(/[《》“”"'「」『』]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function isValidGlossaryTerm(rawTerm, locale) {
  const term = String(rawTerm || "").trim();
  if (!term) return false;
  if (/^第\s*\d+\s*篇$|^[A-Z]\d{2,}$|\bL\d+$/i.test(term)) return false;
  if (/^[\d\s\-_.:/]+$/.test(term)) return false;
  if (ZH_TERM_STOPWORDS.has(term) || EN_STOPWORDS.has(term.toLowerCase())) return false;

  const hanMatches = term.match(/[\p{Script=Han}]/gu);
  if (hanMatches && hanMatches.length > 0) {
    if (locale !== "zh") return false;
    if (term.length < 2 || term.length > 12) return false;
    if (/^(?:的|与|和|从|把|用|在|对|关于|基于|一种|如何|为什么|怎么|浅谈|再谈|谈|说|论|解|求|做|由|不止)/.test(term)) return false;
    if (/(?:的|了|吗|呢|中|内|上|下|里|后|前|时|处|者|所|和|与|及|或|问题|难题|精选|要点|操作|技巧|大全|汇总|合集|总结|简介|概述|笔记|讲解|分析|辨析|应用\d*)$/.test(term)) return false;
    if (/涉及|以及|包括|说开去|[的与和及]/.test(term)) return false;
    return true;
  }

  if (term.length < 4 || term.length > 34) return false;
  if (/^(?:a|an|the|this|that|these|those|my|our|your|its|his|her|how|why|what|when|where|some|many|all|new|old)\b/i.test(term)) return false;
  return /^[A-Za-z][A-Za-z0-9' ._-]+$/.test(term);
}

function extractTheoryConcepts(doc) {
  const locale = doc.locale;
  const title = doc.title || "";
  const cleanedTitle = cleanTitleForConcepts(title);
  const summary = doc.summary || "";
  const headings = doc.headingsText || "";
  const body = doc.linkableText || "";
  const candidates = new Map();

  const register = (raw, score, meta = {}) => {
    const t = String(raw || "").replace(/\s+/g, " ").replace(/^[·,:;，。：；!?！？\-—\s]+|[·,:;，。：；!?！？\-—\s]+$/g, "");
    if (!isValidGlossaryTerm(t, locale)) return;
    const prev = candidates.get(t);
    if (!prev || score > prev.score) {
      candidates.set(t, { score, explicit: Boolean(meta.explicit), titleHit: Boolean(meta.titleHit) });
    } else if (prev) {
      prev.explicit = prev.explicit || Boolean(meta.explicit);
      prev.titleHit = prev.titleHit || Boolean(meta.titleHit);
    }
  };

  // 1. Explicit frontmatter `terms` / `aliases` (highest author-controlled priority)
  for (const term of doc.terms || []) {
    register(term, 2.4, { explicit: true, titleHit: true });
  }

  // 2. Exact cleaned short title or clean colon-delimited title head/tail
  if (locale === "zh" && cleanedTitle.length >= 2 && cleanedTitle.length <= 9) {
    register(cleanedTitle, 1.55, { titleHit: true });
  } else if (locale === "en" && cleanedTitle.length >= 4 && cleanedTitle.length <= 30 && cleanedTitle.split(/\s+/).length <= 4) {
    register(cleanedTitle, 1.55, { titleHit: true });
  }
  for (const seg of cleanedTitle.split(/[:：—–\-|｜/，、]/)) {
    const s = seg.trim();
    if (locale === "zh" && s.length >= 2 && s.length <= 8) register(s, 1.18, { titleHit: true });
    else if (locale === "en" && s.length >= 4 && s.length <= 28 && s.split(/\s+/).length <= 4) register(s, 1.18, { titleHit: true });
  }

  // 3. Quoted domain concepts “...” / 「...」 in title or summary (e.g. 揭示高中物理“配速法”...)
  for (const [src, weight, isTitle] of [[title, 1.35, true], [summary, 1.05, false]]) {
    for (const m of src.matchAll(/[“「『"']([\u4e00-\u9fffA-Za-z0-9 -]{2,16})[”」』"']/g)) {
      const candidate = m[1].trim();
      // For quoted concepts in summary (not title), require 3+ CJK chars or concept suffix so 2-char metaphors don't leak
      if (isTitle || candidate.length >= 3 || /(?:法|圆|链|定理|公式|效应|原理)$/.test(candidate)) {
        register(candidate, weight, { titleHit: isTitle });
      }
    }
  }

  // 4. Structured STEM & humanities concept suffixes in title, summary, and headings
  if (locale === "zh") {
    for (const [src, weight, isTitle] of [[title, 1.35, true], [summary, 0.98, false], [headings, 0.90, false]]) {
      for (const clause of src.split(ZH_CLAUSE_SPLIT_RE)) {
        for (const m of clause.matchAll(ZH_CONCEPT_SUFFIX_RE)) {
          const phrase = m[1];
          register(phrase, weight, { titleHit: isTitle });
          for (const prefix of GENERIC_CONCEPT_PREFIXES) {
            if (phrase.startsWith(prefix) && phrase.length - prefix.length >= 2) {
              register(phrase.slice(prefix.length), weight * 0.97, { titleHit: isTitle });
            }
          }
        }
      }
    }
    for (const m of `${title}\n${summary}`.matchAll(/([A-Z][A-Za-z-]{2,22}\s*(?:反应|缩合|不等式|定理|公式|分布|循环|效应|法则))/g)) {
      register(m[1], 1.25, { titleHit: title.includes(m[1]) });
    }
  } else {
    for (const [src, weight, isTitle] of [[title, 1.3, true], [summary, 0.95, false]]) {
      for (const m of src.matchAll(LATIN_CONCEPT_RE)) {
        register(m[1], weight, { titleHit: isTitle });
      }
    }
  }

  // 5. Specific frontmatter tags that ALSO appear prominently in title, summary, or headings
  for (const tag of doc.tags || []) {
    const t = String(tag).trim();
    if (!isValidGlossaryTerm(t, locale)) continue;
    const inTitle = title.toLowerCase().includes(t.toLowerCase());
    const inSummary = summary.toLowerCase().includes(t.toLowerCase());
    const inHeadings = headings.toLowerCase().includes(t.toLowerCase());
    if (inTitle) register(t, 1.25, { titleHit: true });
    else if (inSummary && inHeadings) register(t, 0.92, { titleHit: false });
  }

  // Boost by actual body reinforcement so passing mentions don't win canonical ownership
  for (const [term, info] of candidates) {
    const count = countTermMentions(body, term, locale);
    info.score += Math.min(0.32, Math.log1p(count) * 0.11);
    if (SEQUEL_TITLE_RE.test(title)) info.score *= 0.82;
  }

  return candidates;
}

function escapeRegExp(value) {
  return String(value).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function compileTermCounter(term, locale) {
  if (locale === "zh" && /[\p{Script=Han}]/u.test(term)) {
    return (text) => {
      if (!text) return 0;
      let count = 0;
      let idx = 0;
      while ((idx = text.indexOf(term, idx)) !== -1) {
        count += 1;
        idx += term.length;
      }
      return count;
    };
  }
  const re = new RegExp(`(?<![A-Za-z0-9_])${escapeRegExp(term)}(?![A-Za-z0-9_])`, "gi");
  return (text) => (text ? (text.match(re) || []).length : 0);
}

function countTermMentions(text, term, locale) {
  return compileTermCounter(term, locale)(text);
}

function areSubjectsCompatible(srcDoc, targetDoc, term) {
  if (srcDoc.subject === targetDoc.subject) return true;
  const isShortCjk = /[\p{Script=Han}]/u.test(term) && term.length <= 2;
  if (isShortCjk) {
    // 2-char STEM terms (e.g. 极限, 复数, 导数, 向量) only cross-link between math & physics
    return MATH_PHYS_SUBJECTS.has(srcDoc.subject) && MATH_PHYS_SUBJECTS.has(targetDoc.subject);
  }
  // All STEM subjects can cross-reference 3+ char STEM concepts (e.g. 青蒿素, 普鲁士蓝, 洛伦兹力, 马尔科夫链)
  if (STEM_SUBJECTS.has(srcDoc.subject) && STEM_SUBJECTS.has(targetDoc.subject)) return true;
  if (srcDoc.subject === "technology" || targetDoc.subject === "technology") return term.length >= 3;
  // Cross-linking between humanities (chinese <-> english) or humanities -> STEM requires 3+ chars
  // AND either an explicit internal link or a highly specific named concept (4+ chars or proper concept)
  const srcTags = new Set((srcDoc.tags || []).map((t) => t.toLowerCase()));
  const sharedTag = (targetDoc.tags || []).some((t) => srcTags.has(t.toLowerCase()) && !ZH_TERM_STOPWORDS.has(t));
  return term.length >= 3 && (sharedTag || term.length >= 4 || (srcDoc.internalLinks || []).includes(targetDoc.slug));
}

function buildLocaleKeywordIndex(localeDocs, locale) {
  const docs = [...localeDocs].sort((a, b) => a.date.localeCompare(b.date) || a.slug.localeCompare(b.slug));
  const roles = docs.map((d) => ({
    isPractice: PRACTICE_TITLE_RE.test(d.title) || d.role === "practice",
    isSequel: SEQUEL_TITLE_RE.test(d.title),
  }));

  // 1. Collect candidate terms strictly from theory posts
  const termOwners = new Map();
  for (let i = 0; i < docs.length; i += 1) {
    if (roles[i].isPractice) continue;
    const extracted = extractTheoryConcepts(docs[i]);
    for (const [term, info] of extracted) {
      if (info.score < 0.92 && !info.explicit) continue;
      if (!termOwners.has(term)) termOwners.set(term, []);
      termOwners.get(term).push({ idx: i, ...info });
    }
  }

  // 2. Pick single best canonical theory post per term (tie-broken by earlier foundational date)
  const canonicalTerms = new Map();
  for (const [term, owners] of termOwners) {
    owners.sort((a, b) => {
      if (Math.abs(b.score - a.score) > 0.08) return b.score - a.score;
      return docs[a.idx].date.localeCompare(docs[b.idx].date);
    });
    const best = owners[0];
    canonicalTerms.set(term, {
      targetIdx: best.idx,
      targetSlug: docs[best.idx].slug,
      targetTitle: docs[best.idx].title,
      targetDate: docs[best.idx].date,
      targetRole: "theory",
      subject: docs[best.idx].subject,
      authorityScore: Number(Math.min(0.99, best.score / 1.8).toFixed(4)),
      explicit: best.explicit,
      titleHit: best.titleHit,
    });
  }

  // 3. Match mentions across linkable body text with prerequisite & subject-compatibility guards
  const maxDocFrequency = Math.max(12, Math.floor(docs.length * 0.22));
  const bySource = new Map();
  const mentionCounts = new Map();

  for (const [term, info] of canonicalTerms) {
    const targetDoc = docs[info.targetIdx];
    const countIn = compileTermCounter(term, locale);
    const matchingSources = [];
    let rawMentionDocs = 0;

    for (let sIdx = 0; sIdx < docs.length; sIdx += 1) {
      const srcDoc = docs[sIdx];
      const count = countIn(srcDoc.linkableText);
      if (count <= 0) continue;
      rawMentionDocs += 1;
      if (sIdx === info.targetIdx) continue;
      if (targetDoc.translationKey && srcDoc.translationKey === targetDoc.translationKey) continue;
      if (!areSubjectsCompatible(srcDoc, targetDoc, term)) continue;

      const srcIsPractice = roles[sIdx].isPractice;
      // Prerequisite direction:
      // - Practice sheets always link back to foundational theory posts.
      // - Theory posts link to earlier theory posts, OR to dedicated monographs whose title defines `term`
      //   when the source post's title does not.
      const srcTitleHasTerm = srcDoc.title.toLowerCase().includes(term.toLowerCase());
      const dedicatedMonograph = info.titleHit && !srcTitleHasTerm;
      if (!srcIsPractice && targetDoc.date > srcDoc.date && !dedicatedMonograph) continue;
      if (!srcIsPractice && targetDoc.date === srcDoc.date && !dedicatedMonograph && sIdx < info.targetIdx) continue;

      const score = Math.min(
        0.98,
        info.authorityScore * (srcIsPractice ? 1.08 : 0.96) + Math.min(0.08, Math.log1p(count) * 0.03),
      );
      matchingSources.push({ sIdx, score: Number(score.toFixed(4)) });
    }

    if (!info.explicit && (rawMentionDocs < 2 || rawMentionDocs > maxDocFrequency)) continue;
    for (const { sIdx, score } of matchingSources) {
      if (!bySource.has(sIdx)) bySource.set(sIdx, []);
      bySource.get(sIdx).push({
        term,
        targetSlug: info.targetSlug,
        targetTitle: info.targetTitle,
        subject: info.subject,
        score,
      });
    }
  }

  const linksByPost = {};
  for (const [sIdx, items] of bySource) {
    items.sort((a, b) => {
      const lenBonusA = a.term.length <= 6 ? a.term.length * 0.015 : -0.01 * (a.term.length - 6);
      const lenBonusB = b.term.length <= 6 ? b.term.length * 0.015 : -0.01 * (b.term.length - 6);
      return (b.score + lenBonusB) - (a.score + lenBonusA);
    });
    const chosen = [];
    const usedTargets = new Map();
    const usedTerms = [];
    for (const item of items) {
      const maxPerTarget = item.score >= 0.75 ? 2 : 1;
      if ((usedTargets.get(item.targetSlug) || 0) >= maxPerTarget) continue;
      const lower = item.term.toLowerCase();
      if (usedTerms.some((prev) => lower.includes(prev) || prev.includes(lower))) continue;
      usedTargets.set(item.targetSlug, (usedTargets.get(item.targetSlug) || 0) + 1);
      usedTerms.push(lower);
      chosen.push(item);
      mentionCounts.set(item.term, (mentionCounts.get(item.term) || 0) + 1);
      if (chosen.length >= 8) break;
    }
    if (chosen.length) {
      chosen.sort((a, b) => b.term.length - a.term.length || b.score - a.score);
      linksByPost[docs[sIdx].slug] = chosen;
    }
  }

  const glossary = [...canonicalTerms.entries()]
    .filter(([term]) => (mentionCounts.get(term) || 0) > 0)
    .map(([term, info]) => ({
      term,
      targetSlug: info.targetSlug,
      targetTitle: info.targetTitle,
      targetDate: info.targetDate,
      targetRole: info.targetRole,
      subject: info.subject,
      authority: info.authorityScore,
      mentions: mentionCounts.get(term) || 0,
    }))
    .sort((a, b) => b.mentions - a.mentions || b.authority - a.authority || a.term.localeCompare(b.term));

  return { glossary, linksByPost };
}

export function buildContentIndexes(posts) {
  const docs = posts.map((post) => {
    const subject = post.sourceFile.split("/")[0];
    return {
      slug: post.slug,
      locale: post.locale,
      sourceFile: post.sourceFile,
      translationKey: post.translationKey || post.slug,
      title: String(post.title || ""),
      date: String(post.date || "").slice(0, 10),
      subject,
      subjectLabel: subjectLabel(subject, post.locale),
      categories: Array.isArray(post.categories) ? post.categories : [],
      tags: Array.isArray(post.tags) ? post.tags : [],
      terms: Array.isArray(post.terms) ? post.terms : [],
      role: post.role || "",
      summary: String(post.summary || ""),
      headingsText: post.headingsText || (Array.isArray(post.headings) ? post.headings.map((h) => h.text).join(" ") : ""),
      searchText: String(post.searchText || ""),
      linkableText: post.linkableText ?? linkableTextFromMarkdown(post.rawBody || ""),
      internalLinks: post.internalLinks ?? extractInternalPostLinks(post.rawBody || ""),
    };
  });

  const byLocale = new Map();
  for (const doc of docs) {
    if (!byLocale.has(doc.locale)) byLocale.set(doc.locale, []);
    byLocale.get(doc.locale).push(doc);
  }

  const generatedAt = new Date().toISOString();
  const graphLocales = {};
  const keywordLocales = {};

  for (const [locale, localeDocs] of byLocale) {
    graphLocales[locale] = buildLocaleKnowledgeGraph(localeDocs);
    keywordLocales[locale] = buildLocaleKeywordIndex(localeDocs, locale);
  }

  return {
    knowledgeGraph: {
      version: KNOWLEDGE_GRAPH_SCHEMA_VERSION,
      model: "Hybrid Link + Tag-IDF + TF-IDF + MDS",
      method: "hybrid-link-tag-tfidf",
      generatedAt,
      locales: graphLocales,
    },
    keywordIndex: {
      version: 1,
      model: "Deterministic Concept & Prerequisite Linker",
      method: "deterministic-prerequisite-keywords",
      generatedAt,
      locales: keywordLocales,
    },
  };
}
