import CerejeiraAscii from "./CerejeiraAscii.jsx";
import FlorAscii from "./FlorAscii.jsx";
import GirassolAscii from "./GirassolAscii.jsx";
import LirioAranhaAscii from "./LirioAranhaAscii.jsx";
import RosaAscii from "./RosaAscii.jsx";
import VioletaAscii from "./VioletaAscii.jsx";

// Catálogo. Para adicionar uma arte: crie o componente nesta pasta
// e inclua um item aqui. O quadro entra sozinho no carrossel.
//   id: endereço da arte (#flor) | moldura: cor do quadro
export const artes = [
  {
    id: "flor",
    titulo: "Flor",
    descricao: "Pétalas cor-de-rosa que se abrem em camadas em volta de um miolo amarelo.",
    moldura: "#e0187a",
    Arte: FlorAscii,
  },
  {
    id: "rosa",
    titulo: "Rosa",
    descricao: "Um botão vermelho que desabrocha em espiral, com espinhos no caule.",
    moldura: "#c4001a",
    Arte: RosaAscii,
  },
  {
    id: "lirio-aranha",
    titulo: "Lírio-aranha-vermelho",
    descricao: "Seis flores num caule sem folhas, com pétalas crespas e estames longos.",
    moldura: "#e8431f",
    Arte: LirioAranhaAscii,
  },
  {
    id: "violeta",
    titulo: "Violeta",
    descricao: "Uma flor roxa de pétalas raiadas e miolo amarelo, com folhas em forma de coração.",
    moldura: "#7a1fff",
    Arte: VioletaAscii,
  },
  {
    id: "girassol",
    titulo: "Girassol",
    descricao: "Pétalas douradas em volta de um miolo de sementes em espiral.",
    moldura: "#b86e00",
    Arte: GirassolAscii,
  },
  {
    id: "cerejeira",
    titulo: "Flor de cerejeira",
    descricao: "Cinco pétalas rosadas de ponta recortada, abertas sobre um galho.",
    moldura: "#d9487d",
    Arte: CerejeiraAscii,
  },
];
