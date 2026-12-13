import { promises as fs } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { exportCorpus } from "./export-ml-corpus.mjs";
import { KNOWLEDGE_GRAPH_SCHEMA_VERSION } from "../lib/knowledge-graph.mjs";

const root = fileURLToPath(new URL("../", import.meta.url));
const defaultOutputPath = path.join(root, "data", "knowledge-graph.json");

const EN_STOPWORDS = new Set([
  "a", "an", "and", "are", "as", "at", "be", "been", "being", "but", "by", "can", "could",
  "did", "do", "does", "for", "from", "had", "has", "have", "he", "her", "here", "his", "how",
  "if", "in", "into", "is", "it", "its", "may", "more", "most", "no", "not", "of", "on", "one",
  "only", "or", "other", "our", "out", "over", "same", "she", "should", "so", "some", "such",
  "than", "that", "the", "their", "them", "then", "there", "these", "they", "this", "those",
  "to", "too", "under", "up", "use", "used", "using", "very", "was", "we", "were", "what",
  "when", "where", "which", "while", "who", "why", "will", "with", "would", "you", "your",
]);

const ZH_STOPCHARS = new Set([
  ..."的了是在我有和就不人也都一个上也很到说要去你会着没有看好好这那为之与及于把被让给从对向而但并或则因所以如果虽然因为通过可以能够进行使用其中以及关于一个两个这个那个我们你们他们它们",
]);

function tokenize(text, weight = 1, counts = new Map()) {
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
    if (run.length <= 4) {
      counts.set(run, (counts.get(run) || 0) + weight * 0.6);
    }
  }
  return counts;
}

function buildTfIdfVectors(docs) {
  const docTermCounts = docs.map((doc) => {
    const counts = new Map();
    tokenize(doc.title, 4.0, counts);
    tokenize(doc.categories.join(" "), 3.2, counts);
    tokenize(doc.tags.join(" "), 3.5, counts);
    tokenize(doc.summary, 2.2, counts);
    tokenize(doc.text.slice(0, 3500), 1.0, counts);
    return counts;
  });

  const df = new Map();
  for (const counts of docTermCounts) {
    for (const term of counts.keys()) {
      df.set(term, (df.get(term) || 0) + 1);
    }
  }

  const N = docs.length;
  return docTermCounts.map((counts) => {
    const vector = new Map();
    let normSq = 0;
    for (const [term, tf] of counts) {
      const freq = df.get(term) || 1;
      if (freq > N * 0.85 && N > 12) continue;
      const idf = Math.log((N + 1) / (freq + 1)) + 1;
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

function sparseDot(a, b) {
  const [small, large] = a.size <= b.size ? [a, b] : [b, a];
  let sum = 0;
  for (const [term, weight] of small) {
    const other = large.get(term);
    if (other) sum += weight * other;
  }
  return sum;
}

function topSharedTerms(a, b, limit = 3) {
  const [small, large] = a.size <= b.size ? [a, b] : [b, a];
  const shared = [];
  for (const [term, weight] of small) {
    const other = large.get(term);
    if (other) shared.push([term, weight * other]);
  }
  shared.sort((x, y) => y[1] - x[1]);
  return shared.slice(0, limit).map(([term]) => term);
}

// Classical MDS via power iteration on double-centered distance matrix
function projectSimilarityTo2D(similarityMatrix, subjects) {
  const n = similarityMatrix.length;
  if (n === 0) return [];
  if (n === 1) return [[0.5, 0.5]];

  // Build squared distance matrix with a gentle subject affinity blend so layouts stay readable
  const D2 = Array.from({ length: n }, () => new Float64Array(n));
  for (let i = 0; i < n; i += 1) {
    for (let j = i + 1; j < n; j += 1) {
      const sameSubjectBoost = subjects[i] === subjects[j] ? 0.12 : 0;
      const sim = Math.min(0.99, Math.max(0, similarityMatrix[i][j] + sameSubjectBoost));
      const dist = Math.sqrt(Math.max(0.02, 1 - sim));
      D2[i][j] = dist * dist;
      D2[j][i] = dist * dist;
    }
  }

  const rowMean = new Float64Array(n);
  let totalMean = 0;
  for (let i = 0; i < n; i += 1) {
    let sum = 0;
    for (let j = 0; j < n; j += 1) sum += D2[i][j];
    rowMean[i] = sum / n;
    totalMean += rowMean[i];
  }
  totalMean /= n;

  const B = Array.from({ length: n }, (_, i) => {
    const row = new Float64Array(n);
    for (let j = 0; j < n; j += 1) {
      row[j] = -0.5 * (D2[i][j] - rowMean[i] - rowMean[j] + totalMean);
    }
    return row;
  });

  const multiply = (vec) => {
    const out = new Float64Array(n);
    for (let i = 0; i < n; i += 1) {
      let s = 0;
      const row = B[i];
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

  // Normalize to [0.08, 0.92]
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

  // Gentle repulsion relaxation so neighboring nodes never overlap tightly
  const minDistance = Math.min(0.065, 0.45 / Math.sqrt(n));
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

  pts = normalizeCoords(pts);
  return pts;
}

function buildLocaleGraph(docs) {
  const vectors = buildTfIdfVectors(docs);
  const n = docs.length;
  const sim = Array.from({ length: n }, () => new Float64Array(n));
  for (let i = 0; i < n; i += 1) {
    sim[i][i] = 1;
    for (let j = i + 1; j < n; j += 1) {
      const score = sparseDot(vectors[i], vectors[j]);
      sim[i][j] = score;
      sim[j][i] = score;
    }
  }

  const coords = projectSimilarityTo2D(sim, docs.map((d) => d.subject));

  // Group clusters by primary subject for clean baseline labels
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
      const baseScore = sim[i][j];
      const sameSubjectBonus = docs[j].subject === doc.subject ? 0.04 : 0;
      const combined = Math.min(0.99, baseScore + sameSubjectBonus);
      if (combined <= 0.03) continue;
      candidates.push({
        index: j,
        slug: docs[j].slug,
        score: combined,
        rawScore: baseScore,
      });
    }
    candidates.sort((a, b) => b.score - a.score);
    const topRelated = candidates.slice(0, 4).map((item) => ({
      slug: item.slug,
      score: Number(item.score.toFixed(4)),
      sharedTerms: topSharedTerms(vectors[i], vectors[item.index], 3),
    }));
    related[doc.slug] = topRelated;

    // Keep top 2-3 strongest edges per node for a clean, uncluttered constellation graph
    for (const item of candidates.slice(0, 3)) {
      if (item.rawScore < 0.08 && item !== candidates[0]) continue;
      const [a, b] = doc.slug < item.slug ? [doc.slug, item.slug] : [item.slug, doc.slug];
      const edgeKey = `${a}::${b}`;
      const existing = edgeMap.get(edgeKey);
      if (!existing || item.score > existing.weight) {
        edgeMap.set(edgeKey, { source: a, target: b, weight: Number(item.score.toFixed(4)) });
      }
    }

    const clusterId = subjectIds.get(doc.subject) ?? 0;
    nodes.push({
      slug: doc.slug,
      x: Number(coords[i][0].toFixed(4)),
      y: Number(coords[i][1].toFixed(4)),
      cluster: clusterId,
      clusterLabel: doc.subjectLabel,
    });
  }

  const edges = [...edgeMap.values()].sort((a, b) => b.weight - a.weight);
  return { nodes, edges, clusters, related };
}

export async function buildBaselineKnowledgeGraph() {
  const corpus = await exportCorpus();
  const byLocale = new Map();
  for (const doc of corpus.documents) {
    if (!byLocale.has(doc.locale)) byLocale.set(doc.locale, []);
    byLocale.get(doc.locale).push(doc);
  }
  const localeGraphs = {};
  for (const [locale, docs] of byLocale) {
    localeGraphs[locale] = buildLocaleGraph(docs);
  }
  return {
    version: KNOWLEDGE_GRAPH_SCHEMA_VERSION,
    model: "TF-IDF + Classical MDS (local baseline)",
    method: "tfidf-mds",
    generatedAt: new Date().toISOString(),
    locales: localeGraphs,
  };
}

const isMain = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isMain) {
  const args = process.argv.slice(2);
  const outFlag = args.indexOf("--out");
  const outputPath = outFlag >= 0 && args[outFlag + 1]
    ? path.resolve(root, args[outFlag + 1])
    : defaultOutputPath;
  const graph = await buildBaselineKnowledgeGraph();
  await fs.mkdir(path.dirname(outputPath), { recursive: true });
  await fs.writeFile(outputPath, `${JSON.stringify(graph, null, 2)}\n`, "utf8");
  const summary = Object.entries(graph.locales)
    .map(([locale, data]) => `${locale}: ${data.nodes.length} nodes / ${data.edges.length} edges`)
    .join(", ");
  console.log(`Built baseline knowledge graph → ${path.relative(root, outputPath)} (${summary})`);
}
