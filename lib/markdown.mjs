import MarkdownIt from "markdown-it";
import "./cjk-emphasis.mjs";
import { renderMathHtml, renderMathmlFallback } from "./math-html.mjs";
import { searchableLatexText } from "./search-text.mjs";
import { renderPolls } from "./markdown-poll.mjs";

const escapeHtml = (value = "") => String(value).replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;").replaceAll('"', "&quot;").replaceAll("'", "&#39;");
const slugify = (value) => String(value).toLowerCase().trim().replace(/[^\p{L}\p{N}\s-]/gu, "").replace(/\s+/g, "-").replace(/-+/g, "-");

export function parseFrontmatter(source, file = "Markdown source") {
  const match = source.replaceAll("\r\n", "\n").match(/^---\n([\s\S]*?)\n---\n([\s\S]*)$/);
  if (!match) throw new Error(`${file}: expected frontmatter between --- lines`);
  const data = {};
  let listKey = null;
  const lines = match[1].split("\n");
  for (let lineIndex = 0; lineIndex < lines.length; lineIndex += 1) {
    const line = lines[lineIndex];
    const listItem = line.match(/^\s+-\s+(.+)$/);
    if (listItem && listKey) {
      data[listKey].push(listItem[1].trim().replace(/^['"]|['"]$/g, ""));
      continue;
    }
    const property = line.match(/^([^\s#:][^:]*):\s*(.*)$/);
    if (!property) continue;
    const [, key, rawValue] = property;
    let value = rawValue.trim();
    if ([">", "|"].includes(value)) {
      const folded = value === ">";
      const continuation = [];
      while (lineIndex + 1 < lines.length && /^\s+/.test(lines[lineIndex + 1])) {
        continuation.push(lines[lineIndex + 1].trim());
        lineIndex += 1;
      }
      value = continuation.join(folded ? " " : "\n");
    } else if (value.startsWith("[") && value.endsWith("]")) value = value.slice(1, -1).split(",").map((item) => item.trim().replace(/^['"]|['"]$/g, "")).filter(Boolean);
    else if (value === "true" || value === "false") value = value === "true";
    else value = value.replace(/^['"]|['"]$/g, "");
    if (value === "" && ["tags", "categories"].includes(key)) {
      data[key] = [];
      listKey = key;
    } else {
      data[key] = value;
      listKey = null;
    }
  }
  return { data, body: match[2].trim() };
}

export function summaryFromBody(body) {
  const marker = body.indexOf("<!--more-->");
  const excerpt = marker >= 0 ? body.slice(0, marker) : body;
  const { protectedMarkdown, math } = protectMath(excerpt);
  const cleaned = protectedMarkdown
    .replace(/```mermaid[\s\S]*?```/gi, " ")
    .replace(/<!--[\s\S]*?-->/g, " ")
    .replace(/:::[a-zA-Z0-9_-]*/g, " ")
    .replace(/<\/?(?:address|article|aside|blockquote|br|div|dl|dt|dd|fieldset|figcaption|figure|footer|form|h[1-6]|header|hr|li|main|nav|ol|p|pre|section|table|tbody|thead|tfoot|tr|td|th|ul)\b[^>]*>/gi, " ")
    .replace(/<[^>]+>/g, "")
    .replace(/!\[[^\]]*\]\([^)]*\)/g, " ")
    .replace(/\[([^\]]+)\]\([^)]*\)/g, "$1")
    .replace(/^#{1,6}\s+/gm, "")
    .replace(/[#*`>_~]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
  let cutoff = Math.min(180, cleaned.length);
  for (const match of cleaned.matchAll(/FRESHMARKMATH\d+END/g)) {
    const end = match.index + match[0].length;
    if (match.index < cutoff && end > cutoff) cutoff = end;
  }
  return cleaned.slice(0, cutoff).trimEnd().replace(/FRESHMARKMATH(\d+)END/g, (_, index) => {
    const expression = math[Number(index)];
    return `${expression.display ? "$$" : "$"}${expression.source}${expression.display ? "$$" : "$"}`;
  });
}

export function searchTextFromMarkdown(markdown) {
  const { protectedMarkdown, math } = protectMath(String(markdown || ""));
  const md = new MarkdownIt({ html: true, linkify: true, typographer: false });
  const parts = [];
  const append = (value) => {
    const text = String(value || "")
      .replace(/FRESHMARKMATH(\d+)END/g, (_, index) => ` ${searchableLatexText(math[Number(index)]?.source)} `)
      .replace(/<!--[\s\S]*?-->/g, " ")
      .replace(/<[^>]+>/g, " ");
    if (text) parts.push(text);
  };
  const visit = (tokens = []) => {
    for (const token of tokens) {
      if (token.type === "inline") visit(token.children);
      else if (token.type === "text" || token.type === "code_inline" || token.type === "code_block" || token.type === "fence" || token.type === "html_inline" || token.type === "html_block") append(token.content);
      else if (token.type === "softbreak" || token.type === "hardbreak") parts.push(" ");
    }
  };
  const cleanedMarkdown = protectedMarkdown
    .replace(/^\s*(?::::|```)poll(?:\s+[\w\d_-]+)?\s*$/gm, " ")
    .replace(/^\s*:::reveal(?:\s+([^\n]*))?\s*$/gm, " $1 ")
    .replace(/^\s*:::\s*$/gm, " ");
  visit(md.parse(cleanedMarkdown, {}));
  return searchableLatexText(parts.join(" "))
    .replace(/<\s*!-*\s*more(?:\s*-*>)?/gi, " ")
    .replace(/[#*`>_~]+/g, " ")
    .replace(/(^|\s)!\s*/g, "$1")
    .replace(/\s+/g, " ")
    .trim();
}

function protectMath(markdown) {
  const math = [];
  const token = (source, display) => `FRESHMARKMATH${math.push({ source: source.trim(), display }) - 1}END`;
  const processText = (text) => text
    .replace(/(\$[^$\n]+)\$\$(?=\S)/g, "$1$ $")
    .replace(/\$([^$]*?\\begin\{([^}]+)\}[\s\S]*?\\end\{\2\}[^$]*)\$/g, (_, source) => `$${source.replace(/\s*\n\s*/g, " ")}$`)
    .replace(/^\s*\$([^$\n]+)\$\s*$/gm, (_, source) => `$$${source}$$`)
    .split(/(`[^`\n]*`)/g)
    .map((part, index) => index % 2 ? part : part
      .replace(/\$\$([\s\S]+?)\$\$/g, (_, source) => token(source, true))
      .replace(/\\\[([\s\S]+?)\\\]/g, (_, source) => token(source, true))
      .replace(/\\\((.+?)\\\)/g, (_, source) => token(source, false))
      .replace(/(?<!\\)\$([^$\n]+?)(?<!\\)\$/g, (_, source) => token(source, false)))
    .join("");
  const protectedMarkdown = markdown.split(/(```(?!poll(?:\s|$))[\s\S]*?```|~~~[\s\S]*?~~~)/g).map((part, index) => index % 2 ? part : processText(part)).join("");
  return { protectedMarkdown, math };
}

function renderMathSource(source, { display = false, fallback = "" } = {}) {
  const className = display ? "math-expression math-display" : "math-expression math-inline";
  const label = fallback ? ` aria-label="${escapeHtml(source)}"` : "";
  return `<span class="${className}"${label} data-math-source="${escapeHtml(source)}"${display ? " data-math-display" : ""}>${fallback}</span>`;
}

async function replaceMathTokens(html, math, mathOutput) {
  const matches = [...html.matchAll(/FRESHMARKMATH(\d+)END/g)];
  if (!matches.length) return html;
  const replacements = await Promise.all(matches.map(async (match) => {
    const expression = math[Number(match[1])];
    // Markdown renders math inside an image's alt text as part of the HTML
    // attribute. Keep that text escaped instead of inserting a <span> there.
    const tagStart = html.lastIndexOf("<", match.index);
    const tagEnd = html.lastIndexOf(">", match.index);
    if (tagStart > tagEnd) return escapeHtml(expression.source);
    if (mathOutput === "mathml") {
      return renderMathHtml(expression.source, { display: expression.display, output: "mathml" });
    }
    if (mathOutput === "hybrid") {
      return renderMathSource(expression.source, {
        display: expression.display,
        fallback: renderMathmlFallback(expression.source, { display: expression.display }),
      });
    }
    if (mathOutput === "source") {
      return renderMathSource(expression.source, { display: expression.display });
    }
    return renderMathHtml(expression.source, { display: expression.display });
  }));
  let rendered = "";
  let cursor = 0;
  for (let index = 0; index < matches.length; index += 1) {
    rendered += html.slice(cursor, matches[index].index) + replacements[index];
    cursor = matches[index].index + matches[index][0].length;
    // html-minifier-terser forgets the preceding text at MathML children such as <mi>,
    // so it trims the space after inline math ("$A$ and" became "Aand"). It never
    // collapses an entity, and browsers render &#32; as an ordinary space.
    const space = math[Number(matches[index][1])].display ? null : html.slice(cursor).match(/^[ \t\n]+/);
    if (space) {
      rendered += "&#32;";
      cursor += space[0].length;
    }
  }
  return rendered + html.slice(cursor);
}

export async function renderSummary(markdown, { links = true, mathOutput = "html" } = {}) {
  const md = new MarkdownIt({ html: false, linkify: true, typographer: false });
  if (!links) {
    md.renderer.rules.link_open = () => "";
    md.renderer.rules.link_close = () => "";
  }
  const { protectedMarkdown, math } = protectMath(String(markdown || ""));
  return (await replaceMathTokens(md.renderInline(protectedMarkdown), math, mathOutput)).trim();
}

export async function renderMarkdown(markdown, { mathOutput = "html", locale = "zh" } = {}) {
  const headings = [];
  const md = new MarkdownIt({ html: true, linkify: true, typographer: false });
  md.core.ruler.push("freshmark_headings", (state) => {
    if (state.env?.skipHeadings) return;
    const used = new Map();
    for (let index = 0; index < state.tokens.length; index += 1) {
      const opening = state.tokens[index];
      if (opening.type !== "heading_open") continue;
      const inline = state.tokens[index + 1];
      const protectedText = inline?.content || "";
      const text = protectedText.replace(/FRESHMARKMATH(\d+)END/g, (_, mathIndex) => {
        const expression = math[Number(mathIndex)];
        return `${expression.display ? "\\[" : "\\("}${expression.source}${expression.display ? "\\]" : "\\)"}`;
      });
      const idText = protectedText.replace(/FRESHMARKMATH\d+END/g, "");
      const base = slugify(idText) || "section";
      const count = used.get(base) || 0;
      used.set(base, count + 1);
      const id = count ? `${base}-${count + 1}` : base;
      opening.attrSet("id", id);
      headings.push({ id, text, level: Number(opening.tag.slice(1)) });
    }
  });
  md.core.ruler.push("freshmark_image_captions", (state) => {
    for (let index = 0; index < state.tokens.length - 2; index += 1) {
      const opening = state.tokens[index];
      const inline = state.tokens[index + 1];
      const closing = state.tokens[index + 2];
      if (opening.type !== "paragraph_open" || inline.type !== "inline" || closing.type !== "paragraph_close") continue;
      const children = (inline.children || []).filter((token) => token.type !== "text" || token.content.trim());
      if (children.length !== 1 || children[0].type !== "image") continue;
      const caption = children[0].attrGet("title");
      if (!caption) continue;
      opening.tag = "figure";
      opening.attrSet("class", "prose-figure");
      closing.tag = "figure";
      children[0].meta = { ...(children[0].meta || {}), caption };
    }
  });
  const defaultImage = md.renderer.rules.image;
  md.renderer.rules.image = (tokens, index, options, env, self) => {
    tokens[index].attrSet("loading", "lazy");
    tokens[index].attrSet("decoding", "async");
    const image = defaultImage(tokens, index, options, env, self);
    const caption = tokens[index].meta?.caption;
    return caption ? `${image}<figcaption>${escapeHtml(caption)}</figcaption>` : image;
  };
  const defaultTableOpen = md.renderer.rules.table_open || ((tokens, index, options, _env, self) => self.renderToken(tokens, index, options));
  const defaultTableClose = md.renderer.rules.table_close || ((tokens, index, options, _env, self) => self.renderToken(tokens, index, options));
  md.renderer.rules.table_open = (tokens, index, options, env, self) => `<div class="table-wrap" tabindex="0">${defaultTableOpen(tokens, index, options, env, self)}`;
  md.renderer.rules.table_close = (tokens, index, options, env, self) => `${defaultTableClose(tokens, index, options, env, self)}</div>`;
  const defaultFence = md.renderer.rules.fence || ((tokens, index, options, _env, self) => self.renderToken(tokens, index, options));
  md.renderer.rules.fence = (tokens, index, options, env, self) => {
    const info = String(tokens[index].info || "").trim().split(/\s+/)[0].toLowerCase();
    if (info === "mermaid") {
      const source = String(tokens[index].content || "").trim();
      return `<figure class="mermaid-diagram" data-mermaid data-mermaid-source="${escapeHtml(source)}"><pre class="mermaid-fallback"><code>${escapeHtml(source)}</code></pre></figure>\n`;
    }
    return defaultFence(tokens, index, options, env, self);
  };

  const { protectedMarkdown, math } = protectMath(markdown);
  const markdownWithPolls = renderPolls(protectedMarkdown, md, { locale });
  let html = md.render(markdownWithPolls);
  html = await replaceMathTokens(html, math, mathOutput);
  await Promise.all(headings.map(async (heading) => {
    heading.html = await renderSummary(heading.text, { links: false, mathOutput });
  }));
  return { html: html.trim(), headings };
}

