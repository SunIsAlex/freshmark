import { promises as fs } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { createHash } from "node:crypto";
import { build as bundle } from "esbuild";
import CleanCSS from "clean-css";
import { minify as minifyJavaScript } from "terser";
import config from "../site.config.mjs";
import { BuildWorkerPool } from "../lib/build-worker-pool.mjs";
import { defaultLocale, interpolate, locales, localizedPath } from "../lib/i18n.mjs";
import { parseFrontmatter, renderSummary, searchTextFromMarkdown, summaryFromBody } from "../lib/markdown.mjs";
import { enhanceResponsiveImages } from "../lib/responsive-images.mjs";
import { buildContentIndexes, extractInternalPostLinks } from "../lib/content-index.mjs";
import { buildLocaleMapPayload, relatedPostsFor } from "../lib/knowledge-graph.mjs";
import { applyKeywordLinks, linkableTextFromMarkdown } from "../lib/keyword-links.mjs";
import { subjectLabel } from "../lib/subjects.mjs";
import {
  commentsAuthEnabled as resolveCommentsAuthEnabled,
  commentsEnabled as resolveCommentsEnabled,
  apiEnabled,
  pollsEnabled as resolvePollsEnabled,
  resolveBaseUrl,
} from "../lib/site-config.mjs";

const root = fileURLToPath(new URL("../", import.meta.url));
const contentDir = path.join(root, "content", "posts");
const themeDir = path.join(root, "theme");
const outputDir = path.join(root, "public");
const imageCacheDir = path.resolve(process.env.FRESHMARK_IMAGE_CACHE_DIR || path.join(root, ".freshmark-cache", "images"));
const buildArgs = process.argv.slice(2);
const optionValue = (name) => {
  const inline = buildArgs.find((argument) => argument.startsWith(`${name}=`));
  if (inline) return inline.slice(name.length + 1);
  const index = buildArgs.indexOf(name);
  return index >= 0 ? buildArgs[index + 1] : undefined;
};
const requestedPost = optionValue("--post");
const requestedPostSource = requestedPost ? (() => {
  const absolute = path.resolve(root, requestedPost);
  const relative = path.relative(contentDir, absolute);
  if (!relative || relative.startsWith("..") || path.isAbsolute(relative) || path.extname(relative).toLowerCase() !== ".md") {
    throw new Error("--post must reference a Markdown file inside content/posts");
  }
  return relative.split(path.sep).join("/");
})() : "";
let buildWorkers;
const currentYear = new Date().getUTCFullYear();
const basePath = `/${String(config.basePath || "").replace(/^\/+|\/+$/g, "")}`.replace(/^\/$/, "");
const baseUrl = resolveBaseUrl(config.baseUrl);
const viewsEnabled = apiEnabled();
const viewsEndpoint = "/api/views";
const commentsEnabled = resolveCommentsEnabled();
const commentsAuthEnabled = resolveCommentsAuthEnabled();
const pollsEnabled = resolvePollsEnabled() && (viewsEnabled || commentsEnabled || process.env.FRESHMARK_POLLS !== undefined);
const commentsListEndpoint = "/api/comments";
const commentsSubmitEndpoint = "/api/comments/submit";
const commentsAuthEndpoints = {
  session: "/api/auth/session",
  login: "/api/auth/login",
  logout: "/api/auth/logout",
  register: "/api/auth/register",
  verify: "/api/auth/register/verify",
};
let assetVersion = "";
const href = (value = "/") => `${basePath}${value.startsWith("/") ? value : `/${value}`}` || "/";
const assetHref = (value) => {
  const slash = value.lastIndexOf("/");
  const basename = value.slice(slash + 1);
  const versioned = assetVersion && /\.(?:js|css)$/.test(basename)
    ? basename.replace(/(\.js|\.css)$/, `.${assetVersion}$1`)
    : basename;
  return `${href(value.slice(0, slash + 1))}${versioned}`;
};
const absolute = (value) => new URL(href(value), baseUrl).href;
const localeHref = (locale, value = "/") => href(localizedPath(locale, value));
const localeAbsolute = (locale, value = "/") => absolute(localizedPath(locale, value));
const cleanCssOptions = { level: { 1: { specialComments: 0 }, 2: {} } };
const editorialStyles = await fs.readFile(path.join(themeDir, "editorial.css"), "utf8");
const criticalResult = new CleanCSS(cleanCssOptions).minify(`${await fs.readFile(path.join(themeDir, "critical.css"), "utf8")}\n${editorialStyles}`);
if (criticalResult.errors.length) throw new Error(`Critical CSS minification failed: ${criticalResult.errors.join(", ")}`);
const criticalCss = criticalResult.styles.replace("__FRESHMARK_ANTHROPIC_FONT__", href("/assets/fonts/anthropic-sans-variable.woff2"));
const coreClientMessageKeys = [
  "chooseSkin", "skinHeading", "modeHeading", "modeLight", "modeDark", "skinLabels",
  "searchPlaceholder", "noResults", "searchFailed", "minuteRead",
  "shareArticle", "shareCopied", "shareFailed",
  "articleImage", "openGallery", "revealAnswer", "hideAnswer", "contentDiffNotice",
];
const commentClientMessageKeys = [
  "commentsTitle", "submitComment", "submittingComment", "commentsLoading",
  "commentsEmpty", "commentsFailed", "commentPublished", "commentPending",
  "commentInvalid", "commentRateLimited", "commentSubmitFailed", "loadOlderComments",
  "authRequired",
];
const commentAuthClientMessageKeys = [
  "authLoggingIn", "authRegistering", "authVerifying", "authInvalidCredentials",
  "authAccountExists", "authCodeInvalid", "authCodeExpired", "authRateLimited",
  "authInvalid", "authUnavailable",
];
const serializedClientMessages = Object.fromEntries(Object.keys(locales).map((locale) => {
  const source = locales[locale];
  const keys = [
    ...coreClientMessageKeys,
    ...(commentsEnabled ? commentClientMessageKeys : []),
    ...(commentsEnabled && commentsAuthEnabled ? commentAuthClientMessageKeys : []),
  ];
  return [locale, JSON.stringify(Object.fromEntries(keys.map((key) => [key, source[key]])))];
}));
const brandIcon = (await fs.readFile(path.join(themeDir, "favicon.svg"), "utf8"))
  .replace("<svg ", '<svg class="brand-mark" width="28" height="28" aria-hidden="true" focusable="false" ');

const escapeHtml = (text = "") => String(text).replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;").replaceAll('"', "&quot;").replaceAll("'", "&#39;");
const formatDate = (locale, value) => new Intl.DateTimeFormat(locales[locale].language, { month: "short", day: "numeric", year: "numeric", timeZone: "UTC" }).format(new Date(`${value}T00:00:00Z`));
const formatLongDate = (locale, value) => new Intl.DateTimeFormat(locales[locale].language, { month: "long", day: "numeric", year: "numeric", timeZone: "UTC" }).format(new Date(`${value}T00:00:00Z`));
const formatMonth = (locale, value) => new Intl.DateTimeFormat(locales[locale].language, { year: "numeric", month: "long", timeZone: "UTC" }).format(new Date(`${value}-01T00:00:00Z`));
const formatMonthShort = (locale, value) => new Intl.DateTimeFormat(locales[locale].language, { month: "short", timeZone: "UTC" }).format(new Date(`${value}-01T00:00:00Z`));
const formatDay = (locale, value) => new Intl.DateTimeFormat(locales[locale].language, { month: "short", day: "numeric", timeZone: "UTC" }).format(new Date(`${value}T00:00:00Z`));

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

async function loadPosts(renderOnlySource = "") {
  const files = (await findMarkdownFiles(contentDir)).sort();
  const loadedPosts = await Promise.all(files.map(async (file) => {
    const sourceFile = file.split(path.sep).join("/");
    const source = await fs.readFile(path.join(contentDir, sourceFile), "utf8");
    const { data, body } = parseFrontmatter(source, sourceFile);
    if (data.draft === true && process.env.FRESHMARK_DRAFTS !== "true") return null;
    for (const key of ["title", "date"]) if (!data[key]) throw new Error(`${sourceFile}: missing ${key} in frontmatter`);
    const localizedFile = sourceFile.match(/\.([a-z]{2})\.md$/);
    const requestedLocale = String(data.lang || localizedFile?.[1] || defaultLocale).split("-")[0];
    const locale = locales[requestedLocale] ? requestedLocale : defaultLocale;
    const suffix = localizedFile && locales[localizedFile[1]] ? `.${localizedFile[1]}.md` : ".md";
    const date = String(data.date).slice(0, 10);
    const shouldRender = !renderOnlySource || sourceFile === renderOnlySource;
    const { html, headings, spaHtml, spaHeadings } = shouldRender
      ? await buildWorkers.run("render-markdown", { body, sourceFile, locale })
      : { html: "", headings: [], spaHtml: "", spaHeadings: [] };
    const words = body.replace(/[#*`>\[\]()_-]/g, " ").split(/\s+/).filter(Boolean).length;
    const relativeSlug = sourceFile.slice(0, -suffix.length).replace(/(^|\/)index$/, "");
    const summary = data.summary || data.description || summaryFromBody(body);
    const headingsText = headings.length
      ? headings.map((h) => h.text).join(" ")
      : [...body.matchAll(/^#{1,6}\s+(.+)$/gm)].map((m) => m[1]).join(" ");
    const explicitTerms = Array.isArray(data.terms) ? data.terms : (Array.isArray(data.aliases) ? data.aliases : []);
    return {
      slug: relativeSlug, sourceFile, locale, translationKey: data.translationKey || relativeSlug, alternate: data.alternate || "", title: data.title, date, summary,
      tags: Array.isArray(data.tags) ? data.tags : [], categories: Array.isArray(data.categories) ? data.categories : [], terms: explicitTerms, role: data.role || "", featured: data.featured === true,
      readingTime: Math.max(1, Math.ceil(words / 220)), html, headings, spaHtml, spaHeadings,
      headingsText,
      searchText: searchTextFromMarkdown(body),
      linkableText: linkableTextFromMarkdown(body),
      internalLinks: extractInternalPostLinks(body),
    };
  }));
  const posts = loadedPosts.filter(Boolean);
  const groups = new Map();
  const postsByPath = new Map();
  for (const post of posts) {
    if (!groups.has(post.translationKey)) groups.set(post.translationKey, new Map());
    groups.get(post.translationKey).set(post.locale, post);
    postsByPath.set(localizedPath(post.locale, `/posts/${post.slug}/`), post);
  }
  for (const post of posts) {
    post.translations = groups.get(post.translationKey);
    const alternateLocale = locales[post.locale].alternate;
    const explicitAlternate = post.alternate ? postsByPath.get(post.alternate) : null;
    const alternatePost = post.translations.get(alternateLocale)
      || (explicitAlternate?.locale === alternateLocale ? explicitAlternate : null);
    post.hasTranslation = Boolean(alternatePost);
    post.alternatePath = alternatePost ? localizedPath(alternateLocale, `/posts/${alternatePost.slug}/`) : localizedPath(alternateLocale, "/");
  }
  return posts.sort((a, b) => b.date.localeCompare(a.date));
}

const searchIcon = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true"><circle cx="11" cy="11" r="6.5" stroke="currentColor" stroke-width="1.8"/><path d="m16 16 4 4" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>';
const paletteIcon = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M12 3.5a8.5 8.5 0 1 0 0 17c1.2 0 1.9-.8 1.9-1.8 0-1.3-1-1.6-1-2.7 0-1 .8-1.7 1.8-1.7h2.1a3.7 3.7 0 0 0 3.7-3.7C20.5 6.8 16.7 3.5 12 3.5Z" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"/><circle cx="7.8" cy="11.5" r="1.3" fill="currentColor"/><circle cx="10.5" cy="7.6" r="1.3" fill="currentColor"/><circle cx="15.2" cy="8.2" r="1.3" fill="currentColor"/></svg>';
// The default skin lives in the critical CSS; the others load from skins.css only when chosen.
const skinNames = ["typora", "github", "news", "paper", "terminal"];
const moonIcon = '<svg data-theme-icon width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M20 15.1A8.5 8.5 0 0 1 8.9 4a8.5 8.5 0 1 0 11.1 11.1Z" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"/></svg>';

function header(locale, alternatePath = localizedPath(locales[locale].alternate, "/")) {
  const messages = locales[locale];
  const alternate = locales[messages.alternate];
  return `<header class="container header"><a class="brand" href="${localeHref(locale, "/")}" aria-label="${escapeHtml(config.title)}">${brandIcon}${escapeHtml(config.title)}</a><nav class="nav" aria-label="${escapeHtml(messages.mainNavigation)}"><a href="${localeHref(locale, "/#writing")}">${escapeHtml(messages.writing)}</a><a href="${localeHref(locale, "/timeline/")}">${escapeHtml(messages.timeline)}</a><a href="${localeHref(locale, "/map/")}">${escapeHtml(messages.knowledgeMap)}</a><a href="${localeHref(locale, "/about/")}">${escapeHtml(messages.about)}</a><a href="${localeHref(locale, "/rss.xml")}">RSS</a><a class="language-switch" href="${href(alternatePath)}" hreflang="${alternate.language}" lang="${alternate.language}" data-no-spa>${escapeHtml(messages.switchLabel)}</a><button class="icon-btn" type="button" data-search-open aria-label="${escapeHtml(messages.openSearch)}">${searchIcon}</button><button class="icon-btn" type="button" data-theme-toggle aria-label="${escapeHtml(messages.switchTheme)}">${moonIcon}</button><div class="skin-picker"><button class="icon-btn" type="button" data-skin-toggle aria-expanded="false" aria-label="${escapeHtml(messages.chooseSkin)}">${paletteIcon}</button></div></nav></header>`;
}

function footer(locale) {
  const messages = locales[locale];
  const views = viewsEnabled ? `<span class="view-count" data-site-view-count hidden>${escapeHtml(messages.siteViews)} <strong data-site-views></strong></span>` : "";
  const bilibiliLink = config.bilibiliUrl ? `<a href="${escapeHtml(config.bilibiliUrl)}" target="_blank" rel="noopener noreferrer">${escapeHtml(messages.bilibili)}</a>` : "";
  return `<footer class="container footer"><div class="footer-copy"><span>© ${currentYear} ${escapeHtml(config.title)}. ${escapeHtml(messages.footerNote)}</span>${views}</div><div class="footer-links"><a href="${localeHref(locale, "/timeline/")}">${escapeHtml(messages.timeline)}</a><a href="${localeHref(locale, "/map/")}">${escapeHtml(messages.knowledgeMap)}</a><a href="${localeHref(locale, "/about/")}">${escapeHtml(messages.about)}</a>${bilibiliLink}<a href="${localeHref(locale, "/rss.xml")}">RSS</a><a href="#">${escapeHtml(messages.top)}</a></div></footer>`;
}

function searchModal(locale) {
  const messages = locales[locale];
  return `<div class="search-modal" data-search-modal role="dialog" aria-modal="true" aria-label="${escapeHtml(messages.searchArticles)}" hidden><div class="search-panel"><div class="search-field">${searchIcon}<input data-search-input placeholder="${escapeHtml(messages.searchPlaceholder)}" aria-label="${escapeHtml(messages.searchArticles)}" autocomplete="off"><button type="button" data-search-close aria-label="${escapeHtml(messages.closeSearch)}">Esc</button></div><div class="search-results" data-search-results></div></div></div>`;
}

function page({ locale = defaultLocale, title, description, content, article = false, pathName = "/", alternatePath = localizedPath(locales[locale].alternate, "/"), hasAlternate = true }) {
  const messages = locales[locale];
  const alternateLocale = messages.alternate;
  const alternate = locales[alternateLocale];
  const pageDescription = description || messages.siteDescription;
  const fullTitle = title ? `${escapeHtml(title)} — ${escapeHtml(config.title)}` : `${escapeHtml(config.title)} — ${escapeHtml(messages.siteDescription)}`;
  const stylesUrl = assetHref("/assets/styles.css");
  const deferredStyles = `<link rel="modulepreload" href="${assetHref("/assets/app.js")}"><link rel="stylesheet" href="${stylesUrl}" media="print" onload="this.onload=null;this.media='all'"><noscript><link rel="stylesheet" href="${stylesUrl}"></noscript>`;
  const defaultPath = locale === defaultLocale ? pathName : alternatePath;
  const alternateLink = hasAlternate ? `<link rel="alternate" hreflang="${alternate.language}" href="${absolute(alternatePath)}">` : "";
  return `<!doctype html><html lang="${escapeHtml(messages.language)}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="theme-color" content="${escapeHtml(config.themeColor)}"><meta name="apple-mobile-web-app-capable" content="yes"><meta name="apple-mobile-web-app-status-bar-style" content="black-translucent"><meta name="apple-mobile-web-app-title" content="${escapeHtml(config.title)}"><title>${fullTitle}</title><meta name="description" content="${escapeHtml(pageDescription)}"><link rel="canonical" href="${absolute(pathName)}"><link rel="alternate" hreflang="${messages.language}" href="${absolute(pathName)}">${alternateLink}<link rel="alternate" hreflang="x-default" href="${absolute(defaultPath)}"><link rel="manifest" href="${localeHref(locale, "/manifest.webmanifest")}"><link rel="icon" href="${href("/favicon.svg")}" type="image/svg+xml"><link rel="apple-touch-icon" href="${href("/icons/apple-touch-icon.png")}"><link rel="alternate" type="application/rss+xml" title="${escapeHtml(config.title)} RSS" href="${localeHref(locale, "/rss.xml")}"><script>try{var d=document.documentElement,s=localStorage.getItem('freshmark-skin');d.dataset.theme=localStorage.getItem('freshmark-theme')||'';if(/^(${skinNames.join("|")})$/.test(s)){var l=document.createElement('link');l.rel='stylesheet';l.href=${JSON.stringify(assetHref("/assets/skins.css"))};l.setAttribute('blocking','render');l.setAttribute('data-skin-styles','');document.head.appendChild(l);d.dataset.skin=s}}catch(e){}</script><style data-critical>${criticalCss}</style>${deferredStyles}</head><body><div class="site-shell"><div class="ambient"></div>${article ? '<div class="reading-progress" data-reading-progress></div>' : ""}${header(locale, alternatePath)}${content}${footer(locale)}</div>${searchModal(locale)}<script>window.FRESHMARK={basePath:${JSON.stringify(basePath)},title:${JSON.stringify(config.title)},locale:${JSON.stringify(locale)},language:${JSON.stringify(messages.language)},messages:${serializedClientMessages[locale]},localeRoot:${JSON.stringify(localeHref(locale, "/"))},alternateRoot:${JSON.stringify(localeHref(alternateLocale, "/"))},postsRoot:${JSON.stringify(localeHref(locale, "/posts/"))},searchIndexPath:${JSON.stringify(localeHref(locale, "/search-index.json"))},assetVersion:${JSON.stringify(assetVersion)},skinStyles:${JSON.stringify(assetHref("/assets/skins.css"))},views:${JSON.stringify({ enabled: viewsEnabled, endpoint: viewsEndpoint })},comments:${JSON.stringify({ enabled: commentsEnabled, auth: commentsAuthEnabled, listEndpoint: commentsListEndpoint, submitEndpoint: commentsSubmitEndpoint, authEndpoints: commentsAuthEndpoints })},poll:${JSON.stringify({ enabled: pollsEnabled, endpoint: "/api/poll" })}};</script><script type="module" src="${assetHref("/assets/app.js")}"></script><script type="module" src="${assetHref("/assets/xuan-loader.js")}"></script></body></html>`;
}

function webManifest(locale = defaultLocale) {
  const messages = locales[locale];
  return JSON.stringify({
    id: localeHref(locale, "/"),
    name: config.title,
    short_name: config.title,
    description: messages.siteDescription,
    lang: messages.language,
    start_url: localeHref(locale, "/"),
    scope: localeHref(locale, "/"),
    display: "standalone",
    background_color: config.backgroundColor,
    theme_color: config.themeColor,
    icons: [
      { src: href("/icons/icon-192.png"), sizes: "192x192", type: "image/png", purpose: "any maskable" },
      { src: href("/icons/icon-512.png"), sizes: "512x512", type: "image/png", purpose: "any maskable" },
    ],
  });
}

function pageFragment(html, { locale = defaultLocale, title, description, pathName = "/", article = false, alternatePath = localizedPath(locales[locale].alternate, "/") }) {
  const content = html.match(/<main[\s\S]*<\/main>/)?.[0];
  if (!content) throw new Error(`Could not extract main content for ${pathName}`);
  const pageTitle = title ? `${title} — ${config.title}` : `${config.title} — ${locales[locale].siteDescription}`;
  return `<meta data-freshmark-page data-title="${escapeHtml(pageTitle)}" data-description="${escapeHtml(description || locales[locale].siteDescription)}" data-canonical="${absolute(pathName)}" data-alternate="${absolute(alternatePath)}" data-article="${article}">${content}`;
}

function displaySubjects(post) {
  if (post.categories.length) return post.categories;
  return [subjectLabel(post.sourceFile.split("/")[0], post.locale)];
}

async function homePage(locale, posts, { mathOutput = "html", fragment = false } = {}) {
  const messages = locales[locale];
  const featured = posts.find((post) => post.featured) || posts[0];
  const categories = [...new Set(posts.flatMap(displaySubjects))];
  const cardMathOutput = mathOutput === "source" ? "source" : "mathml";
  const cards = (await Promise.all(posts.map(async (post, index) => `<a class="post-card" href="${localeHref(locale, `/posts/${post.slug}/`)}" data-post-card data-subject="${escapeHtml(post.sourceFile.split("/")[0])}" data-tags="${escapeHtml(displaySubjects(post).join("|"))}"><span class="post-number" aria-hidden="true">${String(index + 1).padStart(2, "0")}</span><div class="post-card-copy"><span class="post-subject">${escapeHtml(displaySubjects(post).join(" / "))}</span><h3>${escapeHtml(post.title)}</h3><p>${await renderSummary(post.summary, { links: false, mathOutput: cardMathOutput })}</p></div><time class="post-date" datetime="${post.date}" data-label="${escapeHtml(messages.dateLabel)}">${formatDate(locale, post.date)}</time><span class="post-arrow" aria-hidden="true">→</span></a>`))).join("");
  const featuredSummary = await renderSummary(featured.summary, { mathOutput: cardMathOutput });
  const diagram = `<svg viewBox="0 0 480 400" fill="none" preserveAspectRatio="xMidYMid slice" aria-hidden="true" focusable="false"><defs><linearGradient id="fm-prism" x1="0" y1="0" x2="1" y2="1"><stop class="g1"/><stop class="g2" offset="1"/></linearGradient></defs><g stroke="currentColor" stroke-width=".8"><path opacity=".12" d="M0 80H480M0 160H480M0 240H480M0 320H480M80 0V400M160 0V400M240 0V400M320 0V400M400 0V400"/><path opacity=".25" d="M25 240H455M240 25V375"/><circle class="spin" cx="240" cy="200" r="168" stroke-dasharray="2 9" opacity=".35"/><ellipse cx="240" cy="200" rx="178" ry="147.255" transform="rotate(-32 240 200)" stroke="url(#fm-prism)" stroke-width="1.6"/><ellipse cx="240" cy="200" rx="140" ry="97.980" transform="rotate(-32 240 200)" opacity=".45"/><ellipse cx="240" cy="200" rx="100" ry="52" transform="rotate(-32 240 200)" opacity=".2"/><path d="M89 294L391 106" stroke="url(#fm-prism)" stroke-dasharray="4 5"/></g><g class="orbit"><circle cx="240" cy="32" r="10" fill="var(--accent-2)" opacity=".25"/><circle cx="240" cy="32" r="4" fill="var(--accent-2)"/></g><g fill="var(--accent-2)"><circle cx="325" cy="147" r="12" opacity=".25"/><circle cx="325" cy="147" r="5"/><circle cx="391" cy="106" r="3.5"/><circle cx="155" cy="253" r="3.5"/></g></svg>`;
  const featuredHref = localeHref(locale, `/posts/${featured.slug}/`);
  const bilibiliHeroLink = config.bilibiliUrl ? ` · <a class="timeline-entry-link" href="${escapeHtml(config.bilibiliUrl)}" target="_blank" rel="noopener noreferrer">${escapeHtml(messages.bilibili)} ↗</a>` : "";
  const content = `<main><section class="container hero"><h1>${escapeHtml(messages.heroLead)} <em>${escapeHtml(messages.heroEmphasis)}</em></h1><div class="hero-copy"><p class="eyebrow">${escapeHtml(messages.tagline)}</p><p class="hero-intro">${escapeHtml(messages.intro)}</p><button class="search-trigger" type="button" data-search-open>${searchIcon}<span>${escapeHtml(messages.searchArchive)}</span><kbd>⌘ K</kbd></button><p class="issue-count"><strong>${posts.length}</strong> ${escapeHtml(messages.notebookCount)} · <a class="timeline-entry-link" href="${localeHref(locale, "/timeline/")}">${escapeHtml(messages.timeline)} →</a> · <a class="timeline-entry-link" href="${localeHref(locale, "/map/")}">${escapeHtml(messages.knowledgeMap)} →</a>${bilibiliHeroLink}</p></div></section><section class="container featured" aria-label="${escapeHtml(messages.featuredArticle)}"><figure class="lab-diagram">${diagram}<figcaption>${escapeHtml(messages.diagramCaption)}</figcaption></figure><div class="featured-copy"><span class="meta">${escapeHtml(messages.featured)} · ${escapeHtml(displaySubjects(featured).join(" / "))} · ${escapeHtml(interpolate(messages.minuteRead, { minutes: featured.readingTime }))}</span><h2><a href="${featuredHref}">${escapeHtml(featured.title)}</a></h2><p>${featuredSummary}</p><a class="read-link" href="${featuredHref}">${escapeHtml(messages.readEssay)} <span aria-hidden="true">→</span></a></div></section><section class="container post-section" id="writing"><div class="section-head"><div><p class="eyebrow">${escapeHtml(messages.indexLabel)}</p><h2>${escapeHtml(messages.recentWriting)}<span class="archive-count"> / ${String(posts.length).padStart(2, "0")}</span></h2></div><div class="tag-row" aria-label="${escapeHtml(messages.filterByCategory)}"><button class="tag-filter active" type="button" data-tag="__all__">${escapeHtml(messages.all)}</button>${categories.map((category) => `<button class="tag-filter" type="button" data-tag="${escapeHtml(category)}">${escapeHtml(category)}</button>`).join("")}</div></div><div class="post-list" data-post-list>${cards}<p class="empty" data-filter-empty hidden>${escapeHtml(messages.emptyCategory)}</p></div></section></main>`;
  if (fragment) return content;
  const pathName = localizedPath(locale, "/");
  return page({ locale, content, pathName, alternatePath: localizedPath(messages.alternate, "/") });
}

async function timelinePage(locale, posts, { mathOutput = "html", fragment = false } = {}) {
  const messages = locales[locale];
  const categories = [...new Set(posts.flatMap(displaySubjects))];
  const cardMathOutput = mathOutput === "source" ? "source" : "mathml";
  const byYear = new Map();
  let totalMonths = 0;
  for (const post of posts) {
    const year = post.date.slice(0, 4);
    const yearMonth = post.date.slice(0, 7);
    if (!byYear.has(year)) byYear.set(year, new Map());
    const months = byYear.get(year);
    if (!months.has(yearMonth)) {
      months.set(yearMonth, []);
      totalMonths += 1;
    }
    months.get(yearMonth).push(post);
  }
  const tocLinks = [];
  const yearSections = [];
  for (const [year, months] of byYear) {
    let yearTotal = 0;
    for (const items of months.values()) yearTotal += items.length;
    tocLinks.push(`<a class="toc-level-2" href="#year-${year}">${escapeHtml(year)} <span class="timeline-toc-count">(${yearTotal})</span></a>`);
    const monthBlocks = [];
    for (const [yearMonth, monthPosts] of months) {
      tocLinks.push(`<a class="toc-level-3" href="#month-${yearMonth}">${escapeHtml(formatMonthShort(locale, yearMonth))} <span class="timeline-toc-count">(${monthPosts.length})</span></a>`);
      const items = (await Promise.all(monthPosts.map(async (post) => `<li class="timeline-item" data-post-card data-subject="${escapeHtml(post.sourceFile.split("/")[0])}" data-tags="${escapeHtml(displaySubjects(post).join("|"))}"><a class="timeline-card" href="${localeHref(locale, `/posts/${post.slug}/`)}"><time class="timeline-date" datetime="${post.date}">${escapeHtml(formatDay(locale, post.date))}</time><div class="timeline-body"><div class="timeline-meta"><span class="post-subject">${escapeHtml(displaySubjects(post).join(" / "))}</span><span>${escapeHtml(interpolate(messages.minuteRead, { minutes: post.readingTime }))}</span></div><h4>${escapeHtml(post.title)}</h4><p>${await renderSummary(post.summary, { links: false, mathOutput: cardMathOutput })}</p></div></a></li>`))).join("");
      monthBlocks.push(`<div class="timeline-month" data-timeline-group><h3 class="timeline-month-title" id="month-${yearMonth}"><span>${escapeHtml(formatMonth(locale, yearMonth))}</span><span class="timeline-count">${escapeHtml(interpolate(messages.timelineCount, { count: monthPosts.length }))}</span></h3><ol class="timeline-list">${items}</ol></div>`);
    }
    yearSections.push(`<section class="timeline-year" data-timeline-group><header class="timeline-year-head"><h2 id="year-${year}">${escapeHtml(year)}</h2><span class="timeline-count">${escapeHtml(interpolate(messages.timelineCount, { count: yearTotal }))}</span></header>${monthBlocks.join("")}</section>`);
  }
  const dek = interpolate(messages.timelineDek, { count: posts.length, months: totalMonths });
  const content = `<main><header class="container article-header"><a class="back-link" href="${localeHref(locale, "/")}">${escapeHtml(messages.backToWriting)}</a><p class="eyebrow article-subject">${escapeHtml(messages.timelineEyebrow)}</p><h1>${escapeHtml(messages.timelineTitle)}</h1><p class="article-dek">${escapeHtml(dek)}</p><div class="tag-row timeline-filters" aria-label="${escapeHtml(messages.filterByCategory)}"><button class="tag-filter active" type="button" data-tag="__all__">${escapeHtml(messages.all)}</button>${categories.map((category) => `<button class="tag-filter" type="button" data-tag="${escapeHtml(category)}">${escapeHtml(category)}</button>`).join("")}</div></header><div class="article-wrap timeline-wrap"><aside class="toc"><div class="toc-head"><p>${escapeHtml(messages.timelineJump)}</p><button class="toc-toggle" type="button" data-toc-toggle aria-expanded="false" aria-label="${escapeHtml(messages.toggleToc)}"><span class="toc-toggle-label">${escapeHtml(messages.timelineJump)}</span><span class="toc-toggle-icon" aria-hidden="true"></span></button></div><nav class="toc-links" data-toc-links aria-label="${escapeHtml(messages.timelineJump)}">${tocLinks.join("")}</nav></aside><div class="timeline" data-post-list>${yearSections.join("")}<p class="empty" data-filter-empty hidden>${escapeHtml(messages.emptyCategory)}</p></div></div></main>`;
  if (fragment) return content;
  const pathName = localizedPath(locale, "/timeline/");
  return page({ locale, title: messages.timeline, description: dek, content, pathName, alternatePath: localizedPath(messages.alternate, "/timeline/") });
}

async function relatedNotesSection(post, { related = [] } = {}) {
  if (!related.length) return "";
  const messages = locales[post.locale];
  const cards = related.map(({ post: target, score, sharedTerms = [] }) => {
    const pct = Math.round(score * 100);
    const subject = target.sourceFile.split("/")[0];
    const scoreBadge = pct > 0
      ? `<span class="related-score">${escapeHtml(interpolate(messages.relatedSimilarity, { score: pct }))}</span>`
      : "";
    const chipSource = target.tags.length ? target.tags : sharedTerms;
    const chips = chipSource.slice(0, 3).map((tag) => `<span class="related-tag">${escapeHtml(tag)}</span>`).join("");
    return `<a class="related-card" href="${localeHref(post.locale, `/posts/${target.slug}/`)}" data-subject="${escapeHtml(subject)}"><div class="related-card-top"><span>${escapeHtml(displaySubjects(target).join(" / "))}</span>${scoreBadge}</div><h3>${escapeHtml(target.title)}</h3>${chips ? `<div class="related-tags">${chips}</div>` : ""}<div class="related-card-foot"><time datetime="${target.date}">${escapeHtml(formatDate(post.locale, target.date))}</time><span>${escapeHtml(interpolate(messages.minuteRead, { minutes: target.readingTime }))}</span></div></a>`;
  }).join("");
  const mapFocusHref = `${localeHref(post.locale, "/map/")}?focus=${encodeURIComponent(post.slug)}`;
  return `<section class="related-notes" aria-labelledby="related-notes-heading"><div class="related-head"><div><p class="eyebrow">${escapeHtml(messages.relatedEyebrow)}</p><h2 id="related-notes-heading">${escapeHtml(messages.relatedTitle)}</h2></div><a class="related-map-link" href="${mapFocusHref}">${escapeHtml(messages.relatedExploreMap)}</a></div><div class="related-grid">${cards}</div></section>`;
}

function mapPage(locale, posts, mapPayload, { fragment = false } = {}) {
  const messages = locales[locale];
  const subjectColors = {
    math: "#a9502f",
    physics: "#396d94",
    chemistry: "#2d7a64",
    biology: "#488147",
    chinese: "#9a6835",
    technology: "#59559a",
    english: "#ab4a5d",
    android: "#637c34",
  };
  const subjects = [...new Set(posts.map((post) => post.sourceFile.split("/")[0]))];
  const dek = mapPayload
    ? interpolate(messages.mapDek, { count: mapPayload.nodes.length, edges: mapPayload.edges.length, model: mapPayload.model })
    : messages.mapEmpty;
  const filterButtons = subjects.map((subject) => {
    const color = subjectColors[subject] || "#5e5d59";
    return `<button class="map-filter-btn" type="button" data-map-subject="${escapeHtml(subject)}"><span class="map-dot" style="background:${color}"></span>${escapeHtml(subjectLabel(subject, locale))}</button>`;
  }).join("");
  const body = mapPayload
    ? `<section class="container map-shell" data-knowledge-map data-map-src="${localeHref(locale, "/knowledge-map.json")}" data-label-empty-title="${escapeHtml(messages.mapInspectorEmptyTitle)}" data-label-empty-body="${escapeHtml(messages.mapInspectorEmptyBody)}" data-label-neighbors="${escapeHtml(messages.mapNeighborsTitle)}" data-label-open="${escapeHtml(messages.mapOpenArticle)}" data-label-count="${escapeHtml(messages.mapNodeCount)}" data-label-minute-read="${escapeHtml(messages.minuteRead)}" data-label-failed="${escapeHtml(messages.mapLoadFailed)}" data-label-hint="${escapeHtml(messages.mapHint)}" data-label-hint-touch="${escapeHtml(messages.mapHintTouch)}" data-label-peek-details="${escapeHtml(messages.mapPeekDetails)}" data-label-peek-read="${escapeHtml(messages.mapPeekRead)}" data-label-close="${escapeHtml(messages.mapClose)}"><div class="map-toolbar"><div class="map-filters" aria-label="${escapeHtml(messages.filterByCategory)}"><button class="map-filter-btn active" type="button" data-map-subject="__all__">${escapeHtml(messages.all)}</button>${filterButtons}</div><div class="map-controls"><input class="map-search" type="search" data-map-search placeholder="${escapeHtml(messages.mapSearchPlaceholder)}" aria-label="${escapeHtml(messages.mapSearchPlaceholder)}"></div></div><div class="map-layout"><div class="map-stage" data-map-stage><canvas data-map-canvas aria-label="${escapeHtml(messages.mapTitle)}"></canvas><p class="map-status" data-map-status>${escapeHtml(messages.mapLoading)}</p><div class="map-stage-top"><span class="map-count-badge" data-map-count></span><div class="map-zoom-group" role="group" aria-label="${escapeHtml(messages.mapTitle)}"><button class="map-zoom-btn" type="button" data-map-zoom="in" aria-label="${escapeHtml(messages.mapZoomIn)}">+</button><button class="map-zoom-btn" type="button" data-map-zoom="out" aria-label="${escapeHtml(messages.mapZoomOut)}">−</button><button class="map-zoom-btn" type="button" data-map-orbit aria-label="${escapeHtml(messages.mapAutoRotate)}" aria-pressed="true" title="${escapeHtml(messages.mapAutoRotate)}">⟳</button><button class="map-zoom-btn" type="button" data-map-zoom="reset" aria-label="${escapeHtml(messages.mapResetView)}" title="${escapeHtml(messages.mapResetView)}">↺</button></div></div><div class="map-hud"><span data-map-hint>${escapeHtml(messages.mapHint)}</span></div><div class="map-peek" data-map-peek hidden></div></div><aside class="map-inspector" data-map-inspector aria-live="polite"><div class="map-inspector-empty"><h3>${escapeHtml(messages.mapInspectorEmptyTitle)}</h3><p>${escapeHtml(messages.mapInspectorEmptyBody)}</p></div></aside></div></section>`
    : `<section class="container map-shell"><p class="empty">${escapeHtml(messages.mapEmpty)}</p></section>`;
  const content = `<main><header class="container article-header map-page-header"><a class="back-link" href="${localeHref(locale, "/")}">${escapeHtml(messages.backToWriting)}</a><p class="eyebrow article-subject">${escapeHtml(messages.mapEyebrow)}</p><h1>${escapeHtml(messages.mapTitle)}</h1><p class="article-dek">${escapeHtml(dek)}</p></header>${body}</main>`;
  if (fragment) return content;
  const pathName = localizedPath(locale, "/map/");
  return page({ locale, title: messages.knowledgeMap, description: dek, content, pathName, alternatePath: localizedPath(messages.alternate, "/map/") });
}

async function postPage(post, { mathOutput = "hybrid", fragment = false, related = [], keywordIndex = null, localePostMap = null } = {}) {
  const messages = locales[post.locale];
  const headings = mathOutput === "source" ? post.spaHeadings : post.headings;
  const rawArticleHtml = mathOutput === "source" ? post.spaHtml : post.html;
  const articleHtml = applyKeywordLinks(rawArticleHtml, {
    keywordIndex,
    post,
    localePostMap,
    localeHref,
    titlePrefix: messages.keywordLinkPrefix || "",
  });
  const toc = headings.map((heading) => `<a class="toc-level-${heading.level}" href="#${heading.id}">${heading.html || escapeHtml(heading.text)}</a>`).join("");
  const tags = post.tags.map(escapeHtml).join(" · ");
  const views = viewsEnabled ? `<span class="view-count" data-article-view-count hidden>${escapeHtml(messages.articleViews)} <strong data-article-views></strong></span>` : "";
  const authPanel = commentsAuthEnabled
    ? `<div class="comment-auth" data-comment-auth><p class="comment-auth-status" data-auth-loading>${escapeHtml(messages.authLoading)}</p><div data-auth-guest hidden><form class="comment-auth-form" data-auth-login><h3>${escapeHtml(messages.authLoginTitle)}</h3><label>${escapeHtml(messages.authEmail)}<input name="email" type="email" required maxlength="254" autocomplete="email"></label><label>${escapeHtml(messages.authPassword)}<input name="password" type="password" required maxlength="128" autocomplete="current-password"></label><div class="comment-form-foot"><p class="comment-form-status" data-auth-login-status role="status"></p><button type="submit">${escapeHtml(messages.authLogin)}</button></div></form><details class="comment-register"><summary>${escapeHtml(messages.authRegisterTitle)}</summary><form class="comment-auth-form" data-auth-register><label>${escapeHtml(messages.commentName)}<input name="name" required maxlength="40" autocomplete="name"></label><label>${escapeHtml(messages.authEmail)}<input name="email" type="email" required maxlength="254" autocomplete="email"></label><label>${escapeHtml(messages.authPassword)}<input name="password" type="password" required minlength="8" maxlength="128" autocomplete="new-password"></label><p class="comment-auth-hint">${escapeHtml(messages.authPasswordHint)}</p><div class="comment-form-foot"><p class="comment-form-status" data-auth-register-status role="status"></p><button type="submit">${escapeHtml(messages.authRegister)}</button></div></form></details></div><form class="comment-auth-form" data-auth-verify hidden><p>${escapeHtml(messages.authCodeSent)}</p><label>${escapeHtml(messages.authVerificationCode)}<input name="code" inputmode="numeric" autocomplete="one-time-code" pattern="[0-9]{6}" minlength="6" maxlength="6" required></label><div class="comment-form-foot"><p class="comment-form-status" data-auth-verify-status role="status"></p><button type="submit">${escapeHtml(messages.authVerify)}</button></div></form><div class="comment-auth-user" data-auth-user hidden><p>${escapeHtml(messages.authLoggedInAs)} <strong data-auth-user-name></strong> <span data-auth-user-email></span></p><button type="button" data-auth-logout>${escapeHtml(messages.authLogout)}</button></div></div>`
    : "";
  const identityFields = commentsAuthEnabled
    ? ""
    : `<div class="comment-fields"><label>${escapeHtml(messages.commentName)}<input name="name" required maxlength="40" autocomplete="name"></label><label>${escapeHtml(messages.commentEmail)}<input name="email" type="email" maxlength="254" autocomplete="email"></label></div>`;
  const commentsIntro = commentsAuthEnabled ? messages.commentsAuthIntro : messages.commentsIntro;
  const comments = commentsEnabled ? `<section class="comments container" data-comments data-comments-path="${escapeHtml(localizedPath(post.locale, `/posts/${post.slug}/`))}"><div class="comments-head"><div><p class="eyebrow">${escapeHtml(messages.commentsTitle)}</p><h2 data-comments-title>${escapeHtml(messages.commentsTitle)}</h2></div><p>${escapeHtml(commentsIntro)}</p></div><div class="comment-list" data-comment-list aria-live="polite"><p class="comment-state" data-comment-state>${escapeHtml(messages.commentsLoading)}</p></div><button class="comment-more" type="button" data-comments-more hidden>${escapeHtml(messages.loadOlderComments)}</button>${authPanel}<form class="comment-form" data-comment-form${commentsAuthEnabled ? " hidden" : ""}>${identityFields}<label>${escapeHtml(messages.commentBody)}<textarea name="body" required minlength="2" maxlength="2000" rows="5" placeholder="${escapeHtml(messages.commentPlaceholder)}"></textarea></label><p class="comment-markdown-hint">${escapeHtml(messages.commentMarkdownHint)}</p><label class="comment-honeypot" aria-hidden="true">Website<input name="website" tabindex="-1" autocomplete="off"></label><div class="comment-form-foot"><p class="comment-form-status" data-comment-form-status role="status"></p><button type="submit" data-comment-submit>${escapeHtml(messages.submitComment)}</button></div></form></section>` : "";
  const relatedHtml = await relatedNotesSection(post, { related, mathOutput });
  const content = `<main><header class="container article-header"><a class="back-link" href="${localeHref(post.locale, "/")}">${escapeHtml(messages.backToWriting)}</a><p class="eyebrow article-subject">${escapeHtml(displaySubjects(post).join(" / "))}</p><h1>${escapeHtml(post.title)}</h1><p class="article-dek">${await renderSummary(post.summary, { mathOutput })}</p><div class="article-meta"><time datetime="${post.date}">${formatLongDate(post.locale, post.date)}</time><span>${escapeHtml(interpolate(messages.minuteRead, { minutes: post.readingTime }))}</span>${tags ? `<span>${tags}</span>` : ""}${views}<a href="index.md" download>${escapeHtml(messages.downloadMarkdown)}</a><button class="article-share" type="button" data-share-article data-share-title="${escapeHtml(post.title)}" data-share-text="${escapeHtml(post.summary)}"><span data-share-label>${escapeHtml(messages.shareArticle)}</span></button><output class="visually-hidden" data-share-status role="status" aria-live="polite"></output></div></header><div class="article-wrap"><aside class="toc"><div class="toc-head"><p>${escapeHtml(messages.onThisPage)}</p><button class="toc-toggle" type="button" data-toc-toggle aria-expanded="false" aria-label="${escapeHtml(messages.toggleToc)}"><span class="toc-toggle-label">${escapeHtml(messages.tableOfContents)}</span><span class="toc-toggle-icon" aria-hidden="true"></span></button></div><nav class="toc-links" data-toc-links aria-label="${escapeHtml(messages.tableOfContents)}">${toc}</nav></aside><article class="prose">${articleHtml}</article></div>${relatedHtml}${comments}</main>`;
  if (fragment) return content;
  const pathName = localizedPath(post.locale, `/posts/${post.slug}/`);
  return page({ locale: post.locale, title: post.title, description: post.summary, content, article: true, pathName, alternatePath: post.alternatePath, hasAlternate: post.hasTranslation });
}

function aboutPage(locale) {
  const messages = locales[locale];
  const content = `<main><header class="container article-header"><p class="eyebrow">${escapeHtml(messages.aboutEyebrow)}</p><h1>${escapeHtml(messages.aboutTitle)}</h1><p class="article-dek">${escapeHtml(messages.aboutDek)}</p></header><div class="article-wrap"><aside class="toc"><p>${escapeHtml(messages.aboutIdea)}</p><a href="#principles">${escapeHtml(messages.principles)}</a><a href="#contact">${escapeHtml(messages.sayHello)}</a></aside><article class="prose"><p>${escapeHtml(messages.aboutBody)}</p><h2 id="principles">${escapeHtml(messages.principles)}</h2><ul>${messages.principleItems.map((item) => `<li>${escapeHtml(item)}</li>`).join("")}</ul><h2 id="contact">${escapeHtml(messages.sayHello)}</h2><p>${escapeHtml(messages.contactBody)}</p></article></div></main>`;
  const pathName = localizedPath(locale, "/about/");
  return page({ locale, title: messages.about, description: messages.aboutDek, content, pathName, alternatePath: localizedPath(messages.alternate, "/about/") });
}

async function write(relative, content) {
  const target = path.join(outputDir, relative);
  await fs.mkdir(path.dirname(target), { recursive: true });
  if (relative.endsWith(".html")) content = await buildWorkers.run("minify-html", { html: content });
  await fs.writeFile(target, content);
}

async function outputVersion() {
  const files = [];
  const visit = async (directory) => {
    for (const entry of await fs.readdir(directory, { withFileTypes: true })) {
      const file = path.join(directory, entry.name);
      if (entry.isDirectory()) await visit(file);
      else if (!file.endsWith(`${path.sep}sw.js`) && !file.endsWith(`${path.sep}version.json`)) files.push(file);
    }
  };
  await visit(outputDir);
  const hash = createHash("sha256");
  for (const file of files.sort()) {
    hash.update(path.relative(outputDir, file));
    hash.update("\0");
    hash.update(await fs.readFile(file));
    hash.update("\0");
  }
  return hash.digest("hex").slice(0, 16);
}

function serviceWorker(version) {
  const localizedPrecache = Object.keys(locales).flatMap((locale) => [
    localizedPath(locale, "/404.html"),
    localizedPath(locale, "/manifest.webmanifest"),
  ]);
  return `const VERSION=${JSON.stringify(version)};
const CACHE_NAME="freshmark-"+VERSION;
const BASE_PATH=${JSON.stringify(basePath)};
const ASSET_VERSION=${JSON.stringify(assetVersion)};
const LOCALIZED_NOT_FOUND=${JSON.stringify(Object.keys(locales).filter((locale) => locale !== defaultLocale).map((locale) => [`/${locale}/`, localizedPath(locale, "/404.html")]))};
const at=(path)=>BASE_PATH+path;
const versioned=(path)=>at(path.replace(/(\\.js|\\.css)$/,"."+ASSET_VERSION+"$1"));
const PRECACHE=${JSON.stringify([...localizedPrecache, "/favicon.svg", "/icons/icon-192.png", "/icons/icon-512.png", "/icons/apple-touch-icon.png"])}.map(at).concat([versioned("/assets/styles.css"),versioned("/assets/app.js")]);
const warmPrecache=async()=>{const cache=await caches.open(CACHE_NAME);await Promise.all(PRECACHE.map(async(url)=>{const hit=(url.includes("/assets/")||url.includes("/icons/")||url.endsWith("/favicon.svg"))&&await caches.match(url);if(hit)await cache.put(url,hit.clone());else await cache.add(url)}))};
const removeCachedSearchIndexes=async()=>{const cache=await caches.open(CACHE_NAME);const requests=await cache.keys();await Promise.all(requests.filter((request)=>new URL(request.url).pathname.endsWith("/search-index.json")).map((request)=>cache.delete(request)))};
self.addEventListener("install",(event)=>event.waitUntil(warmPrecache().then(()=>self.skipWaiting())));
self.addEventListener("activate",(event)=>event.waitUntil(caches.keys().then((names)=>Promise.all(names.filter((name)=>name.startsWith("freshmark-")&&name!==CACHE_NAME).map((name)=>caches.delete(name)))).then(removeCachedSearchIndexes).then(()=>self.clients.claim())));
const cacheResponse=async(request,response)=>{if(response&&response.ok){const cache=await caches.open(CACHE_NAME);await cache.put(request,response.clone())}return response};
const cacheFirst=async(request)=>(await caches.match(request))||cacheResponse(request,await fetch(request));
const networkOnly=(request)=>fetch(request,{cache:"no-store"});
const networkFirst=async(request)=>{try{return await cacheResponse(request,await fetch(request,{cache:"no-cache"}))}catch{const path=new URL(request.url).pathname.slice(BASE_PATH.length);const fallback=LOCALIZED_NOT_FOUND.find(([prefix])=>path.startsWith(prefix))?.[1]||"/404.html";return (await caches.match(request))||(request.mode==="navigate"?caches.match(at(fallback)):Response.error())}};
const staleWhileRevalidate=async(request)=>{const cached=await caches.match(request);const fresh=fetch(request).then((response)=>cacheResponse(request,response)).catch(()=>null);return cached||await fresh||Response.error()};
const navigationResponse=async(request)=>{try{return await cacheResponse(request,await fetch(request,{cache:"no-cache"}))}catch{const path=new URL(request.url).pathname.slice(BASE_PATH.length);const fallback=LOCALIZED_NOT_FOUND.find(([prefix])=>path.startsWith(prefix))?.[1]||"/404.html";return (await caches.match(request))||caches.match(at(fallback))}};
self.addEventListener("fetch",(event)=>{const request=event.request;if(request.method!=="GET")return;const url=new URL(request.url);if(url.origin!==self.location.origin||!url.pathname.startsWith(BASE_PATH||"/"))return;const path=url.pathname.slice(BASE_PATH.length);if(request.mode==="navigate")event.respondWith(navigationResponse(request));else if(path.endsWith("/search-index.json"))event.respondWith(networkOnly(request));else if(path.endsWith(".html")||path.endsWith("/rss.xml")||path.endsWith("/knowledge-map.json")||path==="/sitemap.xml")event.respondWith(networkFirst(request));else if(path.endsWith(".md"))event.respondWith(staleWhileRevalidate(request));else if(path.startsWith("/assets/")||/\.(?:png|jpe?g|gif|webp|svg|avif|ttf|woff2?)$/i.test(path))event.respondWith(cacheFirst(request));});
`;
}

const localeOutput = (locale, relative) => `${locale === defaultLocale ? "" : `${locale}/`}${relative}`;

async function restoreAssetVersion() {
  const home = await fs.readFile(path.join(outputDir, "index.html"), "utf8");
  assetVersion = home.match(/\/assets\/app\.([a-f0-9]{12})\.js/)?.[1] || "";
}

async function writeLocaleIndexes(locale, localePosts, knowledgeGraph) {
  const messages = locales[locale];
  if (!localePosts.length) throw new Error(`No publishable Markdown posts found for locale ${locale}.`);
  const homeHtml = await homePage(locale, localePosts);
  const homeSpaHtml = await homePage(locale, localePosts, { mathOutput: "source", fragment: true });
  const timelineHtml = await timelinePage(locale, localePosts);
  const timelineSpaHtml = await timelinePage(locale, localePosts, { mathOutput: "source", fragment: true });
  const mapPayload = buildLocaleMapPayload({ graph: knowledgeGraph, locale, posts: localePosts, localeHref, displaySubjects });
  const mapHtml = mapPage(locale, localePosts, mapPayload);
  const mapSpaHtml = mapPage(locale, localePosts, mapPayload, { fragment: true });
  const mapDek = mapPayload
    ? interpolate(messages.mapDek, { count: mapPayload.nodes.length, edges: mapPayload.edges.length, model: mapPayload.model })
    : messages.mapEmpty;
  const homePath = localizedPath(locale, "/");
  const timelinePath = localizedPath(locale, "/timeline/");
  const mapPath = localizedPath(locale, "/map/");
  const timelineDek = interpolate(messages.timelineDek, { count: localePosts.length, months: new Set(localePosts.map((post) => post.date.slice(0, 7))).size });
  const searchIndex = localePosts.map(({ slug, title, summary, tags, categories, readingTime, searchText }) => ({
    title,
    summary: searchTextFromMarkdown(summary),
    tags,
    categories,
    readingTime,
    searchText,
    url: localeHref(locale, `/posts/${slug}/`),
  }));
  const rss = `<?xml version="1.0" encoding="UTF-8"?><rss version="2.0"><channel><title>${escapeHtml(config.title)}</title><link>${localeAbsolute(locale, "/")}</link><description>${escapeHtml(messages.siteDescription)}</description><language>${escapeHtml(messages.language)}</language>${localePosts.map((post) => `<item><title>${escapeHtml(post.title)}</title><link>${localeAbsolute(post.locale, `/posts/${post.slug}/`)}</link><guid>${localeAbsolute(post.locale, `/posts/${post.slug}/`)}</guid><pubDate>${new Date(`${post.date}T12:00:00Z`).toUTCString()}</pubDate><description>${escapeHtml(post.summary)}</description></item>`).join("")}</channel></rss>`;
  const writes = [
    write(localeOutput(locale, "index.html"), homeHtml),
    write(localeOutput(locale, "page.html"), pageFragment(homeSpaHtml, { locale, pathName: homePath, alternatePath: localizedPath(messages.alternate, "/") })),
    write(localeOutput(locale, "timeline/index.html"), timelineHtml),
    write(localeOutput(locale, "timeline/page.html"), pageFragment(timelineSpaHtml, { locale, title: messages.timeline, description: timelineDek, pathName: timelinePath, alternatePath: localizedPath(messages.alternate, "/timeline/") })),
    write(localeOutput(locale, "map/index.html"), mapHtml),
    write(localeOutput(locale, "map/page.html"), pageFragment(mapSpaHtml, { locale, title: messages.knowledgeMap, description: mapDek, pathName: mapPath, alternatePath: localizedPath(messages.alternate, "/map/") })),
    write(localeOutput(locale, "search-index.json"), JSON.stringify(searchIndex)),
    write(localeOutput(locale, "rss.xml"), rss),
  ];
  if (mapPayload) writes.push(write(localeOutput(locale, "knowledge-map.json"), JSON.stringify(mapPayload)));
  await Promise.all(writes);
}

const isBundlePost = (post) => /(?:^|\/)index(?:\.[a-z]{2})?\.md$/i.test(post.sourceFile);

async function copyPostAssets(post) {
  if (!isBundlePost(post)) return;
  const sourceDirectory = path.dirname(path.join(contentDir, post.sourceFile));
  const outputDirectory = path.join(outputDir, localeOutput(post.locale, `posts/${post.slug}`));
  await fs.mkdir(outputDirectory, { recursive: true });
  await fs.cp(sourceDirectory, outputDirectory, {
    recursive: true,
    filter: (source) => {
      if (source === sourceDirectory) return true;
      const base = path.basename(source);
      return !base.startsWith(".") && !/\.(?:md|bak|tmp|swp)$/i.test(base) && !base.endsWith("~");
    },
  });
}

async function writePost(post, { related = [], keywordIndex = null, localePostMap = null } = {}) {
  const html = await postPage(post, { related, keywordIndex, localePostMap });
  const spaHtml = await postPage(post, { mathOutput: "source", fragment: true, related, keywordIndex, localePostMap });
  const directory = localeOutput(post.locale, `posts/${post.slug}`);
  const outputDirectory = path.join(outputDir, directory);
  await fs.mkdir(outputDirectory, { recursive: true });
  await Promise.all([
    write(`${directory}/index.html`, html),
    write(`${directory}/page.html`, pageFragment(spaHtml, {
      locale: post.locale,
      title: post.title,
      description: post.summary,
      pathName: localizedPath(post.locale, `/posts/${post.slug}/`),
      article: true,
      alternatePath: post.alternatePath,
    })),
    fs.copyFile(path.join(contentDir, post.sourceFile), path.join(outputDirectory, "index.md")),
    copyPostAssets(post),
  ]);
}

async function writeSitemap(posts) {
  const sitemapPages = Object.keys(locales).flatMap((locale) => [localizedPath(locale, "/"), localizedPath(locale, "/timeline/"), localizedPath(locale, "/map/"), localizedPath(locale, "/about/")]);
  await write("sitemap.xml", `<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${sitemapPages.map((pathName) => `<url><loc>${absolute(pathName)}</loc></url>`).join("")}${posts.map((post) => `<url><loc>${localeAbsolute(post.locale, `/posts/${post.slug}/`)}</loc><lastmod>${post.date}</lastmod></url>`).join("")}</urlset>`);
}

async function writeRuntimeFiles() {
  const version = await outputVersion();
  await write("version.json", JSON.stringify({ version }));
  const minifiedWorker = await minifyJavaScript(serviceWorker(version), { compress: true, mangle: true });
  if (!minifiedWorker.code) throw new Error("Service worker minification produced no output");
  await write("sw.js", minifiedWorker.code);
}

buildWorkers = new BuildWorkerPool({
  workerUrl: new URL("./build-worker.mjs", import.meta.url),
});
try {
const incrementalBuild = Boolean(requestedPostSource)
  && await fs.readdir(path.join(outputDir, "assets")).then((entries) => entries.some((name) => /^app\.[a-f0-9]{12}\.js$/.test(name)), () => false)
  && await fs.access(path.join(outputDir, "index.html")).then(() => true, () => false);
if (requestedPostSource && !incrementalBuild) console.log("Freshmark incremental build needs an existing public/ tree; running a full build.");
const posts = await loadPosts(incrementalBuild ? requestedPostSource : "");
if (!posts.length) throw new Error("No publishable Markdown posts found.");
const { knowledgeGraph, keywordIndex } = buildContentIndexes(posts);
const postsByLocaleMap = Object.fromEntries(
  Object.keys(locales).map((locale) => [
    locale,
    new Map(posts.filter((post) => post.locale === locale).map((post) => [post.slug, post])),
  ]),
);
await fs.mkdir(outputDir, { recursive: true });
// Saving a draft (for example from the editor) should not look like a failed build in `npm run dev`.
const skippedDraft = incrementalBuild && !posts.some(({ sourceFile }) => sourceFile === requestedPostSource)
  && await fs.readFile(path.join(contentDir, requestedPostSource), "utf8").then((source) => parseFrontmatter(source, requestedPostSource).data.draft === true, () => false);
if (skippedDraft) console.log(`Freshmark skipped draft ${requestedPostSource} (set FRESHMARK_DRAFTS=true to preview drafts).`);
else if (incrementalBuild) {
  const post = posts.find(({ sourceFile }) => sourceFile === requestedPostSource);
  if (!post) throw new Error(`Post is not publishable: ${requestedPostSource}`);
  await restoreAssetVersion();
  await enhanceResponsiveImages([post], {
    contentDirectory: contentDir,
    outputDirectory: outputDir,
    cacheDirectory: imageCacheDir,
    articleOutputDirectory: (entry) => path.join(outputDir, localeOutput(entry.locale, `posts/${entry.slug}`)),
  });
  const related = relatedPostsFor(knowledgeGraph, post, postsByLocaleMap[post.locale], 4);
  await Promise.all([
    writePost(post, { related, keywordIndex, localePostMap: postsByLocaleMap[post.locale] }),
    writeLocaleIndexes(post.locale, posts.filter(({ locale }) => locale === post.locale), knowledgeGraph),
  ]);
  await writeSitemap(posts);
  await writeRuntimeFiles();
  console.log(`Freshmark rebuilt ${requestedPostSource} and its indexes.`);
} else {
await Promise.all((await fs.readdir(outputDir)).map((entry) => fs.rm(path.join(outputDir, entry), { recursive: true, force: true, maxRetries: 5, retryDelay: 25 })));
await fs.mkdir(path.join(outputDir, "assets", "fonts"), { recursive: true });
const styles = new CleanCSS(cleanCssOptions).minify([
  await fs.readFile(path.join(root, "node_modules", "photoswipe", "dist", "photoswipe.css"), "utf8"),
  await fs.readFile(path.join(themeDir, "styles.css"), "utf8"),
  editorialStyles,
  await fs.readFile(path.join(themeDir, "flourish.css"), "utf8"),
].join("\n"));
const skinStyles = new CleanCSS(cleanCssOptions).minify(await fs.readFile(path.join(themeDir, "skins.css"), "utf8"));
if (skinStyles.errors.length) throw new Error(`Skin CSS minification failed: ${skinStyles.errors.join(", ")}`);
const katexStyles = (await fs.readFile(path.join(root, "node_modules", "katex", "dist", "katex.min.css"), "utf8")).replaceAll("font-display:block", "font-display:swap");
const katexFontDirectory = path.join(root, "node_modules", "katex", "dist", "fonts");
const katexFonts = (await fs.readdir(katexFontDirectory)).filter((file) => file.endsWith(".woff2"));
if (styles.errors.length) throw new Error(`CSS minification failed: ${styles.errors.join(", ")}`);
const bundled = await bundle({
  entryPoints: [path.join(themeDir, "app.js"), path.join(themeDir, "xuan-loader.js")],
  bundle: true,
  chunkNames: "chunks/[name]-[hash]",
  entryNames: "[name]",
  format: "esm",
  legalComments: "none",
  minify: true,
  outdir: path.join(outputDir, "assets"),
  platform: "browser",
  splitting: true,
  target: ["es2020"],
  write: false,
});
const browserBundles = bundled.outputFiles.map((file) => ({
  file: path.relative(path.join(outputDir, "assets"), file.path).split(path.sep).join("/"),
  code: file.contents,
}));
const assetHash = createHash("sha256").update(styles.styles).update(skinStyles.styles).update(katexStyles);
for (const { file, code } of browserBundles) assetHash.update(file).update("\0").update(code).update("\0");
assetVersion = assetHash.digest("hex").slice(0, 12);
await Promise.all([
  fs.writeFile(path.join(outputDir, "assets", `styles.${assetVersion}.css`), styles.styles),
  fs.writeFile(path.join(outputDir, "assets", `skins.${assetVersion}.css`), skinStyles.styles),
  fs.writeFile(path.join(outputDir, "assets", `katex.min.${assetVersion}.css`), katexStyles),
  fs.copyFile(path.join(themeDir, "favicon.svg"), path.join(outputDir, "favicon.svg")),
  fs.cp(path.join(themeDir, "icons"), path.join(outputDir, "icons"), { recursive: true }),
  fs.copyFile(path.join(themeDir, "fonts", "anthropic-sans-variable.woff2"), path.join(outputDir, "assets", "fonts", "anthropic-sans-variable.woff2")),
  ...katexFonts.map((file) => fs.copyFile(path.join(katexFontDirectory, file), path.join(outputDir, "assets", "fonts", file))),
]);
await Promise.all(browserBundles.map(async ({ file, code }) => {
  const outputFile = file === "app.js" || file === "xuan-loader.js" ? file.replace(/\.js$/, `.${assetVersion}.js`) : file;
  const target = path.join(outputDir, "assets", outputFile);
  await fs.mkdir(path.dirname(target), { recursive: true });
  await fs.writeFile(target, code);
}));
await Promise.all(posts.map(copyPostAssets));
await enhanceResponsiveImages(posts, {
  contentDirectory: contentDir,
  outputDirectory: outputDir,
  cacheDirectory: imageCacheDir,
  articleOutputDirectory: (post) => path.join(outputDir, localeOutput(post.locale, `posts/${post.slug}`)),
});
const postsByLocale = Object.fromEntries(Object.keys(locales).map((locale) => [locale, posts.filter((post) => post.locale === locale)]));
await Promise.all(Object.keys(locales).map(async (locale) => {
  const messages = locales[locale];
  const localePosts = postsByLocale[locale];
  if (!localePosts.length) throw new Error(`No publishable Markdown posts found for locale ${locale}.`);
  const homeHtml = await homePage(locale, localePosts);
  const homeSpaHtml = await homePage(locale, localePosts, { mathOutput: "source", fragment: true });
  const aboutHtml = aboutPage(locale);
  const timelineHtml = await timelinePage(locale, localePosts);
  const timelineSpaHtml = await timelinePage(locale, localePosts, { mathOutput: "source", fragment: true });
  const mapPayload = buildLocaleMapPayload({ graph: knowledgeGraph, locale, posts: localePosts, localeHref, displaySubjects });
  const mapHtml = mapPage(locale, localePosts, mapPayload);
  const mapSpaHtml = mapPage(locale, localePosts, mapPayload, { fragment: true });
  const mapDek = mapPayload
    ? interpolate(messages.mapDek, { count: mapPayload.nodes.length, edges: mapPayload.edges.length, model: mapPayload.model })
    : messages.mapEmpty;
  const homePath = localizedPath(locale, "/");
  const aboutPath = localizedPath(locale, "/about/");
  const timelinePath = localizedPath(locale, "/timeline/");
  const mapPath = localizedPath(locale, "/map/");
  const timelineDek = interpolate(messages.timelineDek, { count: localePosts.length, months: new Set(localePosts.map((post) => post.date.slice(0, 7))).size });
  const notFoundPath = localizedPath(locale, "/404.html");
  const notFound = `<main class="container article-header"><p class="eyebrow">404</p><h1>${escapeHtml(messages.notFoundTitle)}</h1><p class="article-dek"><a class="read-link" href="${localeHref(locale, "/")}">${escapeHtml(messages.returnToWriting)}</a></p></main>`;
  const searchIndex = localePosts.map(({ slug, title, summary, tags, categories, readingTime, searchText }) => ({
    title,
    summary: searchTextFromMarkdown(summary),
    tags,
    categories,
    readingTime,
    searchText,
    url: localeHref(locale, `/posts/${slug}/`),
  }));
  const rss = `<?xml version="1.0" encoding="UTF-8"?><rss version="2.0"><channel><title>${escapeHtml(config.title)}</title><link>${localeAbsolute(locale, "/")}</link><description>${escapeHtml(messages.siteDescription)}</description><language>${escapeHtml(messages.language)}</language>${localePosts.map((post) => `<item><title>${escapeHtml(post.title)}</title><link>${localeAbsolute(locale, `/posts/${post.slug}/`)}</link><guid>${localeAbsolute(locale, `/posts/${post.slug}/`)}</guid><pubDate>${new Date(`${post.date}T12:00:00Z`).toUTCString()}</pubDate><description>${escapeHtml(post.summary)}</description></item>`).join("")}</channel></rss>`;
  const localeWrites = [
    write(localeOutput(locale, "index.html"), homeHtml),
    write(localeOutput(locale, "page.html"), pageFragment(homeSpaHtml, { locale, pathName: homePath, alternatePath: localizedPath(messages.alternate, "/") })),
    write(localeOutput(locale, "timeline/index.html"), timelineHtml),
    write(localeOutput(locale, "timeline/page.html"), pageFragment(timelineSpaHtml, { locale, title: messages.timeline, description: timelineDek, pathName: timelinePath, alternatePath: localizedPath(messages.alternate, "/timeline/") })),
    write(localeOutput(locale, "map/index.html"), mapHtml),
    write(localeOutput(locale, "map/page.html"), pageFragment(mapSpaHtml, { locale, title: messages.knowledgeMap, description: mapDek, pathName: mapPath, alternatePath: localizedPath(messages.alternate, "/map/") })),
    write(localeOutput(locale, "about/index.html"), aboutHtml),
    write(localeOutput(locale, "about/page.html"), pageFragment(aboutHtml, { locale, title: messages.about, description: messages.aboutDek, pathName: aboutPath, alternatePath: localizedPath(messages.alternate, "/about/") })),
    write(localeOutput(locale, "404.html"), page({ locale, title: "404", description: messages.notFoundDescription, content: notFound, pathName: notFoundPath, alternatePath: localizedPath(messages.alternate, "/404.html") })),
    write(localeOutput(locale, "search-index.json"), JSON.stringify(searchIndex)),
    write(localeOutput(locale, "manifest.webmanifest"), webManifest(locale)),
    write(localeOutput(locale, "rss.xml"), rss),
  ];
  if (mapPayload) localeWrites.push(write(localeOutput(locale, "knowledge-map.json"), JSON.stringify(mapPayload)));
  await Promise.all(localeWrites);
}));

await Promise.all(posts.map(async (post) => {
  const related = relatedPostsFor(knowledgeGraph, post, postsByLocaleMap[post.locale], 4);
  const localePostMap = postsByLocaleMap[post.locale];
  const html = await postPage(post, { related, keywordIndex, localePostMap });
  const spaHtml = await postPage(post, { mathOutput: "source", fragment: true, related, keywordIndex, localePostMap });
  const directory = localeOutput(post.locale, `posts/${post.slug}`);
  await fs.mkdir(path.join(outputDir, directory), { recursive: true });
  const writes = [
    write(`${directory}/index.html`, html),
    write(`${directory}/page.html`, pageFragment(spaHtml, {
      locale: post.locale,
      title: post.title,
      description: post.summary,
      pathName: localizedPath(post.locale, `/posts/${post.slug}/`),
      article: true,
      alternatePath: post.alternatePath,
    })),
    fs.copyFile(path.join(contentDir, post.sourceFile), path.join(outputDir, directory, "index.md")),
  ];
  await Promise.all(writes);
}));

const sitemapPages = Object.keys(locales).flatMap((locale) => [localizedPath(locale, "/"), localizedPath(locale, "/timeline/"), localizedPath(locale, "/map/"), localizedPath(locale, "/about/")]);
await write("sitemap.xml", `<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${sitemapPages.map((pathName) => `<url><loc>${absolute(pathName)}</loc></url>`).join("")}${posts.map((post) => `<url><loc>${localeAbsolute(post.locale, `/posts/${post.slug}/`)}</loc><lastmod>${post.date}</lastmod></url>`).join("")}</urlset>`);
await write("robots.txt", `User-agent: *\nAllow: /\nSitemap: ${absolute("/sitemap.xml")}\n`);
const version = await outputVersion();
await write("version.json", JSON.stringify({ version }));
const minifiedWorker = await minifyJavaScript(serviceWorker(version), { compress: true, mangle: true });
if (!minifiedWorker.code) throw new Error("Service worker minification produced no output");
await write("sw.js", minifiedWorker.code);
console.log(`Freshmark built ${posts.length} posts to public/`);
}
} finally {
  await buildWorkers.close();
}
