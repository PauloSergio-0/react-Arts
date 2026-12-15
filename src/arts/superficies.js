// Vetores e superfícies usados para montar pétalas e folhas

export const somar = (a, b, t) => [a[0] + b[0] * t, a[1] + b[1] * t, a[2] + b[2] * t];
export const girar = (b, c, g) => b.map((_, k) => b[k] * Math.cos(g) + c[k] * Math.sin(g));
export const unitario = (a) => {
  const m = Math.hypot(...a) || 1;
  return a.map((x) => x / m);
};
export const vetorial = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];

// Superfície que nasce em O, abre de A (eixo) para R (fora) e tem largura em S
export function lamina(motor, O, A, R, S, { comp, larg, forma, angulo, relevo, recuo = 0, ponta, passos, lados, cor, material }) {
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
      const [alto, incl] = relevo(u, v); // deslocamento e inclinação da normal
      const pa = ea + sa * alto;
      const pr = er - ca * alto - recuo * Math.pow(Math.abs(v), 1.5) * (1 - u) * (1 - u) - (ponta ? ponta(v) * Math.pow(u, 6) : 0);
      const n = [0, 1, 2].map((k) => sa * A[k] - ca * R[k] - incl * S[k]);
      const m = Math.hypot(n[0], n[1], n[2]) || 1;
      motor.ponto(
        O[0] + A[0] * pa + R[0] * pr + S[0] * w * v,
        O[1] + A[1] * pa + R[1] * pr + S[1] * w * v,
        O[2] + A[2] * pa + R[2] * pr + S[2] * w * v,
        n[0] / m, n[1] / m, n[2] / m, cor(u, v), material(u, v)
      );
    }
  }
}

// Folha em forma de coração, com borda serrilhada
export const formaCoracao = (u) => Math.pow(1 - u, 0.6) * (0.78 + 0.75 * u) * (1 + 0.035 * Math.sin(u * 62));

export function corFolha(u, v) {
  const av = Math.abs(v);
  if (av < 0.035) return 1.35; // nervura central
  const lateral = Math.cos((u * 6 - av * 2) * Math.PI * 2);
  let c = 0.72 + (lateral > 0.86 ? 0.42 : 0.1 * lateral);
  if (av > 0.95) c *= 1.35; // borda
  return c;
}
