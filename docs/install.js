/* Tilawa - Download buttons on the sign-up screen.
   Android: one tap to install when the browser allows it, otherwise the menu steps.
   iPhone: Safari steps (iPhone browsers cannot install from a button). */
(function () {
  "use strict";
  var deferred = null;
  function tt(k, f) {
    try { var v = window.Tilawa && window.Tilawa.t && window.Tilawa.t(k); return v && v !== k ? v : f; }
    catch (e) { return f; }
  }
  window.addEventListener("beforeinstallprompt", function (e) { e.preventDefault(); deferred = e; });
  window.addEventListener("appinstalled", function () { deferred = null; });

  var CSS = ".dl-wrap{margin:14px 0 4px;display:grid;gap:10px}" +
    ".dl-btn{display:flex;align-items:center;justify-content:center;width:100%;padding:14px;border-radius:14px;border:1px solid var(--line);background:var(--raise);color:var(--ink);font-size:15px;font-weight:600;cursor:pointer}" +
    ".dl-btn:active{transform:scale(.98)}" +
    ".dl-note{margin:6px 0 0;font-size:13px;line-height:1.5;color:var(--muted);text-align:center}";

  function ensureCss() {
    if (document.getElementById("dlCss")) return;
    var s = document.createElement("style"); s.id = "dlCss"; s.textContent = CSS;
    document.head.appendChild(s);
  }

  function build() {
    var wrap = document.createElement("div");
    wrap.className = "dl-wrap"; wrap.id = "dlWrap";
    wrap.innerHTML =
      '<button type="button" class="dl-btn" data-dl="android">' + tt("dlAndroid", "Download for Android") + '</button>' +
      '<button type="button" class="dl-btn" data-dl="iphone">' + tt("dlIphone", "Download for iPhone") + '</button>' +
      '<p class="dl-note" id="dlNote" aria-live="polite"></p>';
    return wrap;
  }

  function sync() {
    var signup = document.querySelector('[data-act="signup"]');
    var wrap = document.getElementById("dlWrap");
    if (signup && !wrap) { ensureCss(); signup.insertAdjacentElement("afterend", build()); }
    else if (!signup && wrap) { wrap.remove(); }
  }

  document.addEventListener("click", function (e) {
    var b = e.target.closest && e.target.closest("[data-dl]");
    if (!b) return;
    var note = document.getElementById("dlNote");
    if (!note) return;
    if (b.dataset.dl === "android") {
      if (deferred) {
        deferred.prompt();
        deferred.userChoice.then(function () { deferred = null; });
        note.textContent = "";
      } else {
        note.textContent = tt("dlAndroidSteps", "In Chrome, tap the menu (three dots) and choose Install app or Add to Home screen.");
      }
    } else {
      note.textContent = tt("dlIphoneSteps", "Open this page in Safari, tap the Share button, then choose Add to Home Screen.");
    }
  });

  new MutationObserver(sync).observe(document.body, { childList: true, subtree: true });
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", sync); else sync();
})();
