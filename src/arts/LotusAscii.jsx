import TelaAscii from "../components/TelaAscii.jsx";
import { criarMotor, mix, suave } from "./motor3d.js";
import { lamina } from "./superficies.js";

// Flor de lótus: uma única flor sobre a água, com quatro camadas de pétalas
// em taça, miolo dourado, folhas redondas flutuando e ondas em volta.

const COLUNAS = 160; // nível de detalhe
const PETALA = 0;
const MIOLO = 1;
const VERDE = 2;
const AGUA = 3;
const motor = criarMotor({
  colunas: COLUNAS,
  centro: 0.48,
  materiais: [
    ["#c4186a", "#f0358a", "#ff62a8", "#ff94c4", "#ffc6df", "#fff0f7"],
    ["#c77f00", "#ffbf00", "#fff06a"],
    ["#0a5c34", "#0f9450", "#22d468", "#8dff8a"],
    ["#0a3f7a", "#1268c4", "#2f9bff", "#9ad6ff"],
  ],
});

// n: pétalas | base/ponta: inclinação aberta, medida a partir da vertical
const CAMADAS = [
  { n: 7, comp: 1.22, larg: 0.37, base: 1.6, ponta: 1.12, giro: 0 },
  { n: 7, comp: 1.08, larg: 0.34, base: 1.4, ponta: 0.72, giro: 0.45 },
  { n: 6, comp: 0.86, larg: 0.28, base: 1.18, ponta: 0.42, giro: 0.2 },
  { n: 5, comp: 0.6, larg: 0.21, base: 1.0, ponta: 0.3, giro: 0.6 },
];
const NIVEL = -0.42; // altura da água
const FOLHAS = [
  { g: 0.5, dist: 0.86, raio: 0.58 },
  { g: 2.7, dist: 0.9, raio: 0.54 },
  { g: 4.5, dist: 0.95, raio: 0.46 },
];
const CIMA = [0, 1, 0];

// larga no meio e pontuda no fim
const formaPetala = (u) => 2.05 * Math.pow(u + 0.03, 0.62) * Math.pow(1 - u, 0.8);

function corPetala(u, v) {
  const av = Math.abs(v);
  let c = 1.7 - 1.1 * Math.pow(u, 1.5); // base clara, ponta rosa forte
  c *= 0.96 + 0.06 * Math.cos(v * 18); // nervuras no comprimento
  if (av > 0.93) c *= 1.7; // borda iluminada
  else if (av > 0.8) c *= 0.42;
  return c;
}

function desenhar(abertura, tempo, caracteres) {
  const { ponto, fio } = motor;
  motor.iniciar(mix(0.42, 0.6, suave(abertura)));
  const giro = tempo * 0.22;
  const boia = Math.sin(tempo * 0.9) * 0.025; // sobe e desce com a água

  // água: só as cristas das ondas aparecem
  for (let r = 0.1; r < 1.46; r += 0.014) {
    const fase = r * 21 - tempo * 1.6;
    const crista = Math.sin(fase);
    if (crista < 0.5) continue;
    const passo = 0.015 / r;
    for (let g = 0; g < 6.28; g += passo) {
      // falhas no anel deixam a onda natural
      if (Math.sin(g * 5 + r * 9) + Math.sin(g * 3 - r * 14 + tempo * 0.3) < -0.35) continue;
      const incl = -0.35 * Math.cos(fase);
      ponto(Math.cos(g) * r, NIVEL - 0.03, Math.sin(g) * r, Math.cos(g) * incl, 0.94, Math.sin(g) * incl, 0.5 + 0.6 * (crista - 0.5), AGUA);
    }
  }

  // folhas redondas, com um corte até o centro
  FOLHAS.forEach((f, i) => {
    const g = f.g + giro;
    const cx = Math.cos(g) * f.dist;
    const cz = Math.sin(g) * f.dist;
    const y0 = NIVEL + 0.01 + Math.sin(tempo * 0.9 + i * 2) * 0.012;
    for (let r = 0; r <= f.raio; r += 0.013) {
      const u = r / f.raio;
      for (let w = 0.16; w < 6.12; w += 0.013 / Math.max(r, 0.03)) {
        const raioVivo = Math.cos(w * 13);
        let cor = 0.66 + 0.12 * u;
        if (raioVivo > 0.93 - 0.1 * (1 - u)) cor = 1.05; // nervuras saindo do centro
        if (u > 0.94) cor = 1.25;
        if (r < 0.04) cor = 1.3;
        const x = cx + Math.cos(w + g) * r;
        const z = cz + Math.sin(w + g) * r;
        const borda = 0.07 * Math.pow(u, 6); // beirada levantada
        ponto(x, y0 + borda, z, -Math.cos(w + g) * 0.4 * u ** 4, 1, -Math.sin(w + g) * 0.4 * u ** 4, cor, VERDE);
      }
    }
  });

  // caule curto, da água até a flor
  for (let y = NIVEL; y <= 0.02 + boia; y += 0.015)
    for (let w = 0; w < 6.28; w += 0.2) ponto(Math.cos(w) * 0.07, y, Math.sin(w) * 0.07, Math.cos(w), 0, Math.sin(w), 0.9, VERDE);

  // pétalas: as de fora abrem primeiro
  CAMADAS.forEach((c, i) => {
    const a = suave(abertura * 1.6 - i * 0.2);
    for (let q = 0; q < c.n; q++) {
      const g = (q / c.n) * Math.PI * 2 + c.giro + giro;
      const R = [Math.cos(g), 0, Math.sin(g)];
      const varia = Math.sin(q * 4.7 + i * 2);
      lamina(motor, [R[0] * 0.05, boia + i * 0.012, R[2] * 0.05], CIMA, R, [-R[2], 0, R[0]], {
        comp: c.comp * (1 + 0.04 * varia) * mix(0.92, 1, a),
        larg: c.larg * mix(0.85, 1, a),
        forma: formaPetala,
        angulo: (u) => mix(0.82 - 0.06 * i - 1.35 * u, c.base + 0.05 * varia + (c.ponta - c.base) * u, a),
        relevo: (u, v) => [0.17 * v * v * formaPetala(u), 0.6 * v],
        passos: 60,
        lados: 42,
        cor: (u, v) => corPetala(u, v) * (0.8 + 0.13 * i), // por dentro, mais clara
        material: () => PETALA,
      });
    }
  });

  // miolo: receptáculo dourado, com furinhos, e uma coroa de estames
  const m = suave(abertura * 1.6 - 0.5);
  if (m > 0.03) {
    const topo = boia + 0.36 * m;
    for (let h = 0; h <= 1; h += 0.05) {
      const r = mix(0.08, 0.19, h) * m;
      for (let w = 0; w < 6.28; w += 0.08) ponto(Math.cos(w) * r, boia + 0.05 + (topo - boia - 0.05) * h, Math.sin(w) * r, Math.cos(w), -0.3, Math.sin(w), 0.7, MIOLO);
    }
    for (let r = 0; r <= 0.19; r += 0.01)
      for (let w = 0; w < 6.28; w += 0.01 / Math.max(r, 0.02)) {
        const x = Math.cos(w + giro) * r;
        const z = Math.sin(w + giro) * r;
        // furos: um no centro e sete em volta
        const anel = Math.abs(r - 0.12) < 0.03 && Math.cos(w * 7) > 0.35;
        ponto(x * m, topo, z * m, 0, 1, 0, r < 0.03 || anel ? 0.3 : 1.1, MIOLO);
      }
    for (let q = 0; q < 44; q++) {
      const g = q * 2.39996 + giro;
      const abre = 0.42 + 0.3 * ((q % 5) / 4);
      const comp = (0.4 + 0.07 * Math.sin(q * 3.1)) * m;
      const T = [Math.sin(abre) * Math.cos(g), Math.cos(abre), Math.sin(abre) * Math.sin(g)];
      for (let t = 0; t <= 1; t += 0.04) {
        const d = comp * t;
        const ponta = t > 0.75;
        for (const o of ponta ? [-0.012, 0, 0.012] : [0])
          fio(Math.cos(g) * 0.08 + T[0] * d + o, boia + 0.05 + T[1] * d, Math.sin(g) * 0.08 + T[2] * d, T[0], T[1], T[2], ponta ? 1.4 : 0.75, MIOLO);
      }
    }
  }

  return motor.finalizar(caracteres);
}

export default function LotusAscii(props) {
  return (
    <TelaAscii
      rotulo="Flor de lótus feita de caracteres"
      desenhar={desenhar}
      cores={motor.cores}
      colunas={COLUNAS}
      {...props}
    />
  );
}
