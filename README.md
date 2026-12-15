# React Arts

Catálogo de artes animadas feitas em React. Os quadros passam em um carrossel infinito; ao clicar em um, a arte abre em tela cheia. Lá dá para ampliar até 10 vezes e ver os símbolos de perto (pinça, roda do mouse ou botões) e congelar o movimento. A tecla `F` liga o modo foco: tela cheia, só com a arte. Nele, um clique abre ou fecha a flor e dois cliques saem.

| Arte | O que é |
| --- | --- |
| Rosa | Rosa vermelha em ASCII 3D que desabrocha em espiral |
| Lírio-aranha-vermelho | *Lycoris radiata* em ASCII 3D, com pétalas crespas e estames longos |
| Violeta | Uma flor roxa em ASCII 3D, de pétalas raiadas e folhas em forma de coração |
| Girassol | Girassol em ASCII 3D, com o miolo de sementes em espiral |
| Flor de cerejeira | Uma sakura em ASCII 3D, com estames longos, sobre um galho |
| Flor de lótus | Uma lótus em ASCII 3D, flutuando na água entre folhas redondas |
| Dália | Uma dália laranja em ASCII 3D, com 54 pétalas enroladas em anéis |
| Amarílis | Um *Hippeastrum* em ASCII 3D, vermelho com estrela branca, com bulbo e folhas em fita |

## Como rodar

Requer Node.js 20.19+ ou 22.12+.

```bash
npm install
npm run dev
```

`npm run build` gera o site pronto para publicar na pasta `dist`.

## Como adicionar uma arte

1. Crie o componente em `src/arts/`. Ele recebe `aberta`, `parada` (miniatura sem movimento) e `caracteres`.
2. Inclua um item em `src/arts/index.js` com `id`, `titulo`, `descricao`, `moldura` e `Arte`.

O quadro entra sozinho no carrossel, e a arte ganha um link próprio, como `/#rosa`.

Para uma nova arte em ASCII, escreva uma função `desenhar` e use `src/components/TelaAscii.jsx`, que cuida da animação. O `src/arts/motor3d.js` já traz luz, sombra e profundidade prontas: veja `LirioAranhaAscii.jsx` como exemplo.
