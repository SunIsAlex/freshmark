import { promises as fs } from "node:fs";

export const KNOWLEDGE_GRAPH_SCHEMA_VERSION = 1;

export function postGraphId(locale, slug) {
  return `${locale}:${slug}`;
}

export async function loadKnowledgeGraph(filePath) {
  let raw;
  try {
    raw = await fs.readFile(filePath, "utf8");
  } catch (error) {
    if (error?.code === "ENOENT") return null;
    throw error;
  }
  const parsed = JSON.parse(raw);
  if (!parsed || typeof parsed !== "object" || !parsed.locales || typeof parsed.locales !== "object") {
    throw new Error(`Invalid knowledge graph format in ${filePath}`);
  }
  return parsed;
}

function confidenceThresholds(graph) {
  if (graph?.method === "bge-m3-rerank-umap") {
    return { minRelated: 0.42, minEdge: 0.45 };
  }
  if (graph?.method === "bge-m3-umap") {
    return { minRelated: 0.60, minEdge: 0.65 };
  }
  return { minRelated: 0, minEdge: 0 };
}

export function relatedPostsFor(graph, post, localePostMap, limit = 4) {
  const localeGraph = graph?.locales?.[post.locale];
  const entries = localeGraph?.related?.[post.slug];
  if (!Array.isArray(entries) || !entries.length) return [];
  const { minRelated } = confidenceThresholds(graph);
  const results = [];
  const seen = new Set([post.slug]);
  for (const item of entries) {
    if (!item || typeof item.slug !== "string" || seen.has(item.slug)) continue;
    const target = localePostMap.get(item.slug);
    if (!target) continue;
    if (target.translationKey && post.translationKey && target.translationKey === post.translationKey) continue;
    const score = Number.isFinite(Number(item.score)) ? Math.max(0, Math.min(1, Number(item.score))) : 0;
    if (score < minRelated) continue;
    seen.add(item.slug);
    results.push({
      post: target,
      score,
      sharedTerms: Array.isArray(item.sharedTerms) ? item.sharedTerms.slice(0, 3) : [],
    });
    if (results.length >= limit) break;
  }
  return results;
}

function hashUnit(text = "") {
  let hash = 2166136261;
  for (let i = 0; i < text.length; i += 1) {
    hash ^= text.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return ((hash >>> 0) % 10000) / 10000;
}

function assignSemanticDepth(nodes, edges, rawNodeBySlug) {
  if (!nodes.length) return;
  const hasExplicitZ = nodes.every((node) => {
    const raw = rawNodeBySlug.get(node.slug);
    return raw && Number.isFinite(Number(raw.z));
  });
  if (hasExplicitZ) {
    for (const node of nodes) {
      const z = Math.max(0, Math.min(1, Number(rawNodeBySlug.get(node.slug).z)));
      node.z = Number(z.toFixed(4));
    }
    return;
  }

  const clusterIds = [...new Set(nodes.map((node) => node.cluster))].sort((a, b) => a - b);
  const clusterIndex = new Map(clusterIds.map((id, index) => [id, index]));
  const zMap = new Map();
  for (const node of nodes) {
    const cIdx = clusterIndex.get(node.cluster) || 0;
    const clusterBand = 0.16 + (((cIdx * 0.61803398875 + 0.17) % 1) * 0.68);
    const dx = node.x - 0.5;
    const dy = node.y - 0.5;
    const dome = (0.22 - (dx * dx + dy * dy)) * 0.55;
    const localJitter = (hashUnit(node.slug) - 0.5) * 0.28;
    const rawZ = Math.max(0.04, Math.min(0.96, clusterBand + dome + localJitter));
    zMap.set(node.slug, rawZ);
  }

  const adj = new Map();
  for (const edge of edges) {
    if (!adj.has(edge.source)) adj.set(edge.source, []);
    if (!adj.has(edge.target)) adj.set(edge.target, []);
    adj.get(edge.source).push([edge.target, edge.weight || 0.5]);
    adj.get(edge.target).push([edge.source, edge.weight || 0.5]);
  }

  // Smooth Z along semantic edges so closely related notes stay close in 3D depth.
  for (let step = 0; step < 10; step += 1) {
    const next = new Map();
    for (const node of nodes) {
      const neighbors = adj.get(node.slug);
      const cur = zMap.get(node.slug);
      if (!neighbors || !neighbors.length) {
        next.set(node.slug, cur);
        continue;
      }
      let weightedSum = 0;
      let totalWeight = 0;
      for (const [targetSlug, weight] of neighbors) {
        const tz = zMap.get(targetSlug);
        if (tz === undefined) continue;
        weightedSum += tz * weight;
        totalWeight += weight;
      }
      next.set(node.slug, totalWeight > 0 ? cur * 0.68 + (weightedSum / totalWeight) * 0.32 : cur);
    }
    for (const [slug, val] of next) zMap.set(slug, val);
  }

  let minZ = Infinity;
  let maxZ = -Infinity;
  for (const val of zMap.values()) {
    if (val < minZ) minZ = val;
    if (val > maxZ) maxZ = val;
  }
  const span = maxZ - minZ;
  for (const node of nodes) {
    const val = zMap.get(node.slug);
    const norm = nodes.length > 1 && span > 1e-6 ? 0.06 + ((val - minZ) / span) * 0.88 : 0.5;
    node.z = Number(norm.toFixed(4));
  }
}

export function buildLocaleMapPayload({ graph, locale, posts, localeHref, displaySubjects }) {
  const localeGraph = graph?.locales?.[locale];
  if (!localeGraph || !Array.isArray(localeGraph.nodes) || !localeGraph.nodes.length) {
    return null;
  }
  const postBySlug = new Map(posts.map((post) => [post.slug, post]));
  const rawNodeBySlug = new Map();
  const includedSlugs = new Set();
  const nodes = [];
  for (const node of localeGraph.nodes) {
    if (!node || typeof node.slug !== "string") continue;
    const post = postBySlug.get(node.slug);
    if (!post) continue;
    includedSlugs.add(node.slug);
    rawNodeBySlug.set(node.slug, node);
    const x = Number.isFinite(Number(node.x)) ? Math.max(0, Math.min(1, Number(node.x))) : 0.5;
    const y = Number.isFinite(Number(node.y)) ? Math.max(0, Math.min(1, Number(node.y))) : 0.5;
    nodes.push({
      slug: post.slug,
      title: post.title,
      summary: post.summary,
      date: post.date,
      readingTime: post.readingTime,
      subject: post.sourceFile.split("/")[0],
      subjects: displaySubjects(post),
      tags: post.tags,
      url: localeHref(locale, `/posts/${post.slug}/`),
      x: Number(x.toFixed(4)),
      y: Number(y.toFixed(4)),
      z: 0.5,
      cluster: Number.isInteger(node.cluster) ? node.cluster : 0,
      clusterLabel: typeof node.clusterLabel === "string" ? node.clusterLabel : "",
      related: relatedPostsFor(graph, post, postBySlug, 4).map(({ post: rel, score }) => ({
        slug: rel.slug,
        title: rel.title,
        subject: rel.sourceFile.split("/")[0],
        url: localeHref(locale, `/posts/${rel.slug}/`),
        score: Number(score.toFixed(3)),
      })),
    });
  }
  const { minEdge } = confidenceThresholds(graph);
  const edges = [];
  for (const edge of localeGraph.edges || []) {
    if (!edge || !includedSlugs.has(edge.source) || !includedSlugs.has(edge.target) || edge.source === edge.target) continue;
    const weight = Number.isFinite(Number(edge.weight)) ? Math.max(0, Math.min(1, Number(edge.weight))) : 0;
    if (weight < minEdge) continue;
    edges.push({
      source: edge.source,
      target: edge.target,
      weight: Number(weight.toFixed(3)),
    });
  }
  assignSemanticDepth(nodes, edges, rawNodeBySlug);
  const clusterDepthSum = new Map();
  const clusterDepthCount = new Map();
  for (const node of nodes) {
    clusterDepthSum.set(node.cluster, (clusterDepthSum.get(node.cluster) || 0) + node.z);
    clusterDepthCount.set(node.cluster, (clusterDepthCount.get(node.cluster) || 0) + 1);
  }
  const clusters = Array.isArray(localeGraph.clusters)
    ? localeGraph.clusters
        .filter((item) => item && Number.isInteger(item.id))
        .map((item) => {
          const explicitZ = Number.isFinite(Number(item.z)) ? Math.max(0, Math.min(1, Number(item.z))) : null;
          const memberCount = clusterDepthCount.get(item.id) || 0;
          const computedZ = explicitZ ?? (memberCount ? clusterDepthSum.get(item.id) / memberCount : 0.5);
          return {
            id: item.id,
            label: String(item.label || ""),
            x: Number(Math.max(0, Math.min(1, Number(item.x ?? 0.5))).toFixed(4)),
            y: Number(Math.max(0, Math.min(1, Number(item.y ?? 0.5))).toFixed(4)),
            z: Number(computedZ.toFixed(4)),
            count: Number(item.count || 0),
          };
        })
    : [];
  return {
    version: graph.version || KNOWLEDGE_GRAPH_SCHEMA_VERSION,
    model: graph.model || "unknown",
    method: graph.method || "unknown",
    generatedAt: graph.generatedAt || "",
    locale,
    nodes,
    edges,
    clusters,
  };
}
