// Общий код для всех страниц: приложение (PWA), надёжное сохранение, кнопка «домой»,
// перевод любого немецкого слова по тапу и озвучка.
window.GL = window.GL || {};
(function () {
  if ("serviceWorker" in navigator) {
    addEventListener("load", () => navigator.serviceWorker.register("sw.js").then(r => r.update()).catch(() => {}));
    // Когда пришла новая версия, один раз перезагружаем страницу.
    const had = !!navigator.serviceWorker.controller;
    let done = false;
    navigator.serviceWorker.addEventListener("controllerchange", () => { if (had && !done) { done = true; location.reload(); } });
  }
  // Просим браузер не удалять данные сайта при нехватке места.
  try { if (navigator.storage && navigator.storage.persist) navigator.storage.persist(); } catch (e) {}
  let ok = false;
  try { localStorage.setItem("__t", "1"); ok = localStorage.getItem("__t") === "1"; localStorage.removeItem("__t"); } catch (e) {}
  const css = document.createElement("style");
  css.textContent = "#appHome{position:fixed;left:10px;bottom:10px;z-index:30;width:44px;height:44px;border-radius:50%;display:grid;place-items:center;background:rgba(0,0,0,.55);color:#fff;text-decoration:none;font-size:20px}" +
    "#appWarn{position:fixed;left:0;right:0;top:0;z-index:40;background:#d1261f;color:#fff;font:15px/1.4 system-ui,sans-serif;padding:10px 14px;text-align:center}" +
    ".tw .w,.tw .tw1{cursor:pointer;border-radius:4px;-webkit-tap-highlight-color:transparent}.tw .w:active,.tw .w.on,.tw .tw1:active,.tw .tw1.on{background:rgba(255,216,77,.55)}" +
    "#glPop{position:fixed;z-index:50;max-width:min(92vw,380px);background:#1a1917;color:#f6f3ee;border-radius:14px;padding:10px 12px;font:15px/1.4 system-ui,sans-serif;box-shadow:0 8px 28px rgba(0,0,0,.35);display:none;text-align:left}" +
    "#glPop.on{display:block}#glPop b{font-size:17px}#glPop .gs{float:right;margin:-2px -4px 4px 10px;border:0;border-radius:99px;background:#f6f3ee;color:#1a1917;min-width:40px;min-height:40px;font-size:18px;cursor:pointer}#glPop .gt{margin-top:2px}#glPop .gn{opacity:.7;font-size:13px;margin-top:4px}" +
    ".twhint{font-size:12px;opacity:.65;margin-top:4px}";
  document.head.appendChild(css);

  // ---------- озвучка (общая) ----------
  const WS = "speechSynthesis" in window && "SpeechSynthesisUtterance" in window;
  let deVoice = null;
  const pickVoice = () => { try { const v = speechSynthesis.getVoices(); deVoice = v.find(x => /^de[-_]DE/i.test(x.lang)) || v.find(x => /^de/i.test(x.lang)) || null; } catch (e) {} };
  if (WS) { pickVoice(); try { speechSynthesis.addEventListener("voiceschanged", pickVoice); } catch (e) {} }
  function speak(t, rate) {
    if (!t || !WS) return false;
    try {
      speechSynthesis.cancel();
      setTimeout(() => { const u = new SpeechSynthesisUtterance(t); u.lang = "de-DE"; if (deVoice) u.voice = deVoice; u.rate = rate || .85; speechSynthesis.resume(); speechSynthesis.speak(u); }, 60);
      return true;
    } catch (e) { return false; }
  }

  // ---------- словарь ----------
  const clean = w => String(w).replace(/^[^A-Za-zÄÖÜäöüßé]+|[^A-Za-zÄÖÜäöüßé]+$/g, "");
  function lookup(word) {
    const w = clean(word); if (!w) return null;
    const G = window.GL, lo = w.toLowerCase();
    return G[w] || G[lo] || G[lo.replace(/ß/g, "ss")] || null;
  }

  // Оборачиваем немецкие слова в элементах с классом .tw, чтобы по ним можно было тапнуть.
  const RX = /([A-Za-zÄÖÜäöüßé]+(?:-[A-Za-zÄÖÜäöüßé]+)*)/g;
  // Слово, разбитое тегами (f<b>ä</b>hrst, <span>ein</span>steigen), собираем в одно целое.
  const LT = /[A-Za-zÄÖÜäöüßé]$/, RT = /^[A-Za-zÄÖÜäöüßé]/;
  const inl = n => n && n.nodeType === 1 && /^(B|I|SPAN|EM|STRONG|S|U)$/.test(n.tagName) && !n.classList.contains("w") && !n.classList.contains("tw1");
  function glue(root) {
    [...root.querySelectorAll("b,i,span,em,strong,s,u")].forEach(el => {
      if (!el.isConnected || !inl(el) || el.closest(".notw") || (el.parentElement && el.parentElement.closest(".tw1"))) return;
      let a = el, z = el;
      while (inl(a.previousSibling) && LT.test(a.previousSibling.textContent) && RT.test(a.textContent)) a = a.previousSibling;
      while (inl(z.nextSibling) && LT.test(z.textContent) && RT.test(z.nextSibling.textContent)) z = z.nextSibling;
      const pv = a.previousSibling, nx = z.nextSibling;
      const gp = pv && pv.nodeType === 3 && LT.test(pv.nodeValue) && RT.test(a.textContent);
      const gn = nx && nx.nodeType === 3 && RT.test(nx.nodeValue) && LT.test(z.textContent);
      if (a === z && !gp && !gn) return;
      const sp = document.createElement("span"); sp.className = "tw1 notw"; a.parentNode.insertBefore(sp, a);
      if (gp) { const m = pv.nodeValue.match(/[A-Za-zÄÖÜäöüßé]+$/)[0]; pv.nodeValue = pv.nodeValue.slice(0, -m.length); sp.appendChild(document.createTextNode(m)); }
      let n = a; while (true) { const nn = n.nextSibling; sp.appendChild(n); if (n === z) break; n = nn; }
      if (gn) { const m = nx.nodeValue.match(/^[A-Za-zÄÖÜäöüßé]+/)[0]; nx.nodeValue = nx.nodeValue.slice(m.length); sp.appendChild(document.createTextNode(m)); }
      sp.dataset.w = sp.textContent;
    });
  }
  function wrap(root) {
    const tw = [];
    if (root.nodeType === 1) { if (root.matches(".tw")) tw.push(root); root.querySelectorAll(".tw").forEach(e => tw.push(e)); const up = root.closest && root.closest(".tw"); if (up && up !== root) tw.push(up); }
    tw.forEach(el => {
      glue(el);
      const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT, { acceptNode: n => {
        const p = n.parentElement; if (!p || p.closest(".w,.notw,script,style,input,textarea")) return NodeFilter.FILTER_REJECT;
        return RX.test(n.nodeValue) ? (RX.lastIndex = 0, NodeFilter.FILTER_ACCEPT) : NodeFilter.FILTER_REJECT; } });
      const nodes = []; let n; while ((n = walker.nextNode())) nodes.push(n);
      nodes.forEach(n => {
        const parts = n.nodeValue.split(RX); if (parts.length < 2) return;
        const f = document.createDocumentFragment();
        parts.forEach((s, i) => { if (!s) return; if (i % 2) { const sp = document.createElement("span"); sp.className = "w"; sp.textContent = s; f.appendChild(sp); } else f.appendChild(document.createTextNode(s)); });
        n.parentNode.replaceChild(f, n);
      });
    });
  }
  let pend = new Set(), sched = false;
  const flush = () => { sched = false; const a = [...pend]; pend.clear(); a.forEach(r => { if (r.isConnected) wrap(r); }); };
  const mo = new MutationObserver(ms => { ms.forEach(m => { if (m.type === "attributes") pend.add(m.target); else m.addedNodes.forEach(x => { if (x.nodeType === 1) pend.add(x); else if (x.parentElement) pend.add(x.parentElement); }); }); if (!sched) { sched = true; requestAnimationFrame(flush); } });

  // Всплывашка с переводом
  let pop = null, cur = null;
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  function hide() { if (pop) pop.classList.remove("on"); if (cur) cur.classList.remove("on"); cur = null; }
  function show(span) {
    if (!pop) { pop = document.createElement("div"); pop.id = "glPop"; document.body.appendChild(pop);
      pop.addEventListener("click", e => { e.stopPropagation(); if (e.target.closest(".gs")) speak(pop.dataset.t); else hide(); }); }
    const word = clean(span.dataset.w || span.textContent), host = span.closest("[data-g]") || span.querySelector("[data-g]");
    const g = host && host.dataset.g ? host.dataset.g : null, tr = lookup(word);
    pop.dataset.t = word;
    pop.innerHTML = `<button class="gs" aria-label="Послушать">🔊</button><b>${esc(word)}</b><div class="gt">${tr ? esc(tr) : "<i>нет в словаре</i>"}</div>${g ? `<div class="gn">здесь: ${esc(g)}</div>` : ""}`;
    if (cur) cur.classList.remove("on"); cur = span; span.classList.add("on");
    pop.classList.add("on");
    const r = span.getBoundingClientRect(), pw = pop.offsetWidth, ph = pop.offsetHeight;
    let x = Math.min(Math.max(8, r.left + r.width / 2 - pw / 2), innerWidth - pw - 8);
    let y = r.top - ph - 8; if (y < 8) y = r.bottom + 8;
    pop.style.left = x + "px"; pop.style.top = y + "px";
    speak(word);
  }
  document.addEventListener("click", e => {
    const s = e.target.closest && (e.target.closest(".tw .w") || e.target.closest(".tw .tw1"));
    if (s) { e.preventDefault(); e.stopPropagation(); if (cur === s && pop && pop.classList.contains("on")) hide(); else show(s); return; }
    if (pop && pop.classList.contains("on") && !e.target.closest("#glPop")) hide();
  }, true);
  addEventListener("scroll", hide, true);

  window.DE = { speak, lookup, wrap, add: o => Object.assign(window.GL, o) };

  addEventListener("DOMContentLoaded", () => {
    wrap(document.body);
    mo.observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ["class"] });
    if (!document.body.dataset.menu) {
      const a = document.createElement("a"); a.id = "appHome"; a.href = "./"; a.textContent = "🏠"; a.setAttribute("aria-label", "В меню");
      document.body.appendChild(a);
    }
    if (!ok) {
      const w = document.createElement("div"); w.id = "appWarn";
      w.innerHTML = "⚠️ Этот браузер не сохраняет прогресс (инкогнито или встроенный браузер). Открой сайт в Chrome и установи как приложение.";
      w.onclick = () => w.remove();
      document.body.appendChild(w);
    }
  });
  // если скрипт подключён после загрузки DOM
  if (document.readyState !== "loading") setTimeout(() => { wrap(document.body); try { mo.observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ["class"] }); } catch (e) {} }, 0);
})();
