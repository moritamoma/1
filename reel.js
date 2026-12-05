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
    ".reelhint{text-align:center;font-size:13px;opacity:.55;margin-top:14px}";
  document.head.appendChild(css);

  window.reel = function (stage, o) {
    var top = document.createElement("div");
    stage.parentNode.insertBefore(top, stage);
    stage.classList.add("reel");
    stage.innerHTML = "";
    var cur = null, nx = null, busy = false;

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
        cur = nx;
        cur.className = "sl";
        cur.innerHTML = "";
        o.render(cur);
        old.remove();
        stage.scrollTop = 0;
        sentinel();
        shown();
      } finally { busy = false }
    }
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
      redraw: fresh,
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
