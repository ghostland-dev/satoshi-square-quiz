import { useEffect } from "react";
import { audio } from "@/lib/audio";

export default function Question({ data }: { data: { question: string; image?: string | null; cooldown: number } }) {
  useEffect(() => audio.play("show"), []);
  return (
    <>
      <h1 className="game-title anim-pop">{data.question}</h1>
      {/* The image address comes from the quiz author and can point to any host. */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      {data.image && <img className="game-image" src={data.image} alt="" />}
      <div className="reading-bar">
        <span style={{ animationDuration: `${data.cooldown}s` }} />
      </div>
    </>
  );
}
