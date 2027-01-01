// Plugin loader: downloads the scroll-driven animation only when a page contains [data-xuan-scrolly].
const mount = () => {
  for (const host of document.querySelectorAll("[data-xuan-scrolly]:not([data-xs-on])")) {
    host.dataset.xsOn = "1";
    import("./scrolly-wenyan.js").then((m) => {
      const stop = m.mountXuanScrolly(host);
      new MutationObserver((_, o) => { if (!host.isConnected) { stop(); o.disconnect(); } }).observe(document.body, { childList: true, subtree: true });
    }).catch(() => {});
  }
};
mount();
new MutationObserver(mount).observe(document.querySelector(".site-shell") || document.body, { childList: true, subtree: true });
