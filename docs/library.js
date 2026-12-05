/* Tilawa - Adhkar, dua and hadith of the day. Three adhkar, two Quran duas and one hadith, changing each day.
   Duas are loaded from the Quran API and saved on the device so the page still works offline. */
(function () {
  "use strict";
  var C = window.TILAWA_CONTENT;
  var box = document.getElementById("libraryToday");
  if (!C || !box) return;
  var KEY = "tilawa.lib";
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  function dayKey() { var d = new Date(); return d.getFullYear() + "-" + (d.getMonth() + 1) + "-" + d.getDate(); }
  function dayNum(k) { var p = k.split("-").map(Number); return Math.floor(Date.UTC(p[0], p[1] - 1, p[2]) / 864e5); }
  function pick(list, n, seed) { var out = [], len = list.length; for (var i = 0; i < n && i < len; i++) out.push(list[(seed + i) % len]); return out; }
  var CSS = ".lib{margin:16px auto 0;max-width:760px;display:grid;gap:12px}" +
    ".lib-card{padding:16px 18px;border:1px solid rgba(217,174,74,.3);border-radius:14px;background:var(--paper)}" +
    ".lib-k{font-size:12px;letter-spacing:.12em;text-transform:uppercase;color:var(--accent);margin:0 0 8px;font-weight:600}" +
    ".lib-ar{font-family:'Amiri Quran',Amiri,serif;font-size:22px;line-height:1.9;direction:rtl;text-align:right;margin:6px 0;color:var(--ink)}" +
    ".lib-en{color:var(--muted);font-size:15px;line-height:1.6;margin:6px 0}" +
    ".lib-ref{font-size:12px;color:var(--accent)}" +
    ".lib-btn{margin-top:8px;padding:8px 14px;border-radius:10px;border:1px solid var(--line);background:var(--raise);color:var(--ink);font-weight:600;cursor:pointer}";
  function css() {
    if (document.getElementById("libCss")) return;
    var s = document.createElement("style"); s.id = "libCss"; s.textContent = CSS; document.head.appendChild(s);
  }
  function cacheGet() { try { return JSON.parse(localStorage.getItem(KEY) || "null"); } catch (e) { return null; } }
  function cacheSet(v) { try { localStorage.setItem(KEY, JSON.stringify(v)); } catch (e) {} }
  function adhkarCard(a) {
    return '<div class="lib-card"><p class="lib-k">' + esc(a.title) + '</p><p class="lib-ar">' + esc(a.ar) + '</p>' +
      '<p class="lib-en">' + esc(a.en) + '</p><div class="lib-ref">' + esc(a.ref) + '</div>' +
      '<button type="button" class="lib-btn" data-target="' + a.count + '" data-count="0">0 / ' + a.count + '</button></div>';
  }
  function duaCard(d) {
    return '<div class="lib-card"><p class="lib-k">Dua from the Quran</p><p class="lib-ar">' + esc(d.ar) + '</p>' +
      '<p class="lib-en">' + esc(d.en) + '</p><div class="lib-ref">' + esc(d.ref) + '</div></div>';
  }
  function hadithCard(h) {
    return '<div class="lib-card"><p class="lib-k">Hadith</p>' + (h.ar ? '<p class="lib-ar">' + esc(h.ar) + '</p>' : '') +
      '<p class="lib-en">' + esc(h.en) + '</p><div class="lib-ref">' + esc(h.ref) + '</div></div>';
  }
  function render(data) {
    var h = "";
    (data.adhkar || []).forEach(function (a) { h += adhkarCard(a); });
    (data.duas || []).forEach(function (d) { h += duaCard(d); });
    (data.hadith || []).forEach(function (x) { h += hadithCard(x); });
    box.className = "lib"; box.innerHTML = h;
  }
  function init() {
    css();
    var key = dayKey(), seed = dayNum(key);
    var adhkar = pick(C.adhkar, 3, seed), hadith = pick(C.hadith, 1, seed), refs = pick(C.duas, 2, seed);
    var cached = cacheGet();
    if (cached && cached.day === key && cached.duas && cached.duas.length) { render(cached); return; }
    var jobs = refs.map(function (r) {
      return fetch("https://api.alquran.cloud/v1/ayah/" + r.ref + "/editions/quran-uthmani,en.sahih")
        .then(function (res) { if (!res.ok) throw new Error("HTTP " + res.status); return res.json(); })
        .then(function (j) {
          return { ar: j.data[0].text, en: j.data[1].text,
            ref: j.data[0].surah.englishName + " " + j.data[0].surah.number + ":" + j.data[0].numberInSurah };
        });
    });
    Promise.all(jobs).then(function (duas) {
      var data = { day: key, adhkar: adhkar, hadith: hadith, duas: duas };
      cacheSet(data); render(data);
    }).catch(function () {
      if (cached && cached.duas && cached.duas.length) render(cached);
      else render({ adhkar: adhkar, hadith: hadith, duas: [] });
    });
  }
  box.addEventListener("click", function (e) {
    var b = e.target.closest && e.target.closest("[data-count]");
    if (!b) return;
    var t = Number(b.dataset.target), n = Number(b.dataset.count) + 1;
    if (n > t) n = 0;
    b.dataset.count = n; b.textContent = n + " / " + t;
  });
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init); else init();
})();
