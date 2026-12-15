export default function Quadro({ arte }) {
  const { id, titulo, descricao, moldura, Arte } = arte;
  return (
    <a className="quadro" href={`#${id}`} style={{ "--moldura": moldura }}>
      <div className="moldura">
        <Arte parada />
      </div>
      <h2>{titulo}</h2>
      <p>{descricao}</p>
    </a>
  );
}
