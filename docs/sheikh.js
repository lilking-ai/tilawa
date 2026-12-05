// Tilawa - AI Sheikh: a gentle Quran teacher you can type to (text only).
// Runs on Gemini through Firebase AI Logic. No API key lives in the app.
import { getApp, SDK, configured } from "./fb.js";

const MODEL = "gemini-2.5-flash";
const DAILY_TEXT = 40;
const OPEN = false;


const SORRY = {
  en: "Sorry, the AI Sheikh is down and unavailable right now because of an app issue. We are working on it. Please try again later.",
  ar: "\u0639\u0630\u0631\u064b\u0627\u060c \u0627\u0644\u0634\u064a\u062e \u0627\u0644\u0630\u0643\u064a \u0645\u062a\u0648\u0642\u0641 \u0648\u063a\u064a\u0631 \u0645\u062a\u0627\u062d \u062d\u0627\u0644\u064a\u064b\u0627 \u0628\u0633\u0628\u0628 \u0645\u0634\u0643\u0644\u0629 \u0641\u064a \u0627\u0644\u062a\u0637\u0628\u064a\u0642. \u0646\u0639\u0645\u0644 \u0639\u0644\u0649 \u0625\u0635\u0644\u0627\u062d\u0647\u0627\u060c \u064a\u0631\u062c\u0649 \u0627\u0644\u0645\u062d\u0627\u0648\u0644\u0629 \u0644\u0627\u062d\u0642\u064b\u0627.",
  so: "Waan ka xumahay, Sheikh-ka AI wuu joogsan yahay oo hadda ma heli karo sababtoo ah dhibaato app. Waan ka shaqaynaynaa. Fadlan dib u isku day markale."
};
function sorryText() {
  var l = (window.Tilawa && window.Tilawa.getLang && window.Tilawa.getLang()) || document.documentElement.lang || "en";
  l = String(l).slice(0, 2).toLowerCase();
  return SORRY[l] || SORRY.en;
}

const T = window.Tilawa;
if (T) init();

function init() {
  const t = (k) => T.t(k);
  const esc = (s) => String(s == null ? "" : s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const sv = (p, w) => `<svg width="${w || 20}" height="${w || 20}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${p}</svg>`;
  const I = {
    chat: sv('<path d="M21 12a8 8 0 01-11.6 7.1L4 20l1.1-4.6A8 8 0 1121 12z"/>'),
    send: '<svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor"><path d="M3 20l18-8L3 4v6l12 2-12 2z"/></svg>',
    plus: sv('<path d="M12 5v14M5 12h14"/>'),
    x: sv('<path d="M18 6L6 18M6 6l12 12"/>'),
  };

  const btn = document.createElement("button");
  btn.className = "iconbtn sheikh-btn"; btn.id = "sheikhBtn"; btn.type = "button";
  const anchor = document.getElementById("settingsBtn");
  anchor.parentNode.insertBefore(btn, anchor);
  const scrim = document.createElement("div"); scrim.className = "sh-scrim";
  const panel = document.createElement("aside"); panel.className = "sh"; panel.id = "sheikh"; panel.setAttribute("aria-label", "AI Sheikh");
  document.body.append(scrim, panel);

  let msgs = [], chat = null, modelP = null, busy = false;

  function label() { btn.innerHTML = I.chat; btn.title = t("shTitle"); btn.setAttribute("aria-label", t("shTitle")); }
  const isOpen = () => panel.classList.contains("open");

  function counter(key, max) {
    const day = new Date().toISOString().slice(0, 10);
    let c; try { c = JSON.parse(localStorage.getItem("tilawa." + key) || "{}"); } catch (e) { c = {}; }
    if (c.d !== day) c = { d: day, n: 0 };
    if (c.n >= max) return false;
    c.n++; try { localStorage.setItem("tilawa." + key, JSON.stringify(c)); } catch (e) {}
    return true;
  }
  function md(s) {
    const inline = (x) => x.replace(/\*\*(.+?)\*\*/g, "<b>$1</b>").replace(/(^|[^*])\*(?!\s)([^*]+?)\*(?!\*)/g, "$1<i>$2</i>");
    let html = "", list = null;
    for (const raw of esc(s).split(/\n/)) {
      const l = raw.trim();
      const ul = /^[-*•]\s+(.*)/.exec(l), ol = /^\d+[.)]\s+(.*)/.exec(l);
      if (ul || ol) {
        const tag = ul ? "ul" : "ol";
        if (list !== tag) { if (list) html += `</${list}>`; html += `<${tag}>`; list = tag; }
        html += `<li dir="auto">${inline((ul || ol)[1])}</li>`; continue;
      }
      if (list) { html += `</${list}>`; list = null; }
      if (l) html += `<p dir="auto">${inline(l.replace(/^#{1,4}\s*/, ""))}</p>`;
    }
    if (list) html += `</${list}>`;
    return html;
  }
  function bubble(m) {
    if (m.role === "user") return `<div class="sh-m me" dir="auto">${esc(m.text)}</div>`;
    if (m.pending) return `<div class="sh-m bot"><span class="sh-typing" aria-label="${esc(t("shThinking"))}"><i></i><i></i><i></i></span></div>`;
    return `<div class="sh-m bot${m.err ? " err" : ""}">${md(m.text)}</div>`;
  }
  function renderMsgs() {
    const box = panel.querySelector(".sh-msgs"); if (!box) return;
    box.innerHTML = bubble({ role: "agent", text: t("shHello") }) + msgs.map(bubble).join("");
    box.scrollTop = box.scrollHeight;
  }
  function render() {
    panel.dir = T.dir();
    if (!OPEN) { panel.innerHTML = `<div class="sh-head"><div class="sh-av">${I.chat}</div><div class="t"><b>${esc(t("shTitle"))}</b><span class="muted">${esc(t("shSub"))}</span></div><button class="iconbtn" data-act="close" aria-label="Close">${I.x}</button></div><div class="sh-gate sh-closed">${I.chat}<p>${esc(sorryText())}</p></div>`; return; }
    panel.innerHTML = `<div class="sh-head"><div class="sh-av">${I.chat}</div><div class="t"><b>${esc(t("shTitle"))}</b><span class="muted">${esc(t("shSub"))}</span></div>
      <button class="iconbtn" data-act="new" title="${esc(t("shNew"))}" aria-label="${esc(t("shNew"))}">${I.plus}</button>
      <button class="iconbtn" data-act="close" aria-label="Close">${I.x}</button></div>
      <div class="sh-note">${esc(t("shNote"))}</div>
      <div class="sh-msgs" aria-live="polite"></div>
      <div class="sh-chips">${["shQ1", "shQ2", "shQ3", "shQ4"].map((k) => `<button type="button" data-q="${k}">${esc(t(k))}</button>`).join("")}</div>
      <form class="sh-form"><textarea rows="1" dir="auto" placeholder="${esc(t("shPlaceholder"))}"></textarea>
      <button class="sh-send" aria-label="${esc(t("shSend"))}">${I.send}</button></form>`;
    renderMsgs();
  }
  function open() { if (!panel.innerHTML) render(); else { panel.dir = T.dir(); } panel.classList.add("open"); scrim.classList.add("open"); }
  function close() { panel.classList.remove("open"); scrim.classList.remove("open"); }

  const ctxText = (extra) => { const c = T.context(); return `[Context: the student's app language is ${T.langName()}. They are reading Surah ${c.en} (${c.surah}) in the Tilawa app.${extra ? " " + extra : ""}]`; };

  const SYSTEM = () => `You are a gentle, knowledgeable teacher of the Holy Quran, helping a student inside the Tilawa app. Reply in ${T.langName()}. Keep answers short and clear. When you quote the Quran, give the surah and verse reference. Do not invent hadith or scholarly rulings; if you are not sure, say so and suggest asking a qualified scholar. Be respectful and warm.`;

  function getChat() {
    if (!configured) return Promise.reject(new Error("Sheikh not configured"));
    if (!modelP) {
      modelP = (async () => {
        const app = await getApp();
        const { getAI, getGenerativeModel, GoogleAIBackend } = await import(`${SDK}/firebase-ai.js`);
        const ai = getAI(app, { backend: new GoogleAIBackend() });
        return getGenerativeModel(ai, { model: MODEL, systemInstruction: SYSTEM() });
      })();
    }
    return modelP.then((model) => { if (!chat) chat = model.startChat(); return chat; });
  }

  async function sendText(text, extra) {
    if (!OPEN) return;
    text = (text || "").trim(); if (!text || busy) return;
    if (!counter("shCount", DAILY_TEXT)) { msgs.push({ role: "user", text }, { role: "agent", text: t("shLimit"), err: true }); renderMsgs(); return; }
    busy = true;
    msgs.push({ role: "user", text }, { role: "agent", pending: true }); renderMsgs();
    try {
      const c = await getChat();
      const r = await c.sendMessage(`${ctxText(extra)}\n\n${text}`);
      const reply = (r.response.text() || "").trim();
      msgs = msgs.filter((x) => !x.pending);
      msgs.push(reply ? { role: "agent", text: reply } : { role: "agent", text: t("shErr"), err: true });
    } catch (e) {
      console.warn("[Tilawa] Sheikh error", e);
      msgs = msgs.filter((x) => !x.pending); msgs.push({ role: "agent", text: t("shErr"), err: true });
    } finally { busy = false; renderMsgs(); }
  }

  btn.addEventListener("click", () => (isOpen() ? close() : open()));
  scrim.addEventListener("click", close);
  document.addEventListener("keydown", (e) => { if (e.key === "Escape" && isOpen()) close(); });
  panel.addEventListener("click", (e) => {
    const a = e.target.closest("[data-act]");
    if (a) {
      const act = a.dataset.act;
      if (act === "close") close();
      else if (act === "new") { msgs = []; chat = null; renderMsgs(); }
      return;
    }
    const q = e.target.closest("[data-q]"); if (q) sendText(t(q.dataset.q));
  });
  panel.addEventListener("submit", (e) => {
    e.preventDefault();
    const i = panel.querySelector(".sh-form textarea"); if (!i) return;
    const v = i.value; i.value = ""; i.style.height = ""; sendText(v);
  });
  panel.addEventListener("keydown", (e) => {
    if (e.target.matches(".sh-form textarea") && e.key === "Enter" && !e.shiftKey && !e.isComposing) { e.preventDefault(); panel.querySelector(".sh-form").requestSubmit(); }
  });
  panel.addEventListener("input", (e) => { if (e.target.matches(".sh-form textarea")) { e.target.style.height = "auto"; e.target.style.height = Math.min(140, e.target.scrollHeight) + "px"; } });
  window.addEventListener("tilawa:ask", (e) => {
    const d = e.detail || {};
    open();
    const q = t("shAskVerse").replace("{ref}", `${d.surah}:${d.ayah}`).replace("{surah}", d.name || "");
    const extra = d.ar ? `The verse ${d.surah}:${d.ayah} in Arabic: ${d.ar}${d.tr ? ` | Translation shown in the app: ${d.tr}` : ""}` : "";
    sendText(q, extra);
  });
  window.addEventListener("tilawa:sheikhsay", (e) => { const d = e.detail || {}; open(); sendText(d.text, d.extra); });
  window.addEventListener("tilawa:sheikh", () => (isOpen() ? close() : open()));
  window.addEventListener("tilawa:closeall", () => { if (isOpen()) close(); });
  window.addEventListener("tilawa:langchange", () => { label(); chat = null; modelP = null; if (panel.innerHTML) render(); });
  label();
}
