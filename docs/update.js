/* Tilawa - "Updating app" banner. The service worker tells the page when a file has changed;
   the page shows the banner and reloads so the new version is used. */
(function () {
  "use strict";
  if (!("serviceWorker" in navigator)) return;
  var KEY = "tilawa.lastReload";
  var shown = false;
  var CSS = ".upd{position:fixed;left:50%;bottom:calc(env(safe-area-inset-bottom,0px) + 96px);transform:translateX(-50%);z-index:400;display:flex;align-items:center;gap:10px;padding:10px 18px;border-radius:999px;border:1px solid rgba(74,144,217,.45);background:var(--raise);color:var(--ink);font-size:14px;font-weight:600;box-shadow:0 8px 24px rgba(0,0,0,.4);white-space:nowrap}" +
    ".upd-dot{width:8px;height:8px;border-radius:50%;background:#4A90D9;animation:updPulse 1s ease-in-out infinite}" +
    "@keyframes updPulse{50%{opacity:.25}}";

  function show(text) {
    if (shown) return;
    shown = true;
    var s = document.createElement("style"); s.textContent = CSS; document.head.appendChild(s);
    var el = document.createElement("div");
    el.className = "upd"; el.setAttribute("role", "status"); el.setAttribute("aria-live", "polite");
    el.innerHTML = '<span class="upd-dot"></span><span>' + text + '</span>';
    document.body.appendChild(el);
    return el;
  }

  navigator.serviceWorker.addEventListener("message", function (e) {
    if (!e.data || e.data.type !== "APP_UPDATED") return;
    var last = Number(localStorage.getItem(KEY) || 0);
    if (Date.now() - last < 20000) return; // already reloaded moments ago: avoid a reload loop
    var el = show("Updating app\u2026");
    try { localStorage.setItem(KEY, String(Date.now())); } catch (err) {}
    setTimeout(function () { location.reload(); }, 2000);
  });
})();
