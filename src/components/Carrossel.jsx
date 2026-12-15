import { useEffect, useRef, useState } from "react";
import Quadro from "./Quadro.jsx";

const INTERVALO = 3500; // tempo parado em cada posição, em ms
const FOLGA = 3; // quadros prontos fora da tela, de cada lado

const telaGrande = window.matchMedia("(min-width: 1000px)");
const telaMedia = window.matchMedia("(min-width: 640px)");
const semMovimento = window.matchMedia("(prefers-reduced-motion: reduce)");
const contarVisiveis = () => (telaGrande.matches ? 3 : telaMedia.matches ? 2 : 1);

// Carrossel infinito: a posição só cresce (ou diminui) e cada lugar k mostra a
// arte k % total. Como só os lugares próximos existem na página, nunca há um
// salto de volta ao começo.
export default function Carrossel({ artes, parado }) {
  const [posicao, setPosicao] = useState(0);
  const [visiveis, setVisiveis] = useState(contarVisiveis);
  const [pausado, setPausado] = useState(semMovimento.matches);
  const [emUso, setEmUso] = useState(false); // mouse em cima ou foco do teclado
  const toque = useRef(null);

  useEffect(() => {
    const atualizar = () => setVisiveis(contarVisiveis());
    telaGrande.addEventListener("change", atualizar);
    telaMedia.addEventListener("change", atualizar);
    return () => {
      telaGrande.removeEventListener("change", atualizar);
      telaMedia.removeEventListener("change", atualizar);
    };
  }, []);

  const avancar = () => setPosicao((p) => p + 1); // quadros vão para a esquerda
  const voltar = () => setPosicao((p) => p - 1);

  // Passa sozinho. Depende da posição para recontar o tempo após cada clique.
  useEffect(() => {
    if (parado || pausado || emUso) return;
    const id = setInterval(() => {
      if (!document.hidden) avancar();
    }, INTERVALO);
    return () => clearInterval(id);
  }, [parado, pausado, emUso, posicao]);

  const lugares = [];
  for (let k = posicao - FOLGA; k < posicao + visiveis + FOLGA; k++) lugares.push(k);

  const aoSoltar = (e) => {
    if (!toque.current) return;
    const dx = e.changedTouches[0].clientX - toque.current.x;
    const dy = e.changedTouches[0].clientY - toque.current.y;
    toque.current = null;
    if (Math.abs(dx) < 40 || Math.abs(dx) < Math.abs(dy)) return;
    if (dx < 0) avancar();
    else voltar();
  };

  return (
    <section className="carrossel" aria-roledescription="carrossel" aria-label="Artes" style={{ "--visiveis": visiveis }}>
      <button className="seta" aria-label="Quadro anterior" onClick={voltar}>
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 4 7 12l8 8" /></svg>
      </button>

      <div
        className="janela"
        onPointerEnter={(e) => e.pointerType === "mouse" && setEmUso(true)}
        onPointerLeave={() => setEmUso(false)}
        onFocus={(e) => e.target.matches(":focus-visible") && setEmUso(true)}
        onBlur={() => setEmUso(false)}
        onTouchStart={(e) => {
          toque.current = { x: e.touches[0].clientX, y: e.touches[0].clientY };
        }}
        onTouchEnd={aoSoltar}
      >
        <div className="trilho" style={{ transform: `translateX(${(-posicao * 100) / visiveis}%)` }}>
          {lugares.map((k) => {
            const arte = artes[((k % artes.length) + artes.length) % artes.length];
            const naTela = k >= posicao && k < posicao + visiveis;
            return (
              <div key={k} className="lugar" inert={!naTela} style={{ transform: `translateX(${k * 100}%)` }}>
                <Quadro arte={arte} />
              </div>
            );
          })}
        </div>
      </div>

      <button className="seta" aria-label="Próximo quadro" onClick={avancar}>
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="m9 4 8 8-8 8" /></svg>
      </button>

      <button className="pausa" onClick={() => setPausado(!pausado)}>
        {pausado ? "Continuar" : "Pausar"}
      </button>
    </section>
  );
}
