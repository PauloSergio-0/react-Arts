import { useEffect, useRef } from "react";

// Miniaturas iguais se repetem no carrossel: cada uma é calculada uma vez só
const miniaturas = new Map();

// Mostra e anima qualquer arte em ASCII.
// desenhar(abertura 0..1, tempo em segundos, caracteres) devolve um texto por
// cor; os textos ficam empilhados e, juntos, formam a imagem.
export default function TelaAscii({
  desenhar,
  cores,
  colunas,
  rotulo,
  aberta = true,
  parada = false, // mostra só um quadro, já aberta (miniaturas)
  congelada = false, // mantém o quadro atual na tela
  caracteres = ".:-=+*#%@",
  duracao = 6, // segundos para abrir
}) {
  const camadas = useRef([]);
  const estado = useRef({ abertura: 0, tempo: 0 });

  useEffect(() => {
    const e = estado.current;
    const pintar = () =>
      desenhar(e.abertura, e.tempo, caracteres).forEach((texto, i) => {
        if (camadas.current[i]) camadas.current[i].textContent = texto;
      });

    if (parada) {
      if (!miniaturas.has(desenhar)) miniaturas.set(desenhar, desenhar(1, 0, caracteres));
      miniaturas.get(desenhar).forEach((texto, i) => {
        camadas.current[i].textContent = texto;
      });
      return;
    }

    const semMovimento = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (semMovimento) {
      e.abertura = aberta ? 1 : 0;
      pintar();
      return;
    }

    if (congelada) {
      pintar();
      return;
    }

    let id;
    let antes = 0;
    const quadro = (agora) => {
      id = requestAnimationFrame(quadro);
      if (agora - antes < 40) return; // ~24 quadros por segundo
      const dt = antes ? Math.min(0.1, (agora - antes) / 1000) : 0;
      antes = agora;
      e.tempo += dt;
      const passo = dt / duracao;
      e.abertura = aberta ? Math.min(1, e.abertura + passo) : Math.max(0, e.abertura - passo);
      pintar();
    };
    pintar();
    id = requestAnimationFrame(quadro);
    return () => cancelAnimationFrame(id);
  }, [desenhar, aberta, parada, congelada, caracteres, duracao]);

  return (
    <div className="tela" role="img" aria-label={rotulo}>
      <div className="tela-camadas" style={{ fontSize: `calc(100cqw / ${colunas * 0.603})` }}>
        {cores.map((cor, i) => (
          <pre
            key={i}
            aria-hidden="true"
            style={{ color: cor }}
            ref={(el) => {
              camadas.current[i] = el;
            }}
          />
        ))}
      </div>
    </div>
  );
}
