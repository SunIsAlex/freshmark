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

function readThemePalette() {
  const styles = getComputedStyle(document.documentElement);
  const dark = document.documentElement.dataset.theme === "dark";
  const get = (name, fallback) => styles.getPropertyValue(name).trim() || fallback;
  return {
    dark,
    paper: get("--paper-raised", dark ? "#1f1e1d" : "#faf9f5"),
    ink: get("--ink", dark ? "#faf9f5" : "#141413"),
    inkSoft: get("--ink-soft", dark ? "#b0aea5" : "#5e5d59"),
    line: get("--line", dark ? "#3d3d3a" : "#dbd8ce"),
    accent: get("--accent", dark ? "#e08a6b" : "#a9502f"),
    fontSans: get("--font-sans", "system-ui, sans-serif"),
    fontMono: get("--font-mono", "ui-monospace, monospace"),
    subjects: dark ? DARK_SUBJECT_COLORS : LIGHT_SUBJECT_COLORS,
  };
}

export function mountKnowledgeMap(host) {
  const src = host.dataset.mapSrc;
  const canvas = host.querySelector("[data-map-canvas]");
  const stage = host.querySelector("[data-map-stage]");
  const inspector = host.querySelector("[data-map-inspector]");
  const statusEl = host.querySelector("[data-map-status]");
  const countEl = host.querySelector("[data-map-count]");
  const searchInput = host.querySelector("[data-map-search]");
  const filterButtons = [...host.querySelectorAll("[data-map-subject]")];
  const zoomInBtn = host.querySelector("[data-map-zoom='in']");
  const zoomOutBtn = host.querySelector("[data-map-zoom='out']");
  const resetBtn = host.querySelector("[data-map-zoom='reset']");

  if (!src || !canvas || !stage || !inspector) return () => {};

  const labels = {
    emptyTitle: host.dataset.labelEmptyTitle || "Select any star to inspect",
    emptyBody: host.dataset.labelEmptyBody || "",
    neighborsTitle: host.dataset.labelNeighbors || "Closest neighbors",
    openArticle: host.dataset.labelOpen || "Read this note →",
    nodeCount: host.dataset.labelCount || "{visible} / {total}",
    minuteRead: host.dataset.labelMinuteRead || "{minutes} min",
    loadFailed: host.dataset.labelFailed || "Failed to load map.",
  };

  const ctx = canvas.getContext("2d");
  const abortController = new AbortController();
  let palette = readThemePalette();
  let width = 0;
  let height = 0;
  let dpr = Math.min(window.devicePixelRatio || 1, 2);

  let data = null;
  let nodes = [];
  let nodeBySlug = new Map();
  let edges = [];
  let adjacency = new Map();

  let activeSubject = "__all__";
  let searchQuery = "";
  let selectedSlug = null;
  let hoveredSlug = null;

  // View transform in CSS pixel space
  let view = { scale: 1, tx: 0, ty: 0 };
  const activePointers = new Map();
  let dragging = false;
  let movedDuringDrag = false;
  let dragOrigin = { x: 0, y: 0, tx: 0, ty: 0 };
  let pinchState = null;
  let drawPending = false;

  const subjectColor = (subject) => palette.subjects[subject] || palette.inkSoft;

  function worldToScreen(nx, ny) {
    const padX = Math.max(38, width * 0.07);
    const padY = Math.max(36, height * 0.08);
    const baseX = padX + nx * (width - padX * 2);
    const baseY = padY + ny * (height - padY * 2);
    return [
      baseX * view.scale + view.tx,
      baseY * view.scale + view.ty,
    ];
  }

  function screenToWorldPoint(sx, sy) {
    return [(sx - view.tx) / view.scale, (sy - view.ty) / view.scale];
  }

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

  function clearSelection() {
    if (!selectedSlug && !hoveredSlug) return;
    selectedSlug = null;
    hoveredSlug = null;
    renderInspector(null);
    scheduleDraw();
    try {
      const url = new URL(location.href);
      if (url.searchParams.has("focus")) {
        url.searchParams.delete("focus");
        history.replaceState(history.state, "", `${url.pathname}${url.search}${url.hash}`);
      }
    } catch {}
  }

  function focusNode(slug, { center = true, zoom = false } = {}) {
    const node = nodeBySlug.get(slug);
    if (!node) return;
    selectedSlug = slug;
    if (center) {
      const targetScale = zoom ? Math.max(view.scale, 1.45) : view.scale;
      const padX = Math.max(38, width * 0.07);
      const padY = Math.max(36, height * 0.08);
      const baseX = padX + node.x * (width - padX * 2);
      const baseY = padY + node.y * (height - padY * 2);
      view.scale = targetScale;
      view.tx = width * 0.5 - baseX * targetScale;
      view.ty = height * 0.5 - baseY * targetScale;
    }
    renderInspector(node);
    scheduleDraw();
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

  function scheduleDraw() {
    if (drawPending) return;
    drawPending = true;
    requestAnimationFrame(() => {
      drawPending = false;
      draw();
    });
  }

  function draw() {
    if (!ctx) return;
    ctx.save();
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, width, height);

    // Subtle editorial coordinate grid
    ctx.strokeStyle = palette.dark ? "rgba(250, 249, 245, 0.045)" : "rgba(20, 20, 19, 0.05)";
    ctx.lineWidth = 1;
    const gridStep = Math.max(48, 72 * view.scale);
    const offsetX = ((view.tx % gridStep) + gridStep) % gridStep;
    const offsetY = ((view.ty % gridStep) + gridStep) % gridStep;
    ctx.beginPath();
    for (let x = offsetX; x < width; x += gridStep) {
      ctx.moveTo(x, 0);
      ctx.lineTo(x, height);
    }
    for (let y = offsetY; y < height; y += gridStep) {
      ctx.moveTo(0, y);
      ctx.lineTo(width, y);
    }
    ctx.stroke();

    if (!nodes.length) {
      ctx.restore();
      return;
    }

    const focusSlug = hoveredSlug || selectedSlug;
    const focusNeighbors = focusSlug ? (adjacency.get(focusSlug) || new Set()) : null;
    const visibleSet = new Set();
    const screenPos = new Map();

    for (const node of nodes) {
      screenPos.set(node.slug, worldToScreen(node.x, node.y));
      if (isNodeVisible(node)) visibleSet.add(node.slug);
    }

    // Soft cluster watermark labels
    if (data?.clusters?.length && activeSubject === "__all__" && !searchQuery) {
      ctx.font = `500 11px ${palette.fontMono}`;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillStyle = palette.dark ? "rgba(250, 249, 245, 0.24)" : "rgba(20, 20, 19, 0.28)";
      for (const cluster of data.clusters) {
        if (!cluster.label) continue;
        const [cx, cy] = worldToScreen(cluster.x, cluster.y);
        if (cx < -80 || cx > width + 80 || cy < -30 || cy > height + 30) continue;
        ctx.fillText(cluster.label.toUpperCase(), cx, cy - 20);
      }
    }

    // Draw semantic edges
    for (const edge of edges) {
      const aVis = visibleSet.has(edge.source);
      const bVis = visibleSet.has(edge.target);
      if (!aVis && !bVis) continue;
      const p1 = screenPos.get(edge.source);
      const p2 = screenPos.get(edge.target);
      if (!p1 || !p2) continue;

      const isFocusEdge = focusSlug && (edge.source === focusSlug || edge.target === focusSlug);
      if (focusSlug && !isFocusEdge) {
        ctx.strokeStyle = palette.dark ? "rgba(250, 249, 245, 0.045)" : "rgba(20, 20, 19, 0.045)";
        ctx.lineWidth = 0.8;
      } else if (isFocusEdge) {
        const focusNodeObj = nodeBySlug.get(focusSlug);
        ctx.strokeStyle = subjectColor(focusNodeObj?.subject);
        ctx.globalAlpha = Math.min(0.95, 0.42 + edge.weight * 0.55);
        ctx.lineWidth = 1.4 + edge.weight * 1.4;
      } else {
        ctx.strokeStyle = palette.dark ? "rgba(250, 249, 245, 0.14)" : "rgba(20, 20, 19, 0.13)";
        ctx.lineWidth = 0.7 + edge.weight * 0.8;
      }

      ctx.beginPath();
      ctx.moveTo(p1[0], p1[1]);
      ctx.lineTo(p2[0], p2[1]);
      ctx.stroke();
      ctx.globalAlpha = 1;
    }

    // Draw nodes
    const baseRadius = Math.max(4.5, Math.min(8, 5.6 * Math.pow(view.scale, 0.35)));
    for (const node of nodes) {
      const [sx, sy] = screenPos.get(node.slug);
      if (sx < -24 || sx > width + 24 || sy < -24 || sy > height + 24) continue;
      const visible = visibleSet.has(node.slug);
      const isSelected = node.slug === selectedSlug;
      const isHovered = node.slug === hoveredSlug;
      const isNeighbor = Boolean(focusNeighbors && focusNeighbors.has(node.slug));
      const dimmed = !visible || (focusSlug && !isSelected && !isHovered && !isNeighbor);
      const color = subjectColor(node.subject);

      const radius = isSelected || isHovered
        ? baseRadius + 3.2
        : isNeighbor
          ? baseRadius + 1.4
          : baseRadius;

      if (isSelected || isHovered) {
        ctx.beginPath();
        ctx.arc(sx, sy, radius + 5.5, 0, Math.PI * 2);
        ctx.fillStyle = color;
        ctx.globalAlpha = 0.18;
        ctx.fill();
        ctx.globalAlpha = 1;
      }

      ctx.beginPath();
      ctx.arc(sx, sy, radius, 0, Math.PI * 2);
      ctx.fillStyle = color;
      ctx.globalAlpha = dimmed ? 0.16 : 0.96;
      ctx.fill();

      ctx.lineWidth = isSelected || isHovered ? 2 : 1.25;
      ctx.strokeStyle = palette.paper;
      ctx.globalAlpha = dimmed ? 0.18 : 1;
      ctx.stroke();
      ctx.globalAlpha = 1;
    }

    // Draw labels for focused node and its direct neighbors (or when zoomed in closely)
    const labelSlugs = [];
    if (hoveredSlug && visibleSet.has(hoveredSlug)) labelSlugs.push(hoveredSlug);
    if (selectedSlug && selectedSlug !== hoveredSlug && visibleSet.has(selectedSlug)) labelSlugs.push(selectedSlug);
    if (focusSlug && focusNeighbors) {
      let count = 0;
      for (const nSlug of focusNeighbors) {
        if (!visibleSet.has(nSlug) || nSlug === selectedSlug || nSlug === hoveredSlug) continue;
        labelSlugs.push(nSlug);
        count += 1;
        if (count >= 4) break;
      }
    } else if (view.scale >= 1.9 || (searchQuery && visibleSet.size <= 16)) {
      let count = 0;
      for (const slug of visibleSet) {
        labelSlugs.push(slug);
        count += 1;
        if (count >= 16) break;
      }
    }

    const maxLabelChars = width < 520 ? 16 : 26;
    ctx.font = `500 12px ${palette.fontSans}`;
    ctx.textAlign = "left";
    ctx.textBaseline = "middle";
    for (const slug of labelSlugs) {
      const node = nodeBySlug.get(slug);
      const pos = screenPos.get(slug);
      if (!node || !pos) continue;
      const isPrimary = slug === hoveredSlug || slug === selectedSlug;
      const label = node.title.length > maxLabelChars ? `${node.title.slice(0, maxLabelChars - 1)}…` : node.title;
      const metrics = ctx.measureText(label);
      const padX = 7;
      const boxW = Math.min(width - 16, metrics.width + padX * 2);
      const boxH = 24;
      let bx = pos[0] + 12;
      let by = pos[1] - boxH / 2;
      if (bx + boxW > width - 8) bx = pos[0] - boxW - 12;
      bx = Math.max(8, Math.min(bx, width - boxW - 8));
      if (by < 6) by = 6;
      if (by + boxH > height - 6) by = height - boxH - 6;

      ctx.fillStyle = palette.paper;
      ctx.globalAlpha = isPrimary ? 0.96 : 0.86;
      ctx.beginPath();
      if (typeof ctx.roundRect === "function") ctx.roundRect(bx, by, boxW, boxH, 6);
      else ctx.rect(bx, by, boxW, boxH);
      ctx.fill();
      ctx.strokeStyle = isPrimary ? subjectColor(node.subject) : palette.line;
      ctx.lineWidth = isPrimary ? 1.4 : 1;
      ctx.stroke();

      ctx.globalAlpha = isPrimary ? 1 : 0.88;
      ctx.fillStyle = palette.ink;
      ctx.fillText(label, bx + padX, by + boxH / 2 + 0.5);
      ctx.globalAlpha = 1;
    }

    ctx.restore();
  }

  function hitTest(clientX, clientY) {
    const rect = canvas.getBoundingClientRect();
    const mx = clientX - rect.left;
    const my = clientY - rect.top;
    let best = null;
    let bestDist = 18;
    for (const node of nodes) {
      if (!isNodeVisible(node)) continue;
      const [sx, sy] = worldToScreen(node.x, node.y);
      const dist = Math.hypot(mx - sx, my - sy);
      if (dist < bestDist) {
        bestDist = dist;
        best = node;
      }
    }
    return best;
  }

  function zoomAt(factor, cx = width / 2, cy = height / 2) {
    const nextScale = Math.max(0.7, Math.min(5, view.scale * factor));
    const [wx, wy] = screenToWorldPoint(cx, cy);
    view.scale = nextScale;
    view.tx = cx - wx * nextScale;
    view.ty = cy - wy * nextScale;
    scheduleDraw();
  }

  function resetView() {
    view = { scale: 1, tx: 0, ty: 0 };
    scheduleDraw();
  }

  function resize() {
    const rect = stage.getBoundingClientRect();
    const nextWidth = Math.max(280, Math.floor(rect.width));
    const nextHeight = Math.max(320, Math.min(1200, Math.floor(rect.height || 460)));
    const nextDpr = Math.min(window.devicePixelRatio || 1, 2);
    if (nextWidth === width && nextHeight === height && nextDpr === dpr && canvas.width > 0) return;
    width = nextWidth;
    height = nextHeight;
    dpr = nextDpr;
    canvas.width = Math.floor(width * dpr);
    canvas.height = Math.floor(height * dpr);
    scheduleDraw();
  }

  function beginPinch() {
    const pts = [...activePointers.values()];
    if (pts.length < 2) {
      pinchState = null;
      return;
    }
    const [p1, p2] = pts;
    const rect = canvas.getBoundingClientRect();
    const midX = (p1.x + p2.x) / 2 - rect.left;
    const midY = (p1.y + p2.y) / 2 - rect.top;
    const dist = Math.max(10, Math.hypot(p2.x - p1.x, p2.y - p1.y));
    pinchState = {
      dist,
      worldX: (midX - view.tx) / view.scale,
      worldY: (midY - view.ty) / view.scale,
      scale: view.scale,
    };
    movedDuringDrag = true;
  }

  const onPointerDown = (event) => {
    if (event.button !== 0 && event.pointerType === "mouse") return;
    activePointers.set(event.pointerId, { x: event.clientX, y: event.clientY });
    canvas.setPointerCapture?.(event.pointerId);
    canvas.classList.add("is-dragging");
    if (activePointers.size === 1) {
      dragging = true;
      movedDuringDrag = false;
      pinchState = null;
      dragOrigin = { x: event.clientX, y: event.clientY, tx: view.tx, ty: view.ty };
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
      const rect = canvas.getBoundingClientRect();
      const midX = (p1.x + p2.x) / 2 - rect.left;
      const midY = (p1.y + p2.y) / 2 - rect.top;
      const dist = Math.max(10, Math.hypot(p2.x - p1.x, p2.y - p1.y));
      const nextScale = Math.max(0.7, Math.min(5, pinchState.scale * (dist / pinchState.dist)));
      view.scale = nextScale;
      view.tx = midX - pinchState.worldX * nextScale;
      view.ty = midY - pinchState.worldY * nextScale;
      scheduleDraw();
      return;
    }
    if (dragging) {
      const dx = event.clientX - dragOrigin.x;
      const dy = event.clientY - dragOrigin.y;
      if (Math.hypot(dx, dy) > 4) movedDuringDrag = true;
      view.tx = dragOrigin.tx + dx;
      view.ty = dragOrigin.ty + dy;
      scheduleDraw();
      return;
    }
    if (event.pointerType === "mouse") {
      const hit = hitTest(event.clientX, event.clientY);
      const nextHover = hit?.slug || null;
      if (nextHover !== hoveredSlug) {
        hoveredSlug = nextHover;
        canvas.style.cursor = hoveredSlug ? "pointer" : "grab";
        scheduleDraw();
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
      dragOrigin = { x: remaining.x, y: remaining.y, tx: view.tx, ty: view.ty };
      return;
    }
    const wasTap = !movedDuringDrag && event.type === "pointerup";
    dragging = false;
    pinchState = null;
    canvas.classList.remove("is-dragging");
    if (wasTap) {
      const hit = hitTest(event.clientX, event.clientY);
      if (hit) {
        focusNode(hit.slug, { center: false });
      } else {
        clearSelection();
      }
    }
  };

  const onKeyDown = (event) => {
    if (event.key === "Escape" && selectedSlug) {
      clearSelection();
    }
  };

  const onPointerLeave = () => {
    if (hoveredSlug) {
      hoveredSlug = null;
      scheduleDraw();
    }
  };

  const onWheel = (event) => {
    event.preventDefault();
    const rect = canvas.getBoundingClientRect();
    const factor = event.deltaY < 0 ? 1.16 : 1 / 1.16;
    zoomAt(factor, event.clientX - rect.left, event.clientY - rect.top);
  };

  const onInspectorClick = (event) => {
    const btn = event.target.closest("[data-focus-slug]");
    if (!btn) return;
    event.preventDefault();
    focusNode(btn.dataset.focusSlug, { center: true, zoom: false });
  };

  const onFilterClick = (event) => {
    const button = event.currentTarget;
    activeSubject = button.dataset.mapSubject || "__all__";
    filterButtons.forEach((btn) => btn.classList.toggle("active", btn === button));
    updateVisibleCount();
    scheduleDraw();
  };

  const onSearchInput = () => {
    searchQuery = searchInput.value.trim().toLowerCase();
    updateVisibleCount();
    scheduleDraw();
  };

  canvas.addEventListener("pointerdown", onPointerDown);
  canvas.addEventListener("pointermove", onPointerMove);
  canvas.addEventListener("pointerup", onPointerUp);
  canvas.addEventListener("pointercancel", onPointerUp);
  canvas.addEventListener("lostpointercapture", onPointerUp);
  canvas.addEventListener("pointerleave", onPointerLeave);
  canvas.addEventListener("wheel", onWheel, { passive: false });
  inspector.addEventListener("click", onInspectorClick);
  filterButtons.forEach((btn) => btn.addEventListener("click", onFilterClick));
  searchInput?.addEventListener("input", onSearchInput);
  zoomInBtn?.addEventListener("click", () => zoomAt(1.28));
  zoomOutBtn?.addEventListener("click", () => zoomAt(1 / 1.28));
  resetBtn?.addEventListener("click", resetView);

  const resizeObserver = typeof ResizeObserver === "function" ? new ResizeObserver(resize) : null;
  resizeObserver?.observe(stage);
  window.addEventListener("resize", resize, { passive: true });
  window.addEventListener("keydown", onKeyDown);

  const themeObserver = new MutationObserver(() => {
    palette = readThemePalette();
    if (selectedSlug) renderInspector(nodeBySlug.get(selectedSlug));
    scheduleDraw();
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
      if (statusEl) statusEl.hidden = true;
      palette = readThemePalette();
      resize();
      updateVisibleCount();

      const focusParam = new URL(location.href).searchParams.get("focus");
      if (focusParam && nodeBySlug.has(focusParam)) {
        focusNode(focusParam, { center: true, zoom: true });
      } else {
        renderInspector(null);
        scheduleDraw();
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
    filterButtons.forEach((btn) => btn.removeEventListener("click", onFilterClick));
    searchInput?.removeEventListener("input", onSearchInput);
  };
}
