import { promises as fs } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import MarkdownIt from "markdown-it";
import { defaultLocale, locales } from "../lib/i18n.mjs";
import { parseFrontmatter, searchTextFromMarkdown, summaryFromBody } from "../lib/markdown.mjs";
import { subjectLabel } from "../lib/subjects.mjs";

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

const root = fileURLToPath(new URL("../", import.meta.url));
const contentDir = path.join(root, "content", "posts");
const defaultOutputPath = path.join(root, "ml", "corpus.json");

async function findMarkdownFiles(directory, relative = "") {
  const entries = await fs.readdir(path.join(directory, relative), { withFileTypes: true });
  const files = [];
  for (const entry of entries) {
    const entryPath = path.join(relative, entry.name);
    if (entry.isDirectory()) files.push(...await findMarkdownFiles(directory, entryPath));
    else if (entry.isFile() && entry.name.endsWith(".md")) files.push(entryPath);
  }
  return files;
}

export async function exportCorpus({ includeDrafts = process.env.FRESHMARK_DRAFTS === "true" } = {}) {
  const files = (await findMarkdownFiles(contentDir)).sort();
  const docs = [];
  for (const file of files) {
    const sourceFile = file.split(path.sep).join("/");
    const source = await fs.readFile(path.join(contentDir, sourceFile), "utf8");
    const { data, body } = parseFrontmatter(source, sourceFile);
    if (data.draft === true && !includeDrafts) continue;
    if (!data.title || !data.date) continue;

    const localizedFile = sourceFile.match(/\.([a-z]{2})\.md$/);
    const requestedLocale = String(data.lang || localizedFile?.[1] || defaultLocale).split("-")[0];
    const locale = locales[requestedLocale] ? requestedLocale : defaultLocale;
    const suffix = localizedFile && locales[localizedFile[1]] ? `.${localizedFile[1]}.md` : ".md";
    const slug = sourceFile.slice(0, -suffix.length).replace(/(^|\/)index$/, "");
    const subject = sourceFile.split("/")[0];
    const categories = Array.isArray(data.categories) && data.categories.length
      ? data.categories
      : [subjectLabel(subject, locale)];
    const tags = Array.isArray(data.tags) ? data.tags : [];
    const summary = data.summary || data.description || summaryFromBody(body);
    const cleanSummary = searchTextFromMarkdown(summary);
    const cleanBody = searchTextFromMarkdown(body);
    const linkableBody = linkableTextFromMarkdown(body);

    docs.push({
      id: `${locale}:${slug}`,
      locale,
      slug,
      sourceFile,
      translationKey: data.translationKey || slug,
      title: String(data.title),
      date: String(data.date).slice(0, 10),
      subject,
      subjectLabel: subjectLabel(subject, locale),
      categories,
      tags,
      summary: cleanSummary,
      text: cleanBody,
      linkableText: linkableBody,
      embeddingText: [
        String(data.title),
        categories.join(" "),
        tags.join(" "),
        cleanSummary,
        cleanBody.slice(0, 4000),
      ].filter(Boolean).join("\n"),
    });
  }
  docs.sort((a, b) => b.date.localeCompare(a.date) || a.id.localeCompare(b.id));
  return {
    version: 1,
    generatedAt: new Date().toISOString(),
    count: docs.length,
    locales: Object.fromEntries(
      Object.keys(locales).map((locale) => [locale, docs.filter((doc) => doc.locale === locale).length]),
    ),
    documents: docs,
  };
}

const isMain = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isMain) {
  const args = process.argv.slice(2);
  const outFlag = args.indexOf("--out");
  const outputPath = outFlag >= 0 && args[outFlag + 1]
    ? path.resolve(root, args[outFlag + 1])
    : defaultOutputPath;
  const corpus = await exportCorpus();
  await fs.mkdir(path.dirname(outputPath), { recursive: true });
  await fs.writeFile(outputPath, `${JSON.stringify(corpus, null, 2)}\n`, "utf8");
  console.log(`Exported ${corpus.count} Freshmark posts to ${path.relative(root, outputPath)} (${JSON.stringify(corpus.locales)})`);
}
