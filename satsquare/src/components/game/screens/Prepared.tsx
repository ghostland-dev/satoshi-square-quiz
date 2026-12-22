import { TILES } from "../tiles";

export default function Prepared({ data }: { data: { current: number } }) {
  return (
    <>
      <h1 className="game-title anim-pop">Question {data.current}</h1>
      <div className="shape-grid" aria-hidden="true">
        {TILES.map(({ Icon, className }, index) => (
          <span key={className} className={className} style={{ animationDelay: `${index * 0.18}s` }}>
            <Icon />
          </span>
        ))}
      </div>
    </>
  );
}
