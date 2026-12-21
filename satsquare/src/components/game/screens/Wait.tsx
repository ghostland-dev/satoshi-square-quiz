export default function Wait({ data }: { data: { text: string } }) {
  return (
    <div className="wait" role="status">
      <span className="wait-square" aria-hidden="true" />
      <h1 className="game-title">{data.text}</h1>
    </div>
  );
}
