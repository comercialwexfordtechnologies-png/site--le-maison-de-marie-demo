/* Le Maison de Marie · lâmina de vidro óptico na transição da abertura
   WebGL puro (sem bibliotecas). Geometria real (fita com perfil de lente) e luz calculada no shader.
   - Entrada: um deslocamento de luz de ~3,4 s; depois a cena para (sem movimento contínuo).
   - Computador: pequena mudança de perspectiva com o ponteiro, renderizada só enquanto se move.
   - Movimento reduzido, aparelho lento, celular ou sem WebGL: fica a curva estática em CSS. */
(function () {
  "use strict";

  var abertura = document.querySelector(".abertura");
  var canvas = document.querySelector(".lamina-gl");
  var midia = document.querySelector(".abertura__midia");
  var foto = document.querySelector(".abertura__foto");
  if (!abertura || !canvas || !midia) return;

  var params = new URLSearchParams(location.search);
  var forcar = params.get("gl") === "forcar";
  var captura = params.has("captura");
  var registrar = function (estado) { abertura.setAttribute("data-lamina", estado); };

  var reduzido = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var largo = window.matchMedia("(min-width: 900px)").matches;
  var nucleos = navigator.hardwareConcurrency || 4;
  var memoria = navigator.deviceMemory || 4;
  var economia = navigator.connection && navigator.connection.saveData;
  var lento = nucleos <= 2 || memoria <= 2 || economia;

  if (!largo) return registrar("css-celular");
  if (reduzido) return registrar("css-movimento-reduzido");
  if (lento && !forcar) return registrar("css-aparelho-lento");

  var gl = canvas.getContext("webgl", { alpha: true, premultipliedAlpha: true, antialias: true, depth: false });
  if (!gl) return registrar("css-sem-webgl");

  // Mesma geometria do CSS (variáveis em :root)
  var css = getComputedStyle(document.documentElement);
  var RX = parseFloat(css.getPropertyValue("--rx")) || 1.11;
  var RY = parseFloat(css.getPropertyValue("--ry")) || 1.445;
  var PB = parseFloat(css.getPropertyValue("--pb")) || 0.905;

  var VS = [
    "precision highp float; attribute vec3 aPos; attribute vec3 aNor; attribute float aS; attribute float aV;",
    "uniform vec2 uTam; uniform vec2 uRot; uniform float uFocal;",
    "varying vec3 vNor; varying float vS; varying float vV;",
    "mat3 rotY(float a){ float c=cos(a), s=sin(a); return mat3(c,0.,-s, 0.,1.,0., s,0.,c); }",
    "mat3 rotX(float a){ float c=cos(a), s=sin(a); return mat3(1.,0.,0., 0.,c,s, 0.,-s,c); }",
    "void main(){",
    "  vec3 cen = vec3(uTam*0.5, 0.);",
    "  mat3 R = rotX(uRot.x) * rotY(uRot.y);",
    "  vec3 p = R * (aPos - cen);",
    "  float k = uFocal / (uFocal - p.z);",
    "  vec2 q = cen.xy + p.xy * k;",
    "  gl_Position = vec4(q.x / uTam.x * 2. - 1., 1. - q.y / uTam.y * 2., 0., 1.);",
    "  vNor = R * aNor; vS = aS; vV = aV;",
    "}"
  ].join("\n");

  var FS = [
    "precision highp float;",
    "varying vec3 vNor; varying float vS; varying float vV;",
    "uniform float uVarre; uniform float uLuz; uniform vec2 uRot;",
    "void main(){",
    "  vec3 N = normalize(vNor);",
    "  vec3 V = vec3(0., 0., 1.);",
    "  float ndv = clamp(dot(N, V), 0., 1.);",
    "  float fres = pow(1. - ndv, 3.);",
    // luz principal vinda do alto à direita (a janela quente da foto), levemente guiada pelo ponteiro
    "  vec3 L = normalize(vec3(0.55 + uRot.y * 3., 0.55 + uRot.x * 3., 0.62));",
    "  vec3 H = normalize(L + V);",
    "  float esp = pow(max(dot(N, H), 0.), 90.);",
    // faixa de luz que percorre a lâmina na entrada
    "  float g = exp(-pow((vS - uVarre) / 0.075, 2.));",
    "  float borda = smoothstep(0.55, 1.0, abs(vV));",
    "  vec3 marfim = vec3(1.0, 0.975, 0.92);",
    "  vec3 champ = vec3(0.79, 0.67, 0.44);",
    "  vec3 cor = champ * 0.06 + marfim * (fres * 0.42 + esp * 0.55 * uLuz + g * (0.55 * esp + 0.22 * fres + 0.06));",
    "  float a = 0.035 + fres * 0.40 + esp * 0.5 * uLuz + g * (0.5 * esp + 0.20 * fres + 0.05);",
    // aresta voltada ao fundo com leve brilho champagne para dar definição ao perfil
    "  float lado = smoothstep(-0.7, -1.0, vV);",
    "  cor = mix(cor, champ * 0.22, lado * 0.5); a = max(a, lado * 0.22);",
    "  a = clamp(a, 0., 0.85);",
    "  gl_FragColor = vec4(min(cor, vec3(a)), a);",
    "}"
  ].join("\n");

  function compilar(tipo, src) {
    var s = gl.createShader(tipo); gl.shaderSource(s, src); gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) { throw new Error(gl.getShaderInfoLog(s)); }
    return s;
  }
  var prog;
  try {
    prog = gl.createProgram();
    gl.attachShader(prog, compilar(gl.VERTEX_SHADER, VS));
    gl.attachShader(prog, compilar(gl.FRAGMENT_SHADER, FS));
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(prog));
  } catch (e) { console.error("lamina", e.message); return registrar("css-erro-shader"); }
  gl.useProgram(prog);

  var loc = {
    aPos: gl.getAttribLocation(prog, "aPos"), aNor: gl.getAttribLocation(prog, "aNor"),
    aS: gl.getAttribLocation(prog, "aS"), aV: gl.getAttribLocation(prog, "aV"),
    uTam: gl.getUniformLocation(prog, "uTam"), uRot: gl.getUniformLocation(prog, "uRot"),
    uFocal: gl.getUniformLocation(prog, "uFocal"), uVarre: gl.getUniformLocation(prog, "uVarre"),
    uLuz: gl.getUniformLocation(prog, "uLuz")
  };
  var vbo = gl.createBuffer(), ibo = gl.createBuffer(), nIdx = 0;
  var W = 0, H = 0, CW = 0, CH = 0;

  // Malha: fita ao longo da curva da transição, com seção de lente (espessura w, bojo d).
  function construir() {
    var r = midia.getBoundingClientRect();
    W = r.width; H = r.height;
    var cr = canvas.getBoundingClientRect();
    CW = cr.width; CH = cr.height;
    var dprMax = captura ? 4 : 2;
    var dpr = Math.min(window.devicePixelRatio || 1, dprMax);
    canvas.width = Math.round(CW * dpr); canvas.height = Math.round(CH * dpr);
    gl.viewport(0, 0, canvas.width, canvas.height);

    var w = Math.max(3.5, W * 0.0055);     // meia-espessura da lâmina, vista de perfil
    var d = w * 1.8;                        // bojo da lente em profundidade
    var N = 220, M = 28;
    var ax = RX * PB * W, ay = RY * PB * H;

    function curva(y) {
      var t = (H - y) / ay; t = Math.min(t, 0.9999);
      return W - ax * Math.sqrt(1 - t * t);
    }
    var dados = new Float32Array((N + 1) * (M + 1) * 8);
    var pos = [];
    for (var i = 0; i <= N; i++) {
      var s = i / N;
      var y = -0.03 * H + s * 1.06 * H;
      var x = curva(y);
      var x2 = curva(y + 1), tx = x2 - x, ty = 1, tl = Math.hypot(tx, ty);
      tx /= tl; ty /= tl;
      var nx = ty, ny = -tx;                // normal no plano, apontando para a foto
      if (nx < 0) { nx = -nx; ny = -ny; }
      // afinamento suave perto das extremidades visíveis
      var afina = Math.min(1, Math.min(s, 1 - s) / 0.12 + 0.25);
      for (var j = 0; j <= M; j++) {
        var v = -1 + 2 * j / M;
        var px = x + nx * v * w * afina, py = y + ny * v * w * afina;
        var pz = d * afina * (1 - v * v);
        pos.push([px, py, pz, s, v, nx, ny]);
      }
    }
    var k = 0;
    for (i = 0; i <= N; i++) {
      for (var jj = 0; jj <= M; jj++) {
        var p = pos[i * (M + 1) + jj];
        var a = pos[Math.min(i + 1, N) * (M + 1) + jj], b = pos[Math.max(i - 1, 0) * (M + 1) + jj];
        var c = pos[i * (M + 1) + Math.min(jj + 1, M)], e = pos[i * (M + 1) + Math.max(jj - 1, 0)];
        var ux = a[0] - b[0], uy = a[1] - b[1], uz = a[2] - b[2];
        var vx = c[0] - e[0], vy = c[1] - e[1], vz = c[2] - e[2];
        // normal = v × u, orientada para o observador (+z); y da tela cresce para baixo
        var cx = vy * uz - vz * uy, cy = vz * ux - vx * uz, cz = vx * uy - vy * ux;
        if (cz < 0) { cx = -cx; cy = -cy; cz = -cz; }
        var cl = Math.hypot(cx, cy, cz) || 1;
        dados.set([p[0], p[1], p[2], cx / cl, -cy / cl, cz / cl, p[3], p[4]], k); k += 8;
      }
    }
    var idx = new Uint16Array(N * M * 6); var q = 0;
    for (i = 0; i < N; i++) for (jj = 0; jj < M; jj++) {
      var o = i * (M + 1) + jj;
      idx.set([o, o + M + 1, o + 1, o + 1, o + M + 1, o + M + 2], q); q += 6;
    }
    nIdx = idx.length;
    gl.bindBuffer(gl.ARRAY_BUFFER, vbo); gl.bufferData(gl.ARRAY_BUFFER, dados, gl.STATIC_DRAW);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ibo); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, idx, gl.STATIC_DRAW);
    var st = 32;
    gl.enableVertexAttribArray(loc.aPos); gl.vertexAttribPointer(loc.aPos, 3, gl.FLOAT, false, st, 0);
    gl.enableVertexAttribArray(loc.aNor); gl.vertexAttribPointer(loc.aNor, 3, gl.FLOAT, false, st, 12);
    gl.enableVertexAttribArray(loc.aS); gl.vertexAttribPointer(loc.aS, 1, gl.FLOAT, false, st, 24);
    gl.enableVertexAttribArray(loc.aV); gl.vertexAttribPointer(loc.aV, 1, gl.FLOAT, false, st, 28);
  }

  // Estado
  var rot = { x: 0, y: 0 }, alvo = { x: 0, y: 0 };
  var inicio = 0, DURACAO = 3400, varre = -0.3, luz = 0.35;
  var quadro = 0;

  function desenhar() {
    gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    gl.uniform2f(loc.uTam, CW, CH);
    gl.uniform2f(loc.uRot, rot.x, rot.y);
    gl.uniform1f(loc.uFocal, 1600);
    gl.uniform1f(loc.uVarre, varre);
    gl.uniform1f(loc.uLuz, luz);
    gl.drawElements(gl.TRIANGLES, nIdx, gl.UNSIGNED_SHORT, 0);
  }

  function suave(t) { return t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; }

  function passo(agora) {
    quadro = 0;
    var animando = false;
    if (inicio) {
      var t = Math.min(1, (agora - inicio) / DURACAO);
      varre = -0.25 + 1.5 * (1 - suave(t));     // a luz desce do alto para a base
      luz = 0.35 + 0.65 * Math.sin(Math.PI * t) * 0.6;
      if (t < 1) animando = true; else { inicio = 0; varre = -0.4; luz = 0.35; registrar("webgl-repouso"); }
    }
    rot.x += (alvo.x - rot.x) * 0.12; rot.y += (alvo.y - rot.y) * 0.12;
    if (Math.abs(alvo.x - rot.x) > 1e-4 || Math.abs(alvo.y - rot.y) > 1e-4) animando = true;
    desenhar();
    if (animando) quadro = requestAnimationFrame(passo);
  }
  function pedirQuadro() { if (!quadro) quadro = requestAnimationFrame(passo); }

  function iniciar() {
    construir();
    abertura.classList.add("gl-ativo");
    registrar("webgl-entrada");
    inicio = performance.now();
    pedirQuadro();
  }

  // Ponteiro: perspectiva leve, apenas com mouse/trackpad.
  if (window.matchMedia("(pointer: fine)").matches) {
    abertura.addEventListener("pointermove", function (e) {
      var r = abertura.getBoundingClientRect();
      var nx = (e.clientX - r.left) / r.width - 0.5, ny = (e.clientY - r.top) / r.height - 0.5;
      alvo.y = nx * 0.09; alvo.x = -ny * 0.06;
      pedirQuadro();
    });
    abertura.addEventListener("pointerleave", function () { alvo.x = 0; alvo.y = 0; pedirQuadro(); });
  }

  var espera;
  if ("ResizeObserver" in window) {
    new ResizeObserver(function () {
      if (!abertura.classList.contains("gl-ativo")) return;
      clearTimeout(espera);
      espera = setTimeout(function () {
        if (!window.matchMedia("(min-width: 900px)").matches) return;
        construir(); pedirQuadro();
      }, 120);
    }).observe(midia);
  }

  canvas.addEventListener("webglcontextlost", function (e) {
    e.preventDefault(); abertura.classList.remove("gl-ativo"); registrar("css-contexto-perdido");
  });

  // A foto tem prioridade: a lâmina começa depois que ela estiver pronta.
  function quandoPronta(fn) {
    if (foto.complete && foto.naturalWidth) return fn();
    var feito = false, uma = function () { if (!feito) { feito = true; fn(); } };
    foto.addEventListener("load", uma, { once: true });
    setTimeout(uma, 1500);
  }
  quandoPronta(function () { requestAnimationFrame(iniciar); });
})();
