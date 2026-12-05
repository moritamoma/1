// Лента «как Reels»: одна карточка на экран, листаешь вверх — следующая.
// reel(stage, {render(sec), leave(), shown(sec)}) -> {start, next, redraw, sec}
(function () {
  var css = document.createElement("style");
  css.textContent =
    "html,body{overscroll-behavior-y:none}" +
    "#stage.reel{position:fixed;left:0;right:0;bottom:0;top:120px;display:block;min-height:0;padding:0;margin:0;overflow-y:auto;overflow-x:hidden;" +
    "scroll-snap-type:y mandatory;overscroll-behavior:contain;overflow-anchor:none;-webkit-overflow-scrolling:touch}" +
    "#stage.reel>.sl{box-sizing:border-box;min-height:100%;scroll-snap-align:start;scroll-snap-stop:always;display:grid;place-items:start center;padding:12px max(4vw,14px) 84px}" +
    "#stage.reel>.sl.nx{place-items:center;opacity:.55}" +
    ".nxh{font:600 15px/1.4 system-ui,sans-serif;text-align:center}.nxh b{display:block;font-size:42px;animation:nxu 1.2s ease-in-out infinite}" +
    "@keyframes nxu{50%{transform:translateY(-10px)}}" +
    "#stage.reel>.sl.past{position:relative}#stage.reel>.sl.past .cd{animation:none}" +
    "#stage.reel>.sl.past button:not([data-say]):not(.opt):not(.star){opacity:.35}" +
    ".pastb{position:sticky;top:6px;z-index:3;justify-self:center;margin-bottom:6px;font:600 12px/1 system-ui,sans-serif;background:rgba(0,0,0,.6);color:#fff;border-radius:99px;padding:6px 10px}" +
    ".reelhint{text-align:center;font-size:13px;opacity:.55;margin-top:14px}";
  document.head.appendChild(css);

  window.reel = function (stage, o) {
    var top = document.createElement("div");
    stage.parentNode.insertBefore(top, stage);
    stage.classList.add("reel");
    stage.innerHTML = "";
    var cur = null, nx = null, busy = false;
    // страница ищет элементы карточки через stage.querySelector — направляем поиск в текущую карточку, а не в прошлые
    var EQ = Element.prototype.querySelector, EQA = Element.prototype.querySelectorAll;
    stage.querySelector = function (q) { return cur ? EQ.call(cur, q) : EQ.call(stage, q) };
    stage.querySelectorAll = function (q) { return cur ? EQA.call(cur, q) : EQA.call(stage, q) };

    function fit() {
      var t = Math.max(0, Math.round(top.getBoundingClientRect().top));
      stage.style.top = t + "px";
    }
    fit();
    addEventListener("resize", fit);
    if (window.ResizeObserver) new ResizeObserver(fit).observe(document.body);

    function mk(cls) {
      var s = document.createElement("section");
      s.className = "sl" + (cls ? " " + cls : "");
      return s;
    }
    function sentinel() {
      nx = mk("nx");
      nx.innerHTML = '<div class="nxh"><b>⬆</b>следующая карточка</div>';
      stage.appendChild(nx);
    }
    function shown() {
      if (o.shown) setTimeout(function () { o.shown(cur) }, 60);
    }
    function fresh() {
      stage.innerHTML = "";
      cur = mk();
      stage.appendChild(cur);
      o.render(cur);
      sentinel();
      stage.scrollTop = 0;
      fit();
      shown();
    }
    function advance() {
      if (busy || !nx) return;
      busy = true;
      try {
        if (o.leave) o.leave();
        var old = cur;
        retire(old);
        cur = nx;
        cur.className = "sl";
        cur.innerHTML = "";
        o.render(cur);
        sentinel();
        trim();
        shown();
      } finally { busy = false }
    }
    // прошлые карточки остаются выше: можно пролистать назад и посмотреть (только просмотр)
    var KEEP = 3;
    function retire(sec) {
      sec.classList.add("past");
      sec.querySelectorAll("[id]").forEach(function (e) { e.removeAttribute("id") });
      sec.querySelectorAll("input,textarea").forEach(function (e) { e.readOnly = true; e.tabIndex = -1 });
      var b = document.createElement("div"); b.className = "pastb"; b.textContent = "↩ прошлая карточка · листай вниз ↓";
      sec.insertBefore(b, sec.firstChild);
    }
    function trim() {
      var p = EQA.call(stage, ".sl.past");
      var cut = false;
      for (var i = 0; i < p.length - KEEP; i++) { p[i].remove(); cut = true }
      if (cut && cur) stage.scrollTop = cur.offsetTop;
    }
    stage.addEventListener("click", function (e) {
      var p = e.target.closest && e.target.closest(".sl.past");
      if (!p) return;
      e.stopPropagation(); e.preventDefault();
      var sy = e.target.closest("[data-say]");
      if (sy && window.DE) DE.speak(sy.dataset.say);
    }, true);
    stage.addEventListener("touchend", function (e) { if (e.target.closest && e.target.closest(".sl.past")) e.stopPropagation() }, true);
    stage.addEventListener("keydown", function (e) { if (e.target.closest && e.target.closest(".sl.past")) { e.stopPropagation(); e.preventDefault() } }, true);
    function settled() {
      if (!nx || busy) return;
      if (stage.scrollTop >= nx.offsetTop - 4) advance();
    }
    var tmr = 0;
    if ("onscrollend" in window) stage.addEventListener("scrollend", settled);
    stage.addEventListener("scroll", function () {
      clearTimeout(tmr);
      tmr = setTimeout(settled, "onscrollend" in window ? 400 : 140);
    }, { passive: true });

    var R = {
      start: fresh,
      redraw: function () {
        if (!cur) return fresh();
        cur.innerHTML = "";
        o.render(cur);
        stage.scrollTo({ top: cur.offsetTop });
        shown();
      },
      next: function () {
        if (!nx) return fresh();
        if (window.__REEL_INSTANT) return advance();
        if (Math.abs(stage.scrollTop - nx.offsetTop) < 3) return advance();
        stage.scrollTo({ top: nx.offsetTop, behavior: "smooth" });
        setTimeout(settled, 900);
      },
      get sec() { return cur }
    };
    return R;
  };
})();
