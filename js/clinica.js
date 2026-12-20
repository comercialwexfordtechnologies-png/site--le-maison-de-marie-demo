/* Le Maison de Marie · A Clínica: paralaxe discreta da moldura em "Nossa essência".
   (A composição botânica 3D da abertura fica em js/folhas.js.) Desligado com movimento reduzido. */
(function () {
  "use strict";
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  var moldura = document.querySelector(".cl-essencia__moldura");
  if (!moldura) return;
  var pedido = 0;
  function aplicar() {
    pedido = 0;
    var vh = window.innerHeight, m = moldura.getBoundingClientRect();
    if (m.bottom > 0 && m.top < vh) {
      var p = ((m.top + m.height / 2) - vh / 2) / vh;
      moldura.style.setProperty("--par", Math.max(-1, Math.min(1, p * 2)).toFixed(3));
    }
  }
  function agendar() { if (!pedido) pedido = requestAnimationFrame(aplicar); }
  window.addEventListener("scroll", agendar, { passive: true });
  window.addEventListener("resize", agendar);
  aplicar();
})();
