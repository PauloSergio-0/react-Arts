import TelaAscii from "../components/TelaAscii.jsx";
import { criarMotor, mix, suave } from "./motor3d.js";

// Lírio-aranha-vermelho (Lycoris radiata): um buquê de flores no topo de um
// caule sem folhas, com pétalas finas que enrolam para trás e estames longos.

const COLUNAS = 160; // nível de detalhe
const PETALA = 0;
const ESTAME = 1;
const ANTERA = 2;
const VERDE = 3;
const motor = criarMotor({
  colunas: COLUNAS,
  centro: 0.53,
  materiais: [
    ["#7a0012", "#b00018", "#e0001f", "#ff1730", "#ff3038", "#ff5f58"],
    ["#c2183a", "#ff3048", "#ff6e68"],
    ["#e08a1a", "#ffd257"],
    ["#0a6b2c", "#10a843", "#2bea62", "#a0ff80"],
  ],
});

const FLORES = 6;
const PETALAS = 6; // por flor
const COMP_PETALA = 1.0;
const COMP_ESTAME = 1.22;
const PASSOS = 78; // amostras no comprimento da pétala
const LADOS = 10; // amostras na largura

// Perto da câmera fica mais claro, longe mais escuro: separa as flores
const distancia = (z) => mix(0.5, 1.75, suave((z + 0.75) / 1.6));

function desenhar(abertura, tempo, caracteres) {
  const { ponto, fio } = motor;
  motor.iniciar(mix(0.1, 0.3, suave(abertura)));
  const giro = tempo * 0.25;
  const vento = Math.sin(tempo * 0.9) * 0.03;
  const bx = (y) => vento * (y + 2); // balanço
  const curva = (y) => 0.07 * Math.sin(y * 1.3);

  for (let q = 0; q < FLORES; q++) {
    // cada flor abre um pouco depois da outra
    const a = suave(abertura * 1.6 - ((q * 5) % FLORES) * 0.1);
    const f = (q / FLORES) * Math.PI * 2 + giro;
    const cf = Math.cos(f);
    const sf = Math.sin(f);

    // eixos da flor: A aponta para onde ela olha, B e C completam a base
    const inc = mix(0.2 + 0.1 * (q % 2), 1.22 + 0.22 * (q % 2), a);
    const A = [Math.sin(inc) * cf, Math.cos(inc), Math.sin(inc) * sf];
    const B = [Math.cos(inc) * cf, -Math.sin(inc), Math.cos(inc) * sf];
    const C = [-sf, 0, cf];

    // cabinho que liga a flor ao caule
    const cabo = mix(0.2, 0.4, a);
    for (let t = 0; t <= cabo; t += 0.008)
      for (let o = -0.024; o <= 0.025; o += 0.012)
        fio(A[0] * t + C[0] * o + bx(0), A[1] * t, A[2] * t + C[2] * o, A[0], A[1], A[2], 0.95, VERDE);
    const O = [A[0] * cabo + bx(0), A[1] * cabo, A[2] * cabo];

    // pétalas: fitas onduladas que enrolam para trás
    for (let p = 0; p < PETALAS; p++) {
      const g = (p / PETALAS) * Math.PI * 2 + q;
      const cg = Math.cos(g);
      const sg = Math.sin(g);
      const R = [0, 1, 2].map((i) => B[i] * cg + C[i] * sg); // para fora
      const S = [0, 1, 2].map((i) => C[i] * cg - B[i] * sg); // largura
      const comp = COMP_PETALA * mix(0.55 + 0.07 * (q % 3), 1, a);
      let ea = 0;
      let er = 0.02;
      for (let i = 0; i <= PASSOS; i++) {
        const u = i / PASSOS;
        const ang = mix(0.1 - 0.2 * u, 0.55 + 3.5 * Math.pow(u, 1.5), a);
        const ca = Math.cos(ang);
        const sa = Math.sin(ang);
        ea += (ca * comp) / PASSOS;
        er += (sa * comp) / PASSOS;
        const larg = mix(0.062, 0.057, a) * Math.pow(Math.sin(Math.PI * (0.1 + u * 0.89)), 0.7);
        for (let j = 0; j <= LADOS; j++) {
          const v = (j / LADOS) * 2 - 1;
          const fase = Math.sin(u * 24 + p * 2 + (v > 0 ? 1.4 : 0));
          const onda = 0.03 * a * v * v * fase; // borda crespa
          const w = larg * v;
          const incl = 0.5 * a * v * fase;
          const pa = ea - sa * onda;
          const pr = er + ca * onda;
          const n = [0, 1, 2].map((k) => -sa * A[k] + ca * R[k] - incl * S[k]);
          const m = Math.hypot(n[0], n[1], n[2]) || 1;
          let cor = 0.95 + 0.2 * u;
          if (Math.abs(v) < 0.15) cor *= 1.2; // faixa central clara
          else if (Math.abs(v) > 0.75) cor *= 0.6; // contorno
          cor *= distancia(O[2] + A[2] * pa + R[2] * pr);
          ponto(
            O[0] + A[0] * pa + R[0] * pr + S[0] * w,
            O[1] + A[1] * pa + R[1] * pr + S[1] * w,
            O[2] + A[2] * pa + R[2] * pr + S[2] * w,
            n[0] / m, n[1] / m, n[2] / m, cor, PETALA
          );
        }
      }
    }

    // estames: saem retos da flor e se curvam para cima
    for (let e = 0; e < 7; e++) {
      const estilete = e === 6; // o fio do meio é mais longo e sem antera
      const g = (e / 6) * Math.PI * 2 + q + 0.5;
      const abre = estilete ? 0 : 0.42;
      const R = [0, 1, 2].map((i) => (B[i] * Math.cos(g) + C[i] * Math.sin(g)) * abre);
      const comp = COMP_ESTAME * mix(0.35, estilete ? 1.1 : 0.94 + 0.06 * (e % 3), a);
      let [x, y, z] = O;
      let T = A;
      const passos = 110;
      for (let i = 0; i <= passos; i++) {
        const u = i / passos;
        const sobe = 1.25 * a * Math.pow(u, 1.4);
        const t = [0, 1, 2].map((k) => A[k] + R[k] * mix(0.2, 1 - 0.5 * u, a) + (k === 1 ? sobe : 0));
        const m = Math.hypot(t[0], t[1], t[2]);
        T = t.map((c) => c / m);
        x += (T[0] * comp) / passos;
        y += (T[1] * comp) / passos;
        z += (T[2] * comp) / passos;
        fio(x, y, z, T[0], T[1], T[2], (0.8 + 0.3 * u) * distancia(z + 0.2), ESTAME);
        if (u < 0.5) fio(x + 0.012, y, z, T[0], T[1], T[2], 0.7, ESTAME);
      }
      if (estilete) continue;
      // antera: bastãozinho atravessado na ponta
      for (let o = -1; o <= 1; o += 0.2)
        for (let h = -1; h <= 1; h++)
          fio(x + C[0] * o * 0.032 + T[0] * h * 0.012, y + o * 0.02 + h * 0.014, z + C[2] * o * 0.032, C[0], 0, C[2], 1.2, ANTERA);
    }
  }

  // caule liso, sem folhas: elas só nascem depois da floração
  for (let y = 0.05; y > -3; y -= 0.014) {
    const r = 0.052 + 0.035 * Math.exp(y * 14);
    for (let g = 0; g < 6.28; g += 0.16)
      ponto(curva(y) + Math.cos(g) * r + bx(y), y, Math.sin(g) * r, Math.cos(g), 0, Math.sin(g), 0.95, VERDE);
  }

  return motor.finalizar(caracteres);
}

export default function LirioAranhaAscii(props) {
  return (
    <TelaAscii
      rotulo="Lírio-aranha-vermelho feito de caracteres"
      desenhar={desenhar}
      cores={motor.cores}
      colunas={COLUNAS}
      {...props}
    />
  );
}
