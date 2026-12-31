// Dá volume às fotos dos produtos (fundo branco) usando WebGL2.
// 1. separa o sapato do fundo e apaga a sombra que já vem na foto;
// 2. "insufla" a silhueta para obter um relevo;
// 3. desenha a foto sobre esse relevo, com luz e sombra que seguem o movimento.

import {
  COLUNAS_SOMBRA, GRELHA, MARGEM_SOMBRA, limitar, misturar,
} from "./produto3dAnalise";

const TAMANHO_MAX = 2048; // as fotos usam-se no tamanho original até este limite
const DURACAO_ANGULO = 1100;
const DURACAO_COR = 700;
const GRAUS = Math.PI / 180;

const acelerarTravar = (t) =>
  t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;

/* ---------- Shaders ---------- */

const CAMARA = `
uniform float uAspeto;
const float DIST = 5.0;
vec4 projetar(vec3 p) {
  float n = 1.0, f = 12.0;
  float z = p.z - DIST;
  return vec4(p.x * DIST / uAspeto, p.y * DIST, (-(f + n) * z - 2.0 * f * n) / (f - n), -z);
}`;

const VS_PRODUTO = `#version 300 es
precision highp float;
layout(location=0) in vec3 aPos;
layout(location=1) in vec2 aDecl;
uniform vec4 uCaixa;
uniform vec2 uEscala;
uniform float uFundo;
uniform mat3 uRot;
uniform vec2 uDesvio;
out vec2 vUv;
out vec3 vN0;
out vec3 vN;
out vec2 vMundo;
${CAMARA}
void main() {
  vec2 c = 0.5 * (uCaixa.xy + uCaixa.zw);
  vec3 p = vec3((aPos.x - c.x) * uEscala.x, (c.y - aPos.y) * uEscala.y, (aPos.z - 0.4) * uFundo);
  vN0 = normalize(vec3(-aDecl.x * uFundo / uEscala.x, aDecl.y * uFundo / uEscala.y, 1.0));
  vN = uRot * vN0;
  vUv = aPos.xy;
  vec3 m = uRot * p;
  vMundo = m.xy;
  gl_Position = projetar(m + vec3(uDesvio, 0.0));
}`;

const FS_PRODUTO = `#version 300 es
precision highp float;
uniform sampler2D uFoto;
uniform vec2 uNitidez; // nível de detalhe, realce
uniform vec4 uPassagem; // eixo.xy, posição da frente, lado (0 = sem passagem)
uniform float uSuave;
in vec2 vUv;
in vec3 vN0;
in vec3 vN;
in vec2 vMundo;
out vec4 cor;
const vec3 LUZ = vec3(-0.36, 0.62, 0.70);
const vec3 MEIO = vec3(-0.195, 0.336, 0.921);
void main() {
  // Nitidez: lê a foto no nível mais detalhado e realça o detalhe fino.
  vec4 t = texture(uFoto, vUv, uNitidez.x);
  vec3 suave = texture(uFoto, vUv, 1.0).rgb;
  t.rgb = clamp(t.rgb + uNitidez.y * (t.rgb - suave), 0.0, 1.0);
  vec3 n0 = normalize(vN0), n = normalize(vN);
  // Só a diferença em relação à pose original: parado, vê-se a foto fiel.
  float difusa = max(dot(n, LUZ), 0.0) - max(dot(n0, LUZ), 0.0);
  float brilho = pow(max(dot(n, MEIO), 0.0), 22.0) - pow(max(dot(n0, MEIO), 0.0), 22.0);
  vec3 c = t.rgb * (1.0 + 0.6 * difusa * t.a) + 0.09 * brilho * t.a;
  c = clamp(c, 0.004, 1.0);
  float d = (dot(vMundo, uPassagem.xy) - uPassagem.z) / uSuave;
  float nova = 1.0 - smoothstep(-1.0, 1.0, d);
  float presenca = uPassagem.w == 0.0 ? 1.0 : (uPassagem.w > 0.0 ? nova : 1.0 - nova);
  cor = vec4(pow(c, vec3(presenca)), 1.0);
}`;

const VS_SOMBRA = `#version 300 es
precision highp float;
layout(location=0) in vec2 aCanto;
uniform vec4 uRet;
out vec2 vP;
${CAMARA}
void main() {
  vP = aCanto;
  gl_Position = projetar(vec3(uRet.xy + aCanto * uRet.zw, 0.0));
}`;

const FS_SOMBRA = `#version 300 es
precision highp float;
uniform sampler2D uPerfil;
uniform float uForca;
uniform float uAltura;
in vec2 vP;
out vec4 cor;
void main() {
  float passo = 0.012 + 0.03 * uAltura;
  float s = 0.0, w = 0.0;
  for (int i = -4; i <= 4; i++) {
    float g = exp(-float(i * i) / 6.0);
    s += g * texture(uPerfil, vec2(vP.x * 0.5 + 0.5 + float(i) * passo, 0.5)).r;
    w += g;
  }
  s /= w;
  float y = vP.y;
  float fino = 0.35 + 0.65 * s; // afina nas pontas, como uma elipse
  float nucleo = exp(-y * y * mix(30.0, 17.0, uAltura) / (fino * fino));
  float halo = exp(-y * y * 5.0 / fino) * (1.0 - y * y);
  float bordo = smoothstep(1.0, 0.8, abs(vP.x));
  float a = uForca * s * bordo * (mix(0.34, 0.2, uAltura) * nucleo + 0.15 * halo);
  float ruido = fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453) - 0.5;
  cor = vec4(vec3(1.0 - a + ruido / 255.0 * step(0.002, a)), 1.0);
}`;

function criarPrograma(gl, vs, fs) {
  const prog = gl.createProgram();
  for (const [tipo, fonte] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]]) {
    const s = gl.createShader(tipo);
    gl.shaderSource(s, fonte);
    gl.compileShader(s);
    gl.attachShader(prog, s);
    gl.deleteShader(s);
  }
  gl.linkProgram(prog);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
    throw new Error(gl.getProgramInfoLog(prog) || "Erro ao preparar o WebGL");
  }
  const u = {};
  const total = gl.getProgramParameter(prog, gl.ACTIVE_UNIFORMS);
  for (let i = 0; i < total; i++) {
    const { name } = gl.getActiveUniform(prog, i);
    u[name] = gl.getUniformLocation(prog, name);
  }
  return { prog, u };
}

// Rotação Z·X·Y em ordem de colunas.
function rotacao(yaw, pitch, roll) {
  const [cy, sy, cx, sx, cz, sz] = [
    Math.cos(yaw), Math.sin(yaw), Math.cos(pitch), Math.sin(pitch), Math.cos(roll), Math.sin(roll),
  ];
  return [
    cz * cy - sz * sx * sy, sz * cy + cz * sx * sy, -cx * sy,
    -sz * cx, cz * cx, sx,
    cz * sy + sz * sx * cy, sz * sy - cz * sx * cy, cx * cy,
  ];
}

const carregarImagem = (url) =>
  new Promise((ok, falha) => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => ok(img);
    img.onerror = () => falha(new Error(`Falha ao carregar ${url}`));
    img.src = url;
  });

function lerPixeis(img) {
  const escala = Math.min(1, TAMANHO_MAX / Math.max(img.naturalWidth, img.naturalHeight));
  const larg = Math.round(img.naturalWidth * escala);
  const alt = Math.round(img.naturalHeight * escala);
  const tela = document.createElement("canvas");
  tela.width = larg;
  tela.height = alt;
  const ctx = tela.getContext("2d", { willReadFrequently: true });
  ctx.fillStyle = "#fff";
  ctx.fillRect(0, 0, larg, alt);
  ctx.drawImage(img, 0, 0, larg, alt);
  return { larg, alt, px: ctx.getImageData(0, 0, larg, alt).data };
}

function criarAnalisador() {
  const worker = new Worker(new URL("./produto3d.worker.js", import.meta.url), { type: "module" });
  const pedidos = new Map();
  let id = 0;
  worker.onmessage = ({ data }) => {
    const { ok, falha } = pedidos.get(data.id);
    pedidos.delete(data.id);
    if (data.erro) falha(new Error(data.erro));
    else ok(data.r);
  };
  worker.onerror = () => {
    for (const { falha } of pedidos.values()) falha(new Error("Falha na análise da foto"));
    pedidos.clear();
  };
  return {
    analisar: (foto) =>
      new Promise((ok, falha) => {
        pedidos.set(++id, { ok, falha });
        worker.postMessage({ id, ...foto }, [foto.px.buffer]);
      }),
    fechar: () => worker.terminate(),
  };
}

/* ---------- Motor ---------- */

export function criarMotor(canvas, { aoFicarPronto, aoFalhar }) {
  const gl = canvas.getContext("webgl2", { alpha: false, antialias: true });
  if (!gl) throw new Error("WebGL2 indisponível");

  const produto = criarPrograma(gl, VS_PRODUTO, FS_PRODUTO);
  const sombra = criarPrograma(gl, VS_SOMBRA, FS_SOMBRA);
  const analisador = criarAnalisador();
  const anisotropia = gl.getExtension("EXT_texture_filter_anisotropic");
  const n = GRELHA + 1;

  const indices = new Uint16Array(GRELHA * GRELHA * 6);
  for (let j = 0, k = 0; j < GRELHA; j++) {
    for (let i = 0; i < GRELHA; i++) {
      const p = j * n + i;
      indices.set([p, p + n, p + 1, p + 1, p + n, p + n + 1], k);
      k += 6;
    }
  }
  const bufIndices = gl.createBuffer();
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, bufIndices);
  gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, indices, gl.STATIC_DRAW);

  const vaoSombra = gl.createVertexArray();
  const bufSombra = gl.createBuffer();
  gl.bindVertexArray(vaoSombra);
  gl.bindBuffer(gl.ARRAY_BUFFER, bufSombra);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  gl.bindVertexArray(null);

  const modelos = new Map(); // url -> Promise<modelo>
  const movimentoReduzido = window.matchMedia("(prefers-reduced-motion: reduce)");
  const rato = { x: 0, y: 0 };
  const pose = { x: 0, y: 0, vx: 0, vy: 0 };
  let atual = null;
  let urlPedida = null;
  let urlsAtivas = [];
  let transicao = null;
  let emEspera = null;
  let visivel = true;
  let destruido = false;
  let quadro = 0;
  let anterior = 0;
  let tempo = 0;
  let ecra = { larg: 0, alt: 0 }; // tamanho da tela em píxeis reais do ecrã
  let reforco = true; // desenhar ao dobro e reduzir, para contornos mais limpos
  let mediaQuadro = 16;

  function criarTextura(larg, alt, interno, formato, dados, mipmaps) {
    const tex = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
    gl.texImage2D(gl.TEXTURE_2D, 0, interno, larg, alt, 0, formato, gl.UNSIGNED_BYTE, dados);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, mipmaps ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR);
    if (mipmaps) {
      gl.generateMipmap(gl.TEXTURE_2D);
      // Mantém o detalhe nas zonas inclinadas do relevo.
      if (anisotropia) {
        gl.texParameterf(
          gl.TEXTURE_2D,
          anisotropia.TEXTURE_MAX_ANISOTROPY_EXT,
          Math.min(8, gl.getParameter(anisotropia.MAX_TEXTURE_MAX_ANISOTROPY_EXT))
        );
      }
    }
    return tex;
  }

  function enviarModelo(url, a) {
    const v = new Float32Array(n * n * 5);
    for (let j = 0; j < n; j++) {
      for (let i = 0; i < n; i++) {
        const p = j * n + i;
        const dx = i > 0 && i < GRELHA ? ((a.relevo[p + 1] - a.relevo[p - 1]) * GRELHA) / 2 : 0;
        const dy = j > 0 && j < GRELHA ? ((a.relevo[p + n] - a.relevo[p - n]) * GRELHA) / 2 : 0;
        v.set([i / GRELHA, j / GRELHA, a.relevo[p], dx, dy], p * 5);
      }
    }
    const vao = gl.createVertexArray();
    const buf = gl.createBuffer();
    gl.bindVertexArray(vao);
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, v, gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 20, 0);
    gl.enableVertexAttribArray(1);
    gl.vertexAttribPointer(1, 2, gl.FLOAT, false, 20, 12);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, bufIndices);
    gl.bindVertexArray(null);
    const { x0, x1, y0, y1 } = a.caixa;
    return {
      url, vao, buf,
      foto: criarTextura(a.larg, a.alt, gl.RGBA8, gl.RGBA, a.px, true),
      perfil: criarTextura(COLUNAS_SOMBRA, 1, gl.R8, gl.RED, a.sombra, false),
      caixa: [x0 / a.larg, y0 / a.alt, x1 / a.larg, y1 / a.alt],
      larg: a.larg, alt: a.alt, w: x1 - x0, h: y1 - y0, deCima: a.deCima,
    };
  }

  function apagarModelo(m) {
    gl.deleteVertexArray(m.vao);
    gl.deleteBuffer(m.buf);
    gl.deleteTexture(m.foto);
    gl.deleteTexture(m.perfil);
  }

  function obterModelo(url) {
    if (!modelos.has(url)) {
      const promessa = carregarImagem(url)
        .then((img) => analisador.analisar(lerPixeis(img)))
        .then((analise) => {
          if (destruido) throw new Error("Visualizador fechado");
          return enviarModelo(url, analise);
        });
      promessa.catch(() => modelos.delete(url));
      modelos.set(url, promessa);
    }
    return modelos.get(url);
  }

  function libertarAntigos() {
    for (const [url, promessa] of modelos) {
      const emUso = [atual?.url, transicao?.de.url, emEspera?.url, urlPedida].includes(url);
      if (emUso || urlsAtivas.includes(url)) continue;
      modelos.delete(url);
      promessa.then(apagarModelo, () => {});
    }
  }

  function medidas(m) {
    const aspeto = canvas.width / canvas.height;
    const escala = Math.min((2 * aspeto * 0.84) / m.w, 1.42 / m.h);
    return { escala, w: m.w * escala, h: m.h * escala };
  }

  function desenharSombra(m, altura, chao, forca, w) {
    gl.useProgram(sombra.prog);
    gl.uniform1f(sombra.u.uAspeto, canvas.width / canvas.height);
    gl.uniform1f(sombra.u.uForca, forca);
    gl.uniform1f(sombra.u.uAltura, altura);
    gl.uniform4f(sombra.u.uRet, 0, chao, w * (0.5 + MARGEM_SOMBRA) * (0.94 - 0.05 * altura), 0.2);
    gl.bindTexture(gl.TEXTURE_2D, m.perfil);
    gl.bindVertexArray(vaoSombra);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  }

  function desenharProduto(m, med, rot, y, passagem, sx, sy) {
    gl.useProgram(produto.prog);
    gl.uniform1f(produto.u.uAspeto, canvas.width / canvas.height);
    // Sem o desenho ao dobro, mais realce criaria grão a cintilar com o movimento.
    if (canvas.width > ecra.larg) gl.uniform2f(produto.u.uNitidez, -1, 0.2);
    else gl.uniform2f(produto.u.uNitidez, -0.5, 0.1);
    gl.uniform4fv(produto.u.uCaixa, m.caixa);
    gl.uniform2f(produto.u.uEscala, m.larg * med.escala * sx, m.alt * med.escala * sy);
    gl.uniform1f(produto.u.uFundo, 0.42 * Math.min(med.w, med.h));
    gl.uniformMatrix3fv(produto.u.uRot, false, rot);
    gl.uniform2f(produto.u.uDesvio, 0, y);
    gl.uniform4f(produto.u.uPassagem, ...(passagem?.frente || [1, 0, 0, 0]));
    gl.uniform1f(produto.u.uSuave, passagem?.suave || 1);
    gl.bindTexture(gl.TEXTURE_2D, m.foto);
    gl.bindVertexArray(m.vao);
    // Primeiro só a profundidade, para as dobras do relevo não escurecerem a dobrar.
    gl.enable(gl.DEPTH_TEST);
    gl.clear(gl.DEPTH_BUFFER_BIT);
    gl.depthFunc(gl.LESS);
    gl.colorMask(false, false, false, false);
    gl.drawElements(gl.TRIANGLES, indices.length, gl.UNSIGNED_SHORT, 0);
    gl.colorMask(true, true, true, true);
    gl.depthFunc(gl.EQUAL);
    gl.drawElements(gl.TRIANGLES, indices.length, gl.UNSIGNED_SHORT, 0);
    gl.disable(gl.DEPTH_TEST);
  }

  function desenhar() {
    if (!atual || !canvas.width || !canvas.height) return;
    const parado = movimentoReduzido.matches;
    const onda = parado ? 0 : Math.sin(tempo * 1.05);
    const altura = 0.5 + 0.5 * onda;
    const yaw = parado ? 0 : (6 * Math.sin(tempo * 0.62 + 0.8) + 15 * pose.x) * GRAUS;
    const pitch = parado ? 0 : (2.2 * Math.sin(tempo * 0.81) + 9 * pose.y) * GRAUS;
    const roll = parado ? 0 : 1.3 * Math.sin(tempo * 0.53 + 2) * GRAUS;
    const y = 0.1 + 0.035 * onda;

    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.clearColor(1, 1, 1, 1);
    gl.clear(gl.COLOR_BUFFER_BIT);
    // Multiplicar: o branco da foto desaparece sobre o fundo e a sombra.
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.DST_COLOR, gl.ZERO);

    const chaoDe = (med) => 0.1 - med.h / 2 - 0.09;
    const B = medidas(atual);
    if (!transicao) {
      desenharSombra(atual, altura, chaoDe(B), 1, B.w);
      desenharProduto(atual, B, rotacao(yaw, pitch, roll), y, null, 1, 1);
      return;
    }

    const { de, direcao, eixoX, angulo } = transicao;
    const A = medidas(de);
    const t = acelerarTravar(transicao.t);
    const troca = limitar((t - 0.2) / 0.6, 0, 1);
    const chao = misturar(chaoDe(A), chaoDe(B), t);
    const largura = misturar(A.w, B.w, t);
    desenharSombra(de, altura, chao, 1 - troca, largura);
    desenharSombra(atual, altura, chao, troca, largura);

    // As duas fotos convergem em tamanho a meio da volta, para parecerem um só
    // objeto. A nova face entra pelo lado que está a virar para a frente.
    const k = 0.9;
    const giro = angulo * direcao;
    const eixo = eixoX ? [0, -direcao] : [direcao, 0];
    const meio = (eixoX ? misturar(A.h, B.h, t) : largura) / 2;
    const suave = meio * 0.28;
    const frente = misturar(-meio - suave, meio + suave, troca);
    const desenharLado = (m, med, outro, s, lado, desvio) => {
      const sx = Math.pow(outro.w / med.w, s * k);
      const sy = Math.pow(outro.h / med.h, s * k);
      const rot = rotacao(
        yaw + (eixoX ? 0 : desvio),
        pitch + (eixoX ? desvio : 0),
        roll
      );
      desenharProduto(m, med, rot, y, { frente: [...eixo, frente, lado], suave }, sx, sy);
    };
    if (troca < 1) desenharLado(de, A, B, t, -1, giro * t);
    if (troca > 0) desenharLado(atual, B, A, 1 - t, 1, -giro * (1 - t));
  }

  function iniciarTransicao(m) {
    if (m === atual) return;
    const de = atual;
    atual = m;
    if (!de) return;
    const i = urlsAtivas.indexOf(de.url);
    const j = urlsAtivas.indexOf(m.url);
    const mesmaCor = i >= 0 && j >= 0;
    const parado = movimentoReduzido.matches;
    transicao = {
      de, t: 0,
      direcao: mesmaCor && j < i ? -1 : 1,
      eixoX: mesmaCor && de.deCima !== m.deCima,
      angulo: parado ? 0 : (mesmaCor ? 50 : 14) * GRAUS,
      duracao: mesmaCor && !parado ? DURACAO_ANGULO : DURACAO_COR,
    };
  }

  function ciclo(agora) {
    quadro = 0;
    if (destruido || !visivel || !atual) return;
    if (anterior) vigiarFluidez(agora - anterior);
    const dt = Math.min(0.05, anterior ? (agora - anterior) / 1000 : 0.016);
    anterior = agora;
    tempo += dt;
    // Mola amortecida: o sapato segue o rato com inércia.
    for (const [e, v] of [["x", "vx"], ["y", "vy"]]) {
      pose[v] += ((rato[e] - pose[e]) * 38 - pose[v] * 10.5) * dt;
      pose[e] += pose[v] * dt;
    }
    if (transicao) {
      transicao.t += (dt * 1000 * (emEspera ? 2 : 1)) / transicao.duracao;
      if (transicao.t >= 1) {
        transicao = null;
        if (emEspera) {
          const proximo = emEspera;
          emEspera = null;
          iniciarTransicao(proximo);
        }
        libertarAntigos();
      }
    }
    desenhar();
    if (!movimentoReduzido.matches || transicao) agendar();
  }

  function agendar() {
    if (!quadro && !destruido && visivel) quadro = requestAnimationFrame(ciclo);
  }

  function retomar() {
    anterior = 0;
    agendar();
  }

  function ajustarTela() {
    const k = reforco && (window.devicePixelRatio || 1) < 2 ? 2 : 1;
    canvas.width = ecra.larg * k;
    canvas.height = ecra.alt * k;
    desenhar();
  }

  // Num computador lento, a fluidez vale mais do que o reforço de resolução.
  function vigiarFluidez(ms) {
    if (!reforco || ms > 250) return;
    mediaQuadro += (ms - mediaQuadro) * 0.03;
    if (mediaQuadro > 30) {
      reforco = false;
      ajustarTela();
    }
  }

  const observadorTamanho = new ResizeObserver(([entrada]) => {
    const dpr = window.devicePixelRatio || 1;
    const exato = entrada.devicePixelContentBoxSize?.[0];
    // Só se usa a medida exata do browser se for coerente com a escala do ecrã.
    const medir = (real, css) =>
      real && Math.abs(real - css * dpr) < 2 ? real : Math.round(css * dpr);
    ecra = {
      larg: medir(exato?.inlineSize, canvas.clientWidth),
      alt: medir(exato?.blockSize, canvas.clientHeight),
    };
    ajustarTela();
  });
  try {
    observadorTamanho.observe(canvas, { box: "device-pixel-content-box" });
  } catch {
    observadorTamanho.observe(canvas); // Safari
  }

  const observadorVisivel = new IntersectionObserver(([entrada]) => {
    visivel = entrada.isIntersecting;
    if (visivel) retomar();
  });
  observadorVisivel.observe(canvas);

  const aoPerder = () => aoFalhar(new Error("Contexto WebGL perdido"));
  canvas.addEventListener("webglcontextlost", aoPerder);
  movimentoReduzido.addEventListener("change", retomar);

  return {
    async mostrar(url, urls) {
      urlPedida = url;
      urlsAtivas = urls;
      try {
        const m = await obterModelo(url);
        if (destruido || urlPedida !== url) return;
        if (transicao) emEspera = m === atual ? null : m;
        else iniciarTransicao(m);
        libertarAntigos();
        desenhar();
        retomar();
        aoFicarPronto(url);
        // As outras fotos ficam preparadas para a troca ser imediata.
        for (const outra of urls) {
          await new Promise((r) => setTimeout(r, 60));
          if (destruido || urlPedida !== url) return;
          await obterModelo(outra).catch(() => {});
        }
      } catch (erro) {
        if (!destruido && urlPedida === url) aoFalhar(erro);
      }
    },
    apontar(x, y) {
      rato.x = limitar(x, -1, 1);
      rato.y = limitar(y, -1, 1);
    },
    destruir() {
      destruido = true;
      analisador.fechar();
      cancelAnimationFrame(quadro);
      observadorTamanho.disconnect();
      observadorVisivel.disconnect();
      canvas.removeEventListener("webglcontextlost", aoPerder);
      movimentoReduzido.removeEventListener("change", retomar);
      for (const promessa of modelos.values()) promessa.then(apagarModelo, () => {});
      gl.deleteVertexArray(vaoSombra);
      gl.deleteBuffer(bufSombra);
      gl.deleteBuffer(bufIndices);
      gl.deleteProgram(produto.prog);
      gl.deleteProgram(sombra.prog);
    },
  };
}
