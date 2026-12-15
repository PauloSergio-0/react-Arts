import TelaAscii from "../components/TelaAscii.jsx";

// Flor 3D desenhada só com caracteres. Cada pétala é uma superfície 3D;
// cada ponto vira um caractere, escolhido pela luz que bate nele.

const COLS = 108;
const LINHAS = 76;

// Tons de cada material, da sombra ao brilho
const CORES = [
  "#7d003c", "#bd0055", "#ff0a78", "#ff2b92", "#ff5cab", "#ffa3d1", // pétalas
  "#e06500", "#ffc400", "#fff04a", // miolo
  "#0a6b2c", "#10a843", "#2bea62", "#a0ff80", // caule e folhas
];
const MATERIAIS = [[0, 6], [6, 3], [9, 4]]; // [primeira cor, quantidade]
const PETALA = 0;
const MIOLO = 1;
const VERDE = 2;

// n: pétalas | comp: comprimento | larg: largura | base/ponta: inclinação aberta
const CAMADAS = [
  { n: 8, comp: 1.55, larg: 0.5, base: 1.0, ponta: 1.85, giro: 0 },
  { n: 8, comp: 1.28, larg: 0.43, base: 0.8, ponta: 1.5, giro: 0.39 },
  { n: 6, comp: 0.98, larg: 0.37, base: 0.6, ponta: 1.2, giro: 0.1 },
  { n: 5, comp: 0.7, larg: 0.29, base: 0.42, ponta: 0.95, giro: 0.5 },
];
const SEPALAS = { n: 5, comp: 0.6, larg: 0.15 };
const FOLHAS = [
  { y: -1.25, f: 0.3, comp: 1.1, larg: 0.24 },
  { y: -1.7, f: 2.7, comp: 1.15, larg: 0.26 },
  { y: -2.1, f: 4.6, comp: 0.9, larg: 0.22 },
];

const NU = 56; // amostras no comprimento da pétala
const NV = 38; // amostras na largura
const mix = (a, b, t) => a + (b - a) * t;
const limitar = (x) => Math.min(1, Math.max(0, x));
const suave = (x) => {
  const t = limitar(x);
  return t * t * (3 - 2 * t);
};

// Calcula uma pétala (pontos + normais) para um grau de abertura
function petala({ comp, larg }, base, ponta) {
  const P = [];
  let r = 0.05;
  let y = 0;
  for (let i = 0; i <= NU; i++) {
    const u = i / NU;
    const ang = mix(base, ponta, u);
    r += (Math.sin(ang) * comp) / NU;
    y += (Math.cos(ang) * comp) / NU;
    const w = larg * Math.pow(Math.sin(Math.PI * Math.pow(u * 0.97 + 0.015, 1.25)), 0.75);
    for (let j = 0; j <= NV; j++) {
      const v = (j / NV) * 2 - 1;
      const concha = 0.45 * w * v * v; // bordas curvadas para dentro
      const onda = 0.035 * u * u * Math.sin(v * 8 + u * 5); // ondulação da pétala
      P.push([r - concha * Math.cos(ang), y + concha * Math.sin(ang) + onda, w * v, u, v]);
    }
  }
  const L = NV + 1;
  return P.map((p, k) => {
    const i = Math.floor(k / L);
    const j = k % L;
    const a = P[Math.min(i + 1, NU) * L + j];
    const b = P[Math.max(i - 1, 0) * L + j];
    const c = P[i * L + Math.min(j + 1, NV)];
    const d = P[i * L + Math.max(j - 1, 0)];
    const [ax, ay, az] = [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
    const [bx, by, bz] = [c[0] - d[0], c[1] - d[1], c[2] - d[2]];
    const n = [ay * bz - az * by, az * bx - ax * bz, ax * by - ay * bx];
    const m = Math.hypot(...n) || 1;
    return [...p, n[0] / m, n[1] / m, n[2] / m];
  });
}

// Memória reaproveitada entre quadros
const TOTAL = COLS * LINHAS;
const prof = new Float32Array(TOTAL); // profundidade
const brilho = new Float32Array(TOTAL); // luz direta
const tinta = new Float32Array(TOTAL); // claridade própria (nervuras, pontas)
const reflexo = new Float32Array(TOTAL);
const pos = new Float32Array(TOTAL * 3);
const mat = new Int8Array(TOTAL);
const NS = 96; // mapa de sombra: a cena vista pela luz
const sombra = new Float32Array(NS * NS);

// Devolve um texto por cor; empilhados, eles formam a imagem
function desenhar(p, tempo, caracteres) {
  const letras = Array.from(caracteres || "@");
  prof.fill(-1e9);
  sombra.fill(-1e9);
  mat.fill(-1);

  const tilt = mix(0.28, 0.8, suave(p));
  const ct = Math.cos(tilt);
  const st = Math.sin(tilt);
  const escala = 31.5;
  const giro = tempo * 0.25;
  const vento = Math.sin(tempo * 0.9) * 0.03;

  // luz vem do alto, à esquerda de quem olha
  const [lx, vy, vz] = [-0.56, 0.62, 0.55];
  const ly = vy * ct + vz * st;
  const lz = -vy * st + vz * ct;
  const lh = Math.hypot(lx, lz); // eixos do mapa de sombra
  const [ax, az] = [lz / lh, -lx / lh];
  const [bx, by, bz] = [ly * az, lz * ax - lx * az, -ly * ax];
  const luzU = (x, z) => Math.round(NS / 2 + (x * ax + z * az) * 22);
  const luzV = (x, y, z) => Math.round(NS / 2 + (x * bx + y * by + z * bz) * 22);

  const ponto = (x, y, z, nx, ny, nz, cor, material) => {
    x += vento * (y + 2);
    const prL = x * lx + y * ly + z * lz;
    const su = luzU(x, z);
    const sv = luzV(x, y, z);
    if (su >= 0 && su < NS && sv >= 0 && sv < NS && prL > sombra[sv * NS + su]) sombra[sv * NS + su] = prL;

    const sx = Math.round(COLS / 2 + x * escala);
    const sy = Math.round(LINHAS * 0.45 - (y * ct - z * st) * escala * 0.6);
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
    reflexo[k] = esp > 0 ? Math.pow(esp, 14) : 0;
  };

  // desenha uma pétala/folha já calculada, girada no eixo da flor
  const folha = (pontos, f, dx, dy, material, cor) => {
    const cf = Math.cos(f);
    const sf = Math.sin(f);
    for (const [x, y, z, u, v, nx, ny, nz] of pontos)
      ponto(x * cf - z * sf + dx, y + dy, x * sf + z * cf, nx * cf - nz * sf, ny, nx * sf + nz * cf, cor(u, v), material);
  };

  // pétalas: as de fora abrem primeiro
  const corPetala = (u, v) => {
    const av = Math.abs(v);
    let c = 0.55 + 0.5 * u; // base escura, ponta clara
    c *= 0.9 + 0.1 * Math.cos(v * 22 * (1 - 0.35 * u)); // nervuras finas
    if (av < 0.05 && u < 0.8) c *= 0.7; // nervura central
    if (av > 0.92 || u > 0.97) c *= 1.22; // borda iluminada
    return c;
  };
  CAMADAS.forEach((c, i) => {
    const a = suave(p * 1.6 - i * 0.2);
    const pontos = petala(c, mix(0.5 - i * 0.07, c.base, a), mix(-0.62, c.ponta, a));
    for (let q = 0; q < c.n; q++) folha(pontos, (q / c.n) * Math.PI * 2 + c.giro + giro, 0, 0, PETALA, corPetala);
  });

  // sépalas e folhas
  const corFolha = (u, v) => {
    if (Math.abs(v) < 0.07) return 1.25;
    return 0.8 + 0.14 * Math.cos((u * 9 - Math.abs(v) * 2.5) * Math.PI * 2);
  };
  const curva = (y) => 0.1 * Math.sin(y * 1.5);
  const ab = suave(p * 1.8);
  const sep = petala(SEPALAS, mix(0.75, 1.5, ab), mix(0.1, 2.3, ab));
  for (let q = 0; q < SEPALAS.n; q++) folha(sep, (q / SEPALAS.n) * 6.283 + 0.2 + giro, 0, -0.06, VERDE, corFolha);
  for (const f of FOLHAS) folha(petala(f, 0.7, 1.9), f.f + giro, curva(f.y), f.y, VERDE, corFolha);

  // caule
  for (let y = 0; y > -4; y -= 0.025) {
    const r = 0.055 + 0.1 * Math.exp(y * 9);
    for (let f = 0; f < 6.28; f += 0.25)
      ponto(curva(y) + Math.cos(f) * r, y, Math.sin(f) * r, Math.cos(f), 0, Math.sin(f), 0.95, VERDE);
  }

  // miolo: cúpula de sementes e estames com pontas claras
  const m = suave(p * 1.6 - 0.6);
  if (m > 0.02) {
    for (let i = 0; i < 700; i++) {
      const h = i / 700;
      const r = 0.24 * Math.sqrt(h) * m;
      const f = i * 2.39996 + giro;
      const [cx, cz] = [Math.cos(f), Math.sin(f)];
      ponto(cx * r, 0.12 + 0.26 * m - h * 0.16, cz * r, cx * h, 1 - h * 0.5, cz * h, i % 3 ? 0.85 : 0.45, MIOLO);
    }
    for (let q = 0; q < 16; q++) {
      const f = (q / 16) * 6.283 + giro;
      for (let t = 0; t <= 1; t += 0.05) {
        const r = (0.2 + 0.2 * t) * m;
        const g = t > 0.85 ? 0.025 : 0;
        for (const o of g ? [-g, 0, g] : [0])
          ponto(Math.cos(f) * r + o, 0.1 + (0.2 + 0.24 * Math.sin(t * 2)) * m, Math.sin(f) * r, 0, 1, 0, t > 0.85 ? 1.5 : 0.5, MIOLO);
      }
    }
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
    for (const viz of [k - 1, k + 1, k - COLS, k + COLS, k - 2, k + 2])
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

export default function FlorAscii(props) {
  return <TelaAscii rotulo="Flor feita de caracteres" desenhar={desenhar} cores={CORES} colunas={COLS} {...props} />;
}
