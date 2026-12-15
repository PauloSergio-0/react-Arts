import TelaAscii from "../components/TelaAscii.jsx";
import { criarMotor, mix, suave } from "./motor3d.js";

// Violeta (Saintpaulia, a violeta de vaso): roseta de folhas aveludadas,
// um buquê de flores de cinco pétalas e um vasinho de barro.

const COLUNAS = 160; // nível de detalhe
const PETALA = 0;
const MIOLO = 1;
const VERDE = 2;
const BARRO = 3;
const motor = criarMotor({
  colunas: COLUNAS,
  centro: 0.46,
  materiais: [
    ["#3a0ca3", "#5a16d6", "#7a1fff", "#9747ff", "#ab69ff", "#c79bff"],
    ["#ff9d00", "#ffe23d"],
    ["#0a5c28", "#0f9440", "#25d95a", "#8dff7a"],
    ["#7a2a12", "#b5431c", "#ea6a30", "#ffa267"],
  ],
});

const FLORES = 10;
const AUREO = 2.39996; // ângulo áureo: espalha sem alinhar
const BASE = -0.55; // altura da terra

// Superfície que nasce em O, abre de A (eixo) para R (fora) e tem largura em S
function lamina(O, A, R, S, { comp, larg, forma, angulo, ondas, passos, lados, cor, material }) {
  let ea = 0;
  let er = 0;
  for (let i = 0; i <= passos; i++) {
    const u = i / passos;
    const ang = angulo(u);
    const ca = Math.cos(ang);
    const sa = Math.sin(ang);
    ea += (ca * comp) / passos;
    er += (sa * comp) / passos;
    const w = larg * forma(u);
    for (let j = 0; j <= lados; j++) {
      const v = (j / lados) * 2 - 1;
      const [alto, incl] = ondas(u, v); // deslocamento e inclinação da normal
      const pa = ea + sa * alto;
      const pr = er - ca * alto;
      const nx = sa * A[0] - ca * R[0] - incl * S[0];
      const ny = sa * A[1] - ca * R[1] - incl * S[1];
      const nz = sa * A[2] - ca * R[2] - incl * S[2];
      const m = Math.hypot(nx, ny, nz) || 1;
      motor.ponto(
        O[0] + A[0] * pa + R[0] * pr + S[0] * w * v,
        O[1] + A[1] * pa + R[1] * pr + S[1] * w * v,
        O[2] + A[2] * pa + R[2] * pr + S[2] * w * v,
        nx / m, ny / m, nz / m, cor(u, v), material
      );
    }
  }
}

const formaPetala = (u) => Math.pow(Math.sin(Math.PI * Math.pow(0.05 + u * 0.93, 1.35)), 0.55);
const formaFolha = (u) => (u < 0.22 ? 0.12 : Math.pow(Math.sin(Math.PI * (0.06 + ((u - 0.22) / 0.78) * 0.92)), 0.55));

function corPetala(u, v) {
  const av = Math.abs(v);
  let c = 0.3 + 0.85 * Math.pow(u, 0.8); // garganta escura, ponta clara
  c *= 0.93 + 0.09 * Math.cos(v * 16 * (1 - 0.3 * u)); // nervuras
  if (u > 0.94) c *= 1.2; // ponta clara
  else if (av > 0.88) c *= 0.55; // vão entre as pétalas
  return c;
}

function corFolha(u, v) {
  const av = Math.abs(v);
  if (av < 0.05) return 1.3; // nervura central
  const lateral = Math.cos((u * 7 - av * 1.6) * Math.PI * 2);
  let c = 0.74 + (lateral > 0.8 ? 0.4 : 0.08 * lateral);
  if (av > 0.93 || u > 0.97) c *= 1.3;
  return c;
}

function vaso() {
  const anel = (y, r, ny, cor) => {
    const n = Math.ceil(r * 400);
    for (let i = 0; i < n; i++) {
      const g = (i / n) * Math.PI * 2;
      const h = Math.hypot(1, ny);
      motor.ponto(Math.cos(g) * r, y, Math.sin(g) * r, Math.cos(g) / h, ny / h, Math.sin(g) / h, cor, BARRO);
    }
  };
  for (let y = -1.42; y <= BASE - 0.16; y += 0.016) {
    const t = (y + 1.42) / 0.71;
    anel(y, mix(0.4, 0.57, t), -0.24, Math.abs(t - 0.45) < 0.03 ? 0.6 : 0.95); // corpo com um friso
  }
  for (let y = BASE - 0.17; y <= BASE + 0.04; y += 0.016) anel(y, 0.65, 0, 1.05); // aba
  for (let r = 0.5; r <= 0.65; r += 0.012) anel(BASE + 0.04, r, 8, 1.1); // topo da aba
}

function desenhar(abertura, tempo, caracteres) {
  motor.iniciar(mix(0.42, 0.56, suave(abertura)));
  const giro = tempo * 0.25;
  const vento = Math.sin(tempo * 0.9) * 0.02;
  const cresce = suave(abertura * 1.8);

  vaso();

  // roseta de folhas em dois andares
  for (let i = 0; i < 15; i++) {
    const fora = i < 9;
    const g = (fora ? (i / 9) * Math.PI * 2 : ((i - 9) / 6) * Math.PI * 2 + 0.35) + giro;
    const R = [Math.cos(g), 0, Math.sin(g)];
    lamina([R[0] * 0.08, BASE + (fora ? 0.06 : 0.12), R[2] * 0.08], [0, 1, 0], R, [-R[2], 0, R[0]], {
      comp: (fora ? 1.1 + 0.08 * (i % 2) : 0.82) * mix(0.88, 1, cresce),
      larg: fora ? 0.31 : 0.26,
      forma: formaFolha,
      angulo: (u) => (fora ? 1.12 + 0.75 * u * u : 0.8 + 0.7 * u),
      ondas: (u, v) => [0.07 * v * v + 0.012 * Math.cos((u * 7 - Math.abs(v) * 1.6) * 6.28), 0.45 * v],
      passos: 62,
      lados: 44,
      cor: corFolha,
      material: VERDE,
    });
  }

  for (let i = 0; i < FLORES; i++) {
    // as do centro abrem primeiro
    const a = suave(abertura * 1.7 - (i / FLORES) * 0.65);
    const g = i * AUREO + giro;
    const raio = 0.98 * Math.sqrt((i + 0.25) / FLORES);
    const cg = Math.cos(g);
    const sg = Math.sin(g);
    const sobe = mix(0.62, 1, a);
    const O = [cg * raio * mix(0.7, 1, a) + vento, BASE + (1.08 + 0.1 * (i % 3) - 0.48 * raio * raio) * sobe, sg * raio * mix(0.7, 1, a)];

    // cabinho curvo, da terra até a flor
    for (let t = 0; t <= 1; t += 0.012) {
      const x = O[0] * t * t;
      const y = mix(BASE, O[1], t);
      const z = O[2] * t * t;
      for (const o of [-0.016, 0, 0.016]) motor.fio(x + o, y, z, 0, 1, 0, 0.9, VERDE);
    }

    // a flor olha para fora e para cima
    const inc = 0.12 + raio * 1.0;
    const A = [Math.sin(inc) * cg, Math.cos(inc), Math.sin(inc) * sg];
    const B = [Math.cos(inc) * cg, -Math.sin(inc), Math.cos(inc) * sg];
    const C = [-sg, 0, cg];
    for (let p = 0; p < 5; p++) {
      const f = (p / 5) * Math.PI * 2;
      const cf = Math.cos(f);
      const sf = Math.sin(f);
      const baixo = 1 + 0.16 * cf; // as três de baixo são maiores
      const alturaP = 0.012 * ((p * 2) % 5); // uma por cima da outra
      const Op = [0, 1, 2].map((k) => O[k] + A[k] * alturaP);
      lamina(
        Op, A,
        [0, 1, 2].map((k) => B[k] * cf + C[k] * sf),
        [0, 1, 2].map((k) => C[k] * cf - B[k] * sf),
        {
          comp: 0.345 * baixo * mix(0.6, 1, a),
          larg: 0.138 * baixo * mix(0.55, 1, a),
          forma: formaPetala,
          angulo: (u) => mix(0.5 - 1.1 * u, 1.15 + 0.6 * u, a),
          ondas: (u, v) => [0.03 * a * u * u * Math.sin(v * 5 + p * 2), 0.35 * v * a + 0.25 * a * u * Math.cos(v * 5 + p * 2)],
          passos: 32,
          lados: 26,
          cor: corPetala,
          material: PETALA,
        }
      );
    }

    // miolo: dois grãos amarelos
    if (a > 0.35)
      for (const lado of [-1, 1])
        for (let h = 0; h <= 1; h += 0.12)
          for (let w = 0; w < 6.28; w += 0.5) {
            const r = 0.034 * Math.sqrt(1 - h * h) * a;
            const e = lado * 0.026 + Math.cos(w) * r;
            const b = Math.sin(w) * r;
            const n = [0, 1, 2].map((k) => A[k] * h + C[k] * Math.cos(w) * 0.6 + B[k] * Math.sin(w) * 0.6);
            const s = 0.07 + h * 0.05;
            motor.ponto(O[0] + A[0] * s + C[0] * e + B[0] * b, O[1] + A[1] * s + C[1] * e + B[1] * b, O[2] + A[2] * s + C[2] * e + B[2] * b, n[0], n[1], n[2], 1.3, MIOLO);
          }
  }

  return motor.finalizar(caracteres);
}

export default function VioletaAscii(props) {
  return (
    <TelaAscii
      rotulo="Violeta no vaso feita de caracteres"
      desenhar={desenhar}
      cores={motor.cores}
      colunas={COLUNAS}
      {...props}
    />
  );
}
