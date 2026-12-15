import TelaAscii from "../components/TelaAscii.jsx";
import { criarMotor, mix, suave } from "./motor3d.js";
import { girar, lamina, somar, unitario } from "./superficies.js";

// Amarílis (Hippeastrum): uma única flor em trombeta, vermelha com estrela
// branca, sobre um caule grosso que sai do bulbo, entre folhas em fita.

const COLUNAS = 160; // nível de detalhe
const VERMELHO = 0;
const BRANCO = 1;
const ANTERA = 2;
const VERDE = 3;
const BULBO = 4;
const motor = criarMotor({
  colunas: COLUNAS,
  centro: 0.45,
  materiais: [
    ["#8f0012", "#c4001a", "#f00020", "#ff1c30", "#ff3b3d", "#ff6a5c"],
    ["#d9788a", "#ffa9b4", "#ffdadd", "#ffffff"],
    ["#ffae00", "#ffe44d"],
    ["#0a5c28", "#0f9440", "#25d95a", "#9dff80"],
    ["#5f3216", "#965426", "#cc8040", "#f5b877"],
  ],
});

const TEPALAS = 6;
const formaTepala = (u) => 1.28 * Math.pow(Math.sin(Math.PI * (0.06 + 0.935 * Math.pow(u, 1.08))), 0.85);
// metade da largura da faixa branca: larga na garganta, some perto da ponta
const faixa = (u) => 0.4 * Math.pow(Math.max(0, 1 - u / 0.86), 0.65);

function corTepala(u, v) {
  const av = Math.abs(v);
  if (u < 0.13) return 0.85; // garganta esverdeada
  if (av < faixa(u)) return av < 0.04 ? 0.62 : 1.15; // estrela, com um risco no meio
  let c = 0.34 + 0.4 * u;
  c *= 0.94 + 0.08 * Math.cos(v * 24); // nervuras
  if (u > 0.96 || av > 0.94) c *= 1.75; // borda iluminada
  else if (av > 0.8) c *= 0.55;
  return c;
}

function desenhar(abertura, tempo, caracteres) {
  motor.iniciar(0.16);
  const { ponto, fio } = motor;
  const a = suave(abertura);
  const balanco = Math.sin(tempo * 0.9) * 0.02;

  // a flor tem frente: ela olha devagar de um lado para o outro
  const f = Math.sin(tempo * 0.45) * 0.55;
  const inc = mix(0.12, 1.36, a); // botão em pé, flor virada para a frente
  const sf = Math.sin(f);
  const cf = Math.cos(f);
  const A = [Math.sin(inc) * sf, Math.cos(inc), Math.sin(inc) * cf];
  const B = [Math.cos(inc) * sf, -Math.sin(inc), Math.cos(inc) * cf]; // para baixo
  const C = [cf, 0, -sf]; // para o lado
  const menosB = B.map((x) => -x);
  const O = [balanco * 2, mix(0.05, 0.42, a), -0.1];

  // seis tépalas: três largas atrás e três na frente
  for (let i = 0; i < TEPALAS; i++) {
    const frente = i % 2;
    const g = Math.PI + (i / TEPALAS) * Math.PI * 2;
    const ap = suave(abertura * 1.35 - (frente ? 0.2 : 0) - 0.03 * i);
    lamina(motor, somar(O, A, frente ? 0.03 : 0), A, girar(B, C, g), girar(C, menosB, g), {
      comp: (frente ? 1.14 : 1.2) * mix(0.8, 1, ap),
      larg: (frente ? 0.29 : 0.35) * mix(0.5, 1, ap),
      forma: formaTepala,
      // sai em tubo e se vira para fora na ponta
      angulo: (u) => mix(0.32 - 0.55 * u, 0.42 + 1.42 * Math.pow(u, 0.85), ap),
      relevo: (u, v) => [
        ap * (0.06 * v * v + 0.03 * u * u * Math.sin(v * 6 + i * 2)),
        0.4 * v + ap * 0.35 * u * Math.cos(v * 6 + i * 2),
      ],
      passos: 92,
      lados: 62,
      cor: corTepala,
      material: (u, v) => (u < 0.13 ? VERDE : Math.abs(v) < faixa(u) ? BRANCO : VERMELHO),
    });
  }

  // estames: descem um pouco e se curvam para cima na ponta
  const m = suave(abertura * 1.6 - 0.5);
  if (m > 0.02) {
    for (let i = 0; i < 7; i++) {
      const pistilo = i === 6; // o mais longo, com a ponta em três
      const R = girar(B, C, (i / 6) * Math.PI * 2 + 0.5);
      const comp = (pistilo ? 1.08 : 0.86 + 0.05 * (i % 3)) * m;
      let q = somar(O, A, 0.08);
      let T = A;
      for (let s = 0; s <= 1; s += 0.012) {
        const desce = 0.75 * Math.sin(Math.PI * Math.min(1, s * 1.15)) - 0.95 * Math.pow(s, 3);
        T = unitario([0, 1, 2].map((k) => A[k] + R[k] * (pistilo ? 0 : 0.24 * (1 - 0.6 * s)) - (k === 1 ? desce : 0)));
        q = somar(q, T, comp * 0.012);
        for (const o of [-0.009, 0.009]) fio(q[0] + o, q[1], q[2], T[0], T[1], T[2], 0.95 + 0.35 * s, BRANCO);
      }
      if (pistilo) {
        for (let k = 0; k < 3; k++) {
          const D = girar(B, C, k * 2.094);
          for (let d = 0; d < 0.07; d += 0.008) fio(q[0] + D[0] * d, q[1] + D[1] * d, q[2] + D[2] * d + d * 0.4, D[0], D[1], D[2], 1.3, BRANCO);
        }
      } else {
        // antera: meia-lua amarela atravessada na ponta
        for (let o = -1; o <= 1; o += 0.12)
          for (let h = -1; h <= 1; h += 0.5)
            ponto(q[0] + C[0] * o * 0.055, q[1] - 0.02 * o * o + h * 0.02, q[2] + C[2] * o * 0.055 + 0.02, -0.4, 0.6 + h * 0.4, 0.7, 1.2, ANTERA);
      }
    }
  }

  // base verde da flor
  for (let d = -0.2; d <= 0.04; d += 0.012) {
    const r = 0.085 + 0.03 * Math.sin(((d + 0.2) / 0.24) * Math.PI);
    for (let w = 0; w < 6.28; w += 0.14) {
      const n = girar(B, C, w);
      const q = somar(somar(O, A, d), n, r);
      ponto(q[0], q[1], q[2], n[0], n[1], n[2], 0.95, VERDE);
    }
  }

  // caule grosso, do bulbo até a flor
  const P0 = somar(O, A, -0.18);
  const P1 = somar(O, A, -0.55);
  const P2 = [0.05, -0.6, -0.2];
  const P3 = [0, -1.5, -0.05];
  for (let t = 0; t <= 1; t += 0.004) {
    const s = 1 - t;
    const q = [0, 1, 2].map((k) => s * s * s * P0[k] + 3 * s * s * t * P1[k] + 3 * s * t * t * P2[k] + t * t * t * P3[k]);
    const r = mix(0.075, 0.1, t);
    for (let w = 0; w < 6.28; w += 0.12)
      ponto(q[0] + Math.cos(w) * r, q[1], q[2] + Math.sin(w) * r, Math.cos(w), 0, Math.sin(w), 0.95, VERDE);
  }

  // folhas em fita, arqueadas para os lados
  const cresce = mix(0.75, 1, a);
  for (const { g, comp, arco } of [
    { g: 0.62, comp: 1.55, arco: 1.75 },
    { g: 2.55, comp: 1.7, arco: 1.65 },
    { g: -0.5, comp: 1.35, arco: 1.6 },
    { g: 3.7, comp: 1.3, arco: 1.9 },
  ]) {
    const R = [Math.cos(g), 0, Math.sin(g)];
    lamina(motor, [R[0] * 0.07, -1.5, R[2] * 0.07], [0, 1, 0], R, [-R[2], 0, R[0]], {
      comp: comp * cresce,
      larg: 0.15,
      forma: (u) => Math.pow(1 - Math.pow(u, 4), 0.6) * (0.8 + 0.2 * u),
      angulo: (u) => 0.18 + arco * u * u + balanco,
      relevo: (u, v) => [0.035 * v * v, 0.6 * v],
      passos: 84,
      lados: 22,
      cor: (u, v) => (Math.abs(v) < 0.1 ? 0.6 : Math.abs(v) > 0.85 ? 1.3 : 0.9 + 0.1 * Math.cos(v * 16)),
      material: () => VERDE,
    });
  }

  // bulbo: cascas marrons com riscos que se juntam no alto
  for (let h = 0; h <= 1; h += 0.012) {
    const y = mix(-2.0, -1.36, h);
    const r = 0.37 * Math.pow(Math.sin(Math.PI * (0.12 + 0.8 * Math.pow(h, 0.8))), 0.75) + 0.02;
    for (let w = 0; w < 6.28; w += 0.028) {
      const risco = Math.cos(w * 15 + Math.sin(h * 6) * 0.8);
      ponto(Math.cos(w) * r, y, Math.sin(w) * r - 0.02, Math.cos(w), (h - 0.45) * 1.3, Math.sin(w), risco > 0.8 ? 0.5 : 1, BULBO);
    }
  }

  return motor.finalizar(caracteres);
}

export default function AmarilisAscii(props) {
  return (
    <TelaAscii
      rotulo="Amarílis feita de caracteres"
      desenhar={desenhar}
      cores={motor.cores}
      colunas={COLUNAS}
      {...props}
    />
  );
}
