import { promises as fs } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { defaultLocale, locales } from "../lib/i18n.mjs";
import { parseFrontmatter, searchTextFromMarkdown, summaryFromBody } from "../lib/markdown.mjs";
import { subjectLabel } from "../lib/subjects.mjs";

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
