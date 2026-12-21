/* Le Maison de Marie · A Clínica: ampliação das fotografias dos ambientes.
   <dialog> nativo com abertura suave; fecha pelo botão, pela tecla Esc ou clicando fora da foto. */
(function () {
  "use strict";
  var botoes = document.querySelectorAll("[data-ampliar]");
  if (!botoes.length || typeof HTMLDialogElement !== "function") return;
  var raiz = document.documentElement;
  var d = document.createElement("dialog");
  d.className = "lightbox"; d.setAttribute("aria-label", "Foto ampliada");
  d.innerHTML = '<button class="lightbox__fechar" type="button">Fechar <span aria-hidden="true">✕</span></button>' +
    '<div class="lightbox__palco"><figure class="lightbox__figura"><img class="lightbox__img" alt=""><figcaption class="lightbox__legenda"></figcaption></figure></div>';
  document.body.appendChild(d);
  var img = d.querySelector(".lightbox__img"), legenda = d.querySelector(".lightbox__legenda"), origem = null, fechando = false;
  var reduzido = window.matchMedia("(prefers-reduced-motion: reduce)");

  function abrir(b) {
    origem = b;
    var miniatura = b.querySelector("img");
    img.src = b.getAttribute("data-ampliar"); img.alt = miniatura ? miniatura.alt : "";
    legenda.textContent = b.getAttribute("data-legenda") || "";
    d.showModal(); raiz.classList.add("lightbox-aberta");
    requestAnimationFrame(function () { requestAnimationFrame(function () { d.classList.add("aberto"); }); });
  }
  function fechar() {
    if (fechando || !d.open) return; fechando = true;
    d.classList.remove("aberto");
    setTimeout(function () {
      d.close(); raiz.classList.remove("lightbox-aberta"); fechando = false;
      if (origem) origem.focus();
    }, reduzido.matches ? 0 : 420);
  }
  [].forEach.call(botoes, function (b) { b.addEventListener("click", function () { abrir(b); }); });
  d.querySelector(".lightbox__fechar").addEventListener("click", fechar);
  d.addEventListener("cancel", function (e) { e.preventDefault(); fechar(); });
  d.addEventListener("click", function (e) { if (e.target === d || e.target.classList.contains("lightbox__palco")) fechar(); });
})();
