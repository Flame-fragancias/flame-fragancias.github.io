/* Pedido: se guarda en el mismo lugar que el de la portada, así aparece ahí. */
(function () {
  var b = document.querySelector("[data-sumar]"), K = "flame-pedido", barra = document.querySelector(".barra"), acc = document.querySelector(".acc");
  function leer() { try { var p = JSON.parse(localStorage.getItem(K)); return p && typeof p === "object" ? p : {}; } catch (e) { return {}; } }
  function pintar() { var n = leer()[b.dataset.sumar]; if (n) b.textContent = "Ver mi pedido (" + n + ")"; }
  if (b) {
    pintar();
    b.addEventListener("click", function () {
      var p = leer(), id = b.dataset.sumar;
      if (p[id]) { location.href = "../../"; return; }
      p[id] = 1; try { localStorage.setItem(K, JSON.stringify(p)); } catch (e) {} pintar();
    });
  }
  if (barra && acc && "IntersectionObserver" in window) new IntersectionObserver(function (e) { barra.classList.toggle("on", !e[0].isIntersecting && e[0].boundingClientRect.top < 0); }).observe(acc);
})();
/* Estadísticas de Metricool, igual que en la portada. */
(function () {
  if (location.hostname !== "flame-fragancias.github.io") return;
  var HASH = "d4c0d21e87fb36fc316f8dac40026d93", s = document.createElement("script");
  s.async = true; s.src = "https://tracker.metricool.com/resources/be.js";
  s.onload = function () { try { window.beTracker.t({ hash: HASH }); } catch (e) {} };
  document.head.appendChild(s);
  document.addEventListener("click", function (ev) {
    var a = ev.target.closest && ev.target.closest('a[href*="wa.me"]'); if (!a || !window.beTracker) return;
    try {
      var actual = location.href;
      history.replaceState(null, "", location.pathname + "?clic=" + encodeURIComponent(a.getAttribute("data-clic") || "whatsapp"));
      window.beTracker.t({ hash: HASH }); history.replaceState(null, "", actual);
    } catch (e) {}
  }, true);
})();
