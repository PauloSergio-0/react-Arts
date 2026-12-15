import TelaAscii from "../components/TelaAscii.jsx";

// Rosa 3D desenhada só com caracteres. Cada pétala é uma superfície 3D;
// cada ponto vira um caractere, escolhido pela luz que bate nele.

const COLS = 160; // nível de detalhe: mais colunas = mais caracteres (e mais cálculo)
const LINHAS = Math.round(COLS * 0.704);

// Tons de cada material, da sombra ao brilho
const CORES = [
  "#7a0012", "#ad0016", "#dc001c", "#ff0d28", "#ff3443", "#ff7672", // pétalas
  "#0a6b2c", "#10a843", "#2bea62", "#a0ff80", // caule e folhas
];
const MATERIAIS = [[0, 6], [6, 4]]; // [primeira cor, quantidade]
const PETALA = 0;
const VERDE = 1;

const PETALAS = 24; // do miolo (0) para fora, em espiral
const SEPALAS = { n: 5, comp: 0.62, larg: 0.12 };
// cada ramo tem 3 folhinhas, como na roseira
const FOLHAS = [
  { y: -1.15, f: 0.2, comp: 0.62, larg: 0.19 },
  { y: -1.5, f: 3.2, comp: 0.66, larg: 0.2 },
];

const NU = Math.round(COLS * 0.46); // amostras no comprimento da pétala
const mix = (a, b, t) => a + (b - a) * t;
const limitar = (x) => Math.min(1, Math.max(0, x));
const suave = (x) => {
  const t = limitar(x);
  return t * t * (3 - 2 * t);
};

// Calcula uma folha (pontos + normais)
function folhaPlana({ comp, larg }, base, ponta) {
  const NV = Math.max(8, Math.round(larg * COLS * 0.75)); // amostras na largura
  const P = [];
  let r = 0.05;
  let y = 0;
  for (let i = 0; i <= NU; i++) {
    const u = i / NU;
    const ang = mix(base, ponta, u);
    r += (Math.sin(ang) * comp) / NU;
    y += (Math.cos(ang) * comp) / NU;
    const serra = 1 + 0.1 * Math.sin(u * 55); // borda serrilhada
    const w = larg * serra * Math.pow(Math.sin(Math.PI * Math.pow(u * 0.97 + 0.015, 1.25)), 0.75);
    for (let j = 0; j <= NV; j++) {
      const v = (j / NV) * 2 - 1;
      const concha = 0.45 * w * v * v; // bordas curvadas para dentro
      const onda = 0.035 * u * u * Math.sin(v * 8 + u * 5); // ondulação da pétala
      P.push([r - concha * Math.cos(ang), y + concha * Math.sin(ang) + onda, w * v, u, v]);
    }
  }
  return comNormais(P, NV);
}

// Junta posição, (u, v) e normal de cada ponto em uma lista única e rápida
function comNormais(P, NV) {
  const L = NV + 1;
  const F = new Float32Array(P.length * 8);
  for (let k = 0; k < P.length; k++) {
    const i = Math.floor(k / L);
    const j = k % L;
    const a = P[Math.min(i + 1, NU) * L + j];
    const b = P[Math.max(i - 1, 0) * L + j];
    const c = P[i * L + Math.min(j + 1, NV)];
    const d = P[i * L + Math.max(j - 1, 0)];
    const ax = a[0] - b[0], ay = a[1] - b[1], az = a[2] - b[2];
    const bx = c[0] - d[0], by = c[1] - d[1], bz = c[2] - d[2];
    const nx = ay * bz - az * by, ny = az * bx - ax * bz, nz = ax * by - ay * bx;
    const m = Math.sqrt(nx * nx + ny * ny + nz * nz) || 1;
    F.set(P[k], k * 8);
    F[k * 8 + 5] = nx / m;
    F[k * 8 + 6] = ny / m;
    F[k * 8 + 7] = nz / m;
  }
  return F;
}

// Pétala de rosa: uma casca que abraça o eixo da flor.
// t: 0 = miolo, 1 = pétala de fora | a: abertura de 0 a 1
function petalaRosa(t, a) {
  const NV = Math.round(COLS * mix(0.22, 0.62, t)); // amostras na largura
  const P = [];
  const raio = mix(0.06, 0.92, Math.pow(t, 0.95)); // aberta: largura da taça
  const altura = mix(1.02, 0.5, Math.pow(t, 1.5)); // miolo mais alto que as de fora
  const dobra = 0.26 * t; // borda virada para fora
  const raioBotao = mix(0.04, 0.34, t);
  const alturaBotao = mix(1.08, 0.95, t);
  for (let i = 0; i <= NU; i++) {
    const u = i / NU;
    const k = Math.max(0, (u - 0.72) / 0.28);
    const r1 = raio * Math.pow(1 - Math.pow(1 - u, 2.4), 0.8) + dobra * k * k;
    const y1 = altura * Math.pow(u, 1.15) - dobra * 0.9 * k * k;
    const r0 = raioBotao * Math.pow(Math.sin(Math.PI * Math.min(1, 0.04 + u * 0.86)), 0.75);
    const r = mix(r0, r1, a);
    const y = mix(alturaBotao * u, y1, a);
    const forma = Math.pow(Math.sin(Math.PI * Math.pow(u * 0.95 + 0.02, 2.1)), 0.42);
    const abraco = mix(2.3, 0.8, Math.pow(t, 0.7)) * forma;
    for (let j = 0; j <= NV; j++) {
      const v = (j / NV) * 2 - 1;
      const onda = 0.028 * t * a * u * u * Math.sin(v * 6 + t * 40);
      const rr = r * (1 + 0.15 * v) + 0.05 * a * t * u * v * v * v * v; // espiral
      P.push([rr * Math.cos(v * abraco), y + onda - 0.07 * u * v * v, rr * Math.sin(v * abraco), u, v]);
    }
  }
  return comNormais(P, NV);
}

// Memória reaproveitada entre quadros
const forma = { a: [], pontos: [] };
const TOTAL = COLS * LINHAS;
const prof = new Float32Array(TOTAL); // profundidade
const brilho = new Float32Array(TOTAL); // luz direta
const tinta = new Float32Array(TOTAL); // claridade própria (nervuras, pontas)
const reflexo = new Float32Array(TOTAL);
const pos = new Float32Array(TOTAL * 3);
const mat = new Int8Array(TOTAL);
const NS = 136; // mapa de sombra: a cena vista pela luz
const sombra = new Float32Array(NS * NS);

// Devolve um texto por cor; empilhados, eles formam a imagem
function desenhar(p, tempo, caracteres) {
  const letras = Array.from(caracteres || "@");
  prof.fill(-1e9);
  sombra.fill(-1e9);
  mat.fill(-1);

  const tilt = mix(0.25, 0.72, suave(p));
  const ct = Math.cos(tilt);
  const st = Math.sin(tilt);
  const escala = COLS * 0.3426;
  const giro = tempo * 0.25;
  const vento = Math.sin(tempo * 0.9) * 0.03;

  // luz vem do alto, à esquerda de quem olha
  const [lx, vy, vz] = [-0.56, 0.62, 0.55];
  const ly = vy * ct + vz * st;
  const lz = -vy * st + vz * ct;
  const lh = Math.hypot(lx, lz); // eixos do mapa de sombra
  const [ax, az] = [lz / lh, -lx / lh];
  const [bx, by, bz] = [ly * az, lz * ax - lx * az, -ly * ax];
  const luzU = (x, z) => Math.round(NS / 2 + (x * ax + z * az) * 31);
  const luzV = (x, y, z) => Math.round(NS / 2 + (x * bx + y * by + z * bz) * 31);

  const ponto = (x, y, z, nx, ny, nz, cor, material) => {
    x += vento * (y + 2);
    const prL = x * lx + y * ly + z * lz;
    const su = luzU(x, z);
    const sv = luzV(x, y, z);
    if (su >= 0 && su < NS && sv >= 0 && sv < NS && prL > sombra[sv * NS + su]) sombra[sv * NS + su] = prL;

    const sx = Math.round(COLS / 2 + x * escala);
    const sy = Math.round(LINHAS * 0.47 - (y * ct - z * st) * escala * 0.6);
    if (sx < 0 || sx >= COLS || sy < 0 || sy >= LINHAS) return;
    const k = sy * COLS + sx;
    const d = y * st + z * ct;
    if (d <= prof[k]) return;
    prof[k] = d;
    mat[k] = material;
    tinta[k] = cor;
    pos[k * 3] = x;
    pos[k * 3 + 1] = y;
    pos[k * 3 + 2] = z;
    const s = ny * st + nz * ct < 0 ? -1 : 1; // normal virada para quem olha
    const dif = s * (nx * lx + ny * ly + nz * lz);
    brilho[k] = Math.max(0, dif);
    const esp = 2 * dif * s * (ny * st + nz * ct) - vz; // reflexo da luz
    reflexo[k] = esp > 0.7 ? Math.pow(esp, 14) : 0;
  };

  // desenha uma pétala/folha já calculada, girada no eixo da flor
  const folha = (pontos, f, dx, dy, material, cor, dz = 0) => {
    const cf = Math.cos(f);
    const sf = Math.sin(f);
    for (let i = 0; i < pontos.length; i += 8) {
      const x = pontos[i], z = pontos[i + 2], nx = pontos[i + 5], nz = pontos[i + 7];
      ponto(x * cf - z * sf + dx, pontos[i + 1] + dy, x * sf + z * cf + dz, nx * cf - nz * sf, pontos[i + 6], nx * sf + nz * cf, cor(pontos[i + 3], pontos[i + 4]), material);
    }
  };

  // pétalas: as de fora abrem primeiro; o ângulo áureo evita alinhamento
  const corPetala = (u, v) => {
    let c = 0.42 + 0.5 * u; // fundo escuro, borda clara
    c *= 0.94 + 0.06 * Math.cos(v * 34); // nervuras finas
    c *= 0.97 + 0.04 * Math.cos(u * 30 - Math.abs(v) * 12); // textura que se ramifica
    if (u > 0.94 || Math.abs(v) > 0.96) c *= 1.18; // borda iluminada
    return c;
  };
  for (let i = 0; i < PETALAS; i++) {
    const t = i / (PETALAS - 1);
    const a = suave(p * 1.7 - (1 - t) * 0.7);
    if (forma.a[i] !== a) { // só recalcula a pétala enquanto ela se move
      forma.a[i] = a;
      forma.pontos[i] = petalaRosa(t, a);
    }
    folha(forma.pontos[i], i * 2.39996 + giro, 0, 0, PETALA, corPetala);
  }

  // sépalas e folhas
  const corFolha = (u, v) => {
    if (Math.abs(v) < 0.07) return 1.25;
    return 0.8 + 0.14 * Math.cos((u * 9 - Math.abs(v) * 2.5) * Math.PI * 2);
  };
  const curva = (y) => 0.1 * Math.sin(y * 1.5);
  const ab = suave(p * 1.8);
  const sep = folhaPlana(SEPALAS, mix(0.75, 1.75, ab), mix(0.1, 2.4, ab));
  for (let q = 0; q < SEPALAS.n; q++) folha(sep, (q / SEPALAS.n) * 6.283 + 0.2 + giro, 0, -0.06, VERDE, corFolha);
  for (const f of FOLHAS) {
    const g = f.f + giro;
    const [cx, cz] = [Math.cos(g), Math.sin(g)];
    for (let t = 0; t < 0.5; t += 0.01) // cabinho
      for (const o of [-0.02, 0, 0.02]) ponto(curva(f.y) + cx * t, f.y + t * 0.6 + o, cz * t, 0, 1, 0, 0.9, VERDE);
    folha(folhaPlana(f, 0.9, 1.9), g, curva(f.y) + cx * 0.45, f.y + 0.27, VERDE, corFolha, cz * 0.45);
    const menor = folhaPlana({ comp: f.comp * 0.7, larg: f.larg * 0.8 }, 1.0, 1.9);
    for (const l of [-1.15, 1.15]) folha(menor, g + l, curva(f.y) + cx * 0.3, f.y + 0.18, VERDE, corFolha, cz * 0.3);
  }

  // caule
  for (let y = 0; y > -4; y -= 0.016) {
    const r = 0.055 + 0.1 * Math.exp(y * 9);
    for (let f = 0; f < 6.28; f += 0.16)
      ponto(curva(y) + Math.cos(f) * r, y, Math.sin(f) * r, Math.cos(f), 0, Math.sin(f), 0.95, VERDE);
  }

  // espinhos
  for (let q = 0; q < 7; q++) {
    const y = -0.75 - q * 0.33;
    const f = q * 2.4 + giro;
    for (let t = 0; t < 1; t += 0.06)
      for (let o = -1; o <= 1; o += 0.25) {
        const r = 0.05 + 0.15 * t;
        ponto(curva(y) + Math.cos(f) * r, y - 0.05 * t + o * 0.05 * (1 - t), Math.sin(f) * r, Math.cos(f), 0.5, Math.sin(f), 1.3, VERDE);
      }
  }

  // tapa furos de um caractere entre dois pontos próximos
  for (let k = COLS; k < TOTAL - COLS; k++)
    for (const o of [1, COLS]) {
      const [a, b] = [k - o, k + o];
      if (mat[a] < 0 || mat[a] !== mat[b] || Math.abs(prof[a] - prof[b]) > 0.15) continue;
      if (prof[k] > Math.min(prof[a], prof[b]) - 0.12) continue;
      prof[k] = prof[a];
      mat[k] = mat[a];
      tinta[k] = tinta[a];
      brilho[k] = brilho[a];
      reflexo[k] = reflexo[a];
      for (let i = 0; i < 3; i++) pos[k * 3 + i] = pos[a * 3 + i];
    }

  // segunda etapa: sombra projetada, cantos escuros e escolha do caractere
  const telas = CORES.map(() => new Array(TOTAL).fill(" "));
  for (let k = 0; k < TOTAL; k++) {
    if (mat[k] < 0) continue;
    const [x, y, z] = [pos[k * 3], pos[k * 3 + 1], pos[k * 3 + 2]];
    const prL = x * lx + y * ly + z * lz;
    const su = luzU(x, z);
    const sv = luzV(x, y, z);
    let livre = 0;
    for (let i = -1; i <= 1; i++)
      for (let j = -1; j <= 1; j++) {
        const [a, b] = [su + i, sv + j];
        if (a < 0 || a >= NS || b < 0 || b >= NS || sombra[b * NS + a] < prL + 0.1) livre++;
      }
    livre /= 9;

    // vizinhos bem mais próximos escurecem o ponto: separa as camadas
    let oclusao = 0;
    for (const viz of [k - 1, k + 1, k - COLS, k + COLS, k - 3, k + 3])
      if (viz >= 0 && viz < TOTAL && mat[viz] >= 0) oclusao += limitar((prof[viz] - prof[k] - 0.06) * 4);

    let luz = (0.25 + brilho[k] * (0.12 + 0.9 * livre)) * tinta[k] + reflexo[k] * livre * 0.35;
    luz *= 1 - 0.16 * oclusao;
    luz = Math.min(0.999, 1 - Math.exp(-1.9 * Math.max(0, luz - 0.13)));
    const [ini, qtd] = MATERIAIS[mat[k]];
    telas[ini + Math.floor(luz * qtd)][k] = letras[Math.floor(Math.pow(luz, 0.6) * 0.9999 * letras.length)];
  }

  return telas.map((t) => {
    let s = "";
    for (let l = 0; l < LINHAS; l++) s += t.slice(l * COLS, (l + 1) * COLS).join("").trimEnd() + "\n";
    return s;
  });
}

export default function RosaAscii(props) {
  return <TelaAscii rotulo="Rosa feita de caracteres" desenhar={desenhar} cores={CORES} colunas={COLS} {...props} />;
}
