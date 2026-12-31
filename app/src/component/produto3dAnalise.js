// Análise da foto de um produto em fundo branco: silhueta, relevo e sombra.
// Corre num Web Worker (produto3d.worker.js) para não prender a página.

export const GRELHA = 96;
export const COLUNAS_SOMBRA = 64;
export const MARGEM_SOMBRA = 0.25;

export const limitar = (v, min, max) => Math.min(max, Math.max(min, v));
export const misturar = (a, b, t) => a + (b - a) * t;
export const suavizar = (a, b, v) => {
  const t = limitar((v - a) / (b - a), 0, 1);
  return t * t * (3 - 2 * t);
};

// Espalha-se a partir das sementes pelos píxeis aceites e marca-os com `valor`.
function inundar(mapa, larg, alt, sementes, aceita, valor) {
  const fila = new Int32Array(larg * alt);
  let fim = 0;
  const visitar = (p) => {
    if (mapa[p] === 0 && aceita(p)) {
      mapa[p] = valor;
      fila[fim++] = p;
    }
  };
  sementes(visitar);
  for (let i = 0; i < fim; i++) {
    const p = fila[i];
    const x = p % larg;
    if (x > 0) visitar(p - 1);
    if (x < larg - 1) visitar(p + 1);
    if (p >= larg) visitar(p - larg);
    if (p < larg * (alt - 1)) visitar(p + larg);
  }
  return fila.subarray(0, fim);
}

function separarFundo(px, larg, alt) {
  const total = larg * alt;
  const mapa = new Uint8Array(total); // 0 = sapato, 1 = fundo, 2 = sombra da foto
  const minimo = (p) => Math.min(px[p * 4], px[p * 4 + 1], px[p * 4 + 2]);
  const maximo = (p) => Math.max(px[p * 4], px[p * 4 + 1], px[p * 4 + 2]);

  inundar(
    mapa, larg, alt,
    (visitar) => {
      for (let x = 0; x < larg; x++) {
        visitar(x);
        visitar(total - 1 - x);
      }
      for (let y = 0; y < alt; y++) {
        visitar(y * larg);
        visitar(y * larg + larg - 1);
      }
    },
    (p) => minimo(p) > 246,
    1
  );

  // Aberturas (ex.: entre a tira e o sapato) também são fundo.
  const visto = mapa.slice();
  for (let p = 0; p < total; p++) {
    if (visto[p] === 0 && minimo(p) > 251) {
      const regiao = inundar(visto, larg, alt, (v) => v(p), (q) => minimo(q) > 251, 3);
      if (regiao.length > total * 0.0015) for (const q of regiao) mapa[q] = 1;
    }
  }

  let x0 = larg, x1 = 0, y0 = alt, y1 = 0, area = 0, brilho = 0, croma = 0;
  for (let p = 0; p < total; p++) {
    if (mapa[p]) continue;
    const x = p % larg;
    const y = (p / larg) | 0;
    if (x < x0) x0 = x;
    if (x > x1) x1 = x;
    if (y < y0) y0 = y;
    if (y > y1) y1 = y;
    area++;
    brilho += maximo(p);
    croma += maximo(p) - minimo(p);
  }
  if (area < total * 0.01) return null;

  // A sombra da foto é cinzenta e fica junto à sola. Só se retira quando se
  // distingue bem do sapato; em sapatos claros faria parte dele desaparecer.
  brilho /= area;
  croma /= area;
  const escuro = brilho < 190;
  if (escuro || croma > 18) {
    const limite = escuro ? Math.max(120, brilho + 30) : 120;
    // Nas vistas altas (de trás ou de cima) a sombra só existe mesmo em baixo.
    const topo = y0 + (y1 - y0) * ((x1 - x0) / (y1 - y0) < 1.25 ? 0.9 : 0.5);
    const sombra = inundar(
      mapa, larg, alt,
      (visitar) => {
        for (let p = Math.floor(topo) * larg; p < total - larg; p++) {
          if (mapa[p + larg] === 1 || mapa[p - 1] === 1 || mapa[p + 1] === 1) visitar(p);
        }
      },
      (p) => p >= topo * larg && minimo(p) > limite && maximo(p) - minimo(p) < 16,
      2
    );
    // Uma sola branca é mais clara do que qualquer sombra e não deve ser apagada.
    let claridade = 0;
    for (const p of sombra) claridade += minimo(p);
    if (sombra.length > area * 0.16 || claridade > sombra.length * 217) {
      for (const p of sombra) mapa[p] = 0; // era parte do sapato (sola branca)
    } else {
      y1 = y0;
      for (let p = 0; p < total; p++) if (!mapa[p]) y1 = Math.max(y1, (p / larg) | 0);
    }
  }
  return { mapa, caixa: { x0, x1: x1 + 1, y0, y1: y1 + 1 } };
}

function limparFoto(px, mapa, larg) {
  for (let p = 0; p < mapa.length; p++) {
    const i = p * 4;
    if (mapa[p] === 1) {
      const t = suavizar(238, 250, Math.min(px[i], px[i + 1], px[i + 2]));
      for (let c = 0; c < 3; c++) px[i + c] = misturar(px[i + c], 255, t);
      px[i + 3] = 0;
    } else if (mapa[p] === 2) {
      // Mantém 1 píxel de transição junto ao sapato para o contorno não serrilhar.
      const borda = !mapa[p - 1] || !mapa[p + 1] || !mapa[p - larg] || !mapa[p + larg];
      for (let c = 0; c < 3; c++) px[i + c] = borda ? misturar(px[i + c], 255, 0.5) : 255;
      px[i + 3] = 0;
    } else {
      px[i + 3] = 255;
    }
  }
}

// Resolve ∇²u = -1 dentro da silhueta: alto no centro, zero no contorno.
function criarRelevo(mapa, larg, alt) {
  const n = GRELHA + 1;
  const dentro = new Uint8Array(n * n);
  for (let j = 1; j < n - 1; j++) {
    for (let i = 1; i < n - 1; i++) {
      const x = Math.min(larg - 1, Math.round((i / GRELHA) * larg));
      const y = Math.min(alt - 1, Math.round((j / GRELHA) * alt));
      dentro[j * n + i] = mapa[y * larg + x] === 0 ? 1 : 0;
    }
  }
  let u = new Float32Array(n * n);
  for (let k = 0; k < 260; k++) {
    for (let p = n; p < n * (n - 1); p++) {
      if (!dentro[p]) continue;
      const novo = (u[p - 1] + u[p + 1] + u[p - n] + u[p + n] + 1) / 4;
      u[p] += (novo - u[p]) * 1.8;
    }
  }
  let max = 1e-6;
  for (const v of u) max = Math.max(max, v);
  u = u.map((v) => Math.sqrt(Math.max(0, v) / max));
  for (let k = 0; k < 2; k++) {
    const o = u.slice();
    for (let p = n; p < n * (n - 1); p++) {
      u[p] = (o[p] * 4 + o[p - 1] + o[p + 1] + o[p - n] + o[p + n]) / 8;
    }
  }
  return u;
}

// Quanto mais perto do chão está a sola em cada coluna, mais escura a sombra.
function criarPerfilSombra(mapa, larg, { x0, x1, y0, y1 }) {
  let perfil = new Float32Array(COLUNAS_SOMBRA);
  const w = x1 - x0;
  for (let c = 0; c < COLUNAS_SOMBRA; c++) {
    const f = ((c + 0.5) / COLUNAS_SOMBRA) * (1 + 2 * MARGEM_SOMBRA) - MARGEM_SOMBRA;
    if (f < 0 || f >= 1) continue;
    const x = x0 + Math.floor(f * w);
    let y = y1 - 1;
    while (y >= y0 && mapa[y * larg + x] !== 0) y--;
    if (y >= y0) perfil[c] = Math.exp(-(y1 - y) / (w * 0.14));
  }
  for (let k = 0; k < 4; k++) {
    perfil = perfil.map(
      (v, i) => (v * 2 + (perfil[i - 1] || 0) + (perfil[i + 1] || 0)) / 4
    );
  }
  return Uint8Array.from(perfil, (v) => Math.round(v * 255));
}

// Um par visto de cima tem um vão vertical a meio: aí a rotação é para a frente.
function vistoDeCima(mapa, larg, { x0, x1, y0, y1 }) {
  if ((x1 - x0) / (y1 - y0) > 1.15) return false;
  const cobertura = (f) => {
    const x = Math.round(misturar(x0, x1 - 1, f));
    let n = 0;
    for (let y = y0; y < y1; y++) if (!mapa[y * larg + x]) n++;
    return n / (y1 - y0);
  };
  const meio = Math.min(...[0.44, 0.46, 0.48, 0.5, 0.52, 0.54, 0.56].map(cobertura));
  return meio < 0.35 && cobertura(0.25) > 0.6 && cobertura(0.75) > 0.6;
}

export function analisarPixeis(px, larg, alt) {
  const separado = separarFundo(px, larg, alt);
  if (!separado) throw new Error("Não foi possível separar o produto do fundo");
  const { mapa, caixa } = separado;
  limparFoto(px, mapa, larg);
  return {
    larg, alt, px, caixa,
    relevo: criarRelevo(mapa, larg, alt),
    sombra: criarPerfilSombra(mapa, larg, caixa),
    deCima: vistoDeCima(mapa, larg, caixa),
  };
}
