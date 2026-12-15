import { useCallback, useEffect, useRef, useState } from "react";

const DURACAO_AVISO = 2200; // ms

// Modo foco: esconde a interface e põe a arte em tela cheia.
//   F liga | duplo clique desliga | qualquer tecla mostra como sair por um instante
//   Esc também desliga: é a saída que o navegador garante na tela cheia
// Onde a tela cheia não existe (iPhone) ou é negada, a arte ocupa a janela toda.
export default function useModoFoco(conteudo) {
  const [foco, setFoco] = useState(false);
  const [aviso, setAviso] = useState(null); // null, "tecla" ou "toque"
  const focoAtual = useRef(false);
  const saiuEm = useRef(0);
  const relogio = useRef(0);

  const avisar = useCallback((tipo) => {
    clearTimeout(relogio.current);
    setAviso(tipo);
    relogio.current = setTimeout(() => setAviso(null), DURACAO_AVISO);
  }, []);

  const sair = useCallback(() => {
    if (!focoAtual.current) return;
    focoAtual.current = false;
    saiuEm.current = Date.now();
    clearTimeout(relogio.current);
    setAviso(null);
    setFoco(false);
    if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
  }, []);

  const entrar = useCallback(
    (tipo) => {
      focoAtual.current = true;
      setFoco(true);
      avisar(tipo);
      conteudo.current.focus({ preventScroll: true });
      conteudo.current.requestFullscreen?.({ navigationUI: "hide" }).catch(() => {});
    },
    [avisar, conteudo]
  );

  useEffect(() => {
    const teclar = (e) => {
      const emFoco = focoAtual.current;
      if (!emFoco && e.target.matches?.("input")) return; // digitando símbolos
      const combinada = e.ctrlKey || e.metaKey || e.altKey;
      if (emFoco && e.key === "Escape") {
        e.preventDefault(); // sai só do foco, sem fechar a arte
        sair();
      } else if (emFoco) {
        if (!e.repeat) avisar("tecla");
      } else if (e.key.toLowerCase() === "f" && !combinada) {
        e.preventDefault();
        if (!e.repeat) entrar("tecla");
      }
    };
    // o navegador também pode encerrar a tela cheia por conta própria
    const mudou = () => {
      if (!document.fullscreenElement) sair();
    };
    window.addEventListener("keydown", teclar);
    document.addEventListener("fullscreenchange", mudou);
    return () => {
      window.removeEventListener("keydown", teclar);
      document.removeEventListener("fullscreenchange", mudou);
      clearTimeout(relogio.current);
      if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
    };
  }, [avisar, entrar, sair]);

  // o Esc que encerrou o foco não deve fechar a arte logo em seguida
  const escEraDoFoco = () => focoAtual.current || Date.now() - saiuEm.current < 400;

  return { foco, aviso, entrar, sair, escEraDoFoco };
}
