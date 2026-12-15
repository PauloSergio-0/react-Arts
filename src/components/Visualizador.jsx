import { useEffect, useRef, useState } from "react";
import PalcoComZoom from "./PalcoComZoom.jsx";
import useModoFoco from "./useModoFoco.js";

const ESTILOS = [
  ["Clássico", ".:-=+*#%@"],
  ["Binário", "01"],
  ["Código", "·;/<>{}$&"],
  ["Asterisco", "*"],
];

export default function Visualizador({ arte, aoFechar }) {
  const { titulo, moldura, Arte } = arte;
  const janela = useRef(null);
  const conteudo = useRef(null); // <dialog> não pode ir para tela cheia; esta div pode
  const { foco, aviso, avisar, entrar, sair, escEraDoFoco } = useModoFoco(conteudo);
  const [aberta, setAberta] = useState(true);
  const [congelada, setCongelada] = useState(false); // para ver os símbolos parados
  const [caracteres, setCaracteres] = useState(ESTILOS[0][1]);

  // <dialog> cuida do foco, da tecla Esc e de bloquear a página atrás
  useEffect(() => {
    const el = janela.current;
    if (!el.open) el.showModal();
    document.documentElement.classList.add("travada");
    return () => {
      document.documentElement.classList.remove("travada");
      el.close();
    };
  }, []);

  const alternar = () => {
    setAberta(!aberta);
    setCongelada(false);
  };

  return (
    <dialog
      ref={janela}
      className="visualizador"
      aria-label={titulo}
      style={{ "--moldura": moldura }}
      onCancel={(e) => {
        e.preventDefault();
        if (!escEraDoFoco()) aoFechar();
      }}
    >
      <div
        ref={conteudo}
        className={foco ? "conteudo foco" : "conteudo"}
        tabIndex={-1}
        onPointerDown={(e) => foco && avisar(e.pointerType === "mouse" ? "tecla" : "toque")}
      >
        <div className="topo">
          <h2>{titulo}</h2>
          <button onClick={aoFechar}>Voltar</button>
        </div>
        <PalcoComZoom
          aoTocar={() => !foco && alternar()} // no foco, o toque só mostra como sair
          extras={
            <button aria-pressed={congelada} onClick={() => setCongelada(!congelada)}>
              {congelada ? "Descongelar" : "Congelar"}
            </button>
          }
        >
          <Arte aberta={aberta} congelada={congelada} caracteres={caracteres} />
        </PalcoComZoom>
        <div className="controles">
          <button className="principal" onClick={alternar}>
            {aberta ? "Fechar a flor" : "Abrir a flor"}
          </button>
          <button
            aria-keyshortcuts="F"
            onClick={(e) => entrar(e.nativeEvent.pointerType === "touch" ? "toque" : "tecla")}
          >
            Modo foco <kbd>F</kbd>
          </button>
          {ESTILOS.map(([nome, valor]) => (
            <button key={nome} aria-pressed={caracteres === valor} onClick={() => setCaracteres(valor)}>
              {nome}
            </button>
          ))}
          <input
            id="caracteres"
            aria-label="Símbolos do desenho, do escuro ao claro"
            placeholder="Seus símbolos"
            value={caracteres}
            maxLength={24}
            autoComplete="off"
            autoCapitalize="off"
            spellCheck="false"
            onChange={(e) => setCaracteres(e.target.value)}
          />
        </div>
        <div className="aviso" role="status">
          {aviso === "tecla" && (
            <p>
              <kbd>F</kbd> ou <kbd>Esc</kbd> para sair do modo foco
            </p>
          )}
          {aviso === "toque" && <button onClick={sair}>Sair do modo foco</button>}
        </div>
      </div>
    </dialog>
  );
}
