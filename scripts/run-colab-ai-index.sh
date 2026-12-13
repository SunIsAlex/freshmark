#!/usr/bin/env bash
set -euo pipefail

FORCE_FLAG="${1:-}"
SESSION="freshmark-ai-${GITHUB_RUN_ID:-local}"
CACHE_DIR=".freshmark-cache/ml"
SESSION_CREATED="false"

cleanup() {
  rm -f ml/corpus.json.gz /tmp/freshmark-ml-cache.tar.gz /tmp/freshmark-ml-cache-out.tar.gz
  if [ "$SESSION_CREATED" = "true" ]; then
    echo "[colab-ai] Releasing Colab GPU session '${SESSION}'..."
    colab stop -s "$SESSION" || true
  fi
}
trap cleanup EXIT

echo "[colab-ai] Exporting corpus..."
npm run ml:export
gzip -kf ml/corpus.json

echo "[colab-ai] Provisioning Colab GPU session '${SESSION}' (L4 preferred, T4 fallback)..."
if colab new -s "$SESSION" --gpu L4; then
  SESSION_CREATED="true"
elif colab new -s "$SESSION" --gpu T4; then
  SESSION_CREATED="true"
else
  echo "[colab-ai] Could not provision L4 or T4 GPU right now." >&2
  exit 1
fi

echo "[colab-ai] Uploading corpus and indexing scripts..."
colab upload -s "$SESSION" ml/corpus.json.gz /content/corpus.json.gz
colab upload -s "$SESSION" ml/run_knowledge_map.py /content/run_knowledge_map.py
colab upload -s "$SESSION" ml/run_keyword_index.py /content/run_keyword_index.py
colab upload -s "$SESSION" ml/update_ai_indexes.py /content/update_ai_indexes.py

if [ -d "$CACHE_DIR" ] && [ -n "$(ls -A "$CACHE_DIR" 2>/dev/null || true)" ]; then
  echo "[colab-ai] Uploading incremental ML cache..."
  tar -czf /tmp/freshmark-ml-cache.tar.gz -C "$CACHE_DIR" .
  colab upload -s "$SESSION" /tmp/freshmark-ml-cache.tar.gz /content/ml-cache.tar.gz
fi

echo "[colab-ai] Running unified BGE-M3 + BGE-Reranker-v2-M3 indexer on Colab GPU..."
colab exec -s "$SESSION" --timeout 0 <<EOF
import gzip, os, shutil, subprocess, sys, tarfile

with gzip.open('/content/corpus.json.gz', 'rb') as f_in, open('/content/corpus.json', 'wb') as f_out:
    shutil.copyfileobj(f_in, f_out)

os.makedirs('/content/.ml-cache', exist_ok=True)
if os.path.exists('/content/ml-cache.tar.gz'):
    with tarfile.open('/content/ml-cache.tar.gz', 'r:gz') as tf:
        tf.extractall('/content/.ml-cache')

missing = []
for mod, pkg in [('sentence_transformers', 'sentence-transformers'), ('umap', 'umap-learn'), ('sklearn', 'scikit-learn')]:
    try:
        __import__(mod)
    except ImportError:
        missing.append(pkg)
if missing:
    print(f"[colab-ai] Installing on Colab VM: {missing}", flush=True)
    subprocess.check_call([sys.executable, '-m', 'pip', 'install', '-q', '-U', *missing])

cmd = [
    sys.executable, '/content/update_ai_indexes.py',
    '--corpus', '/content/corpus.json',
    '--graph-out', '/content/knowledge-graph.json',
    '--keyword-out', '/content/keyword-index.json',
    '--cache-dir', '/content/.ml-cache',
]
if "${FORCE_FLAG}" == "--force":
    cmd.append('--force')

proc = subprocess.Popen(cmd, stdout=subprocess.PIPE, stderr=subprocess.STDOUT, text=True, bufsize=1)
for line in proc.stdout:
    print(line, end='', flush=True)
ret = proc.wait()
if ret != 0:
    raise SystemExit(ret)

with tarfile.open('/content/ml-cache-out.tar.gz', 'w:gz') as tf:
    for name in os.listdir('/content/.ml-cache'):
        tf.add(os.path.join('/content/.ml-cache', name), arcname=name)
EOF

echo "[colab-ai] Downloading updated AI indexes..."
mkdir -p data "$CACHE_DIR"
colab download -s "$SESSION" /content/knowledge-graph.json data/knowledge-graph.json
colab download -s "$SESSION" /content/keyword-index.json data/keyword-index.json

if colab download -s "$SESSION" /content/ml-cache-out.tar.gz /tmp/freshmark-ml-cache-out.tar.gz; then
  tar -xzf /tmp/freshmark-ml-cache-out.tar.gz -C "$CACHE_DIR" || true
fi

echo "[colab-ai] Done! Updated data/knowledge-graph.json and data/keyword-index.json."
