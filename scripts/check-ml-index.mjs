import { createHash } from "node:crypto";
import { promises as fs } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { exportCorpus } from "./export-ml-corpus.mjs";

const root = fileURLToPath(new URL("../", import.meta.url));
const graphPath = path.join(root, "data", "knowledge-graph.json");
const keywordPath = path.join(root, "data", "keyword-index.json");
const INDEX_VERSION = 2;

export function computeCorpusFingerprint(corpus) {
  const hash = createHash("sha256");
  const docs = [...(corpus.documents || [])].sort((a, b) => (a.id < b.id ? -1 : a.id > b.id ? 1 : 0));
  for (const doc of docs) {
    hash.update(doc.id);
    hash.update("\0");
    hash.update(doc.date || "");
    hash.update("\0");
    hash.update(doc.title || "");
    hash.update("\0");
    hash.update((doc.tags || []).join(","));
    hash.update("\0");
    hash.update(doc.summary || "");
    hash.update("\0");
    hash.update(doc.text || "");
    hash.update("\n");
  }
  return hash.digest("hex").slice(0, 16);
}

async function readJsonSafe(filePath) {
  try {
    return JSON.parse(await fs.readFile(filePath, "utf8"));
  } catch {
    return null;
  }
}

const isMain = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isMain) {
  const args = new Set(process.argv.slice(2));
  const corpus = await exportCorpus();
  const fingerprint = computeCorpusFingerprint(corpus);

  if (args.has("--stamp")) {
    for (const filePath of [graphPath, keywordPath]) {
      const data = await readJsonSafe(filePath);
      if (!data) continue;
      data.corpusFingerprint = fingerprint;
      data.indexVersion = INDEX_VERSION;
      await fs.writeFile(filePath, `${JSON.stringify(data, null, 2)}\n`, "utf8");
      console.log(`Stamped ${path.relative(root, filePath)} with corpusFingerprint=${fingerprint}`);
    }
    process.exit(0);
  }

  const graph = await readJsonSafe(graphPath);
  const keywords = await readJsonSafe(keywordPath);
  const upToDate = Boolean(
    graph?.corpusFingerprint === fingerprint
    && keywords?.corpusFingerprint === fingerprint
    && graph?.indexVersion === INDEX_VERSION
    && keywords?.indexVersion === INDEX_VERSION,
  );

  if (args.has("--github-output") && process.env.GITHUB_OUTPUT) {
    const lines = [
      `fingerprint=${fingerprint}`,
      `needs_update=${upToDate ? "false" : "true"}`,
    ].join("\n") + "\n";
    await fs.appendFile(process.env.GITHUB_OUTPUT, lines, "utf8");
  }

  console.log(JSON.stringify({
    fingerprint,
    graphFingerprint: graph?.corpusFingerprint || null,
    keywordFingerprint: keywords?.corpusFingerprint || null,
    needsUpdate: !upToDate,
  }));
}
