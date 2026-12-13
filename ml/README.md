# Freshmark Semantic Knowledge Map (ML Pipeline)

This directory contains the offline machine learning pipeline that powers Freshmark's **Related Notes** recommendations and interactive **Knowledge Map** (`/map/` & `/en/map/`).

## How it works

1. **Local corpus export (`npm run ml:export`)**  
   Reads all publishable Markdown posts in `content/posts/`, cleans LaTeX formulas into readable semantic text via `lib/search-text.mjs`, and writes `ml/corpus.json` (git-ignored).
2. **Offline modeling**
   - **Recommended (Colab GPU)**: Upload `ml/freshmark_knowledge_map.ipynb` to Google Colab, switch runtime to GPU (T4 / L4 / A100), upload `ml/corpus.json`, and run all cells. It encodes all bilingual posts with **`BAAI/bge-m3`**, computes cosine Top-4 recommendations, runs **UMAP** 2D manifold projection + **KMeans** topic clustering, and downloads `knowledge-graph.json`.
   - **Local fast baseline (`npm run ml:baseline`)**: Pure Node.js TF-IDF + Classical MDS fallback so you can preview the full UI immediately without Python or GPU.
3. **Static integration (`npm run build`)**  
   Place the generated file at `data/knowledge-graph.json` and rebuild. Freshmark statically renders related note cards at the end of every article and emits localized `/knowledge-map.json` + `/map/` pages with zero runtime server cost.
