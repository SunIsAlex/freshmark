import { promises as fs } from "node:fs";
import MarkdownIt from "markdown-it";
import { parseFragment, serialize } from "parse5";

const linkableMd = new MarkdownIt({ html: true, linkify: false, typographer: false });

export function linkableTextFromMarkdown(markdown) {
  const cleaned = String(markdown || "")
    .replace(/```[\s\S]*?```/g, " ")
    .replace(/~~~[\s\S]*?~~~/g, " ")
    .replace(/:::poll[\s\S]*?:::/g, " ")
    .replace(/\$\$[\s\S]*?\$\$/g, " ")
    .replace(/\\\[[\s\S]*?\\\]/g, " ")
    .replace(/\\\([\s\S]*?\\\)/g, " ")
    .replace(/(^|[^\\])\$[^$\n]+?\$/g, "$1 ")
    .replace(/^\s*:::reveal[^\n]*$/gm, " ")
    .replace(/^\s*:::\s*$/gm, " ");
  const parts = [];
  let skipDepth = 0;
  const visit = (tokens = []) => {
    for (const token of tokens) {
      if (token.type === "heading_open" || token.type === "link_open") {
        skipDepth += 1;
        continue;
      }
      if (token.type === "heading_close" || token.type === "link_close") {
        skipDepth = Math.max(0, skipDepth - 1);
        continue;
      }
      if (skipDepth > 0) continue;
      if (token.type === "inline") {
        visit(token.children);
      } else if (token.type === "text") {
        if (token.content) parts.push(token.content);
      } else if (token.type === "softbreak" || token.type === "hardbreak") {
        parts.push(" ");
      }
    }
  };
  visit(linkableMd.parse(cleaned, {}));
  return parts.join(" ").replace(/\s+/g, " ").trim();
}

const SKIP_TAGS = new Set([
  "a", "code", "pre", "script", "style", "svg", "math",
  "h1", "h2", "h3", "h4", "h5", "h6",
  "figcaption", "summary", "u", "button", "textarea", "input", "select", "option",
  "kbd", "samp", "var", "noscript", "template",
]);

const SKIP_CLASS_TOKENS = new Set([
  "math-expression", "math-inline", "math-display", "katex",
  "chemical-color", "freshmark-poll", "answer-reveal", "keyword-link",
  "mermaid-diagram", "mermaid-fallback", "xuan-scrolly",
]);

const HAN_PATTERN = /[\p{Script=Han}]/u;
const ENTITY_SPACE_PLACEHOLDER = "\uE000FM_SP\uE001";

function escapeRegExp(value) {
  return String(value).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function getAttr(node, name) {
  if (!Array.isArray(node.attrs)) return "";
  return node.attrs.find((attr) => attr.name === name)?.value || "";
}

function shouldSkipElement(node) {
  if (!node || !node.tagName) return false;
  const tag = node.tagName.toLowerCase();
  if (SKIP_TAGS.has(tag)) return true;
  if (Array.isArray(node.attrs)) {
    for (const attr of node.attrs) {
      if (attr.name === "data-math-source" || attr.name === "data-keyword-link") return true;
      if (attr.name === "class") {
        for (const token of attr.value.split(/\s+/)) {
          if (SKIP_CLASS_TOKENS.has(token)) return true;
        }
      }
    }
  }
  return false;
}

function compileMatcher(term) {
  const escaped = escapeRegExp(term);
  if (HAN_PATTERN.test(term)) {
    return new RegExp(escaped, "u");
  }
  return new RegExp(`(?<![A-Za-z0-9_])${escaped}(?![A-Za-z0-9_])`, "i");
}

export async function loadKeywordIndex(filePath) {
  let raw;
  try {
    raw = await fs.readFile(filePath, "utf8");
  } catch (error) {
    if (error?.code === "ENOENT") return null;
    throw error;
  }
  const parsed = JSON.parse(raw);
  if (!parsed || typeof parsed !== "object" || !parsed.locales || typeof parsed.locales !== "object") {
    throw new Error(`Invalid keyword index format in ${filePath}`);
  }
  return parsed;
}

const BLOCKED_TERMS = new Set([
  "运动", "代数", "强基计划", "核心动作", "适配", "远望整齐", "近观参差",
  "出行旅游", "职场商务", "核心语法句型", "基础有机化学", "匀速圆", "下列说法",
  "inequality", "basic organic chemistry",
]);
const BLOCKED_TERM_PATTERNS = [
  /^第\s*\d+\s*篇$/,
  /^[A-Z]\d{2,}$/,
  /\bL\d+$/i,
];

function isCleanKeywordTerm(term) {
  const normalized = String(term || "").trim();
  if (!normalized) return false;
  if (BLOCKED_TERMS.has(normalized) || BLOCKED_TERMS.has(normalized.toLowerCase())) return false;
  return !BLOCKED_TERM_PATTERNS.some((pattern) => pattern.test(normalized));
}

export function keywordEntriesForPost(keywordIndex, post, localePostMap, limit = 10) {
  const localeData = keywordIndex?.locales?.[post.locale];
  const entries = localeData?.linksByPost?.[post.slug];
  if (!Array.isArray(entries) || !entries.length) return [];
  const results = [];
  const targetCounts = new Map();
  const seenTerms = [];
  for (const item of entries) {
    if (!item || typeof item.term !== "string" || typeof item.targetSlug !== "string") continue;
    const term = item.term.trim();
    if (!isCleanKeywordTerm(term) || item.targetSlug === post.slug) continue;
    const score = Number.isFinite(Number(item.score)) ? Number(item.score) : 0;
    const maxForTarget = score >= 0.75 ? 2 : 1;
    if ((targetCounts.get(item.targetSlug) || 0) >= maxForTarget) continue;
    const target = localePostMap.get(item.targetSlug);
    if (!target) continue;
    if (target.translationKey && post.translationKey && target.translationKey === post.translationKey) continue;
    const lower = term.toLowerCase();
    if (seenTerms.some((prev) => lower.includes(prev) || prev.includes(lower))) continue;
    targetCounts.set(item.targetSlug, (targetCounts.get(item.targetSlug) || 0) + 1);
    seenTerms.push(lower);
    results.push({
      term,
      targetSlug: target.slug,
      targetTitle: target.title,
      subject: target.sourceFile ? target.sourceFile.split("/")[0] : (item.subject || ""),
      score,
      matcher: compileMatcher(term),
    });
    if (results.length >= limit) break;
  }
  return results;
}

function makeTextNode(value, parentNode) {
  return { nodeName: "#text", value, parentNode };
}

function makeKeywordLinkNode({ text, href, title, subject, term, parentNode }) {
  const attrs = [
    { name: "class", value: "keyword-link" },
    { name: "href", value: href },
    { name: "title", value: title },
    { name: "data-keyword-link", value: "" },
    { name: "data-keyword-term", value: term },
  ];
  if (subject) attrs.push({ name: "data-keyword-subject", value: subject });
  const linkNode = {
    nodeName: "a",
    tagName: "a",
    attrs,
    namespaceURI: "http://www.w3.org/1999/xhtml",
    childNodes: [],
    parentNode,
  };
  linkNode.childNodes.push(makeTextNode(text, linkNode));
  return linkNode;
}

export function applyKeywordLinks(html, { keywordIndex, post, localePostMap, localeHref, titlePrefix = "" } = {}) {
  if (!html || !keywordIndex || !post || !localePostMap || !localeHref) return html;
  const entries = keywordEntriesForPost(keywordIndex, post, localePostMap, 10);
  if (!entries.length) return html;

  const remaining = new Map(entries.map((entry) => [entry.term.toLowerCase(), entry]));
  let replacedAny = false;

  const preservedHtml = String(html).replaceAll("&#32;", ENTITY_SPACE_PLACEHOLDER);
  const fragment = parseFragment(preservedHtml);

  const transformText = (text, parentNode) => {
    const out = [];
    let cursor = 0;
    while (cursor < text.length && remaining.size > 0) {
      const slice = text.slice(cursor);
      let bestMatch = null;
      let bestEntry = null;
      for (const entry of remaining.values()) {
        const match = entry.matcher.exec(slice);
        if (!match) continue;
        const absIndex = cursor + match.index;
        if (
          !bestMatch
          || absIndex < bestMatch.index
          || (absIndex === bestMatch.index && match[0].length > bestMatch[0].length)
        ) {
          bestMatch = { index: absIndex, length: match[0].length, matchedText: match[0] };
          bestEntry = entry;
        }
      }
      if (!bestMatch || !bestEntry) break;
      if (bestMatch.index > cursor) {
        out.push(makeTextNode(text.slice(cursor, bestMatch.index), parentNode));
      }
      const href = localeHref(post.locale, `/posts/${bestEntry.targetSlug}/`);
      const tooltip = titlePrefix ? `${titlePrefix}${bestEntry.targetTitle}` : bestEntry.targetTitle;
      out.push(makeKeywordLinkNode({
        text: bestMatch.matchedText,
        href,
        title: tooltip,
        subject: bestEntry.subject,
        term: bestEntry.term,
        parentNode,
      }));
      remaining.delete(bestEntry.term.toLowerCase());
      replacedAny = true;
      cursor = bestMatch.index + bestMatch.length;
    }
    if (!out.length) return null;
    if (cursor < text.length) out.push(makeTextNode(text.slice(cursor), parentNode));
    return out;
  };

  const walk = (node) => {
    if (!node || !Array.isArray(node.childNodes) || remaining.size === 0) return;
    if (shouldSkipElement(node)) return;
    for (let i = 0; i < node.childNodes.length && remaining.size > 0; i += 1) {
      const child = node.childNodes[i];
      if (child.nodeName === "#text") {
        if (!child.value || !child.value.trim()) continue;
        const replacement = transformText(child.value, node);
        if (replacement) {
          node.childNodes.splice(i, 1, ...replacement);
          i += replacement.length - 1;
        }
      } else if (child.tagName) {
        walk(child);
      }
    }
  };

  walk(fragment);
  if (!replacedAny) return html;
  return serialize(fragment).replaceAll(ENTITY_SPACE_PLACEHOLDER, "&#32;");
}
