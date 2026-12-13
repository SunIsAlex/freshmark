import assert from "node:assert/strict";
import path from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";
import { applyKeywordLinks, loadKeywordIndex } from "../lib/keyword-links.mjs";
import { linkableTextFromMarkdown } from "../scripts/export-ml-corpus.mjs";

const root = fileURLToPath(new URL("../", import.meta.url));

test("loadKeywordIndex returns null when file does not exist", async () => {
  const missing = await loadKeywordIndex(path.join(root, "data", "missing-keyword-index.json"));
  assert.equal(missing, null);
});

test("applyKeywordLinks links first plain-text mention once and protects math, code, headings, links, and underlines", () => {
  const keywordIndex = {
    version: 1,
    locales: {
      zh: {
        linksByPost: {
          "physics/source": [
            { term: "配速法", targetSlug: "physics/velocity-matching", targetTitle: "高三物理配速法专题", subject: "physics", score: 0.91 },
            { term: "蒙日圆", targetSlug: "math/monge-circle", targetTitle: "每日艺题:蒙日圆", subject: "math", score: 0.85 },
          ],
        },
      },
    },
  };
  const post = { locale: "zh", slug: "physics/source", translationKey: "src" };
  const target1 = { locale: "zh", slug: "physics/velocity-matching", translationKey: "t1", title: "高三物理配速法专题", sourceFile: "physics/velocity-matching/index.md" };
  const target2 = { locale: "zh", slug: "math/monge-circle", translationKey: "t2", title: "每日艺题:蒙日圆", sourceFile: "math/monge-circle/index.md" };
  const map = new Map([[post.slug, post], [target1.slug, target1], [target2.slug, target2]]);

  const input = [
    "<h2>配速法标题不该替换</h2>",
    "<p>先看<code>配速法</code>和<a href=\"/other/\">配速法</a>还有<u>配速法</u>。</p>",
    "<p><span class=\"math-expression math-inline\" data-math-source=\"v\">v</span>&#32;在正交复合场里用配速法非常巧妙，第二次说配速法不再重复加链。</p>",
    "<p>几何里也可以顺带想到蒙日圆。</p>",
  ].join("");

  const output = applyKeywordLinks(input, {
    keywordIndex,
    post,
    localePostMap: map,
    localeHref: (_, p) => p,
    titlePrefix: "站内专题：",
  });

  // Protected elements stay untouched
  assert.match(output, /<h2>配速法标题不该替换<\/h2>/);
  assert.match(output, /<code>配速法<\/code>/);
  assert.match(output, /<a href="\/other\/">配速法<\/a>/);
  assert.match(output, /<u>配速法<\/u>/);
  // Preserves &#32; entity after inline math
  assert.match(output, /<\/span>&#32;在正交复合场里/);
  // Links first valid mention once, leaves second mention plain
  assert.equal((output.match(/class="keyword-link"/g) || []).length, 2);
  assert.match(output, /<a class="keyword-link" href="\/posts\/physics\/velocity-matching\/" title="站内专题：高三物理配速法专题" data-keyword-link="" data-keyword-term="配速法" data-keyword-subject="physics">配速法<\/a>非常巧妙，第二次说配速法不再重复加链/);
  assert.match(output, /<a class="keyword-link" href="\/posts\/math\/monge-circle\/"[^>]*>蒙日圆<\/a>/);
});

test("applyKeywordLinks respects English word boundaries and preserves original casing", () => {
  const keywordIndex = {
    version: 1,
    locales: {
      en: {
        linksByPost: {
          "math/source": [
            { term: "Monge Circle", targetSlug: "math/monge", targetTitle: "The Monge Circle", subject: "math", score: 0.88 },
          ],
        },
      },
    },
  };
  const post = { locale: "en", slug: "math/source", translationKey: "s" };
  const target = { locale: "en", slug: "math/monge", translationKey: "t", title: "The Monge Circle", sourceFile: "math/monge/index.en.md" };
  const map = new Map([[post.slug, post], [target.slug, target]]);

  const output = applyKeywordLinks("<p>Consider the monge circle property here.</p>", {
    keywordIndex,
    post,
    localePostMap: map,
    localeHref: (_, p) => `/en${p}`,
    titlePrefix: "Related note: ",
  });

  assert.match(output, /<a class="keyword-link" href="\/en\/posts\/math\/monge\/" title="Related note: The Monge Circle"[^>]*>monge circle<\/a>/);
});

test("linkableTextFromMarkdown strips links, headings, code, and math while keeping prose keywords", () => {
  const md = [
    "> 前置阅读：[[高中电磁学] 粒子在正交复合场中的运动](https://freshmark.sunisalex.org/posts/physics/particle-in-crossed-fields/)",
    "",
    "## 一、配速法与正交复合场（摆线模型）",
    "",
    "聚焦**配速法**和复合场，$v = E/B$，代码 `配速法` 不算正文。",
  ].join("\n");
  const text = linkableTextFromMarkdown(md);
  assert.doesNotMatch(text, /粒子在正交复合场中/);
  assert.doesNotMatch(text, /摆线模型/);
  assert.match(text, /配速法/);
  assert.match(text, /复合场/);
});

test("applyKeywordLinks allows two distinct high-confidence terms pointing to the same theory post", () => {
  const keywordIndex = {
    version: 1,
    locales: {
      zh: {
        linksByPost: {
          "physics/practice": [
            { term: "复合场", targetSlug: "physics/theory", targetTitle: "正交复合场", subject: "physics", score: 0.96 },
            { term: "配速法", targetSlug: "physics/theory", targetTitle: "正交复合场", subject: "physics", score: 0.95 },
          ],
        },
      },
    },
  };
  const post = { locale: "zh", slug: "physics/practice", translationKey: "p" };
  const target = { locale: "zh", slug: "physics/theory", translationKey: "t", title: "正交复合场", sourceFile: "physics/theory/index.md" };
  const map = new Map([[post.slug, post], [target.slug, target]]);
  const output = applyKeywordLinks("<p>本题利用配速法分解正交复合场中的速度。</p>", {
    keywordIndex,
    post,
    localePostMap: map,
    localeHref: (_, p) => p,
    titlePrefix: "站内专题：",
  });
  assert.match(output, /data-keyword-term="配速法"[^>]*>配速法<\/a>/);
  assert.match(output, /data-keyword-term="复合场"[^>]*>复合场<\/a>/);
});

test("static build links 配速法 from the 8-problem practice sheet to the theory article (not reversed)", async () => {
  const { readFile } = await import("node:fs/promises");
  const practiceHtml = await readFile(path.join(root, "public", "posts", "physics", "velocity-matching-and-compound-fields", "index.html"), "utf8");
  const theoryHtml = await readFile(path.join(root, "public", "posts", "physics", "particle-in-crossed-fields", "index.html"), "utf8");
  assert.match(practiceHtml, /class="keyword-link"[^>]*data-keyword-term="配速法"[^>]*>配速法<\/a>|data-keyword-term="配速法"[^>]*>配速法<\/a>/);
  assert.match(practiceHtml, /\/posts\/physics\/particle-in-crossed-fields\//);
  assert.doesNotMatch(theoryHtml, /data-keyword-term="配速法"/);
});
