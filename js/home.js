/* Le Maison de Marie · Home: lista "O que você procura?" (seleção múltipla). Depende de nav.js. */
(function () {
  "use strict";
  var LMM = window.LMM;
  var opcoes = Array.prototype.slice.call(document.querySelectorAll(".opcao"));
  if (!opcoes.length || !LMM) return;

  var caixaMsg = document.querySelector(".js-mensagem");
  var linkLista = document.querySelector(".js-wa-lista");
  var textoLink = document.querySelector(".js-wa-lista-texto");
  var botaoLimpar = document.querySelector(".js-limpar");
  var contagem = document.querySelector(".js-contagem");

  // Chaves usadas na navegação (submenu Tratamentos e página A Clínica)
  var CHAVES = { facial: "Estética facial", corporal: "Estética corporal", spa: "SPA" };

  function juntar(lista) {
    if (lista.length <= 1) return lista.join("");
    return lista.slice(0, -1).join(", ") + " e " + lista[lista.length - 1];
  }

  function atualizar() {
    var escolhidas = opcoes
      .filter(function (b) { return b.getAttribute("aria-pressed") === "true"; })
      .map(function (b) { return b.getAttribute("data-nome"); });
    var texto;
    if (escolhidas.length) {
      texto = "Olá! Vim pelo site da Le Maison de Marie e gostaria de saber mais sobre " + juntar(escolhidas) + ".";
      textoLink.textContent = "Abrir no WhatsApp";
      contagem.textContent = escolhidas.length === 1 ? "1 opção selecionada" : escolhidas.length + " opções selecionadas";
      botaoLimpar.hidden = false;
    } else {
      texto = LMM.MENSAGENS.orientacao;
      textoLink.textContent = "Pedir orientação";
      contagem.textContent = "";
      botaoLimpar.hidden = true;
    }
    caixaMsg.textContent = texto;
    linkLista.href = LMM.linkWhatsApp(texto);
  }

  function preselecionar(chave) {
    var nome = CHAVES[chave];
    if (!nome) return false;
    opcoes.forEach(function (b) { if (b.getAttribute("data-nome") === nome) b.setAttribute("aria-pressed", "true"); });
    atualizar();
    return true;
  }

  opcoes.forEach(function (b) {
    b.addEventListener("click", function () {
      b.setAttribute("aria-pressed", b.getAttribute("aria-pressed") === "true" ? "false" : "true");
      atualizar();
    });
  });
  botaoLimpar.addEventListener("click", function () {
    opcoes.forEach(function (b) { b.setAttribute("aria-pressed", "false"); });
    atualizar();
    opcoes[0].focus();
  });

  // Chegada por link com ?tratamento=facial|corporal|spa (submenu ou página A Clínica)
  var param = new URLSearchParams(location.search).get("tratamento");
  atualizar();
  if (param) preselecionar(param);

  // Na própria Home, os links do submenu marcam a opção sem recarregar a página.
  document.addEventListener("click", function (e) {
    var a = e.target.closest('a[href*="tratamento="]');
    if (!a) return;
    var url = new URL(a.href, location.href);
    var norm = function (c) { return c.replace(/\/index\.html$/, "/"); };
    if (norm(url.pathname) !== norm(location.pathname)) return;
    e.preventDefault();
    preselecionar(url.searchParams.get("tratamento"));
    history.replaceState(null, "", url.search + url.hash);
    document.getElementById("tratamentos").scrollIntoView({ behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
  });
})();
