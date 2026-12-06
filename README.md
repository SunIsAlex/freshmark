# Freshmark

Freshmark is a Markdown-first static blog generator. It has the
writing workflow of Hugo with a softer editorial design and built-in browser
search.

By default there is no application server, database, React runtime, or
framework runtime. The build produces ordinary HTML, CSS, JavaScript, XML, and
JSON in `public/`. The `vps` branch also includes a small self-hosted Node
runtime for views, accounts, and comments.

## Requirements

- Node.js 20.9 or newer

Install the JavaScript build dependencies with `npm install`.

## VPS deployment

This branch is designed to run without Netlify build or function credits:

- Nginx serves `public/`;
- one loopback-only Node process runs the existing `/api/*` handlers;
- an atomic file-backed key/value store replaces Netlify Blobs;
- systemd keeps the API alive and restricts its filesystem access;
- the existing Postfix bridge continues to send registration codes.

Operational files and the required environment variables are documented in
`ops/freshmark-vps/README.md`. Run the API locally with:

```bash
FRESHMARK_DATA_DIR=.freshmark-data \
FRESHMARK_NETLIFY_FUNCTIONS=true \
FRESHMARK_COMMENTS=true \
FRESHMARK_COMMENTS_AUTH=true \
npm run start:vps
```

## Start writing

```bash
npm install
npm run dev
```

The preview watches the content and theme trees. Changing a post rebuilds only
that article and its dependent home, search, RSS, sitemap, and runtime files;
theme, library, configuration, and deleted-post changes trigger a full build.

## Write in the editor

Freshmark includes a minimal Typora-style editor for `content/posts`:

```bash
npm run editor            # http://127.0.0.1:4321/
npm run editor -- --open  # also opens the browser
```

It runs wherever Node runs: Termux on Android (open the URL in Chrome) and
Windows (PowerShell or Command Prompt). From Chrome or Edge you can install it
as an app ("Add to Home screen" / "Install app"), and it then opens in its own
window.

- **Live preview.** Markdown syntax is hidden and rendered in place, and it
  reappears only where the cursor is. LaTeX renders with KaTeX and the site's
  own macros and delimiters (`$…$`, `$$…$$`, `\(…\)`, `\[…\]`). While you
  edit a formula, a live preview sits beside it. Typing `$$` and Enter opens a
  math block. `Ctrl/Cmd+/` toggles source mode.
- **Front matter.** The title, date, language, categories, tags, summary,
  featured and draft fields are edited as properties above the text. YAML is
  generated with Freshmark's rules: subject categories come from the folder,
  summaries are derived from the body until you write your own, and new posts
  come from `templates/post.md`. "Create English/Chinese version" writes the
  counterpart file and links both through `translationKey` and `alternate`.
  Other keys, such as fields from an older theme, are kept byte for byte, and
  saving an untouched post leaves the file unchanged.
- **Files.** The editor autosaves, keeps an unsaved copy on the device if the
  server is unreachable, and warns when a file changes on disk (for example
  after `git pull`). Pasted or dropped images are saved next to the post.
- **Paths.** "New post" lets you choose the folder (any path under
  `content/posts`, starting with a subject), the slug and the file name, and
  add tags up front. Leave the slug empty to create a single file such as
  `chemistry/organic/aldol.md`. The **Location** field in the properties panel
  moves or renames a post: an `index.md` post moves with its whole folder, so
  its images and translation go along and `alternate` links are updated.
- **Commit & push.** The branch button in the top bar shows how many files in
  `content/posts` have changed. It opens a list of those files (backups such as
  `*.bak` start unticked), a suggested commit message, and **Commit** /
  **Commit & push** buttons. Only the ticked files are committed, even if other
  files are staged. Pushing uses your normal git credentials (for example
  `gh auth setup-git`) and never prompts, so a missing login shows an error
  instead of hanging.

Shortcuts: `Ctrl+B`/`I` emphasis, `Ctrl+K` link, `Ctrl+M` inline math,
`Ctrl+Shift+M` math block, `` Ctrl+` `` code, `Ctrl+1…6` headings, `Ctrl+F`
search, `Ctrl+S` save. On touch screens a formatting bar sits above the
keyboard.

Run `npm run dev` alongside the editor to see the site update as you save. Drafts
are only built with `FRESHMARK_DRAFTS=true`. The editor listens on loopback only.
To edit from another device on your network, use `--host 0.0.0.0` and open the
printed URL. It contains an access token stored in `.freshmark-cache/editor-token`,
so keep it private. Use `--port` and `--site` to change the editor port and the
site preview URL.

## Create a post

Generate a new draft from the built-in post template:

```bash
npm run new -- "My first note"
```

The command writes `content/posts/my-first-note.md`. Add metadata while creating
it with options such as:

```bash
npm run new -- "My first note" --summary "A short description." --tags Design,Notes
```

Posts are drafts by default. Pass `--publish` to generate `draft: false`,
`--dry-run` to preview the result, or `--help` for all options. Existing files
are never overwritten unless `--force` is explicitly supplied.

Choose an exact location and filename with `--output` (or `-o`). Paths are
relative to the project root, and the `.md` extension is added when omitted:

```bash
npm run new -- "My first note" --output content/posts/notes/custom-name.md
```

Templates live in `templates/`. Add another `.md` file using placeholders such
as `{{title}}`, `{{slug}}`, `{{date}}`, `{{summary}}`, `{{tags}}`, and `{{draft}}`,
then select it with `--template name`. Custom placeholders can be supplied with
repeatable `--set key=value` arguments; the generator reports any missing value.

You can also create a post manually. Create `content/posts/my-first-note.md`:

```md
---
title: "My first note"
date: "2026-07-10"
summary: "A short description shown on the home page and in search."
tags: [Design, Notes]
featured: false
draft: false
---

Start writing here.

## A section heading

- Lists work.
- So do **bold text**, *italics*, links, images, quotes, and code fences.
```

The filename becomes the URL:

```text
content/posts/my-first-note.md → /posts/my-first-note/
```

Set `draft: true` to hide unfinished posts. Preview drafts with:

```bash
FRESHMARK_DRAFTS=true npm run dev
```

Add a visible caption to an image with standard Markdown image-title syntax:

```md
![A useful description](image.png "Caption shown below the image")
```

Captioned images render as semantic figures. The PhotoSwipe-powered gallery
opens when an article image is clicked or tapped; swipe or use the left and
right arrow keys to move between images. Pinch on a touchscreen to zoom and
drag the enlarged image to pan; on a computer, hold `Ctrl` while using the
mouse wheel to zoom around the pointer. Images animate from their position in
the article into the gallery, and swipe navigation keeps the neighboring image
visible while dragging.

During a production build, local PNG, JPEG, and WebP article images receive
intrinsic dimensions plus responsive AVIF and WebP variants. The article uses
the size best suited to the viewport, while the gallery continues to open the
original full-resolution image. Generated variants are cached in
`.freshmark-cache/` to keep later builds fast.

## Build the static site

```bash
npm run build
```

The article header links to the original `index.md`; formulas, images, tables, headings, and responsive variants are laid out at build time.
A single-post incremental build refreshes that article as well:

```bash
npm run build -- --post content/posts/my-first-note.md
```

The build uses worker threads for Markdown/KaTeX rendering and HTML minification.
Override the worker count with `FRESHMARK_WORKERS` when tuning for available CPU and memory:

```bash
FRESHMARK_WORKERS=2 npm run build
```

Upload the resulting `public/` directory to any static host, including GitHub
Pages, Cloudflare Pages, Netlify, Vercel, S3, or a basic web server. No Node.js
process is needed after the build.

## Configuration

### Themes

The default Ivory theme uses warm ivory surfaces, bold sans-serif headlines,
serif reading text, and a dark featured banner. Article cards are tinted by
subject. `theme/editorial.css` is included in both the critical and deferred
styles so the first render uses the same layout as the fully loaded page;
`theme/flourish.css` adds the deferred, below-the-fold styling.

Readers can switch to the Typora, GitHub, Newsprint, Paper, or Terminal styles
from the palette button, each in light and dark mode. Those styles live in
`theme/skins.css`, which is downloaded only after a reader picks one. Explicit
article categories take precedence; display labels fall back to the article's
content directory (`lib/subjects.mjs`).

Browser checks require a complete build, Chromium, and ChromeDriver. In separate
terminals, serve `public/` on loopback port 8767 and start ChromeDriver on port
9517, then run `npm run test:ui`. Override `PREVIEW_URL`, `WEBDRIVER_URL`, or
`CHROME_BINARY` for other local setups. Screenshots and layout results are saved
under `.freshmark-cache/ui/`; the checks include mobile layouts, both languages,
both themes, search focus handling, filtering, and article navigation.

### Site settings

Edit `site.config.mjs`:

```js
export default {
  title: "Freshmark",
  description: "Notes for curious people.",
  author: "Your Name",
  baseUrl: "https://example.com",
  basePath: "",
};
```

For a GitHub Pages project site such as `name.github.io/my-blog`, use:

```js
baseUrl: "https://name.github.io/my-blog",
basePath: "/my-blog",
```

Set `FRESHMARK_BASE_URL` to override `baseUrl` for a specific build without
editing the config file. An unset or blank value falls back to
`site.config.mjs`:

```bash
FRESHMARK_BASE_URL=https://preview.example.com npm run build
```

### Optional view counts

Set `FRESHMARK_NETLIFY_FUNCTIONS=true` when building the site and running the
VPS API (`server/server.mjs`). The build will show a site-wide view count in the
footer and a per-article view count in article metadata:

```bash
FRESHMARK_NETLIFY_FUNCTIONS=true npm run build
```

On the `vps` branch, counts are stored persistently in the atomic file-backed
key/value store (`server/file-store.mjs`) under `FRESHMARK_DATA_DIR`. The
handler uses strongly consistent reads and conditional writes so concurrent
visits do not overwrite one another.

The browser waits until after the first paint before sending the request. SPA
navigation is counted after the new page has rendered; slow or failed counter
requests never block page rendering or navigation. Leave the variable unset
(or set it to `false`) to omit the counter UI and client requests entirely.

### Optional lightweight comments

Set `FRESHMARK_COMMENTS=true` for both the static build and the VPS API
environment. Article pages will then include a framework-free comment form
backed by `/api/comments*` and the VPS file store:

```bash
FRESHMARK_COMMENTS=true npm run build
```

Comments support safe Markdown (bold, emphasis, code, blockquotes, lists, and
links) and never expose email addresses through the public API. The interface
loads after the article has rendered, supports pagination, and stays isolated
from article rendering when the backend is slow or unavailable. Submissions are
protected by field and payload limits, a honeypot, same-origin checks, and
Nginx per-IP rate limiting (`ops/freshmark-vps/nginx-rate-limits.conf`).

To require a lightweight account before commenting, set the following
variables (the auth switch must be available to both the build and the API
process; the mailer settings are runtime-only secrets):

```text
FRESHMARK_COMMENTS_AUTH=true
FRESHMARK_MAILER_ENDPOINT=https://mail.sunisalex.org/api/mail/comment-code
FRESHMARK_MAILER_TOKEN=<a long random secret shared with the mailer>
```

Registration requires a name, email, password, and one six-digit email code.
Passwords and codes are stored only as salted scrypt hashes. Codes expire after
ten minutes and are removed after five failed attempts. Successful registration
creates a 30-day server-side session referenced by a random `HttpOnly`,
`Secure`, `SameSite=Lax` cookie. Comment names and private email addresses come
from the authenticated account rather than browser-submitted identity fields.
All account, session, and comment requests run asynchronously after rendering.

`FRESHMARK_COMMENTS_EMAIL_VERIFICATION=true` remains a compatibility alias for
the auth switch, so existing deployments migrate without briefly disabling
protection. Prefer `FRESHMARK_COMMENTS_AUTH` for new configuration.

Comments publish immediately by default. To hold new comments for review, set
these Functions-scoped environment variables:

```text
FRESHMARK_COMMENTS_MODERATED=true
FRESHMARK_COMMENTS_ADMIN_TOKEN=<a long random secret>
```

List pending comments for an article:

```bash
curl -H "Authorization: Bearer $FRESHMARK_COMMENTS_ADMIN_TOKEN" \
  "https://example.com/api/comments/admin?path=/posts/my-first-note/"
```

Approve a comment by ID (use `"delete"` instead of `"approve"` to remove it):

```bash
curl -X PATCH \
  -H "Authorization: Bearer $FRESHMARK_COMMENTS_ADMIN_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"path":"/posts/my-first-note/","id":"COMMENT_ID","action":"approve"}' \
  "https://example.com/api/comments/admin"
```

Keep the admin token secret. Leave `FRESHMARK_COMMENTS` unset or set it to
`false` to omit the comment UI and public requests.

## Project map

```text
content/posts/       Markdown articles
theme/styles.css     Visual design
lib/markdown.mjs     Build-time Markdown pipeline
lib/responsive-images.mjs  Responsive image generation
theme/app.js         SPA navigation, search, tags, and reading progress
site.config.mjs      Site title, URL, author, and path settings
scripts/build.mjs    Static generator
scripts/build-worker.mjs  Parallel rendering and minification worker
scripts/new.mjs      Markdown template generator
scripts/editor.mjs   Local editor server (npm run editor)
editor/              Editor app: live preview, math, properties panel
lib/frontmatter.mjs  Frontmatter reading and minimal-diff writing
lib/editor-store.mjs Editor file operations inside content/posts
lib/editor-git.mjs   Git status, commit and push for the editor
templates/           Reusable Markdown templates
netlify/functions/   Optional serverless backends
netlify/lib/         Shared Functions data helpers
netlify.toml          Netlify build and Functions configuration
public/              Portable generated website
```

## Features

- Build-time `markdown-it` rendering with client-side KaTeX enhancement
- Pre-generated article and about pages
- SPA article navigation using pre-rendered HTML fragments
- Client-side full-text search from `search-index.json`
- Tags and filters
- Automatic table of contents and reading time
- Dark mode and reading progress
- Responsive AVIF/WebP images, captions, and a PhotoSwipe keyboard/touch-friendly gallery
- RSS, sitemap, robots.txt, and 404 page
- Draft support and configurable base paths
- Typora-style local editor with live LaTeX preview and generated frontmatter
- Raw Markdown downloads for every published article
- Installable PWA with versioned offline caching and app icons
- Optional non-blocking Netlify Functions site/article view counts
- Optional framework-free comments with pagination, rate limiting, and moderation
