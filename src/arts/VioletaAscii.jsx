import TelaAscii from "../components/TelaAscii.jsx";
import { criarMotor, mix, suave } from "./motor3d.js";
import { corFolha, formaCoracao, girar, lamina, somar, unitario, vetorial } from "./superficies.js";

// Violeta: uma única flor de cinco pétalas raiadas, num caule curvo,
// com folhas em forma de coração. O botão nasce inclinado e se ergue ao abrir.

const COLUNAS = 160; // nível de detalhe
const PETALA = 0;
const MIOLO = 1;
const VERDE = 2;
const motor = criarMotor({
  colunas: COLUNAS,
  centro: 0.43,
  materiais: [
    ["#3a0ca3", "#5a16d6", "#7a1fff", "#9747ff", "#ab69ff", "#c79bff"],
    ["#ff9d00", "#ffcf1f", "#fff27a"],
    ["#0a5c28", "#0f9440", "#25d95a", "#8dff7a"],
  ],
});

// g: posição em volta do miolo (0 = para baixo) | raias: riscos escuros na garganta
const PETALAS = [
  { g: 2.6, comp: 0.92, larg: 0.4, frente: 0, raias: 0.35 },
  { g: -2.6, comp: 0.92, larg: 0.4, frente: 0.015, raias: 0.35 },
  { g: 1.28, comp: 0.86, larg: 0.35, frente: 0.035, raias: 0.62 },
  { g: -1.28, comp: 0.86, larg: 0.35, frente: 0.05, raias: 0.62 },
  { g: 0, comp: 0.96, larg: 0.46, frente: 0.07, raias: 0.75 },
];

const formaPetala = (u) => Math.pow(Math.sin(Math.PI * Math.pow(0.04 + u * 0.93, 1.5)), 0.55);
const formaSepala = (u) => Math.pow(Math.sin(Math.PI * (0.15 + u * 0.84)), 0.8);

function desenhar(abertura, tempo, caracteres) {
  motor.iniciar(0.2);
  const a = suave(abertura);
  const balanco = Math.sin(tempo * 0.9) * 0.02;

  // a flor tem frente: em vez de dar a volta, ela olha de um lado para o outro
  const f = Math.sin(tempo * 0.45) * 0.5;
  const inc = mix(2.05, 1.3, a); // botão inclinado para baixo, flor erguida
  const sf = Math.sin(f);
  const cf = Math.cos(f);
  const A = [Math.sin(inc) * sf, Math.cos(inc), Math.sin(inc) * cf];
  const B = [Math.cos(inc) * sf, -Math.sin(inc), Math.cos(inc) * cf]; // para baixo
  const C = [cf, 0, -sf]; // para o lado
  const O = [balanco * 2, mix(0.2, 0.38, a), 0.15];

  PETALAS.forEach((p, i) => {
    const ap = suave(abertura * 1.45 - i * 0.1);
    const R = girar(B, C, p.g);
    const S = girar(C, B.map((x) => -x), p.g);
    lamina(motor, somar(O, A, p.frente), A, R, S, {
      comp: p.comp * mix(0.72, 1, ap),
      larg: p.larg * mix(0.42, 1, ap),
      forma: formaPetala,
      angulo: (u) => mix(0.42 - 0.75 * u, 1.0 + 0.95 * u, ap),
      // bordas onduladas e uma dobra suave ao longo do meio
      relevo: (u, v) => [
        ap * (0.05 * u * u * Math.sin(v * 5 + i * 2) + 0.05 * v * v),
        ap * (0.6 * u * Math.cos(v * 5 + i * 2) + 0.75 * v),
      ],
      passos: 84,
      lados: 74,
      cor: (u, v) => {
        const av = Math.abs(v);
        if (u < 0.16) return 1.25; // garganta amarela
        let c = 0.36 + 0.48 * u;
        c *= 0.95 + 0.07 * Math.cos(v * 30); // nervuras finas
        const limite = p.raias * (1 - 0.45 * av);
        if (u < limite && Math.cos(v * 17) > 0.45) c *= 0.3; // raias escuras
        if (u > 0.95 || av > 0.95) c *= 1.7; // borda clara
        else if (av > 0.8) c *= 0.72; // sombra junto da borda
        return c;
      },
      material: (u) => (u < 0.16 && ap > 0.2 ? MIOLO : PETALA),
    });
  });

  // miolo: pequeno cone alaranjado no centro
  if (a > 0.3)
    for (let h = 0; h <= 1; h += 0.06)
      for (let w = 0; w < 6.28; w += 0.2) {
        const r = 0.075 * (1 - h * 0.75) * a;
        const lado = girar(B, C, w);
        const q = somar(somar(O, A, 0.1 + 0.13 * h), lado, r);
        const n = unitario(somar(lado, A, 0.7));
        motor.ponto(q[0], q[1], q[2], n[0], n[1], n[2], 1.05, MIOLO);
      }

  // sépalas atrás da flor; no botão, abraçam as pétalas
  for (let i = 0; i < 5; i++) {
    const g = (i / 5) * Math.PI * 2 + 0.6;
    lamina(motor, somar(O, A, -0.06), A, girar(B, C, g), girar(C, B.map((x) => -x), g), {
      comp: 0.42,
      larg: 0.1,
      forma: formaSepala,
      angulo: (u) => mix(0.75 - 0.75 * u, 1.7 + 0.5 * u, a),
      relevo: (u, v) => [0.02 * v * v, 0.3 * v],
      passos: 36,
      lados: 14,
      cor: (u, v) => (Math.abs(v) < 0.12 ? 1.3 : 0.9),
      material: () => VERDE,
    });
  }

  // caule: sai de trás da flor, faz uma curva e desce
  const P0 = somar(O, A, -0.08);
  const P1 = somar(somar(O, A, -0.5), [0, 1, 0], 0.3);
  const P2 = [0.12, -0.7, -0.15];
  const P3 = [-0.04, -2.4, 0];
  for (let t = 0; t <= 1; t += 0.005) {
    const s = 1 - t;
    const q = [0, 1, 2].map((k) => s * s * s * P0[k] + 3 * s * s * t * P1[k] + 3 * s * t * t * P2[k] + t * t * t * P3[k]);
    for (let w = 0; w < 6.28; w += 0.25)
      motor.ponto(q[0] + Math.cos(w) * 0.045, q[1], q[2] + Math.sin(w) * 0.045, Math.cos(w), 0, Math.sin(w), 0.95, VERDE);
  }

  // folhas em forma de coração, cada uma no seu cabinho
  const cresce = mix(0.86, 1, a);
  for (const { lado, y, tam, sobe } of [
    { lado: -1, y: -1.2, tam: 0.95, sobe: 0.42 },
    { lado: 1, y: -1.42, tam: 0.88, sobe: 0.3 },
  ]) {
    const N = unitario([lado * 0.25 + 0.15 * sf, 0.5, 0.85]); // face da folha
    const bruto = [lado, sobe + balanco * lado, 0];
    const d = bruto[0] * N[0] + bruto[1] * N[1] + bruto[2] * N[2];
    const G = unitario(somar(bruto, N, -d)); // direção em que cresce
    const L = [lado * 0.34, y, 0.2];
    lamina(motor, L, N, G, vetorial(N, G), {
      comp: tam * cresce,
      larg: 0.4 * tam * cresce,
      forma: formaCoracao,
      angulo: (u) => 1.35 + 0.55 * u,
      relevo: (u, v) => [0.1 * v * v, 0.5 * v],
      recuo: 0.24 * tam, // lóbulos do coração
      passos: 84,
      lados: 70,
      cor: corFolha,
      material: () => VERDE,
    });
    for (let t = 0; t <= 1; t += 0.008) {
      const x = L[0] * t * t;
      const cy = mix(-2.3, L[1], t);
      for (const o of [-0.02, 0, 0.02]) motor.fio(x + o, cy, L[2] * t - 0.03, 0, 1, 0, 0.9, VERDE);
    }
  }

  return motor.finalizar(caracteres);
}

export default function VioletaAscii(props) {
  return (
    <TelaAscii
      rotulo="Violeta feita de caracteres"
      desenhar={desenhar}
      cores={motor.cores}
      colunas={COLUNAS}
      {...props}
    />
  );
}
