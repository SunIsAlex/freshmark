import assert from "node:assert/strict";
import { readdir, readFile } from "node:fs/promises";
import path from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";
import { renderMarkdown, summaryFromBody } from "../lib/markdown.mjs";
import { applyKeywordLinks } from "../lib/keyword-links.mjs";

const root = fileURLToPath(new URL("../", import.meta.url));

test("renderMarkdown emits progressive mermaid figure containers and protects source", async () => {
  const md = [
    "Intro paragraph.",
    "",
    "```mermaid",
    "flowchart TD",
    '    A["Start $x$"] --> B["End"]',
    "```",
  ].join("\n");
  const { html } = await renderMarkdown(md);
  assert.match(html, /<figure class="mermaid-diagram" data-mermaid data-mermaid-source="flowchart TD/);
  assert.match(html, /<pre class="mermaid-fallback"><code>flowchart TD/);
  // Math delimiters inside mermaid fences must not be rewritten into KaTeX spans
  assert.doesNotMatch(html, /class="math-expression"/);
});

test("summaryFromBody omits mermaid code fences", () => {
  const md = [
    "```mermaid",
    "flowchart TD",
    "    A --> B",
    "```",
    "",
    "Actual summary sentence.",
  ].join("\n");
  const summary = summaryFromBody(md);
  assert.equal(summary, "Actual summary sentence.");
});

test("applyKeywordLinks never modifies text inside mermaid diagrams", () => {
  const keywordIndex = {
    version: 1,
    locales: {
      zh: {
        linksByPost: {
          "tech/src": [
            { term: "配速法", targetSlug: "physics/target", targetTitle: "配速法专题", subject: "physics", score: 0.95 },
          ],
        },
      },
    },
  };
  const post = { locale: "zh", slug: "tech/src", translationKey: "src" };
  const target = { locale: "zh", slug: "physics/target", translationKey: "tgt", title: "配速法专题", sourceFile: "physics/target/index.md" };
  const map = new Map([[post.slug, post], [target.slug, target]]);
  const html = '<figure class="mermaid-diagram" data-mermaid data-mermaid-source="flowchart TD\nA[配速法]"><pre class="mermaid-fallback"><code>flowchart TD\nA[配速法]</code></pre></figure><p>正文中的配速法应正常加链。</p>';
  const out = applyKeywordLinks(html, { keywordIndex, post, localePostMap: map, localeHref: (_, p) => p, titlePrefix: "站内专题：" });
  assert.match(out, /<code>flowchart TD\nA\[配速法\]<\/code>/);
  assert.match(out, /正文中的<a class="keyword-link"[^>]*>配速法<\/a>应正常加链/);
});

test("static build emits mermaid diagrams and lazy mermaid chunk", async () => {
  const html = await readFile(path.join(root, "public", "posts", "chinese", "dialectical-essay-methodology", "index.html"), "utf8");
  assert.match(html, /data-mermaid/);
  assert.match(html, /data-mermaid-source="flowchart TD/);
  const chunks = await readdir(path.join(root, "public", "assets", "chunks"));
  assert.ok(chunks.some((file) => /^mermaid-[A-Z0-9]+\.js$/i.test(file)), "Expected lazy mermaid chunk in public/assets/chunks");
});

test("content diff hashes canonical data-mermaid-source instead of volatile rendered SVG text", async () => {
  const app = await readFile(path.join(root, "theme", "app.js"), "utf8");
  assert.match(app, /if \(element\.matches\("\[data-mermaid\]"\)\)/);
  assert.match(app, /element\.dataset\.mermaidSource/);
  assert.match(app, /formula\.dataset\.mermaidSource/);
  assert.match(app, /MERMAID:\$/);
  assert.match(app, /stored\?\.version === 4/);
  assert.match(app, /version: 4, units: snapshot/);
});
