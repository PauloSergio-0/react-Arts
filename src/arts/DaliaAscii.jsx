import TelaAscii from "../components/TelaAscii.jsx";
import { criarMotor, mix, suave } from "./motor3d.js";
import { corFolha, girar, lamina, somar, unitario, vetorial } from "./superficies.js";

// Dália: uma única flor em forma de pompom, com as pétalas enroladas como
// conchas e dispostas em anéis alternados, pequenas no centro e longas na borda.

const COLUNAS = 160; // nível de detalhe
const PETALA = 0;
const VERDE = 1;
const motor = criarMotor({
  colunas: COLUNAS,
  centro: 0.44,
  materiais: [
    ["#b01c00", "#e63a00", "#ff5f14", "#ff8a33", "#ffa94d", "#ffcf85"],
    ["#0a5c28", "#0f9440", "#25d95a", "#8dff7a"],
  ],
});

// anéis de pétalas, do centro (t = 0) para a borda (t = 1)
const ANEIS = [
  { n: 5, t: 0.14 },
  { n: 8, t: 0.34 },
  { n: 11, t: 0.55 },
  { n: 14, t: 0.77 },
  { n: 16, t: 1 },
];
const PETALAS = ANEIS.flatMap(({ n, t }, anel) =>
  Array.from({ length: n }, (_, q) => ({ t, g: ((q + (anel % 2) / 2) / n) * Math.PI * 2 + anel * 0.07 }))
);

// estreita na base, larga perto da ponta, com um biquinho no fim
const formaPetala = (u) => Math.pow(Math.sin(Math.PI * (0.1 + 0.89 * Math.pow(u, 1.3))), 0.7);
const formaFolha = (u) => Math.pow(Math.sin(Math.PI * (0.04 + 0.95 * Math.pow(u, 0.75))), 0.85) * (1 + 0.07 * Math.sin(u * 48));

function corPetala(u, v) {
  const av = Math.abs(v);
  let c = 0.12 + 1.15 * Math.pow(u, 1.5); // fundo escuro, ponta clara
  if (u > 0.92) c *= 1.3; // ponta iluminada
  else if (av > 0.84) c *= 0.5; // contorno separa as pétalas
  return c;
}

function desenhar(abertura, tempo, caracteres) {
  motor.iniciar(0.18);
  const { ponto, fio } = motor;
  const a = suave(abertura);
  const balanco = Math.sin(tempo * 0.9) * 0.02;

  // a flor tem frente: ela olha devagar de um lado para o outro
  const f = Math.sin(tempo * 0.45) * 0.5;
  const inc = mix(0.7, 1.24, a);
  const sf = Math.sin(f);
  const cf = Math.cos(f);
  const A = [Math.sin(inc) * sf, Math.cos(inc), Math.sin(inc) * cf];
  const B = [Math.cos(inc) * sf, -Math.sin(inc), Math.cos(inc) * cf]; // para baixo
  const C = [cf, 0, -sf]; // para o lado
  const menosB = B.map((x) => -x);
  const O = [balanco * 2, mix(0.1, 0.36, a), 0.12];

  PETALAS.forEach(({ t, g }, i) => {
    const ap = suave(abertura * 1.7 - (1 - t) * 0.7); // as de fora abrem primeiro
    const R = girar(B, C, g);
    const S = girar(C, menosB, g);
    const varia = Math.sin(i * 5.3);

    const raio = mix(0.12, 0.4, ap) * t;
    const altura = mix(0.1, 0.4, ap) * (1 - Math.pow(t, 1.6));
    const comp = mix(0.16, 0.6, t) * (1 + 0.04 * varia) * mix(mix(1, 0.72, t), 1, ap);
    const larg = mix(0.085, 0.185, t) * mix(0.85, 1, ap);
    const saida = mix(0.3, 1.62, Math.pow(t, 0.62)) + 0.03 * varia;

    lamina(motor, somar(somar(O, R, raio), A, altura), A, R, S, {
      comp,
      larg,
      forma: formaPetala,
      // a ponta volta um pouco para a frente, como uma concha
      angulo: (u) => mix(0.9 * t - 1.3 * t * u, saida + 0.2 - 0.3 * u, ap),
      relevo: (u, v) => [0.6 * larg * v * v * formaPetala(u), 0.7 * v],
      passos: Math.round(comp * 62) + 8,
      lados: Math.round(larg * 130) + 6,
      cor: (u, v) => corPetala(u, v) * (0.96 + 0.07 * varia),
      material: () => PETALA,
    });
  });

  // fundo escuro entre as pétalas, para não haver frestas
  const R0 = mix(0.12, 0.42, a);
  for (let r = 0; r <= R0; r += 0.012)
    for (let w = 0; w < 6.28; w += 0.012 / Math.max(r, 0.02)) {
      const q = somar(somar(O, A, mix(0.08, 0.3, a) * (1 - (r / R0) ** 2)), girar(B, C, w), r);
      ponto(q[0], q[1], q[2], A[0], A[1], A[2], 0.4, PETALA);
    }

  // brácteas e costas da flor
  for (let i = 0; i < 10; i++) {
    const g = ((i + 0.5) / 10) * Math.PI * 2;
    const R = girar(B, C, g);
    lamina(motor, somar(somar(O, R, mix(0.1, 0.2, a)), A, -0.08), A, R, girar(C, menosB, g), {
      comp: 0.4,
      larg: 0.1,
      forma: (u) => Math.pow(1 - u, 0.5),
      angulo: (u) => mix(0.95 - 1.2 * u, 1.85 + 0.5 * u, a),
      relevo: (u, v) => [0.02 * v * v, 0.4 * v],
      passos: 32,
      lados: 14,
      cor: (u, v) => (Math.abs(v) < 0.12 ? 1.25 : 0.85),
      material: () => VERDE,
    });
  }
  for (let r = 0; r <= 0.22; r += 0.014)
    for (let w = 0; w < 6.28; w += 0.014 / Math.max(r, 0.02)) {
      const q = somar(somar(O, A, -0.1 - 0.06 * (1 - r / 0.22)), girar(B, C, w), r);
      ponto(q[0], q[1], q[2], -A[0], -A[1], -A[2], 0.8, VERDE);
    }

  // caule
  const P0 = somar(O, A, -0.14);
  const P1 = somar(O, A, -0.6);
  const P2 = [0.12, -0.75, -0.15];
  const P3 = [-0.05, -2.4, 0];
  const noCaule = (t) => {
    const s = 1 - t;
    return [0, 1, 2].map((k) => s * s * s * P0[k] + 3 * s * s * t * P1[k] + 3 * s * t * t * P2[k] + t * t * t * P3[k]);
  };
  for (let t = 0; t <= 1; t += 0.004) {
    const q = noCaule(t);
    for (let w = 0; w < 6.28; w += 0.2)
      ponto(q[0] + Math.cos(w) * 0.055, q[1], q[2] + Math.sin(w) * 0.055, Math.cos(w), 0, Math.sin(w), 0.95, VERDE);
  }

  // um ramo de cada lado, com três folhas serrilhadas
  const cresce = mix(0.86, 1, a);
  for (const { lado, t, tam, sobe } of [
    { lado: -1, t: 0.68, tam: 0.8, sobe: 0.42 },
    { lado: 1, t: 0.77, tam: 0.76, sobe: 0.5 },
  ]) {
    const no = noCaule(t);
    const N = unitario([lado * 0.2 + 0.15 * sf, 0.45, 0.88]); // face da folha
    const L = [no[0] + lado * 0.46, no[1] + 0.2, 0.18];
    for (let s = 0; s <= 1; s += 0.015) // cabinho
      for (const o of [-0.02, 0, 0.02])
        fio(mix(no[0], L[0], s), mix(no[1], L[1], s) + o, mix(0, L[2], s), lado * 0.92, 0.4, 0, 0.95, VERDE);

    for (const { desvio, escala, recua } of [
      { desvio: 0, escala: 1, recua: 0 },
      { desvio: 1.0, escala: 0.62, recua: 0.14 },
      { desvio: -1.0, escala: 0.62, recua: 0.14 },
    ]) {
      const ang = Math.atan2(sobe + balanco * 2, 1) + desvio;
      const bruto = [lado * Math.cos(ang), Math.sin(ang), 0];
      const d = bruto[0] * N[0] + bruto[1] * N[1] + bruto[2] * N[2];
      const G = unitario(somar(bruto, N, -d));
      lamina(motor, [L[0] - lado * recua, L[1] - recua * 0.4, L[2]], N, G, vetorial(N, G), {
        comp: tam * escala * cresce,
        larg: 0.25 * tam * escala * cresce,
        forma: formaFolha,
        angulo: (u) => 1.35 + 0.5 * u,
        relevo: (u, v) => [0.06 * v * v, 0.5 * v],
        passos: Math.round(70 * escala) + 6,
        lados: Math.round(40 * escala) + 4,
        cor: corFolha,
        material: () => VERDE,
      });
    }
  }

  return motor.finalizar(caracteres);
}

export default function DaliaAscii(props) {
  return (
    <TelaAscii
      rotulo="Dália feita de caracteres"
      desenhar={desenhar}
      cores={motor.cores}
      colunas={COLUNAS}
      {...props}
    />
  );
}
