const LIGHT_SUBJECT_COLORS = {
  math: "#a9502f",
  physics: "#396d94",
  chemistry: "#2d7a64",
  biology: "#488147",
  chinese: "#9a6835",
  technology: "#59559a",
  english: "#ab4a5d",
  android: "#637c34",
};

const DARK_SUBJECT_COLORS = {
  math: "#e48c6b",
  physics: "#7eb4dc",
  chemistry: "#6ec3aa",
  biology: "#86c484",
  chinese: "#d9a973",
  technology: "#a6a2e6",
  english: "#e38c9d",
  android: "#a8c673",
};

function escapeHtml(value = "") {
  return String(value).replace(/[&<>"']/g, (char) => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;",
  })[char]);
}

function interpolate(template = "", values = {}) {
  return String(template).replace(/\{(\w+)\}/g, (_, key) => values[key] ?? "");
}

function clamp(value, min, max) {
  return value < min ? min : value > max ? max : value;
}

function hashUnit(text = "") {
  let hash = 2166136261;
  for (let i = 0; i < text.length; i += 1) {
    hash ^= text.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return ((hash >>> 0) % 10000) / 10000;
}

function readThemePalette() {
  const styles = getComputedStyle(document.documentElement);
  const dark = document.documentElement.dataset.theme === "dark";
  const get = (name, fallback) => styles.getPropertyValue(name).trim() || fallback;
  return {
    dark,
    paper: get("--paper-raised", dark ? "#1f1e1d" : "#faf9f5"),
    paperBase: get("--paper", dark ? "#141413" : "#f0eee6"),
    ink: get("--ink", dark ? "#faf9f5" : "#141413"),
    inkSoft: get("--ink-soft", dark ? "#b0aea5" : "#5e5d59"),
    line: get("--line", dark ? "#3d3d3a" : "#dbd8ce"),
    accent: get("--accent", dark ? "#e08a6b" : "#a9502f"),
    fontSans: get("--font-sans", "system-ui, sans-serif"),
    fontMono: get("--font-mono", "ui-monospace, monospace"),
    subjects: dark ? DARK_SUBJECT_COLORS : LIGHT_SUBJECT_COLORS,
  };
}

// --- 3x3 orthonormal rotation matrix helpers (gimbal-lock-free trackball) ---

function identityMat3() {
  return [1, 0, 0, 0, 1, 0, 0, 0, 1];
}

function mulMat3(a, b) {
  return [
    a[0] * b[0] + a[1] * b[3] + a[2] * b[6],
    a[0] * b[1] + a[1] * b[4] + a[2] * b[7],
    a[0] * b[2] + a[1] * b[5] + a[2] * b[8],
    a[3] * b[0] + a[4] * b[3] + a[5] * b[6],
    a[3] * b[1] + a[4] * b[4] + a[5] * b[7],
    a[3] * b[2] + a[4] * b[5] + a[5] * b[8],
    a[6] * b[0] + a[7] * b[3] + a[8] * b[6],
    a[6] * b[1] + a[7] * b[4] + a[8] * b[7],
    a[6] * b[2] + a[7] * b[5] + a[8] * b[8],
  ];
}

function rotYMat3(angle) {
  const c = Math.cos(angle);
  const s = Math.sin(angle);
  return [c, 0, s, 0, 1, 0, -s, 0, c];
}

function rotXMat3(angle) {
  const c = Math.cos(angle);
  const s = Math.sin(angle);
  return [1, 0, 0, 0, c, -s, 0, s, c];
}

function axisAngleMat3(ax, ay, az, angle) {
  const len = Math.hypot(ax, ay, az);
  if (len < 1e-6 || Math.abs(angle) < 1e-6) return identityMat3();
  const x = ax / len;
  const y = ay / len;
  const z = az / len;
  const c = Math.cos(angle);
  const s = Math.sin(angle);
  const t = 1 - c;
  return [
    t * x * x + c, t * x * y - s * z, t * x * z + s * y,
    t * x * y + s * z, t * y * y + c, t * y * z - s * x,
    t * x * z - s * y, t * y * z + s * x, t * z * z + c,
  ];
}

function orthonormalizeMat3(m) {
  // Gram-Schmidt on rows to prevent numerical drift over long sessions.
  let r0x = m[0], r0y = m[1], r0z = m[2];
  const l0 = Math.hypot(r0x, r0y, r0z) || 1;
  r0x /= l0; r0y /= l0; r0z /= l0;

  const d01 = r0x * m[3] + r0y * m[4] + r0z * m[5];
  let r1x = m[3] - d01 * r0x;
  let r1y = m[4] - d01 * r0y;
  let r1z = m[5] - d01 * r0z;
  const l1 = Math.hypot(r1x, r1y, r1z) || 1;
  r1x /= l1; r1y /= l1; r1z /= l1;

  const r2x = r0y * r1z - r0z * r1y;
  const r2y = r0z * r1x - r0x * r1z;
  const r2z = r0x * r1y - r0y * r1x;

  return [r0x, r0y, r0z, r1x, r1y, r1z, r2x, r2y, r2z];
}

function applyMat3(m, x, y, z) {
  return [
    m[0] * x + m[1] * y + m[2] * z,
    m[3] * x + m[4] * y + m[5] * z,
    m[6] * x + m[7] * y + m[8] * z,
  ];
}

function createInitialRotation() {
  return orthonormalizeMat3(mulMat3(rotXMat3(0.24), rotYMat3(-0.36)));
}

// --- Deterministic 3D spherical constellation layout ---

function build3DConstellation(nodes, edges) {
  const coords = new Map();
  if (!nodes.length) return coords;

  const clusterIds = [...new Set(nodes.map((node) => node.cluster ?? 0))].sort((a, b) => a - b);
  const clusterIdx = new Map(clusterIds.map((id, i) => [id, i]));

  // Start from normalized (x, y, z) and gently distribute into a balanced 3D volume.
  const arr = nodes.map((node) => {
    const nx = (Number.isFinite(node.x) ? node.x : 0.5) - 0.5;
    const ny = (Number.isFinite(node.y) ? node.y : 0.5) - 0.5;
    let nz;
    if (Number.isFinite(node.z)) {
      nz = node.z - 0.5;
    } else {
      const ci = clusterIdx.get(node.cluster ?? 0) || 0;
      const band = ((ci * 0.61803398875 + 0.19) % 1) - 0.5;
      nz = band * 0.8 + (hashUnit(node.slug) - 0.5) * 0.35;
    }
    return {
      slug: node.slug,
      x: nx * 1.78,
      y: ny * 1.78,
      z: nz * 1.72,
    };
  });

  const idxBySlug = new Map(arr.map((item, idx) => [item.slug, idx]));
  const linkPairs = [];
  for (const edge of edges) {
    const a = idxBySlug.get(edge.source);
    const b = idxBySlug.get(edge.target);
    if (a === undefined || b === undefined || a === b) continue;
    linkPairs.push([a, b, edge.weight || 0.5]);
  }

  // Light 3D force relaxation: separates tight clusters and gives balanced spherical depth.
  const n = arr.length;
  const minGap = n > 120 ? 0.19 : 0.24;
  for (let iter = 0; iter < 18; iter += 1) {
    const fx = new Float64Array(n);
    const fy = new Float64Array(n);
    const fz = new Float64Array(n);

    // Short-range 3D repulsion to prevent visual collisions on mobile screens.
    for (let i = 0; i < n; i += 1) {
      const a = arr[i];
      for (let j = i + 1; j < n; j += 1) {
        const b = arr[j];
        let dx = a.x - b.x;
        let dy = a.y - b.y;
        let dz = a.z - b.z;
        let distSq = dx * dx + dy * dy + dz * dz;
        if (distSq >= minGap * minGap) continue;
        if (distSq < 1e-6) {
          const h = hashUnit(`${a.slug}:${b.slug}`) * Math.PI * 2;
          dx = Math.cos(h) * 0.01;
          dy = Math.sin(h) * 0.01;
          dz = ((i % 2 ? 1 : -1) * 0.01);
          distSq = dx * dx + dy * dy + dz * dz;
        }
        const dist = Math.sqrt(distSq);
        const push = ((minGap - dist) / minGap) * 0.042;
        const ux = dx / dist;
        const uy = dy / dist;
        const uz = dz / dist;
        fx[i] += ux * push; fy[i] += uy * push; fz[i] += uz * push;
        fx[j] -= ux * push; fy[j] -= uy * push; fz[j] -= uz * push;
      }
    }

    // Gentle semantic attraction along edges so neighbors form 3D constellations.
    for (const [ia, ib, weight] of linkPairs) {
      const a = arr[ia];
      const b = arr[ib];
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const dz = b.z - a.z;
      const dist = Math.hypot(dx, dy, dz) || 1e-4;
      const target = 0.26 + (1 - weight) * 0.28;
      if (dist <= target) continue;
      const pull = (dist - target) * 0.018 * (0.5 + weight * 0.6);
      const ux = dx / dist;
      const uy = dy / dist;
      const uz = dz / dist;
      fx[ia] += ux * pull; fy[ia] += uy * pull; fz[ia] += uz * pull;
      fx[ib] -= ux * pull; fy[ib] -= uy * pull; fz[ib] -= uz * pull;
    }

    for (let i = 0; i < n; i += 1) {
      const p = arr[i];
      p.x += fx[i];
      p.y += fy[i];
      p.z += fz[i];
      // Soft spherical confinement inside radius 0.94.
      const r = Math.hypot(p.x, p.y, p.z);
      if (r > 0.94) {
        const s = (0.94 + (r - 0.94) * 0.25) / r;
        p.x *= s;
        p.y *= s;
        p.z *= s;
      }
    }
  }

  // Re-center and fit uniformly inside radius 0.92.
  let mx = 0, my = 0, mz = 0;
  for (const p of arr) { mx += p.x; my += p.y; mz += p.z; }
  mx /= n; my /= n; mz /= n;
  let maxR = 0.001;
  for (const p of arr) {
    p.x -= mx; p.y -= my; p.z -= mz;
    const r = Math.hypot(p.x, p.y, p.z);
    if (r > maxR) maxR = r;
  }
  const scale = 0.96 / maxR;
  for (const p of arr) {
    coords.set(p.slug, {
      x: p.x * scale,
      y: p.y * scale,
      z: p.z * scale,
    });
  }
  return coords;
}

function buildBackgroundStars(count = 110) {
  const stars = [];
  const goldenAngle = Math.PI * (3 - Math.sqrt(5));
  for (let i = 0; i < count; i += 1) {
    const t = (i + 0.5) / count;
    const y = 1 - 2 * t;
    const radiusAtY = Math.sqrt(Math.max(0, 1 - y * y));
    const theta = goldenAngle * i + hashUnit(`bg-${i}`) * 0.7;
    const r = 1.28 + hashUnit(`bgr-${i}`) * 0.78;
    stars.push({
      x: Math.cos(theta) * radiusAtY * r,
      y: y * r,
      z: Math.sin(theta) * radiusAtY * r,
      size: 0.55 + hashUnit(`bgs-${i}`) * 1.15,
      twinkle: hashUnit(`bgt-${i}`) * Math.PI * 2,
    });
  }
  return stars;
}

function buildArmillaryRings(radius = 1.04, segments = 56) {
  const rings = [];
  // Equatorial ring (XZ), Prime meridian (XY), Secondary meridian (YZ), subtle tilted ecliptic.
  const defs = [
    { kind: "equator", fn: (a) => [Math.cos(a) * radius, 0, Math.sin(a) * radius] },
    { kind: "meridian", fn: (a) => [Math.cos(a) * radius, Math.sin(a) * radius, 0] },
    { kind: "meridian", fn: (a) => [0, Math.sin(a) * radius, Math.cos(a) * radius] },
    {
      kind: "ecliptic",
      fn: (a) => {
        const tilt = 0.41;
        const x = Math.cos(a) * radius;
        const z0 = Math.sin(a) * radius;
        return [x, z0 * Math.sin(tilt), z0 * Math.cos(tilt)];
      },
    },
  ];
  for (const def of defs) {
    const pts = [];
    for (let i = 0; i <= segments; i += 1) {
      pts.push(def.fn((i / segments) * Math.PI * 2));
    }
    rings.push({ kind: def.kind, pts });
  }
  return rings;
}

function truncateTextToWidth(ctx, text, maxPx) {
  if (ctx.measureText(text).width <= maxPx) return text;
  let low = 1;
  let high = text.length;
  while (low < high) {
    const mid = Math.ceil((low + high) / 2);
    if (ctx.measureText(`${text.slice(0, mid)}…`).width <= maxPx) low = mid;
    else high = mid - 1;
  }
  return `${text.slice(0, Math.max(1, low))}…`;
}

function rectsOverlap(a, b, pad = 4) {
  return !(
    a.x + a.w + pad <= b.x ||
    b.x + b.w + pad <= a.x ||
    a.y + a.h + pad <= b.y ||
    b.y + b.h + pad <= a.y
  );
}

export function mountKnowledgeMap(host) {
  const src = host.dataset.mapSrc;
  const canvas = host.querySelector("[data-map-canvas]");
  const stage = host.querySelector("[data-map-stage]");
  const inspector = host.querySelector("[data-map-inspector]");
  const statusEl = host.querySelector("[data-map-status]");
  const countEl = host.querySelector("[data-map-count]");
  const hintEl = host.querySelector("[data-map-hint]");
  const peekEl = host.querySelector("[data-map-peek]");
  const searchInput = host.querySelector("[data-map-search]");
  const filterButtons = [...host.querySelectorAll("[data-map-subject]")];
  const zoomInBtn = host.querySelector("[data-map-zoom='in']");
  const zoomOutBtn = host.querySelector("[data-map-zoom='out']");
  const resetBtn = host.querySelector("[data-map-zoom='reset']");
  const orbitBtn = host.querySelector("[data-map-orbit]");

  if (!src || !canvas || !stage || !inspector) return () => {};

  const labels = {
    emptyTitle: host.dataset.labelEmptyTitle || "Select any star to inspect",
    emptyBody: host.dataset.labelEmptyBody || "",
    neighborsTitle: host.dataset.labelNeighbors || "Closest neighbors",
    openArticle: host.dataset.labelOpen || "Read this note →",
    nodeCount: host.dataset.labelCount || "{visible} / {total}",
    minuteRead: host.dataset.labelMinuteRead || "{minutes} min",
    loadFailed: host.dataset.labelFailed || "Failed to load map.",
    hintDesktop: host.dataset.labelHint || "Drag to rotate · Scroll to zoom · Click star",
    hintTouch: host.dataset.labelHintTouch || "Drag to rotate · Pinch to zoom · Tap star",
    peekDetails: host.dataset.labelPeekDetails || "Neighbors ↓",
    peekRead: host.dataset.labelPeekRead || "Read →",
    closeLabel: host.dataset.labelClose || "Close",
  };

  const ctx = canvas.getContext("2d");
  const abortController = new AbortController();
  const reducedMotion = window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches || false;
  const isTouchDevice = window.matchMedia?.("(pointer: coarse)")?.matches || ("ontouchstart" in window);

  if (hintEl) {
    hintEl.textContent = isTouchDevice ? labels.hintTouch : labels.hintDesktop;
  }

  let palette = readThemePalette();
  let width = 0;
  let height = 0;
  let dpr = Math.min(window.devicePixelRatio || 1, 2);

  let data = null;
  let nodes = [];
  let nodeBySlug = new Map();
  let edges = [];
  let adjacency = new Map();
  let pos3BySlug = new Map();
  let clusterCentroids = [];

  const backgroundStars = buildBackgroundStars(110);
  const armillaryRings = buildArmillaryRings(1.04, 56);

  let activeSubject = "__all__";
  let searchQuery = "";
  let selectedSlug = null;
  let hoveredSlug = null;

  // 3D camera & motion state
  let rot = createInitialRotation();
  let zoom = 1;
  let targetZoom = 1;
  let velYaw = 0;
  let velPitch = 0;
  let autoOrbit = !reducedMotion;
  let flyAnim = null;

  // Pointer & gesture state
  const activePointers = new Map();
  let dragging = false;
  let movedDuringDrag = false;
  let lastPointer = { x: 0, y: 0, time: 0 };
  let downOrigin = { x: 0, y: 0 };
  let pinchState = null;

  let rafId = 0;
  let lastFrameTime = 0;
  let destroyed = false;

  // Latest frame projected screen cache for crisp hit-testing
  let projectedList = [];

  const subjectColor = (subject) => palette.subjects[subject] || palette.inkSoft;

  function syncOrbitButton() {
    if (!orbitBtn) return;
    orbitBtn.classList.toggle("is-active", autoOrbit);
    orbitBtn.setAttribute("aria-pressed", String(autoOrbit));
  }
  syncOrbitButton();

  function isNodeVisible(node) {
    if (activeSubject !== "__all__" && node.subject !== activeSubject) return false;
    if (searchQuery) {
      const q = searchQuery;
      const hay = `${node.title} ${node.summary} ${(node.subjects || []).join(" ")} ${(node.tags || []).join(" ")} ${node.clusterLabel || ""}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  }

  function updateVisibleCount() {
    if (!countEl || !nodes.length) return;
    const visible = nodes.reduce((acc, node) => acc + (isNodeVisible(node) ? 1 : 0), 0);
    countEl.textContent = interpolate(labels.nodeCount, { visible, total: nodes.length });
  }

  function getCameraParams() {
    const compact = width < 540;
    const minDim = Math.min(width, height);
    const radiusPx = minDim * (compact ? 0.455 : 0.425);
    const cameraDist = 2.85 / zoom;
    const fov = radiusPx * 2.28;
    const cx = width * 0.5;
    // Slight upward center shift on mobile when quick-peek card is open.
    const cy = height * (compact && selectedSlug ? 0.43 : 0.5);
    return { compact, radiusPx, cameraDist, fov, cx, cy };
  }

  function projectPoint(x, y, z, cam) {
    const [rx, ry, rz] = applyMat3(rot, x, y, z);
    const denom = Math.max(0.42, cam.cameraDist - rz);
    const persp = cam.fov / denom;
    return {
      sx: cam.cx + rx * persp,
      sy: cam.cy + ry * persp,
      rx,
      ry,
      rz,
      persp: persp / (cam.fov / cam.cameraDist), // 1.0 at sphere center, >1 in front, <1 in back
      depthNorm: clamp((rz + 1.05) / 2.1, 0, 1),
    };
  }

  function startFlyTo(slug, { zoomIn = false } = {}) {
    const p = pos3BySlug.get(slug);
    if (!p) return;
    const [vx, vy, vz] = applyMat3(rot, p.x, p.y, p.z);
    const len = Math.hypot(vx, vy, vz);
    if (len < 1e-5) return;
    const ux = vx / len;
    const uy = vy / len;
    const uz = vz / len;

    // Shortest arc from (ux, uy, uz) to front-facing (0, 0, 1): cross = (uy, -ux, 0)
    let ax = uy;
    let ay = -ux;
    let az = 0;
    const crossLen = Math.hypot(ax, ay, az);
    const angle = Math.acos(clamp(uz, -1, 1));
    if (crossLen < 1e-5) {
      if (uz < 0) {
        ax = 0; ay = 1; az = 0;
      } else {
        ax = 0; ay = 0; az = 1;
      }
    } else {
      ax /= crossLen;
      ay /= crossLen;
      az /= crossLen;
    }

    const nextZoom = zoomIn ? Math.max(zoom, 1.24) : zoom;
    velYaw = 0;
    velPitch = 0;

    if (reducedMotion || angle < 0.01) {
      if (angle >= 0.01) {
        rot = orthonormalizeMat3(mulMat3(axisAngleMat3(ax, ay, az, angle), rot));
      }
      zoom = nextZoom;
      targetZoom = nextZoom;
      flyAnim = null;
      requestRender();
      return;
    }

    flyAnim = {
      startTime: performance.now(),
      duration: 500,
      startRot: rot.slice(),
      axis: [ax, ay, az],
      angle,
      startZoom: zoom,
      endZoom: nextZoom,
    };
    targetZoom = nextZoom;
    requestRender();
  }

  function renderPeekCard(node) {
    if (!peekEl) return;
    if (!node) {
      peekEl.hidden = true;
      peekEl.innerHTML = "";
      return;
    }
    const color = subjectColor(node.subject);
    const neighborCount = (node.related || []).length;
    peekEl.hidden = false;
    peekEl.innerHTML = `
      <div class="map-peek-inner">
        <div class="map-peek-head">
          <span class="map-dot" style="background:${color}"></span>
          <span class="map-peek-subject">${escapeHtml((node.subjects || []).join(" / "))}</span>
          <button type="button" class="map-peek-close" data-peek-close aria-label="${escapeHtml(labels.closeLabel)}">×</button>
        </div>
        <a class="map-peek-title" href="${escapeHtml(node.url)}">${escapeHtml(node.title)}</a>
        <div class="map-peek-actions">
          <a class="map-peek-read" href="${escapeHtml(node.url)}">${escapeHtml(labels.peekRead)}</a>
          ${neighborCount ? `<button type="button" class="map-peek-more" data-peek-details>${escapeHtml(labels.peekDetails)} (${neighborCount})</button>` : ""}
        </div>
      </div>
    `;
  }

  function clearSelection() {
    if (!selectedSlug && !hoveredSlug) return;
    selectedSlug = null;
    hoveredSlug = null;
    flyAnim = null;
    renderInspector(null);
    renderPeekCard(null);
    requestRender();
    try {
      const url = new URL(location.href);
      if (url.searchParams.has("focus")) {
        url.searchParams.delete("focus");
        history.replaceState(history.state, "", `${url.pathname}${url.search}${url.hash}`);
      }
    } catch {}
  }

  function focusNode(slug, { fly = true, zoomIn = false } = {}) {
    const node = nodeBySlug.get(slug);
    if (!node) return;
    selectedSlug = slug;
    renderInspector(node);
    renderPeekCard(node);
    if (fly) {
      startFlyTo(slug, { zoomIn });
    } else {
      requestRender();
    }
  }

  function renderInspector(node) {
    if (!node) {
      inspector.innerHTML = `<div class="map-inspector-empty"><p class="eyebrow">${escapeHtml(data?.model || "")}</p><h3>${escapeHtml(labels.emptyTitle)}</h3><p>${escapeHtml(labels.emptyBody)}</p></div>`;
      return;
    }
    const color = subjectColor(node.subject);
    const neighbors = (node.related || []).map((rel) => {
      const pct = Math.round((rel.score || 0) * 100);
      const relColor = subjectColor(rel.subject);
      return `<li><button type="button" class="map-neighbor-btn" data-focus-slug="${escapeHtml(rel.slug)}"><span class="map-dot" style="background:${relColor}"></span><span class="map-neighbor-title">${escapeHtml(rel.title)}</span><span class="map-neighbor-score">${pct}%</span></button></li>`;
    }).join("");

    const tags = (node.tags || []).slice(0, 5).map((tag) => `<span class="map-tag">${escapeHtml(tag)}</span>`).join("");

    inspector.innerHTML = `
      <div class="map-inspector-card" data-subject="${escapeHtml(node.subject)}">
        <div class="map-inspector-meta">
          <span class="map-subject-pill"><span class="map-dot" style="background:${color}"></span>${escapeHtml((node.subjects || []).join(" / "))}</span>
          <span>${escapeHtml(node.date)} · ${escapeHtml(interpolate(labels.minuteRead, { minutes: node.readingTime }))}</span>
        </div>
        <h3><a href="${escapeHtml(node.url)}">${escapeHtml(node.title)}</a></h3>
        <p class="map-inspector-summary">${escapeHtml(node.summary || "")}</p>
        ${tags ? `<div class="map-tag-list">${tags}</div>` : ""}
        <a class="map-open-link" href="${escapeHtml(node.url)}">${escapeHtml(labels.openArticle)}</a>
        ${neighbors ? `<div class="map-neighbors"><p class="eyebrow">${escapeHtml(labels.neighborsTitle)}</p><ul>${neighbors}</ul></div>` : ""}
      </div>
    `;
  }

  function drawArmillaryLayer(cam, frontHalf) {
    ctx.save();
    for (const ring of armillaryRings) {
      const pts = ring.pts;
      for (let i = 0; i < pts.length - 1; i += 1) {
        const a = pts[i];
        const b = pts[i + 1];
        const pa = projectPoint(a[0], a[1], a[2], cam);
        const pb = projectPoint(b[0], b[1], b[2], cam);
        const avgZ = (pa.rz + pb.rz) * 0.5;
        if (frontHalf ? avgZ < 0 : avgZ >= 0) continue;

        const depthNorm = clamp((avgZ + 1.05) / 2.1, 0, 1);
        const isPrimary = ring.kind === "equator" || ring.kind === "ecliptic";
        const baseAlpha = palette.dark
          ? (isPrimary ? 0.14 : 0.08)
          : (isPrimary ? 0.13 : 0.075);
        const alpha = baseAlpha * (frontHalf ? 0.55 + depthNorm * 0.75 : 0.32 + depthNorm * 0.45);

        ctx.strokeStyle = palette.dark
          ? `rgba(250, 249, 245, ${alpha.toFixed(3)})`
          : `rgba(20, 20, 19, ${alpha.toFixed(3)})`;
        ctx.lineWidth = isPrimary ? (frontHalf ? 1.05 : 0.75) : 0.7;
        ctx.setLineDash(ring.kind === "ecliptic" ? [4, 5] : frontHalf ? [] : [2, 4]);
        ctx.beginPath();
        ctx.moveTo(pa.sx, pa.sy);
        ctx.lineTo(pb.sx, pb.sy);
        ctx.stroke();
      }
    }
    ctx.setLineDash([]);
    ctx.restore();
  }

  function draw(now) {
    if (!ctx || width <= 0 || height <= 0) return;
    ctx.save();
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, width, height);

    const cam = getCameraParams();

    // 1. Atmospheric 3D depth backdrop vignette
    const bgGrad = ctx.createRadialGradient(
      cam.cx, cam.cy, cam.radiusPx * 0.06,
      cam.cx, cam.cy, Math.max(width, height) * 0.78
    );
    if (palette.dark) {
      bgGrad.addColorStop(0, "rgba(126, 180, 220, 0.085)");
      bgGrad.addColorStop(0.45, "rgba(25, 28, 38, 0.18)");
      bgGrad.addColorStop(1, "rgba(6, 7, 10, 0.42)");
    } else {
      bgGrad.addColorStop(0, "rgba(169, 80, 47, 0.045)");
      bgGrad.addColorStop(0.55, "rgba(20, 20, 19, 0.015)");
      bgGrad.addColorStop(1, "rgba(20, 20, 19, 0.065)");
    }
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, width, height);

    // 2. Parallax deep-space background dust
    for (const star of backgroundStars) {
      const p = projectPoint(star.x, star.y, star.z, cam);
      if (p.sx < -4 || p.sx > width + 4 || p.sy < -4 || p.sy > height + 4) continue;
      const pulse = 0.78 + 0.22 * Math.sin(now * 0.0012 + star.twinkle);
      const depthFade = clamp((p.rz + 2.0) / 3.8, 0.12, 1);
      const alpha = (palette.dark ? 0.34 : 0.19) * depthFade * pulse;
      ctx.fillStyle = palette.dark
        ? `rgba(244, 242, 234, ${alpha.toFixed(3)})`
        : `rgba(42, 40, 36, ${alpha.toFixed(3)})`;
      ctx.beginPath();
      ctx.arc(p.sx, p.sy, star.size * clamp(p.persp * 0.9, 0.5, 1.35), 0, Math.PI * 2);
      ctx.fill();
    }

    // 3. Back hemisphere of 3D celestial armillary sphere
    drawArmillaryLayer(cam, false);

    if (!nodes.length) {
      drawArmillaryLayer(cam, true);
      ctx.restore();
      return;
    }

    const focusSlug = hoveredSlug || selectedSlug;
    const focusNeighbors = focusSlug ? (adjacency.get(focusSlug) || new Set()) : null;
    const visibleSet = new Set();
    const projectedMap = new Map();
    const sortedNodes = [];

    for (const node of nodes) {
      const p3 = pos3BySlug.get(node.slug) || { x: 0, y: 0, z: 0 };
      const proj = projectPoint(p3.x, p3.y, p3.z, cam);
      const visible = isNodeVisible(node);
      if (visible) visibleSet.add(node.slug);
      const item = { node, ...proj, visible };
      projectedMap.set(node.slug, item);
      sortedNodes.push(item);
    }

    // Painter's algorithm: back-to-front sorting
    sortedNodes.sort((a, b) => a.rz - b.rz);
    projectedList = sortedNodes;

    // 4. Depth-sorted semantic edges
    const drawableEdges = [];
    for (const edge of edges) {
      const a = projectedMap.get(edge.source);
      const b = projectedMap.get(edge.target);
      if (!a || !b) continue;
      if (!a.visible && !b.visible) continue;
      const isFocusEdge = Boolean(focusSlug && (edge.source === focusSlug || edge.target === focusSlug));
      drawableEdges.push({
        edge,
        a,
        b,
        isFocusEdge,
        avgZ: (a.rz + b.rz) * 0.5,
      });
    }
    drawableEdges.sort((u, v) => {
      if (u.isFocusEdge !== v.isFocusEdge) return u.isFocusEdge ? 1 : -1;
      return u.avgZ - v.avgZ;
    });

    for (const { edge, a, b, isFocusEdge, avgZ } of drawableEdges) {
      const depthNorm = clamp((avgZ + 1.05) / 2.1, 0, 1);
      if (focusSlug && !isFocusEdge) {
        const faint = (palette.dark ? 0.025 : 0.022) + depthNorm * 0.032;
        ctx.strokeStyle = palette.dark
          ? `rgba(250, 249, 245, ${faint.toFixed(3)})`
          : `rgba(20, 20, 19, ${faint.toFixed(3)})`;
        ctx.lineWidth = 0.65;
        ctx.beginPath();
        ctx.moveTo(a.sx, a.sy);
        ctx.lineTo(b.sx, b.sy);
        ctx.stroke();
        continue;
      }

      if (isFocusEdge) {
        // Elevated 3D Bezier arc for glowing semantic links
        const p3a = pos3BySlug.get(edge.source);
        const p3b = pos3BySlug.get(edge.target);
        const mx = (p3a.x + p3b.x) * 0.5;
        const my = (p3a.y + p3b.y) * 0.5;
        const mz = (p3a.z + p3b.z) * 0.5;
        const lift = 1.16;
        const ctrl = projectPoint(mx * lift, my * lift, mz * lift, cam);

        const grad = ctx.createLinearGradient(a.sx, a.sy, b.sx, b.sy);
        grad.addColorStop(0, subjectColor(a.node.subject));
        grad.addColorStop(1, subjectColor(b.node.subject));

        ctx.save();
        ctx.strokeStyle = grad;
        ctx.globalAlpha = clamp(0.45 + edge.weight * 0.35 + depthNorm * 0.2, 0.38, 0.96);
        ctx.lineWidth = (1.3 + edge.weight * 1.45) * clamp((a.persp + b.persp) * 0.5, 0.72, 1.45);
        ctx.beginPath();
        ctx.moveTo(a.sx, a.sy);
        ctx.quadraticCurveTo(ctrl.sx, ctrl.sy, b.sx, b.sy);
        ctx.stroke();
        ctx.restore();
      } else {
        const alpha = (palette.dark ? 0.04 : 0.035) + depthNorm * (0.12 + edge.weight * 0.09);
        ctx.strokeStyle = palette.dark
          ? `rgba(250, 249, 245, ${alpha.toFixed(3)})`
          : `rgba(20, 20, 19, ${alpha.toFixed(3)})`;
        ctx.lineWidth = (0.55 + edge.weight * 0.65) * clamp((a.persp + b.persp) * 0.5, 0.65, 1.3);
        ctx.beginPath();
        ctx.moveTo(a.sx, a.sy);
        ctx.lineTo(b.sx, b.sy);
        ctx.stroke();
      }
    }

    // 5. Front-hemisphere cluster watermark labels (fade smoothly behind globe)
    if (clusterCentroids.length && activeSubject === "__all__" && !searchQuery && !focusSlug) {
      ctx.save();
      ctx.font = `500 ${cam.compact ? 10 : 11}px ${palette.fontMono}`;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      for (const cluster of clusterCentroids) {
        if (!cluster.label) continue;
        const p = projectPoint(cluster.x, cluster.y, cluster.z, cam);
        if (p.rz < -0.15) continue;
        if (p.sx < 24 || p.sx > width - 24 || p.sy < 24 || p.sy > height - 48) continue;
        const frontAlpha = clamp((p.rz + 0.15) / 1.15, 0, 1);
        ctx.fillStyle = palette.dark
          ? `rgba(250, 249, 245, ${(0.32 * frontAlpha).toFixed(3)})`
          : `rgba(20, 20, 19, ${(0.34 * frontAlpha).toFixed(3)})`;
        ctx.fillText(cluster.label.toUpperCase(), p.sx, p.sy);
      }
      ctx.restore();
    }

    // 6. Back-to-front depth-sorted 3D star nodes
    const baseR = cam.compact ? 4.4 : 5.2;
    for (const item of sortedNodes) {
      const { node, sx, sy, persp, depthNorm, visible } = item;
      if (sx < -28 || sx > width + 28 || sy < -28 || sy > height + 28) continue;

      const isSelected = node.slug === selectedSlug;
      const isHovered = node.slug === hoveredSlug;
      const isPrimary = isSelected || isHovered;
      const isNeighbor = Boolean(focusNeighbors && focusNeighbors.has(node.slug));
      const dimmed = !visible || Boolean(focusSlug && !isPrimary && !isNeighbor);
      const color = subjectColor(node.subject);

      const scaleFactor = clamp(persp, 0.54, 1.75);
      const radius = (isPrimary
        ? baseR * 1.48
        : isNeighbor
          ? baseR * 1.18
          : baseR) * scaleFactor;

      const depthAlpha = dimmed
        ? 0.08 + depthNorm * 0.11
        : isPrimary
          ? 1
          : isNeighbor
            ? 0.56 + depthNorm * 0.44
            : 0.26 + depthNorm * 0.74;

      // Atmospheric glow aura for front/focused stars
      if (!dimmed && (isPrimary || isNeighbor || depthNorm > 0.52)) {
        const auraR = radius * (isPrimary ? 3.1 : isNeighbor ? 2.25 : 1.9);
        const auraGrad = ctx.createRadialGradient(sx, sy, radius * 0.2, sx, sy, auraR);
        auraGrad.addColorStop(0, color);
        auraGrad.addColorStop(1, "rgba(0,0,0,0)");
        ctx.save();
        ctx.globalAlpha = isPrimary
          ? 0.34
          : isNeighbor
            ? 0.2 * (0.4 + depthNorm * 0.6)
            : (palette.dark ? 0.2 : 0.12) * (depthNorm - 0.45);
        ctx.fillStyle = auraGrad;
        ctx.beginPath();
        ctx.arc(sx, sy, auraR, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      // Animated pulse ring for focused star
      if (isPrimary) {
        const pulse = reducedMotion ? 0.5 : (Math.sin(now * 0.004) + 1) * 0.5;
        ctx.save();
        ctx.beginPath();
        ctx.arc(sx, sy, radius + 4.5 + pulse * 3.5, 0, Math.PI * 2);
        ctx.strokeStyle = color;
        ctx.lineWidth = 1.4;
        ctx.globalAlpha = 0.55 - pulse * 0.3;
        ctx.stroke();
        ctx.restore();
      }

      // Star orb body
      ctx.save();
      ctx.globalAlpha = depthAlpha;
      ctx.beginPath();
      ctx.arc(sx, sy, radius, 0, Math.PI * 2);
      ctx.fillStyle = color;
      ctx.fill();

      // Subtle 3D specular highlight on mid/foreground orbs
      if (!dimmed && radius >= 3.2) {
        ctx.beginPath();
        ctx.arc(sx - radius * 0.3, sy - radius * 0.3, Math.max(0.9, radius * 0.32), 0, Math.PI * 2);
        ctx.fillStyle = palette.dark ? "rgba(255,255,255,0.58)" : "rgba(255,255,255,0.48)";
        ctx.fill();
      }

      // Crisp rim for primary & front stars
      if (isPrimary || isNeighbor || depthNorm > 0.6) {
        ctx.lineWidth = isPrimary ? 1.8 : 1.05;
        ctx.strokeStyle = palette.paper;
        ctx.globalAlpha = dimmed ? 0.14 : (isPrimary ? 0.98 : 0.72 * depthNorm);
        ctx.beginPath();
        ctx.arc(sx, sy, radius, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.restore();
    }

    // 7. Front hemisphere of 3D armillary rings (encloses the star volume!)
    drawArmillaryLayer(cam, true);

    // 8. Smart collision-avoiding floating labels
    const labelCandidates = [];
    if (hoveredSlug && visibleSet.has(hoveredSlug)) labelCandidates.push(hoveredSlug);
    if (selectedSlug && selectedSlug !== hoveredSlug && visibleSet.has(selectedSlug)) {
      labelCandidates.push(selectedSlug);
    }

    if (focusSlug && focusNeighbors) {
      const neighborItems = [...focusNeighbors]
        .filter((slug) => visibleSet.has(slug) && slug !== selectedSlug && slug !== hoveredSlug)
        .map((slug) => projectedMap.get(slug))
        .filter(Boolean)
        .sort((a, b) => b.rz - a.rz);
      const maxNeighbors = cam.compact ? 3 : 5;
      for (const item of neighborItems.slice(0, maxNeighbors)) {
        labelCandidates.push(item.node.slug);
      }
    } else if (searchQuery) {
      const matches = sortedNodes
        .filter((item) => item.visible)
        .slice()
        .reverse()
        .slice(0, cam.compact ? 5 : 10);
      for (const item of matches) labelCandidates.push(item.node.slug);
    } else if (zoom >= 1.75) {
      const frontNodes = sortedNodes
        .filter((item) => item.visible && item.rz > 0.35)
        .slice()
        .reverse()
        .slice(0, cam.compact ? 4 : 9);
      for (const item of frontNodes) labelCandidates.push(item.node.slug);
    }

    if (labelCandidates.length) {
      const fontSize = cam.compact ? 11.5 : 12;
      const boxH = cam.compact ? 22 : 24;
      const padX = cam.compact ? 7 : 8;
      const maxTextW = cam.compact ? Math.min(width - 42, 168) : Math.min(width * 0.38, 224);
      const topSafe = 46;
      const bottomSafe = cam.compact && selectedSlug ? 128 : 44;
      const placedRects = [];

      ctx.save();
      ctx.font = `500 ${fontSize}px ${palette.fontSans}`;
      ctx.textAlign = "left";
      ctx.textBaseline = "middle";

      for (const slug of labelCandidates) {
        const item = projectedMap.get(slug);
        if (!item) continue;
        const { node, sx, sy, depthNorm } = item;
        if (sx < -10 || sx > width + 10 || sy < 8 || sy > height - 8) continue;

        const isPrimary = slug === hoveredSlug || slug === selectedSlug;
        const text = truncateTextToWidth(ctx, node.title, maxTextW);
        const textW = ctx.measureText(text).width;
        const boxW = Math.min(width - 20, textW + padX * 2);

        const anchors = [
          { x: sx - boxW * 0.5, y: sy - boxH - 12 }, // above
          { x: sx + 12, y: sy - boxH * 0.5 },         // right
          { x: sx - boxW - 12, y: sy - boxH * 0.5 },  // left
          { x: sx - boxW * 0.5, y: sy + 13 },         // below
        ];

        let chosen = null;
        for (const anchor of anchors) {
          const bx = clamp(anchor.x, 10, Math.max(10, width - boxW - 10));
          const by = clamp(anchor.y, topSafe, Math.max(topSafe, height - bottomSafe - boxH));
          const rect = { x: bx, y: by, w: boxW, h: boxH };
          if (!placedRects.some((other) => rectsOverlap(rect, other, 5))) {
            chosen = rect;
            break;
          }
        }

        if (!chosen && isPrimary) {
          const bx = clamp(sx - boxW * 0.5, 10, Math.max(10, width - boxW - 10));
          const by = clamp(sy - boxH - 12, topSafe, Math.max(topSafe, height - bottomSafe - boxH));
          chosen = { x: bx, y: by, w: boxW, h: boxH };
        }
        if (!chosen) continue;

        placedRects.push(chosen);
        const alpha = isPrimary ? 0.96 : clamp(0.55 + depthNorm * 0.36, 0.52, 0.9);

        ctx.fillStyle = palette.paper;
        ctx.globalAlpha = alpha;
        ctx.beginPath();
        if (typeof ctx.roundRect === "function") ctx.roundRect(chosen.x, chosen.y, chosen.w, chosen.h, 7);
        else ctx.rect(chosen.x, chosen.y, chosen.w, chosen.h);
        ctx.fill();

        ctx.strokeStyle = isPrimary ? subjectColor(node.subject) : palette.line;
        ctx.lineWidth = isPrimary ? 1.5 : 1;
        ctx.stroke();

        ctx.globalAlpha = isPrimary ? 1 : clamp(0.66 + depthNorm * 0.34, 0.62, 0.95);
        ctx.fillStyle = palette.ink;
        ctx.fillText(text, chosen.x + padX, chosen.y + chosen.h * 0.5 + 0.5);
      }
      ctx.restore();
    }

    ctx.restore();
  }

  function tick(now) {
    rafId = 0;
    if (destroyed) return;
    const dt = lastFrameTime ? Math.min(0.05, (now - lastFrameTime) / 1000) : 0.016;
    lastFrameTime = now;

    let keepAnimating = false;

    if (flyAnim) {
      const elapsed = now - flyAnim.startTime;
      const rawT = clamp(elapsed / flyAnim.duration, 0, 1);
      const eased = 1 - Math.pow(1 - rawT, 3);
      rot = orthonormalizeMat3(
        mulMat3(
          axisAngleMat3(flyAnim.axis[0], flyAnim.axis[1], flyAnim.axis[2], flyAnim.angle * eased),
          flyAnim.startRot
        )
      );
      zoom = flyAnim.startZoom + (flyAnim.endZoom - flyAnim.startZoom) * eased;
      if (rawT >= 1) {
        flyAnim = null;
      } else {
        keepAnimating = true;
      }
    } else {
      // Smooth zoom spring
      if (Math.abs(targetZoom - zoom) > 0.001) {
        zoom += (targetZoom - zoom) * Math.min(1, dt * 12);
        keepAnimating = true;
      } else {
        zoom = targetZoom;
      }

      if (!dragging && activePointers.size === 0) {
        // Momentum coasting after drag release
        if (Math.hypot(velYaw, velPitch) > 0.00025) {
          const stepYaw = velYaw * dt * 60;
          const stepPitch = velPitch * dt * 60;
          rot = orthonormalizeMat3(mulMat3(rotXMat3(stepPitch), mulMat3(rotYMat3(stepYaw), rot)));
          const decay = Math.pow(0.92, dt * 60);
          velYaw *= decay;
          velPitch *= decay;
          keepAnimating = true;
        } else {
          velYaw = 0;
          velPitch = 0;
          // Gentle ambient 3D rotation when idle
          if (autoOrbit && !selectedSlug && !hoveredSlug && nodes.length > 0) {
            rot = orthonormalizeMat3(mulMat3(rotYMat3(0.075 * dt), rot));
            keepAnimating = true;
          }
        }
      }
    }

    if (selectedSlug || hoveredSlug) {
      // Keep gentle pulse alive if motion allowed
      if (!reducedMotion) keepAnimating = true;
    }

    draw(now);

    if (keepAnimating && !destroyed) {
      rafId = requestAnimationFrame(tick);
    } else {
      lastFrameTime = 0;
    }
  }

  function requestRender() {
    if (destroyed || rafId) return;
    rafId = requestAnimationFrame(tick);
  }

  function hitTest(clientX, clientY, pointerType = "mouse") {
    const rect = canvas.getBoundingClientRect();
    const mx = clientX - rect.left;
    const my = clientY - rect.top;
    const hitRadius = pointerType === "touch" ? 26 : 18;
    let best = null;
    let bestScore = Infinity;

    // Iterate front-to-back so closer stars naturally win ties
    for (let i = projectedList.length - 1; i >= 0; i -= 1) {
      const item = projectedList[i];
      if (!item.visible) continue;
      const dist = Math.hypot(mx - item.sx, my - item.sy);
      if (dist > hitRadius) continue;
      // Favor nearer screen distance AND closer Z depth
      const score = dist - item.depthNorm * 5.5;
      if (score < bestScore) {
        bestScore = score;
        best = item.node;
      }
    }
    return best;
  }

  function zoomBy(factor) {
    flyAnim = null;
    targetZoom = clamp(targetZoom * factor, 0.65, 3.2);
    if (reducedMotion) zoom = targetZoom;
    requestRender();
  }

  function resetView() {
    flyAnim = null;
    velYaw = 0;
    velPitch = 0;
    rot = createInitialRotation();
    targetZoom = 1;
    zoom = 1;
    clearSelection();
    requestRender();
  }

  function resize() {
    const rect = stage.getBoundingClientRect();
    const nextWidth = Math.max(260, Math.floor(rect.width));
    const nextHeight = Math.max(300, Math.min(1200, Math.floor(rect.height || 460)));
    const nextDpr = Math.min(window.devicePixelRatio || 1, 2);
    if (nextWidth === width && nextHeight === height && nextDpr === dpr && canvas.width > 0) return;
    width = nextWidth;
    height = nextHeight;
    dpr = nextDpr;
    canvas.width = Math.floor(width * dpr);
    canvas.height = Math.floor(height * dpr);
    requestRender();
  }

  function beginPinch() {
    const pts = [...activePointers.values()];
    if (pts.length < 2) {
      pinchState = null;
      return;
    }
    const [p1, p2] = pts;
    pinchState = {
      dist: Math.max(12, Math.hypot(p2.x - p1.x, p2.y - p1.y)),
      zoom: targetZoom,
    };
    movedDuringDrag = true;
    flyAnim = null;
    velYaw = 0;
    velPitch = 0;
  }

  const onPointerDown = (event) => {
    if (event.button !== 0 && event.pointerType === "mouse") return;
    activePointers.set(event.pointerId, { x: event.clientX, y: event.clientY });
    canvas.setPointerCapture?.(event.pointerId);
    canvas.classList.add("is-dragging");
    flyAnim = null;

    if (activePointers.size === 1) {
      dragging = true;
      movedDuringDrag = false;
      pinchState = null;
      velYaw = 0;
      velPitch = 0;
      downOrigin = { x: event.clientX, y: event.clientY };
      lastPointer = { x: event.clientX, y: event.clientY, time: performance.now() };
    } else if (activePointers.size >= 2) {
      dragging = false;
      beginPinch();
    }
  };

  const onPointerMove = (event) => {
    if (activePointers.has(event.pointerId)) {
      activePointers.set(event.pointerId, { x: event.clientX, y: event.clientY });
    }

    if (activePointers.size >= 2) {
      if (!pinchState) beginPinch();
      const [p1, p2] = [...activePointers.values()];
      const dist = Math.max(12, Math.hypot(p2.x - p1.x, p2.y - p1.y));
      const next = clamp(pinchState.zoom * (dist / pinchState.dist), 0.65, 3.2);
      targetZoom = next;
      zoom = next;
      requestRender();
      return;
    }

    if (dragging) {
      const now = performance.now();
      const dx = event.clientX - lastPointer.x;
      const dy = event.clientY - lastPointer.y;
      if (Math.hypot(event.clientX - downOrigin.x, event.clientY - downOrigin.y) > 5) {
        movedDuringDrag = true;
      }
      const sensitivity = (Math.PI * 1.18) / Math.max(240, Math.min(width, height));
      const dYaw = dx * sensitivity;
      const dPitch = -dy * sensitivity;

      rot = orthonormalizeMat3(mulMat3(rotXMat3(dPitch), mulMat3(rotYMat3(dYaw), rot)));

      const dtMs = Math.max(8, now - lastPointer.time);
      const scaleToFrame = 16.67 / dtMs;
      velYaw = velYaw * 0.45 + clamp(dYaw * scaleToFrame, -0.14, 0.14) * 0.55;
      velPitch = velPitch * 0.45 + clamp(dPitch * scaleToFrame, -0.14, 0.14) * 0.55;
      lastPointer = { x: event.clientX, y: event.clientY, time: now };
      requestRender();
      return;
    }

    if (event.pointerType === "mouse") {
      const hit = hitTest(event.clientX, event.clientY, "mouse");
      const nextHover = hit?.slug || null;
      if (nextHover !== hoveredSlug) {
        hoveredSlug = nextHover;
        canvas.style.cursor = hoveredSlug ? "pointer" : "grab";
        requestRender();
      }
    }
  };

  const onPointerUp = (event) => {
    const wasTracked = activePointers.delete(event.pointerId);
    if (!wasTracked && !dragging) return;
    if (canvas.hasPointerCapture?.(event.pointerId)) {
      try { canvas.releasePointerCapture(event.pointerId); } catch {}
    }

    if (activePointers.size >= 2) {
      beginPinch();
      return;
    }
    if (activePointers.size === 1) {
      const [remaining] = [...activePointers.values()];
      pinchState = null;
      dragging = true;
      movedDuringDrag = true;
      velYaw = 0;
      velPitch = 0;
      lastPointer = { x: remaining.x, y: remaining.y, time: performance.now() };
      return;
    }

    const wasTap = !movedDuringDrag && event.type === "pointerup";
    const idleMs = performance.now() - lastPointer.time;
    if (idleMs > 90) {
      velYaw = 0;
      velPitch = 0;
    }
    dragging = false;
    pinchState = null;
    canvas.classList.remove("is-dragging");

    if (wasTap) {
      velYaw = 0;
      velPitch = 0;
      const hit = hitTest(event.clientX, event.clientY, event.pointerType);
      if (hit) {
        focusNode(hit.slug, { fly: true, zoomIn: false });
      } else {
        clearSelection();
      }
    } else {
      requestRender();
    }
  };

  const onKeyDown = (event) => {
    if (event.key === "Escape" && selectedSlug) {
      clearSelection();
      return;
    }
    if (document.activeElement !== canvas) return;
    const step = 0.14;
    if (event.key === "ArrowLeft") {
      event.preventDefault();
      flyAnim = null;
      rot = orthonormalizeMat3(mulMat3(rotYMat3(-step), rot));
      requestRender();
    } else if (event.key === "ArrowRight") {
      event.preventDefault();
      flyAnim = null;
      rot = orthonormalizeMat3(mulMat3(rotYMat3(step), rot));
      requestRender();
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      flyAnim = null;
      rot = orthonormalizeMat3(mulMat3(rotXMat3(-step), rot));
      requestRender();
    } else if (event.key === "ArrowDown") {
      event.preventDefault();
      flyAnim = null;
      rot = orthonormalizeMat3(mulMat3(rotXMat3(step), rot));
      requestRender();
    } else if (event.key === "+" || event.key === "=") {
      event.preventDefault();
      zoomBy(1.2);
    } else if (event.key === "-") {
      event.preventDefault();
      zoomBy(1 / 1.2);
    } else if (event.key === "r" || event.key === "R") {
      event.preventDefault();
      resetView();
    }
  };

  const onPointerLeave = () => {
    if (hoveredSlug) {
      hoveredSlug = null;
      requestRender();
    }
  };

  const onWheel = (event) => {
    event.preventDefault();
    const factor = event.deltaY < 0 ? 1.14 : 1 / 1.14;
    zoomBy(factor);
  };

  const onInspectorClick = (event) => {
    const btn = event.target.closest("[data-focus-slug]");
    if (!btn) return;
    event.preventDefault();
    focusNode(btn.dataset.focusSlug, { fly: true, zoomIn: false });
    if (window.innerWidth <= 1100) {
      stage.scrollIntoView({ behavior: reducedMotion ? "auto" : "smooth", block: "nearest" });
    }
  };

  const onPeekClick = (event) => {
    if (event.target.closest("[data-peek-close]")) {
      event.preventDefault();
      clearSelection();
      return;
    }
    if (event.target.closest("[data-peek-details]")) {
      event.preventDefault();
      inspector.scrollIntoView({ behavior: reducedMotion ? "auto" : "smooth", block: "start" });
    }
  };

  const onFilterClick = (event) => {
    const button = event.currentTarget;
    activeSubject = button.dataset.mapSubject || "__all__";
    filterButtons.forEach((btn) => btn.classList.toggle("active", btn === button));
    updateVisibleCount();
    requestRender();
  };

  const onSearchInput = () => {
    searchQuery = searchInput.value.trim().toLowerCase();
    updateVisibleCount();
    if (searchQuery) {
      const firstMatch = nodes.find((node) => isNodeVisible(node));
      if (firstMatch) startFlyTo(firstMatch.slug, { zoomIn: false });
    }
    requestRender();
  };

  const onOrbitToggle = () => {
    autoOrbit = !autoOrbit;
    syncOrbitButton();
    requestRender();
  };

  canvas.setAttribute("tabindex", "0");
  canvas.addEventListener("pointerdown", onPointerDown);
  canvas.addEventListener("pointermove", onPointerMove);
  canvas.addEventListener("pointerup", onPointerUp);
  canvas.addEventListener("pointercancel", onPointerUp);
  canvas.addEventListener("lostpointercapture", onPointerUp);
  canvas.addEventListener("pointerleave", onPointerLeave);
  canvas.addEventListener("wheel", onWheel, { passive: false });
  inspector.addEventListener("click", onInspectorClick);
  peekEl?.addEventListener("click", onPeekClick);
  filterButtons.forEach((btn) => btn.addEventListener("click", onFilterClick));
  searchInput?.addEventListener("input", onSearchInput);
  zoomInBtn?.addEventListener("click", () => zoomBy(1.25));
  zoomOutBtn?.addEventListener("click", () => zoomBy(1 / 1.25));
  resetBtn?.addEventListener("click", resetView);
  orbitBtn?.addEventListener("click", onOrbitToggle);

  const resizeObserver = typeof ResizeObserver === "function" ? new ResizeObserver(resize) : null;
  resizeObserver?.observe(stage);
  window.addEventListener("resize", resize, { passive: true });
  window.addEventListener("keydown", onKeyDown);

  const themeObserver = new MutationObserver(() => {
    palette = readThemePalette();
    if (selectedSlug) {
      const node = nodeBySlug.get(selectedSlug);
      renderInspector(node);
      renderPeekCard(node);
    }
    requestRender();
  });
  themeObserver.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme", "data-skin"] });

  resize();

  fetch(src, { signal: abortController.signal })
    .then((response) => {
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      return response.json();
    })
    .then((payload) => {
      data = payload;
      nodes = Array.isArray(payload.nodes) ? payload.nodes : [];
      edges = Array.isArray(payload.edges) ? payload.edges : [];
      nodeBySlug = new Map(nodes.map((node) => [node.slug, node]));
      adjacency = new Map();
      for (const edge of edges) {
        if (!adjacency.has(edge.source)) adjacency.set(edge.source, new Set());
        if (!adjacency.has(edge.target)) adjacency.set(edge.target, new Set());
        adjacency.get(edge.source).add(edge.target);
        adjacency.get(edge.target).add(edge.source);
      }

      pos3BySlug = build3DConstellation(nodes, edges);

      // Compute 3D cluster centroids from relaxed 3D node positions
      const clusterAccum = new Map();
      for (const node of nodes) {
        const p = pos3BySlug.get(node.slug);
        if (!p) continue;
        const cid = node.cluster ?? 0;
        if (!clusterAccum.has(cid)) clusterAccum.set(cid, { x: 0, y: 0, z: 0, n: 0 });
        const acc = clusterAccum.get(cid);
        acc.x += p.x; acc.y += p.y; acc.z += p.z; acc.n += 1;
      }
      clusterCentroids = (Array.isArray(payload.clusters) ? payload.clusters : [])
        .map((c) => {
          const acc = clusterAccum.get(c.id);
          if (!acc || !acc.n) return null;
          return {
            id: c.id,
            label: c.label || "",
            x: (acc.x / acc.n) * 1.12,
            y: (acc.y / acc.n) * 1.12,
            z: (acc.z / acc.n) * 1.12,
          };
        })
        .filter(Boolean);

      if (statusEl) statusEl.hidden = true;
      palette = readThemePalette();
      resize();
      updateVisibleCount();

      const focusParam = new URL(location.href).searchParams.get("focus");
      if (focusParam && nodeBySlug.has(focusParam)) {
        focusNode(focusParam, { fly: true, zoomIn: true });
      } else {
        renderInspector(null);
        renderPeekCard(null);
        requestRender();
      }
    })
    .catch((error) => {
      if (error?.name === "AbortError") return;
      if (statusEl) {
        statusEl.hidden = false;
        statusEl.textContent = labels.loadFailed;
      }
    });

  return () => {
    destroyed = true;
    if (rafId) cancelAnimationFrame(rafId);
    abortController.abort();
    resizeObserver?.disconnect();
    themeObserver.disconnect();
    window.removeEventListener("resize", resize);
    window.removeEventListener("keydown", onKeyDown);
    canvas.removeEventListener("pointerdown", onPointerDown);
    canvas.removeEventListener("pointermove", onPointerMove);
    canvas.removeEventListener("pointerup", onPointerUp);
    canvas.removeEventListener("pointercancel", onPointerUp);
    canvas.removeEventListener("lostpointercapture", onPointerUp);
    canvas.removeEventListener("pointerleave", onPointerLeave);
    canvas.removeEventListener("wheel", onWheel);
    inspector.removeEventListener("click", onInspectorClick);
    peekEl?.removeEventListener("click", onPeekClick);
    filterButtons.forEach((btn) => btn.removeEventListener("click", onFilterClick));
    searchInput?.removeEventListener("input", onSearchInput);
    orbitBtn?.removeEventListener("click", onOrbitToggle);
  };
}
