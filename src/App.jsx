import { useEffect, useState } from "react";
import { artes } from "./arts/index.js";
import Quadro from "./components/Quadro.jsx";
import Visualizador from "./components/Visualizador.jsx";

const arteDoEndereco = () => artes.find((a) => a.id === window.location.hash.slice(1));

export default function App() {
  // A arte aberta fica no endereço (#rosa): dá para compartilhar o link
  // e o botão voltar do navegador fecha a arte.
  const [arte, setArte] = useState(arteDoEndereco);

  useEffect(() => {
    const atualizar = () => setArte(arteDoEndereco());
    window.addEventListener("hashchange", atualizar);
    return () => window.removeEventListener("hashchange", atualizar);
  }, []);

  useEffect(() => {
    document.title = arte ? `${arte.titulo} | React Arts` : "React Arts";
  }, [arte]);

  const fechar = () => {
    window.history.replaceState(null, "", window.location.pathname + window.location.search);
    setArte(undefined);
  };

  return (
    <>
      <header>
        <h1>React Arts</h1>
        <p>Artes animadas feitas em React. Toque em um quadro para abrir.</p>
      </header>
      <main className="galeria">
        {artes.map((a) => (
          <Quadro key={a.id} arte={a} />
        ))}
      </main>
      {arte && <Visualizador key={arte.id} arte={arte} aoFechar={fechar} />}
    </>
  );
}
