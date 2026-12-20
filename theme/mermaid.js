import mermaid from "mermaid";

let renderCounter = 0;
let observerAttached = false;
let lastThemeKey = "";

function resolveColor(value, fallback) {
  const trimmed = String(value || "").trim();
  if (!trimmed) return fallback;
  if (/^#[0-9a-f]{3,8}$/i.test(trimmed) || /^rgba?\(/i.test(trimmed)) return trimmed;
  try {
    const probe = document.createElement("span");
    probe.style.color = trimmed;
    probe.style.display = "none";
    document.body.append(probe);
    const computed = getComputedStyle(probe).color;
    probe.remove();
    return computed || fallback;
  } catch {
    return fallback;
  }
}

function currentThemeConfig() {
  const root = document.documentElement;
  const styles = getComputedStyle(root);
  const dark = root.dataset.theme === "dark";
  const skin = root.dataset.skin || "ivory";
  const paper = resolveColor(styles.getPropertyValue("--paper"), dark ? "#141413" : "#faf9f5");
  const raised = resolveColor(styles.getPropertyValue("--paper-raised"), dark ? "#1f1e1d" : "#f2f0e8");
  const ink = resolveColor(styles.getPropertyValue("--ink"), dark ? "#f0eee9" : "#1a1918");
  const inkSoft = resolveColor(styles.getPropertyValue("--ink-soft"), dark ? "#a8a49c" : "#5e5d59");
  const line = resolveColor(styles.getPropertyValue("--line"), dark ? "#383633" : "#d8d4c8");
  const accent = resolveColor(styles.getPropertyValue("--accent"), dark ? "#d97757" : "#b85535");
  const fontFamily = styles.getPropertyValue("--font-sans").trim() || "system-ui, -apple-system, sans-serif";
  const key = `${dark ? "dark" : "light"}:${skin}:${paper}:${ink}:${accent}`;

  return {
    key,
    config: {
      startOnLoad: false,
      securityLevel: "strict",
      theme: "base",
      fontFamily,
      flowchart: {
        useMaxWidth: true,
        htmlLabels: true,
        curve: "basis",
        padding: 14,
      },
      sequence: {
        useMaxWidth: true,
        wrap: true,
      },
      themeVariables: {
        darkMode: dark,
        background: raised,
        fontFamily,
        fontSize: "14px",
        primaryColor: paper,
        primaryTextColor: ink,
        primaryBorderColor: line,
        secondaryColor: raised,
        secondaryTextColor: ink,
        secondaryBorderColor: line,
        tertiaryColor: raised,
        tertiaryTextColor: inkSoft,
        tertiaryBorderColor: line,
        lineColor: inkSoft,
        textColor: ink,
        mainBkg: paper,
        nodeBorder: line,
        clusterBkg: raised,
        clusterBorder: line,
        titleColor: ink,
        edgeLabelBackground: raised,
        actorBkg: paper,
        actorBorder: line,
        actorTextColor: ink,
        signalColor: inkSoft,
        signalTextColor: ink,
        labelBoxBkgColor: paper,
        labelBoxBorderColor: line,
        labelTextColor: ink,
        noteBkgColor: paper,
        noteBorderColor: accent,
        noteTextColor: ink,
      },
    },
  };
}

function attachThemeObserver() {
  if (observerAttached || typeof MutationObserver === "undefined") return;
  observerAttached = true;
  let frame = 0;
  const observer = new MutationObserver(() => {
    if (frame) cancelAnimationFrame(frame);
    frame = requestAnimationFrame(() => {
      frame = 0;
      if (document.querySelector("[data-mermaid]")) {
        renderMermaidDiagrams(document, { force: true }).catch(() => {});
      }
    });
  });
  observer.observe(document.documentElement, {
    attributes: true,
    attributeFilter: ["data-theme", "data-skin"],
  });
}

export async function renderMermaidDiagrams(scope = document, { force = false } = {}) {
  const nodes = [...scope.querySelectorAll("[data-mermaid]")];
  if (!nodes.length) return;
  attachThemeObserver();
  const { key, config } = currentThemeConfig();
  if (force || key !== lastThemeKey) {
    mermaid.initialize(config);
    lastThemeKey = key;
  }

  for (const node of nodes) {
    if (!node.isConnected) continue;
    if (!force && node.dataset.mermaidRendered === key) continue;
    const source = node.dataset.mermaidSource || node.textContent || "";
    if (!source.trim()) continue;
    const id = `freshmark-mermaid-${++renderCounter}`;
    try {
      const { svg, bindFunctions } = await mermaid.render(id, source);
      if (!node.isConnected) continue;
      node.innerHTML = svg;
      node.dataset.mermaidRendered = key;
      delete node.dataset.mermaidError;
      bindFunctions?.(node);
    } catch {
      node.dataset.mermaidError = "true";
      const orphan = document.getElementById(`d${id}`);
      orphan?.remove();
    }
  }
}
