// Motor das artes em ASCII 3D: recebe pontos com posição, normal e cor,
// calcula profundidade, luz e sombra, e devolve um texto por tom.

export const mix = (a, b, t) => a + (b - a) * t;
export const limitar = (x) => Math.min(1, Math.max(0, x));
export const suave = (x) => {
  const t = limitar(x);
  return t * t * (3 - 2 * t);
};

// materiais: lista de listas de cores, cada uma da sombra ao brilho
export function criarMotor({ colunas, materiais, centro = 0.47 }) {
  const linhas = Math.round(colunas * 0.704);
  const total = colunas * linhas;
  const escala = colunas * 0.3426;
  const cores = materiais.flat();
  const inicio = materiais.map((_, i) => materiais.slice(0, i).flat().length);

  const prof = new Float32Array(total);
  const brilho = new Float32Array(total);
  const tinta = new Float32Array(total);
  const reflexo = new Float32Array(total);
  const pos = new Float32Array(total * 3);
  const mat = new Int8Array(total);
  const NS = 136; // mapa de sombra: a cena vista pela luz
  const sombra = new Float32Array(NS * NS);

  // luz do alto, à esquerda de quem olha
  const lx = -0.56;
  const luzY = 0.62;
  const luzZ = 0.55;
  let ct, st, ly, lz, ax, az, bx, by, bz;
  const sombraU = (x, z) => Math.round(NS / 2 + (x * ax + z * az) * 31);
  const sombraV = (x, y, z) => Math.round(NS / 2 + (x * bx + y * by + z * bz) * 31);

  // Começa um quadro. inclinacao: quanto a câmera olha de cima
  function iniciar(inclinacao) {
    prof.fill(-1e9);
    sombra.fill(-1e9);
    mat.fill(-1);
    ct = Math.cos(inclinacao);
    st = Math.sin(inclinacao);
    ly = luzY * ct + luzZ * st;
    lz = -luzY * st + luzZ * ct;
    const h = Math.hypot(lx, lz);
    ax = lz / h;
    az = -lx / h;
    bx = ly * az;
    by = lz * ax - lx * az;
    bz = -ly * ax;
  }

  function ponto(x, y, z, nx, ny, nz, cor, material) {
    const distLuz = x * lx + y * ly + z * lz;
    const su = sombraU(x, z);
    const sv = sombraV(x, y, z);
    if (su >= 0 && su < NS && sv >= 0 && sv < NS && distLuz > sombra[sv * NS + su]) sombra[sv * NS + su] = distLuz;

    const sx = Math.round(colunas / 2 + x * escala);
    const sy = Math.round(linhas * centro - (y * ct - z * st) * escala * 0.6);
    if (sx < 0 || sx >= colunas || sy < 0 || sy >= linhas) return;
    const k = sy * colunas + sx;
    const d = y * st + z * ct;
    if (d <= prof[k]) return;
    prof[k] = d;
    mat[k] = material;
    tinta[k] = cor;
    pos[k * 3] = x;
    pos[k * 3 + 1] = y;
    pos[k * 3 + 2] = z;
    const frente = ny * st + nz * ct;
    const s = frente < 0 ? -1 : 1; // normal virada para quem olha
    const dif = s * (nx * lx + ny * ly + nz * lz);
    brilho[k] = Math.max(0, dif);
    const esp = 2 * dif * s * frente - luzZ;
    reflexo[k] = esp > 0.7 ? Math.pow(esp, 14) : 0;
  }

  // Fio roliço (caule, estame): a normal acompanha a luz em volta do fio
  function fio(x, y, z, tx, ty, tz, cor, material) {
    const d = lx * tx + ly * ty + lz * tz;
    ponto(x, y, z, lx - d * tx, ly - d * ty, lz - d * tz, cor, material);
  }

  // Aplica sombra projetada e cantos escuros e escolhe os caracteres
  function finalizar(caracteres) {
    const letras = Array.from(caracteres || "@");
    const telas = cores.map(() => new Array(total).fill(" "));
    for (let k = 0; k < total; k++) {
      if (mat[k] < 0) continue;
      const x = pos[k * 3];
      const y = pos[k * 3 + 1];
      const z = pos[k * 3 + 2];
      const distLuz = x * lx + y * ly + z * lz;
      const su = sombraU(x, z);
      const sv = sombraV(x, y, z);
      let livre = 0;
      for (let i = -1; i <= 1; i++)
        for (let j = -1; j <= 1; j++) {
          const a = su + i;
          const b = sv + j;
          if (a < 0 || a >= NS || b < 0 || b >= NS || sombra[b * NS + a] < distLuz + 0.1) livre++;
        }
      livre /= 9;

      let oclusao = 0;
      for (const v of [k - 1, k + 1, k - colunas, k + colunas, k - 3, k + 3])
        if (v >= 0 && v < total && mat[v] >= 0) oclusao += limitar((prof[v] - prof[k] - 0.06) * 4);

      let luz = (0.25 + brilho[k] * (0.12 + 0.9 * livre)) * tinta[k] + reflexo[k] * livre * 0.35;
      luz *= 1 - 0.16 * oclusao;
      luz = Math.min(0.999, 1 - Math.exp(-1.9 * Math.max(0, luz - 0.13)));
      const tom = inicio[mat[k]] + Math.floor(luz * materiais[mat[k]].length);
      telas[tom][k] = letras[Math.floor(Math.pow(luz, 0.6) * 0.9999 * letras.length)];
    }
    return telas.map((t) => {
      let s = "";
      for (let l = 0; l < linhas; l++) s += t.slice(l * colunas, (l + 1) * colunas).join("").trimEnd() + "\n";
      return s;
    });
  }

  return { cores, iniciar, ponto, fio, finalizar };
}
