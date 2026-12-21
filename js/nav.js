/* Le Maison de Marie · comportamento global (todas as páginas, sem dependências)
   Links do WhatsApp, cabeçalho, menu recolhível, submenu Tratamentos e revelação na rolagem. */
(function () {
  "use strict";

  var NUMERO = "5519989676932";
  var MENSAGENS = {
    horarios: "Olá! Vim pelo site da Le Maison de Marie e gostaria de consultar os horários disponíveis.",
    visita: "Olá! Vim pelo site da Le Maison de Marie e gostaria de agendar uma visita.",
    localizacao: "Olá! Vim pelo site da Le Maison de Marie e gostaria de receber a localização da clínica.",
    orientacao: "Olá! Vim pelo site da Le Maison de Marie e gostaria de uma orientação para escolher o tratamento ideal para mim."
  };
  function linkWhatsApp(texto) { return "https://wa.me/" + NUMERO + "?text=" + encodeURIComponent(texto); }
  window.LMM = { NUMERO: NUMERO, MENSAGENS: MENSAGENS, linkWhatsApp: linkWhatsApp };

  // Links fixos regenerados com encodeURIComponent (o href estático já funciona sem JS).
  document.querySelectorAll(".js-wa").forEach(function (a) {
    var msg = MENSAGENS[a.getAttribute("data-msg")];
    if (msg) a.href = linkWhatsApp(msg);
  });

  // ---------- Cabeçalho ----------
  var topo = document.querySelector(".topo");
  function marcarRolagem() { topo.classList.toggle("rolou", window.scrollY > 8); }
  marcarRolagem();
  window.addEventListener("scroll", marcarRolagem, { passive: true });

  // ---------- Submenu Tratamentos (disclosure) ----------
  var subBotao = document.querySelector(".nav__sub-botao");
  var sub = subBotao && document.getElementById(subBotao.getAttribute("aria-controls"));
  function abrirSub() { sub.classList.add("aberta"); subBotao.setAttribute("aria-expanded", "true"); }
  function fecharSub(devolver) {
    if (!sub || !sub.classList.contains("aberta")) return false;
    sub.classList.remove("aberta"); subBotao.setAttribute("aria-expanded", "false");
    if (devolver) subBotao.focus();
    return true;
  }
  if (subBotao) {
    subBotao.addEventListener("click", function () {
      sub.classList.contains("aberta") ? fecharSub(false) : abrirSub();
    });
    subBotao.addEventListener("keydown", function (e) {
      if (e.key === "ArrowDown") { e.preventDefault(); abrirSub(); var l = sub.querySelector("a"); if (l) l.focus(); }
    });
    sub.addEventListener("keydown", function (e) {
      var links = Array.prototype.slice.call(sub.querySelectorAll("a"));
      var i = links.indexOf(document.activeElement);
      if (e.key === "ArrowDown") { e.preventDefault(); links[(i + 1) % links.length].focus(); }
      if (e.key === "ArrowUp") { e.preventDefault(); if (i <= 0) subBotao.focus(); else links[i - 1].focus(); }
    });
    // Ao sair do grupo com Tab, o submenu fecha.
    subBotao.parentElement.addEventListener("focusout", function (e) {
      if (e.relatedTarget && !subBotao.parentElement.contains(e.relatedTarget)) fecharSub(false);
    });
  }

  // ---------- Menu recolhível ----------
  var botaoMenu = document.querySelector(".menu-botao");
  var nav = document.getElementById("navegacao");
  var textoMenu = botaoMenu.querySelector(".menu-botao__texto");
  var estreito = window.matchMedia("(max-width: 1099.98px)");

  function abrirMenu() {
    nav.classList.add("aberta");
    botaoMenu.setAttribute("aria-expanded", "true");
    textoMenu.textContent = "Fechar";
    var primeiro = nav.querySelector("a, button");
    if (primeiro) primeiro.focus();
  }
  function fecharMenu(devolver) {
    if (!nav.classList.contains("aberta")) return false;
    nav.classList.remove("aberta");
    botaoMenu.setAttribute("aria-expanded", "false");
    textoMenu.textContent = "Menu";
    fecharSub(false);
    if (devolver) botaoMenu.focus();
    return true;
  }
  botaoMenu.addEventListener("click", function () {
    nav.classList.contains("aberta") ? fecharMenu(true) : abrirMenu();
  });

  document.addEventListener("keydown", function (e) {
    if (e.key !== "Escape") return;
    // Escape fecha primeiro o submenu, depois o menu.
    var focoNoSub = sub && sub.contains(document.activeElement);
    if (fecharSub(focoNoSub || document.activeElement === subBotao)) return;
    fecharMenu(true);
  });
  nav.addEventListener("click", function (e) {
    if (e.target.closest("a")) { fecharSub(false); fecharMenu(false); }
  });
  document.addEventListener("click", function (e) {
    if (!e.target.closest(".nav__grupo")) fecharSub(false);
    if (nav.classList.contains("aberta") && !e.target.closest(".topo")) fecharMenu(false);
  });
  nav.addEventListener("focusout", function (e) {
    if (estreito.matches && nav.classList.contains("aberta") && e.relatedTarget &&
        !nav.contains(e.relatedTarget) && e.relatedTarget !== botaoMenu) fecharMenu(false);
  });
  estreito.addEventListener("change", function () { fecharMenu(false); fecharSub(false); });

  // ---------- Letreiro: continuidade entre páginas e pausa acessível ----------
  var faixa = document.querySelector(".faixa");
  if (faixa) {
    var guardar = function (k, v) { try { v === null ? localStorage.removeItem(k) : localStorage.setItem(k, v); } catch (e) {} };
    var ler = function (k) { try { return localStorage.getItem(k); } catch (e) { return null; } };
    var lerSessao = function (k) { try { return sessionStorage.getItem(k); } catch (e) { return null; } };
    var guardarSessao = function (k, v) { try { sessionStorage.setItem(k, v); } catch (e) {} };
    var botaoFaixa = faixa.querySelector(".faixa__pausa");
    var duracao = parseFloat(getComputedStyle(faixa).getPropertyValue("--duracao")) || 80;
    var agora = Date.now();
    var epoca = parseFloat(lerSessao("lmm-faixa-epoca"));
    if (!epoca) { epoca = agora; guardarSessao("lmm-faixa-epoca", String(epoca)); }
    var pausada = ler("lmm-faixa-pausada") === "1";
    // fase atual (s): a faixa continua de onde estava ao trocar de página, sem recomeçar
    var fase = pausada ? (parseFloat(ler("lmm-faixa-fase")) || 0) : ((agora - epoca) / 1000) % duracao;
    faixa.style.setProperty("--atraso", (-fase).toFixed(2) + "s");
    function marcarFaixa() {
      faixa.classList.toggle("pausada", pausada);
      botaoFaixa.setAttribute("aria-pressed", pausada ? "true" : "false");
      botaoFaixa.setAttribute("aria-label", pausada ? "Retomar a faixa animada" : "Pausar a faixa animada");
    }
    botaoFaixa.addEventListener("click", function () {
      var t = Date.now();
      if (!pausada) {
        var e = parseFloat(lerSessao("lmm-faixa-epoca")) || epoca;
        fase = ((t - e) / 1000) % duracao;
        guardar("lmm-faixa-fase", fase.toFixed(2)); guardar("lmm-faixa-pausada", "1");
      } else {
        // retoma do ponto pausado e reancora a época para as próximas páginas
        guardarSessao("lmm-faixa-epoca", String(t - fase * 1000));
        guardar("lmm-faixa-pausada", null);
      }
      pausada = !pausada; marcarFaixa();
    });
    marcarFaixa();
  }

  // ---------- Revelação suave na rolagem ----------
  var reduzido = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var revelar = document.querySelectorAll(".revelar");
  if (!reduzido && revelar.length && "IntersectionObserver" in window) {
    document.documentElement.classList.add("anima");
    var io = new IntersectionObserver(function (entradas) {
      entradas.forEach(function (en) {
        if (en.isIntersecting) { en.target.classList.add("visivel"); io.unobserve(en.target); }
      });
    }, { rootMargin: "0px 0px -8% 0px", threshold: 0.08 });
    revelar.forEach(function (el) {
      // O que já está na tela ao carregar aparece de imediato, sem esconder conteúdo.
      var r = el.getBoundingClientRect();
      if (r.top < window.innerHeight && r.bottom > 0) el.classList.add("visivel");
      io.observe(el);
    });
  }
})();

/* Le Maison de Marie · transição entre páginas e estado do menu ao voltar/avançar.
   Navegadores com View Transitions entre documentos usam só o CSS (@view-transition); nos demais,
   o conteúdo sai com fade antes de trocar de página. Respeita prefers-reduced-motion. */
(function () {
  "use strict";
  var raiz = document.documentElement;
  var reduzido = window.matchMedia("(prefers-reduced-motion: reduce)");
  var nativo = "CSSViewTransitionRule" in window;
  var linha = document.createElement("span");
  linha.className = "lmm-linha"; linha.setAttribute("aria-hidden", "true");
  document.body.appendChild(linha);

  function interna(a, e) {
    if (!a || e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return null;
    if (a.target && a.target !== "_self" || a.hasAttribute("download")) return null;
    var url = new URL(a.href, location.href);
    if (url.origin !== location.origin) return null;
    var norm = function (c) { return c.replace(/\/index\.html$/, "/"); };
    if (norm(url.pathname) === norm(location.pathname) && url.search === location.search) return null;  // mesma página: âncora
    return url;
  }

  // Fecha o menu do celular antes da troca (o cabeçalho segue fechado e estável na próxima página)
  window.addEventListener("click", function (e) {
    var a = e.target.closest && e.target.closest("a[href]");
    var url = interna(a, e);
    if (!url) return;
    var nav = document.getElementById("navegacao"), botao = document.querySelector(".menu-botao");
    if (nav && nav.classList.contains("aberta") && botao) botao.click();
    if (nativo || reduzido.matches) return;            // View Transitions nativas (ou sem movimento)
    e.preventDefault();
    ir(url.href);
  });

  // Troca de página única (cliques sem View Transitions e navegação pela rolagem)
  var indo = false;
  function ir(href) {
    if (indo) return; indo = true;
    if (nativo || reduzido.matches) { location.href = href; return; }
    try { sessionStorage.setItem("lmm-transicao", "1"); } catch (x) {}
    raiz.classList.add("lmm-saindo");
    setTimeout(function () { location.href = href; }, 340);
  }
  window.LMMTransicao = { ir: ir };

  // Sentido da passagem (avança/volta na sequência) para a página que chega
  window.addEventListener("pageswap", function (e) {
    if (!e.viewTransition || !e.activation || !window.LMMSequencia) return;
    var de = window.LMMSequencia.indice(location.href), para = window.LMMSequencia.indice(e.activation.entry.url);
    var tipo = de > -1 && para > -1 && para < de ? "volta" : "avanca";
    try { sessionStorage.setItem("lmm-direcao", tipo); } catch (x) {}
    e.viewTransition.types.add(tipo);
  });

  // Voltar/avançar (cache do navegador): restaura a página sem resíduos da transição ou do menu
  window.addEventListener("pageshow", function (e) {
    raiz.classList.remove("lmm-saindo");
    indo = false;
    if (!e.persisted) return;
    var nav = document.getElementById("navegacao"), botao = document.querySelector(".menu-botao");
    if (nav && nav.classList.contains("aberta") && botao) botao.click();
    if (botao) botao.blur();
  });
  setTimeout(function () { raiz.classList.remove("lmm-entrando"); }, 700);
})();

