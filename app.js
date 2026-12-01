// Общий код для всех страниц: приложение (PWA), надёжное сохранение, кнопка «домой».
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
    "#appWarn{position:fixed;left:0;right:0;top:0;z-index:40;background:#d1261f;color:#fff;font:15px/1.4 system-ui,sans-serif;padding:10px 14px;text-align:center}";
  document.head.appendChild(css);
  addEventListener("DOMContentLoaded", () => {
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
})();
