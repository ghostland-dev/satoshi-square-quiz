import { useEffect, useState } from "react";
import { useSocketEvent } from "@/hooks/useSocketEvent";
import { audio } from "@/lib/audio";

export default function Start({ data }: { data: { time: number; subject: string } }) {
  const [counting, setCounting] = useState(false);
  const [left, setLeft] = useState(data.time);

  useEffect(() => audio.play("show"), []);
  useSocketEvent("game:startCooldown", () => {
    audio.play("boump");
    setCounting(true);
  });
  useSocketEvent<number>("game:cooldown", (seconds) => {
    audio.play("boump");
    setLeft(seconds);
  });

  if (!counting) return <h1 className="game-title anim-pop">{data.subject}</h1>;
  return (
    <div className="countdown">
      <span className="countdown-square" style={{ transform: `rotate(${45 * (data.time - left)}deg)` }} />
      <strong key={left} className="anim-pop">{left}</strong>
    </div>
  );
}
