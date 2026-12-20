/* Le Maison de Marie · carregador das folhas douradas 3D
   - Só busca o motor (js/folhas.js) depois que a página carregou e quando a composição está visível.
   - Sem WebGL, com economia de dados ou aparelho limitado: mostra a alternativa estática (renders das mesmas folhas).
   - Movimento reduzido: as folhas aparecem em 3D, paradas (um único quadro).
   - Nunca intercepta cliques (pointer-events: none no CSS). */
(function () {
  "use strict";
  var hosts = Array.prototype.slice.call(document.querySelectorAll("[data-folhas]"));
  var petalas = document.querySelector("[data-petalas]");
  if (!hosts.length && !petalas) return;

  var params = new URLSearchParams(location.search);
  var reduzido = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var movel = window.matchMedia("(max-width: 899.98px)").matches;
  var economia = navigator.connection && navigator.connection.saveData;
  var limitado = (navigator.deviceMemory && navigator.deviceMemory <= 2) || (navigator.hardwareConcurrency && navigator.hardwareConcurrency <= 2);

  function temWebGL() {
    try { var c = document.createElement("canvas"); return !!(c.getContext("webgl2") || c.getContext("webgl")); }
    catch (e) { return false; }
  }

  /* Alternativa estática: recortes renderizados das mesmas composições (gerados por ferramentas/folhas_estaticas.py) */
  var ESTATICAS = window.LMM_FOLHAS_ESTATICAS || {};
  function estatica(host, motivo) {
    var chave = host.getAttribute("data-folhas") + (movel ? "-movel" : "-desktop");
    var lista = ESTATICAS[chave] || [];
    var ref = host;
    var midia = movel && host.parentElement.querySelector(".abertura__midia");
    lista.forEach(function (it) {
      var img = new Image();
      img.src = it.src; img.alt = ""; img.decoding = "async"; img.loading = "lazy";
      img.className = "folhas__estatica";
      img.style.left = (it.x * 100) + "%"; img.style.top = (it.y * 100) + "%"; img.style.width = (it.w * 100) + "%";
      host.appendChild(img);
    });
    host.classList.add("folhas--pronto", "folhas--estatica");
    host.setAttribute("data-folhas-estado", "estatica-" + motivo);
  }

  /* Pétalas douradas: só com WebGL e aparelho capaz; sem isso o efeito fica desativado (nada é exibido) */
  function iniciarPetalas() {
    if (!petalas || params.get("petalas") === "0") return;
    var botao = document.querySelector(".petalas__pausa");
    var guardado = null; try { guardado = localStorage.getItem("lmm-petalas-pausadas"); } catch (e) {}
    var io = new IntersectionObserver(function (e) {
      if (!e[0].isIntersecting) return; io.disconnect();
      quandoOcioso(function () {
        motor().then(function () {
          try {
            var api = window.LMMPetalas.iniciar(petalas, { reduzido: reduzido, captura: params.has("captura"),
              controlado: params.get("folhas") === "controlado" || params.get("petalas") === "controlado" || params.get("petalas") === "amostra",
              amostra: params.get("petalas") === "amostra", pausado: guardado === "1" });
            petalas.__petalas = api;
            if (botao && !reduzido) {
              var marcar = function () {
                botao.setAttribute("aria-pressed", api.pausado ? "true" : "false");
                botao.setAttribute("aria-label", api.pausado ? "Retomar as pétalas douradas" : "Pausar as pétalas douradas");
              };
              botao.hidden = false; marcar();
              botao.addEventListener("click", function () {
                api.pausar(!api.pausado); marcar();
                try { api.pausado ? localStorage.setItem("lmm-petalas-pausadas", "1") : localStorage.removeItem("lmm-petalas-pausadas"); } catch (e) {}
              });
            }
          } catch (err) { petalas.setAttribute("data-petalas-estado", "erro"); }
        }, function () { petalas.setAttribute("data-petalas-estado", "erro-de-carga"); });
      });
    }, { rootMargin: "200px" });
    io.observe(petalas);
  }
  function semPetalas(motivo) { if (petalas) petalas.setAttribute("data-petalas-estado", "desativado-" + motivo); }

  var forcarEstatica = params.get("folhas") === "estatica";
  var forcarGL = params.get("gl") === "forcar" || params.get("folhas") === "3d" || params.get("folhas") === "controlado" || params.get("petalas") === "3d";
  if (forcarEstatica || !temWebGL()) { hosts.forEach(function (h) { estatica(h, forcarEstatica ? "forcada" : "sem-webgl"); }); semPetalas(forcarEstatica ? "forcado" : "sem-webgl"); return; }
  if ((economia || limitado) && !forcarGL) { hosts.forEach(function (h) { estatica(h, "aparelho-limitado"); }); semPetalas("aparelho-limitado"); return; }

  var carregando = null;
  function motor() {
    if (carregando) return carregando;
    if (window.LMMFolhas) return (carregando = Promise.resolve());   // versão em arquivo único: motor já embutido
    carregando = new Promise(function (ok, erro) {
      var s = document.createElement("script");
      s.src = "js/folhas.js"; s.async = true; s.onload = ok; s.onerror = erro;
      document.head.appendChild(s);
    });
    return carregando;
  }
  function iniciar(host) {
    motor().then(function () {
      try {
        host.__folhas = window.LMMFolhas.iniciar(host, {
          reduzido: reduzido, captura: params.has("captura"), controlado: params.get("folhas") === "controlado"
        });
      } catch (e) { estatica(host, "erro"); }
    }, function () { estatica(host, "erro-de-carga"); });
  }
  function quandoOcioso(fn) {
    if ("requestIdleCallback" in window) requestIdleCallback(fn, { timeout: 1200 }); else setTimeout(fn, 300);
  }
  function preparar() {
    hosts.forEach(function (host) {
      var io = new IntersectionObserver(function (e) {
        if (!e[0].isIntersecting) return;
        io.disconnect(); quandoOcioso(function () { iniciar(host); });
      }, { rootMargin: "200px" });
      io.observe(host);
    });
  }
  function prepararTudo() { preparar(); iniciarPetalas(); }
  if (document.readyState === "complete") prepararTudo(); else window.addEventListener("load", prepararTudo);
})();
