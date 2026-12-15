import TelaAscii from "../components/TelaAscii.jsx";
import { criarMotor, mix, suave } from "./motor3d.js";
import { corFolha, formaCoracao, girar, lamina, somar, unitario, vetorial } from "./superficies.js";

// Girassol: uma única flor grande, com duas camadas de pétalas e sementes
// dispostas no ângulo áureo, como na planta de verdade.

const COLUNAS = 160; // nível de detalhe
const PETALA = 0;
const SEMENTE = 1;
const VERDE = 2;
const motor = criarMotor({
  colunas: COLUNAS,
  centro: 0.44,
  materiais: [
    ["#b85400", "#e88300", "#ffae00", "#ffc800", "#ffdf2b", "#fff17a"],
    ["#6b2a08", "#8a3c0c", "#b85a12", "#f59a2e"],
    ["#0a5c28", "#0f9440", "#25d95a", "#8dff7a"],
  ],
});

const PETALAS = 15; // por camada
const SEMENTES = 170;
const AUREO = 2.39996;
const RAIO = 0.43; // do miolo

const formaPetala = (u) => Math.pow(Math.sin(Math.PI * (0.1 + 0.89 * Math.pow(u, 0.85))), 0.75);

function corPetala(u, v) {
  const av = Math.abs(v);
  let c = 0.58 + 0.62 * Math.pow(u, 0.8); // base alaranjada, ponta clara
  c *= 0.92 + 0.12 * Math.cos(v * 13); // sulcos no comprimento
  if (av > 0.84) c *= 0.42; // contorno separa as pétalas
  return c;
}

function desenhar(abertura, tempo, caracteres) {
  motor.iniciar(0.16);
  const { ponto } = motor;
  const a = suave(abertura);
  const balanco = Math.sin(tempo * 0.9) * 0.02;

  // a flor tem frente: ela olha devagar de um lado para o outro
  const f = Math.sin(tempo * 0.45) * 0.5;
  const inc = mix(1.15, 1.36, a);
  const sf = Math.sin(f);
  const cf = Math.cos(f);
  const A = [Math.sin(inc) * sf, Math.cos(inc), Math.sin(inc) * cf];
  const B = [Math.cos(inc) * sf, -Math.sin(inc), Math.cos(inc) * cf]; // para baixo
  const C = [cf, 0, -sf]; // para o lado
  const menosB = B.map((x) => -x);
  const O = [balanco * 2, mix(0.2, 0.38, a), 0.15];
  const raio = RAIO * mix(0.62, 1, a);

  // pétalas: i par na frente, ímpar atrás; no botão, dobram sobre o miolo
  for (let i = 0; i < PETALAS * 2; i++) {
    const atras = i % 2;
    const g = (i / (PETALAS * 2)) * Math.PI * 2;
    const varia = Math.sin(i * 7.3); // nenhuma fica igual à outra
    const ap = suave(abertura * 1.35 - 0.3 * (0.5 + 0.5 * Math.sin(i * 2.1)));
    const R = girar(B, C, g);
    const S = girar(C, menosB, g);
    lamina(motor, somar(somar(O, R, raio * 0.93), A, atras ? -0.05 : 0.01), A, R, S, {
      comp: (atras ? 0.66 : 0.6) * (1 + 0.07 * varia) * mix(0.62, 1, ap),
      larg: 0.155 * mix(0.7, 1, ap),
      forma: formaPetala,
      angulo: (u) => mix(-0.25 - 1.15 * u, 1.2 + (atras ? 0.35 : 0.15) + (0.35 + 0.2 * varia) * u, ap),
      relevo: (u, v) => [0.035 * v * v, 0.4 * v + 0.1 * varia],
      passos: 46,
      lados: 24,
      cor: (u, v) => corPetala(u, v) * (atras ? 0.55 : 1),
      material: () => PETALA,
    });
  }

  // miolo: cúpula escura coberta de sementes
  const cupula = (r) => 0.05 + 0.13 * (1 - (r / raio) * (r / raio));
  const noMiolo = (r, g, alto, cor) => {
    const lado = girar(B, C, g);
    const q = somar(somar(O, A, cupula(r) + alto), lado, r);
    const n = unitario(somar(A, lado, (0.8 * r) / raio));
    ponto(q[0], q[1], q[2], n[0], n[1], n[2], cor, SEMENTE);
  };
  for (let r = 0; r <= raio; r += 0.012)
    for (let g = 0; g < 6.28; g += 0.012 / Math.max(r, 0.02)) noMiolo(r, g, 0, 0.2);
  for (let n = 0; n < SEMENTES; n++) {
    const t = Math.sqrt((n + 0.5) / SEMENTES);
    const r = t * raio * 0.98;
    const g = n * AUREO;
    // centro escuro, meio marrom, anel de fora dourado
    const cor = t < 0.45 ? 0.36 : t < 0.74 ? 0.5 : 0.95;
    const s = 0.014;
    noMiolo(r, g, 0.03, cor * 1.5);
    for (let w = 0; w < 6; w++) {
      const dr = Math.cos(w * 1.047) * s;
      const dg = (Math.sin(w * 1.047) * s) / Math.max(r, 0.03);
      noMiolo(Math.abs(r + dr), g + dg, 0.02, cor);
    }
  }

  // brácteas: capa verde atrás da flor; no botão, fecham em volta dela
  for (let i = 0; i < 16; i++) {
    const g = ((i + 0.5) / 16) * Math.PI * 2;
    lamina(motor, somar(somar(O, girar(B, C, g), raio * 0.82), A, -0.1), A, girar(B, C, g), girar(C, menosB, g), {
      comp: 0.46,
      larg: 0.12,
      forma: (u) => Math.pow(1 - u, 0.6),
      angulo: (u) => mix(0.75 - 1.5 * u, 1.75 + 0.6 * u, a),
      relevo: (u, v) => [0.03 * v * v, 0.5 * v],
      passos: 36,
      lados: 18,
      cor: (u, v) => (Math.abs(v) < 0.1 ? 1.3 : Math.abs(v) > 0.85 ? 1.15 : 0.8),
      material: () => VERDE,
    });
  }

  // costas da flor
  for (let r = 0; r <= raio; r += 0.014)
    for (let g = 0; g < 6.28; g += 0.014 / Math.max(r, 0.02)) {
      const lado = girar(B, C, g);
      const q = somar(somar(O, A, -0.1 - 0.12 * (1 - r / raio)), lado, r);
      ponto(q[0], q[1], q[2], -A[0], -A[1], -A[2], 0.8, VERDE);
    }

  // caule grosso, curvado no alto
  const P0 = somar(O, A, -0.16);
  const P1 = somar(somar(O, A, -0.55), [0, 1, 0], 0.12);
  const P2 = [0.1, -0.7, -0.15];
  const P3 = [-0.05, -2.4, 0];
  const noCaule = (t) => {
    const s = 1 - t;
    return [0, 1, 2].map((k) => s * s * s * P0[k] + 3 * s * s * t * P1[k] + 3 * s * t * t * P2[k] + t * t * t * P3[k]);
  };
  for (let t = 0; t <= 1; t += 0.004) {
    const q = noCaule(t);
    for (let w = 0; w < 6.28; w += 0.16)
      ponto(q[0] + Math.cos(w) * 0.07, q[1], q[2] + Math.sin(w) * 0.07, Math.cos(w), 0, Math.sin(w), 0.9 + 0.12 * Math.cos(w * 9), VERDE);
  }

  // folhas grandes, uma de cada lado, presas ao caule
  const cresce = mix(0.86, 1, a);
  for (const { lado, t, tam, sobe } of [
    { lado: -1, t: 0.66, tam: 1.0, sobe: 0.3 },
    { lado: 1, t: 0.75, tam: 0.95, sobe: 0.42 },
  ]) {
    const no = noCaule(t);
    const N = unitario([lado * 0.25 + 0.15 * sf, 0.5, 0.85]); // face da folha
    const bruto = [lado, sobe + balanco * lado, 0];
    const d = bruto[0] * N[0] + bruto[1] * N[1] + bruto[2] * N[2];
    const G = unitario(somar(bruto, N, -d)); // direção em que cresce
    const L = [no[0] + lado * 0.34, no[1] + 0.12, 0.15];
    for (let s = 0; s <= 1; s += 0.02) // cabinho
      for (const o of [-0.025, 0, 0.025])
        motor.fio(mix(no[0], L[0], s), mix(no[1], L[1], s) + o, mix(0, L[2], s), lado * 0.94, 0.33, 0, 0.95, VERDE);
    lamina(motor, L, N, G, vetorial(N, G), {
      comp: tam * cresce,
      larg: 0.37 * tam * cresce,
      forma: formaCoracao,
      angulo: (u) => 1.35 + 0.55 * u,
      relevo: (u, v) => [0.1 * v * v, 0.5 * v],
      recuo: 0.16 * tam,
      passos: 84,
      lados: 66,
      cor: corFolha,
      material: () => VERDE,
    });
  }

  return motor.finalizar(caracteres);
}

export default function GirassolAscii(props) {
  return (
    <TelaAscii
      rotulo="Girassol feito de caracteres"
      desenhar={desenhar}
      cores={motor.cores}
      colunas={COLUNAS}
      {...props}
    />
  );
}
