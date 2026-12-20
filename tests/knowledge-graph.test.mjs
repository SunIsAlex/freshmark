import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import path from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";
import { buildLocaleMapPayload, loadKnowledgeGraph, relatedPostsFor } from "../lib/knowledge-graph.mjs";

const root = fileURLToPath(new URL("../", import.meta.url));

test("loadKnowledgeGraph returns null when file is missing", async () => {
  const missing = await loadKnowledgeGraph(path.join(root, "data", "does-not-exist.json"));
  assert.equal(missing, null);
});

test("relatedPostsFor filters self, missing posts, and same translationKey", () => {
  const graph = {
    version: 1,
    locales: {
      zh: {
        related: {
          a: [
            { slug: "a", score: 1 },
            { slug: "missing", score: 0.9 },
            { slug: "b", score: 0.82, sharedTerms: ["微积分"] },
            { slug: "c", score: 0.74 },
          ],
        },
      },
    },
  };
  const postA = { locale: "zh", slug: "a", translationKey: "key-a" };
  const postB = { locale: "zh", slug: "b", translationKey: "key-b", title: "B" };
  const postC = { locale: "zh", slug: "c", translationKey: "key-a", title: "C" };
  const related = relatedPostsFor(graph, postA, new Map([["a", postA], ["b", postB], ["c", postC]]), 4);
  assert.equal(related.length, 1);
  assert.equal(related[0].post.slug, "b");
  assert.equal(related[0].score, 0.82);
  assert.deepEqual(related[0].sharedTerms, ["微积分"]);
});

test("buildLocaleMapPayload emits bounded coordinates and valid edges", () => {
  const graph = {
    version: 1,
    model: "test-model",
    method: "test",
    generatedAt: "2026-12-06T00:00:00Z",
    locales: {
      zh: {
        nodes: [
          { slug: "math/a", x: 0.2, y: 0.8, cluster: 0, clusterLabel: "数学" },
          { slug: "math/b", x: 1.4, y: -0.2, cluster: 0, clusterLabel: "数学" },
          { slug: "ghost/x", x: 0.5, y: 0.5, cluster: 1, clusterLabel: "缺失" },
        ],
        edges: [
          { source: "math/a", target: "math/b", weight: 0.75 },
          { source: "math/a", target: "ghost/x", weight: 0.9 },
        ],
        clusters: [{ id: 0, label: "数学", x: 0.5, y: 0.5, count: 2 }],
        related: {
          "math/a": [{ slug: "math/b", score: 0.75 }],
          "math/b": [{ slug: "math/a", score: 0.75 }],
        },
      },
    },
  };
  const posts = [
    { slug: "math/a", sourceFile: "math/a/index.md", locale: "zh", title: "A", summary: "SA", date: "2026-01-01", readingTime: 3, tags: ["代数"], categories: ["数学"] },
    { slug: "math/b", sourceFile: "math/b/index.md", locale: "zh", title: "B", summary: "SB", date: "2026-01-02", readingTime: 4, tags: ["代数"], categories: ["数学"] },
  ];
  const payload = buildLocaleMapPayload({
    graph,
    locale: "zh",
    posts,
    localeHref: (_, p) => p,
    displaySubjects: (p) => p.categories,
  });
  assert.equal(payload.nodes.length, 2);
  assert.equal(payload.edges.length, 1);
  assert.equal(payload.nodes[1].x, 1);
  assert.equal(payload.nodes[1].y, 0);
  assert.ok(payload.nodes.every((node) => Number.isFinite(node.z) && node.z >= 0 && node.z <= 1));
  assert.ok(payload.clusters.every((cluster) => Number.isFinite(cluster.z) && cluster.z >= 0 && cluster.z <= 1));
  assert.equal(payload.nodes[0].related[0].slug, "math/b");
});

test("static build outputs localized knowledge map pages, json, and related notes", async () => {
  const [zhMapHtml, enMapHtml, zhMapJsonRaw, enMapJsonRaw, sitemap] = await Promise.all([
    readFile(path.join(root, "public", "map", "index.html"), "utf8"),
    readFile(path.join(root, "public", "en", "map", "index.html"), "utf8"),
    readFile(path.join(root, "public", "knowledge-map.json"), "utf8"),
    readFile(path.join(root, "public", "en", "knowledge-map.json"), "utf8"),
    readFile(path.join(root, "public", "sitemap.xml"), "utf8"),
  ]);
  assert.match(zhMapHtml, /data-knowledge-map/);
  assert.match(enMapHtml, /data-knowledge-map/);
  assert.match(zhMapHtml, /data-map-orbit/);
  assert.match(zhMapHtml, /data-map-peek/);
  assert.match(sitemap, /\/map\//);
  assert.match(sitemap, /\/en\/map\//);

  const zhMap = JSON.parse(zhMapJsonRaw);
  const enMap = JSON.parse(enMapJsonRaw);
  assert.ok(zhMap.nodes.length > 0, "zh knowledge map should contain nodes");
  assert.ok(enMap.nodes.length > 0, "en knowledge map should contain nodes");
  assert.ok(zhMap.edges.length > 0, "zh knowledge map should contain semantic edges");

  const samplePost = zhMap.nodes.find((node) => Array.isArray(node.related) && node.related.length > 0);
  assert.ok(samplePost, "zh knowledge map should have at least one node with related posts");
  const postHtml = await readFile(path.join(root, "public", "posts", samplePost.slug, "index.html"), "utf8");
  assert.match(postHtml, /class="related-notes"/);
  assert.match(postHtml, /\/map\/\?focus=/);
});
