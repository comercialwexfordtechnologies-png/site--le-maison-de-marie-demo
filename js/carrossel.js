/* Le Maison de Marie · A Clínica: carrossel "Viva a experiência." (HTML/CSS/JS nativos, sem WebGL).
   Só o vídeo selecionado toca, sem som no início; os outros ficam pausados. Funciona com qualquer
   quantidade de vídeos (basta repetir .carrossel__item no HTML). Pausa fora da tela e com a aba oculta;
   com movimento reduzido nada toca sozinho. */
(function () {
  "use strict";
  var raiz = document.querySelector("[data-carrossel]");
  if (!raiz) return;
  var itens = [].slice.call(raiz.querySelectorAll(".carrossel__item"));
  var videos = itens.map(function (it) { return it.querySelector("video"); });
  var n = itens.length;
  if (!n) return;
  var reduzido = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var ativo = 0, visivel = false, pausadoPeloUsuario = reduzido, mudo = true;
  var bTocar = raiz.querySelector("[data-tocar]"), bSom = raiz.querySelector("[data-som]");
  var eAtual = raiz.querySelector("[data-atual]"), eTotal = raiz.querySelector("[data-total]"), aviso = raiz.querySelector("[data-aviso]");
  function dois(x) { return (x < 10 ? "0" : "") + x; }
  if (n < 2) raiz.classList.add("carrossel--um");
  eTotal.textContent = dois(n);

  function posicionar() {
    itens.forEach(function (it, i) {
      var d = (i - ativo + n) % n;                  // 0 = ativo; os seguintes ficam em cascata à direita
      var x = d === 0 ? 0 : (d === 1 ? 62 : 74);     // % da largura do vídeo
      it.style.setProperty("--x", "calc(var(--vw) * " + (x / 100) + ")");
      it.style.setProperty("--s", d === 0 ? 1 : (d === 1 ? .8 : .66));
      it.style.setProperty("--o", d <= 1 ? 1 : (d === 2 ? .5 : 0));
      it.style.setProperty("--z", n - d);
      it.classList.toggle("carrossel__item--ativo", d === 0);
      it.setAttribute("aria-hidden", d === 0 ? "false" : "true");
      if (d !== 0 && !videos[i].paused) videos[i].pause();
    });
    eAtual.textContent = dois(ativo + 1);
    if (barra) {
      var va = videos[ativo];
      barra.style.setProperty("--progresso", va.duration ? (va.currentTime / va.duration).toFixed(4) : 0);
    }
  }

  function estado() {
    var tocando = !videos[ativo].paused;
    bTocar.setAttribute("aria-pressed", tocando ? "true" : "false");
    bTocar.setAttribute("aria-label", tocando ? "Pausar vídeo" : "Reproduzir vídeo");
    bSom.setAttribute("aria-pressed", mudo ? "false" : "true");
    bSom.setAttribute("aria-label", mudo ? "Ativar o som" : "Desativar o som");
    raiz.setAttribute("data-estado", tocando ? "tocando" : "pausado");
  }

  function atualizar() {
    var v = videos[ativo];
    v.muted = mudo;
    if (visivel && !pausadoPeloUsuario && !document.hidden) {
      if (v.preload !== "auto") v.preload = "auto";
      var p = v.play();
      if (p && p.catch) p.catch(function () { estado(); });
    } else if (!v.paused) v.pause();
    estado();
  }

  var ultimaTroca = 0;
  function ir(i, automatico) {
    if (n < 2) return;
    var agora = Date.now();
    if (automatico && agora - ultimaTroca < 900) return;     // nunca duas trocas automáticas seguidas
    ultimaTroca = agora;
    videos[ativo].pause();
    ativo = (i + n) % n;
    if (automatico) { try { videos[ativo].currentTime = 0; } catch (x) {} }   // o próximo começa do início
    posicionar(); atualizar();
    aviso.textContent = "Vídeo " + (ativo + 1) + " de " + n;
  }

  raiz.querySelector("[data-anterior]").addEventListener("click", function () { ir(ativo - 1); });
  raiz.querySelector("[data-proximo]").addEventListener("click", function () { ir(ativo + 1); });
  bTocar.addEventListener("click", function () {
    pausadoPeloUsuario = !videos[ativo].paused;
    if (!pausadoPeloUsuario) visivel = true;
    atualizar();
  });
  bSom.addEventListener("click", function () {
    mudo = !mudo;
    if (!mudo) { pausadoPeloUsuario = false; visivel = true; }
    atualizar();
  });
  itens.forEach(function (it, i) {
    it.addEventListener("click", function () { if (i !== ativo && !arrastou) ir(i); });
  });
  var barra = raiz.querySelector(".carrossel__progresso");
  videos.forEach(function (v, i) {
    v.addEventListener("play", estado); v.addEventListener("pause", estado);
    // Ao terminar, segue para o próximo (o último volta ao primeiro); só o selecionado avança
    v.addEventListener("ended", function () {
      if (i !== ativo) return;
      try { v.currentTime = 0; } catch (x) {}
      if (n < 2) { atualizar(); return; }
      ir(ativo + 1, true);
    });
    v.addEventListener("timeupdate", function () {
      if (i !== ativo || !barra || !v.duration) return;
      barra.style.setProperty("--progresso", (v.currentTime / v.duration).toFixed(4));
    });
  });

  raiz.addEventListener("keydown", function (e) {
    if (e.key === "ArrowLeft") { e.preventDefault(); ir(ativo - 1); }
    else if (e.key === "ArrowRight") { e.preventDefault(); ir(ativo + 1); }
  });

  // Deslizar com o dedo (ou arrastar com o mouse)
  var palco = raiz.querySelector(".carrossel__palco"), x0 = null, y0 = 0, arrastou = false;
  palco.addEventListener("pointerdown", function (e) { x0 = e.clientX; y0 = e.clientY; arrastou = false; });
  palco.addEventListener("pointerup", function (e) {
    if (x0 === null) return;
    var dx = e.clientX - x0, dy = e.clientY - y0; x0 = null;
    if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy)) { arrastou = true; ir(ativo + (dx < 0 ? 1 : -1)); setTimeout(function () { arrastou = false; }, 0); }
  });
  palco.addEventListener("pointercancel", function () { x0 = null; });

  document.addEventListener("visibilitychange", atualizar);
  if ("IntersectionObserver" in window) {
    new IntersectionObserver(function (es) {
      visivel = es[0].isIntersecting; atualizar();
    }, { threshold: .35 }).observe(palco);
  } else { visivel = true; }

  posicionar(); atualizar();
})();
