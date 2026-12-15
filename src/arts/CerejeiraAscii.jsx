import TelaAscii from "../components/TelaAscii.jsx";
import { criarMotor, mix, suave } from "./motor3d.js";
import { corFolha, girar, lamina, somar, unitario, vetorial } from "./superficies.js";

// Flor de cerejeira (sakura): uma única flor de cinco pétalas com a ponta
// recortada e muitos estames finos, presa a um galho.

const COLUNAS = 160; // nível de detalhe
const PETALA = 0;
const ESTAME = 1;
const ANTERA = 2;
const VERDE = 3;
const MADEIRA = 4;
const motor = criarMotor({
  colunas: COLUNAS,
  centro: 0.45,
  materiais: [
    ["#c72c68", "#ec4a86", "#ff6ea2", "#ff92bb", "#ffb3d0", "#ffd6e6"],
    ["#e0115f", "#ff4f8b", "#ffe0ea"],
    ["#ffae00", "#ffe44d"],
    ["#0f6b30", "#1ba84a", "#4fe070", "#b0ff8f"],
    ["#5a3020", "#87492d", "#b87043", "#eaa876"],
  ],
});

const ESTAMES = 24;
const AUREO = 2.39996;

const formaPetala = (u) => Math.pow(Math.sin(Math.PI * (0.04 + 0.8 * Math.pow(u, 1.35))), 0.62);
const formaFolha = (u) => Math.pow(Math.sin(Math.PI * (0.04 + 0.95 * Math.pow(u, 0.8))), 0.8) * (1 + 0.05 * Math.sin(u * 70));
// recorte em V no meio da ponta e cantos arredondados
const recorte = (v) => 0.2 * Math.max(0, 1 - Math.abs(v) / 0.38) + 0.13 * v * v * v * v;

function corPetala(u, v) {
  const av = Math.abs(v);
  let c = 0.24 + 0.46 * u; // centro rosa forte, ponta clara
  const ramo = Math.cos(v * 20 * (1 - 0.35 * u)); // nervuras abertas em leque
  if (ramo > 0.85 && u < 0.85) c *= 0.84;
  if (u > 0.96 || av > 0.95) c *= 1.75; // borda iluminada
  else if (av > 0.82) c *= 0.62; // sombra junto da borda
  return c;
}

function desenhar(abertura, tempo, caracteres) {
  motor.iniciar(0.18);
  const { ponto, fio } = motor;
  const a = suave(abertura);
  const balanco = Math.sin(tempo * 0.9) * 0.02;

  // a flor tem frente: ela olha devagar de um lado para o outro
  const f = Math.sin(tempo * 0.45) * 0.5;
  const inc = mix(0.75, 1.3, a);
  const sf = Math.sin(f);
  const cf = Math.cos(f);
  const A = [Math.sin(inc) * sf, Math.cos(inc), Math.sin(inc) * cf];
  const B = [Math.cos(inc) * sf, -Math.sin(inc), Math.cos(inc) * cf]; // para baixo
  const C = [cf, 0, -sf]; // para o lado
  const menosB = B.map((x) => -x);
  const O = [balanco * 2, mix(0.05, 0.36, a), 0.3];

  // cinco pétalas, uma apontada para cima
  for (let i = 0; i < 5; i++) {
    const g = Math.PI + (i / 5) * Math.PI * 2;
    const ap = suave(abertura * 1.4 - ((i * 2) % 5) * 0.09);
    lamina(motor, somar(O, A, 0.014 * ((i * 2) % 5)), A, girar(B, C, g), girar(C, menosB, g), {
      comp: 0.98 * mix(0.6, 1, ap),
      larg: 0.37 * mix(0.6, 1, ap),
      forma: formaPetala,
      ponta: recorte,
      angulo: (u) => mix(0.95 - 1.75 * u, 1.05 + 0.6 * u, ap),
      relevo: (u, v) => [
        ap * 0.035 * u * u * Math.sin(v * 5 + i * 2) + 0.07 * v * v,
        ap * 0.4 * u * Math.cos(v * 5 + i * 2) + 0.6 * v,
      ],
      passos: 86,
      lados: 78,
      cor: corPetala,
      material: () => PETALA,
    });
  }

  // estames: fios finos abertos em leque, com anteras amarelas
  const m = suave(abertura * 1.6 - 0.45);
  if (m > 0.02) {
    for (let i = 0; i < ESTAMES; i++) {
      const t = (i + 0.5) / ESTAMES;
      const R = girar(B, C, i * AUREO);
      const abre = mix(0.15, 0.95, Math.sqrt(t)) * m;
      const comp = (0.46 + 0.12 * Math.sin(i * 5.1)) * m;
      let q = somar(O, A, 0.05);
      for (let s = 0; s <= 1; s += 0.03) {
        const ang = abre * (1.15 - 0.35 * s); // curva de leve para a frente
        const T = somar(A.map((x) => x * Math.cos(ang)), R, Math.sin(ang));
        q = somar(q, T, comp * 0.03);
        fio(q[0], q[1], q[2], T[0], T[1], T[2], 0.9 + 0.6 * s, ESTAME);
      }
      for (let w = 0; w < 6.28; w += 0.7)
        for (let h = -1; h <= 1; h += 0.5) {
          const r = 0.026 * Math.sqrt(1 - h * h * 0.8);
          const n = [Math.cos(w) * r, h * 0.026, Math.sin(w) * r];
          ponto(q[0] + n[0], q[1] + n[1], q[2] + n[2], n[0] * 38, n[1] * 38, n[2] * 38, 1.15, ANTERA);
        }
    }
  }

  // cálice atrás da flor
  for (let i = 0; i < 5; i++) {
    const g = Math.PI + ((i + 0.5) / 5) * Math.PI * 2;
    lamina(motor, somar(O, A, -0.05), A, girar(B, C, g), girar(C, menosB, g), {
      comp: 0.36,
      larg: 0.1,
      forma: (u) => Math.pow(1 - u, 0.55),
      angulo: (u) => mix(0.95 - 0.9 * u, 1.75 + 0.3 * u, a),
      relevo: (u, v) => [0.02 * v * v, 0.4 * v],
      passos: 32,
      lados: 14,
      cor: () => 0.85,
      material: () => VERDE,
    });
  }

  // galho: sobe em diagonal, afina e tem casca marcada por anéis
  const noGalho = (t) => [
    mix(-1.5, 1.5, t),
    -1.5 + 0.62 * t + 0.1 * Math.sin(t * 7) + balanco * t,
    -0.12 + 0.08 * Math.sin(t * 5),
  ];
  for (let t = 0; t <= 1; t += 0.0045) {
    const q = noGalho(t);
    const T = unitario(somar(noGalho(t + 0.01), q, -1));
    const U = unitario(vetorial(T, [0, 0, 1]));
    const V = vetorial(T, U);
    const nodo = Math.exp(-Math.pow((t - 0.55) * 22, 2)) * 0.035 + Math.exp(-Math.pow((t - 0.2) * 26, 2)) * 0.025;
    const r = mix(0.135, 0.06, t) + nodo + 0.005 * Math.sin(t * 90);
    for (let w = 0; w < 6.28; w += 0.1) {
      const n = girar(U, V, w);
      const anel = Math.sin(t * 150 + Math.sin(w * 2) * 1.5) > 0.75 ? 0.55 : 1;
      ponto(q[0] + n[0] * r, q[1] + n[1] * r, q[2] + n[2] * r, n[0], n[1], n[2], 1.05 * anel, MADEIRA);
    }
  }

  // cabinho da flor: sai do nó do galho
  const P0 = somar(O, A, -0.06);
  const P1 = somar(O, A, -0.5);
  const P3 = noGalho(0.55);
  const P2 = [P3[0] + 0.03, P3[1] + 0.45, P3[2]];
  for (let t = 0; t <= 1; t += 0.006) {
    const s = 1 - t;
    const q = [0, 1, 2].map((k) => s * s * s * P0[k] + 3 * s * s * t * P1[k] + 3 * s * t * t * P2[k] + t * t * t * P3[k]);
    const r = 0.034 + 0.03 * Math.exp(-t * 14) + 0.025 * Math.exp(-(1 - t) * 16);
    for (let w = 0; w < 6.28; w += 0.3)
      ponto(q[0] + Math.cos(w) * r, q[1], q[2] + Math.sin(w) * r, Math.cos(w), 0, Math.sin(w), 1, VERDE);
  }

  // duas folhas novas no galho
  for (const { t, lado, tam, sobe } of [
    { t: 0.2, lado: -1, tam: 0.62, sobe: 0.95 },
    { t: 0.84, lado: 1, tam: 0.56, sobe: 0.75 },
  ]) {
    const N = unitario([lado * 0.3 + 0.15 * sf, 0.35, 0.9]); // face da folha
    const bruto = [lado * 0.75, sobe + balanco * 2, 0];
    const d = bruto[0] * N[0] + bruto[1] * N[1] + bruto[2] * N[2];
    const G = unitario(somar(bruto, N, -d));
    const L = somar(noGalho(t), [0, 0.06, 0.1], 1);
    lamina(motor, L, N, G, vetorial(N, G), {
      comp: tam * mix(0.8, 1, a),
      larg: 0.19 * tam * 1.25,
      forma: formaFolha,
      angulo: (u) => 1.3 + 0.6 * u,
      relevo: (u, v) => [0.07 * v * v, 0.6 * v],
      passos: 60,
      lados: 30,
      cor: corFolha,
      material: () => VERDE,
    });
  }

  return motor.finalizar(caracteres);
}

export default function CerejeiraAscii(props) {
  return (
    <TelaAscii
      rotulo="Flor de cerejeira feita de caracteres"
      desenhar={desenhar}
      cores={motor.cores}
      colunas={COLUNAS}
      {...props}
    />
  );
}
