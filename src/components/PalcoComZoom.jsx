import { useEffect, useLayoutEffect, useRef, useState } from "react";

const ZOOM_MAXIMO = 10;
const PASSO = 1.6;
const ESPERA_DUPLO = 300; // ms para saber se vem um segundo clique
const limitar = (z) => Math.min(ZOOM_MAXIMO, Math.max(1, z));

// Janela de zoom da arte. Em vez de esticar uma imagem, aumenta a largura do
// desenho: a letra cresce junto e continua nítida. Passear é rolar a janela.
//   pinça ou roda do mouse: zoom | arrastar: passear | teclas + - 0
export default function PalcoComZoom({ children, aoTocar, aoTocarDuasVezes, extras }) {
  const janela = useRef(null);
  const [zoom, setZoom] = useState(1);
  const arte = useRef(null);
  const centro = useRef(null);
  const alvo = useRef(1); // zoom pedido
  const ancora = useRef(null); // ponto da arte que deve ficar parado
  const arrasto = useRef(null);
  const arrastou = useRef(false);
  const espera = useRef(0); // primeiro clique aguardando o segundo

  // Que fração da arte está sob o ponto (x, y) da tela
  const fracao = (x, y) => {
    const r = arte.current.getBoundingClientRect();
    return { fx: (x - r.left) / r.width, fy: (y - r.top) / r.height };
  };
  // Rola a janela até essa fração ficar sob o ponto
  const alinhar = ({ x, y, fx, fy }) => {
    const r = arte.current.getBoundingClientRect();
    janela.current.scrollLeft += r.left + fx * r.width - x;
    janela.current.scrollTop += r.top + fy * r.height - y;
  };
  const meio = () => {
    const r = janela.current.getBoundingClientRect();
    return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
  };
  const guardarCentro = () => {
    const m = meio();
    centro.current = fracao(m.x, m.y);
  };

  // Muda o zoom mantendo parado o ponto (x, y) da tela; sem ponto, o centro
  const mudarZoom = (novo, x, y) => {
    const p = x === undefined ? meio() : { x, y };
    ancora.current = { ...p, ...fracao(p.x, p.y) };
    alvo.current = limitar(novo);
    setZoom(alvo.current);
  };

  useLayoutEffect(() => {
    if (ancora.current) alinhar(ancora.current);
    guardarCentro();
  }, [zoom]);

  // Se a janela muda de tamanho (modo foco, girar o celular), mantém o centro
  useEffect(() => {
    const ro = new ResizeObserver(() => {
      if (centro.current) alinhar({ ...meio(), ...centro.current });
    });
    ro.observe(janela.current);
    return () => ro.disconnect();
  }, []);

  // Roda e pinça precisam impedir o zoom da página, e o React não permite
  // isso nos eventos dele: por isso são ligados direto no elemento.
  useEffect(() => {
    const el = janela.current;
    let pinca = null;
    const medir = ([a, b]) => ({
      dist: Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY),
      x: (a.clientX + b.clientX) / 2,
      y: (a.clientY + b.clientY) / 2,
    });
    const rodar = (e) => {
      e.preventDefault();
      const delta = e.deltaMode === 1 ? e.deltaY * 30 : e.deltaY;
      mudarZoom(alvo.current * Math.exp(-delta * (e.ctrlKey ? 0.01 : 0.0025)), e.clientX, e.clientY);
    };
    const comecar = (e) => {
      if (e.touches.length !== 2) return;
      pinca = { dist: medir(e.touches).dist, zoom: alvo.current };
    };
    const mover = (e) => {
      if (!pinca || e.touches.length !== 2) return;
      e.preventDefault();
      const m = medir(e.touches);
      mudarZoom((pinca.zoom * m.dist) / pinca.dist, m.x, m.y);
    };
    const acabar = (e) => {
      if (e.touches.length < 2) pinca = null;
    };
    const teclar = (e) => {
      if (e.target.matches("input") || e.ctrlKey || e.metaKey) return;
      if (e.key === "+" || e.key === "=") mudarZoom(alvo.current * PASSO);
      else if (e.key === "-") mudarZoom(alvo.current / PASSO);
      else if (e.key === "0") mudarZoom(1);
    };
    el.addEventListener("wheel", rodar, { passive: false });
    el.addEventListener("touchstart", comecar, { passive: true });
    el.addEventListener("touchmove", mover, { passive: false });
    el.addEventListener("touchend", acabar);
    el.addEventListener("touchcancel", acabar);
    window.addEventListener("keydown", teclar);
    return () => {
      el.removeEventListener("wheel", rodar);
      el.removeEventListener("touchstart", comecar);
      el.removeEventListener("touchmove", mover);
      el.removeEventListener("touchend", acabar);
      el.removeEventListener("touchcancel", acabar);
      window.removeEventListener("keydown", teclar);
    };
  }, []);

  const ampliado = zoom > 1.01;

  // Ao entrar ou sair do modo foco, esquece um clique que ficou esperando
  const temDuplo = Boolean(aoTocarDuasVezes);
  useEffect(
    () => () => {
      clearTimeout(espera.current);
      espera.current = 0;
    },
    [temDuplo]
  );

  const clicar = () => {
    if (arrastou.current) return;
    if (!aoTocarDuasVezes) {
      // ampliado, o toque não fecha a flor: evita fechar sem querer
      if (!ampliado) aoTocar();
      return;
    }
    if (espera.current) {
      clearTimeout(espera.current);
      espera.current = 0;
      aoTocarDuasVezes();
      return;
    }
    espera.current = setTimeout(() => {
      espera.current = 0;
      aoTocar();
    }, ESPERA_DUPLO);
  };

  return (
    <>
      <div
        ref={janela}
        onScroll={guardarCentro}
        className={ampliado ? "palco ampliado" : "palco"}
        tabIndex={ampliado ? 0 : undefined}
        aria-label={ampliado ? "Arte ampliada. Use as setas para passear." : undefined}
        role={ampliado ? "region" : undefined}
        // o toque já passeia pela rolagem do navegador; isto é para o mouse
        onPointerDown={(e) => {
          arrastou.current = false;
          if (e.pointerType !== "mouse" || e.button !== 0 || !ampliado) return;
          const el = janela.current;
          arrasto.current = { x: e.clientX, y: e.clientY, esq: el.scrollLeft, topo: el.scrollTop };
          el.setPointerCapture(e.pointerId);
        }}
        onPointerMove={(e) => {
          const a = arrasto.current;
          if (!a) return;
          if (Math.hypot(e.clientX - a.x, e.clientY - a.y) > 5) arrastou.current = true;
          janela.current.scrollLeft = a.esq - (e.clientX - a.x);
          janela.current.scrollTop = a.topo - (e.clientY - a.y);
        }}
        onPointerUp={() => (arrasto.current = null)}
        onPointerCancel={() => (arrasto.current = null)}
        onClick={clicar}
        // duplo clique lento, mas que o sistema da pessoa reconhece
        onDoubleClick={() => aoTocarDuasVezes?.()}
      >
        <div ref={arte} className="ampliavel" style={{ "--zoom": zoom }}>
          {children}
        </div>
      </div>

      <div className="lupa">
        <div className="zoom" role="group" aria-label="Zoom">
          <button aria-label="Diminuir zoom" disabled={!ampliado} onClick={() => mudarZoom(alvo.current / PASSO)}>
            −
          </button>
          <button aria-label={`Zoom em ${Math.round(zoom * 100)}%. Voltar ao tamanho normal`} onClick={() => mudarZoom(1)}>
            {Math.round(zoom * 100)}%
          </button>
          <button aria-label="Aumentar zoom" disabled={zoom >= ZOOM_MAXIMO} onClick={() => mudarZoom(alvo.current * PASSO)}>
            +
          </button>
        </div>
        {extras}
      </div>
    </>
  );
}
