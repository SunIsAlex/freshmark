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

export function buildLocaleMapPayload({ graph, locale, posts, localeHref, displaySubjects }) {
  const localeGraph = graph?.locales?.[locale];
  if (!localeGraph || !Array.isArray(localeGraph.nodes) || !localeGraph.nodes.length) {
    return null;
  }
  const postBySlug = new Map(posts.map((post) => [post.slug, post]));
  const includedSlugs = new Set();
  const nodes = [];
  for (const node of localeGraph.nodes) {
    if (!node || typeof node.slug !== "string") continue;
    const post = postBySlug.get(node.slug);
    if (!post) continue;
    includedSlugs.add(node.slug);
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
  const clusters = Array.isArray(localeGraph.clusters)
    ? localeGraph.clusters
        .filter((item) => item && Number.isInteger(item.id))
        .map((item) => ({
          id: item.id,
          label: String(item.label || ""),
          x: Number(Math.max(0, Math.min(1, Number(item.x ?? 0.5))).toFixed(4)),
          y: Number(Math.max(0, Math.min(1, Number(item.y ?? 0.5))).toFixed(4)),
          count: Number(item.count || 0),
        }))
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
