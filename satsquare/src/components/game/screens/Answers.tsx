import clsx from "clsx";
import { useEffect, useState } from "react";
import { useSocketContext } from "@/context/socket";
import { useSocketEvent } from "@/hooks/useSocketEvent";
import { audio } from "@/lib/audio";
import { tileFor } from "../tiles";

interface Props {
  data: { question: string; answers: string[]; image?: string | null; time: number; totalPlayers: number };
  host?: boolean;
}

export default function Answers({ data, host = false }: Props) {
  const { socket } = useSocketContext();
  const [left, setLeft] = useState(data.time);
  const [answered, setAnswered] = useState(0);

  // One screen of the room carries the music, so players next to the host do not hear an echo.
  useEffect(() => {
    if (!host) return;
    audio.playTrack("question");
    return () => audio.stopTrack("question");
  }, [host]);

  useSocketEvent<number>("game:cooldown", (seconds) => {
    setLeft(seconds);
    if (seconds <= 5) audio.play("tick");
  });
  useSocketEvent<number>("game:playerAnswer", (count) => {
    setAnswered(count);
    audio.play("answer");
  });

  const choose = (index: number) => {
    audio.play("answer");
    socket.emit("player:selectedAnswer", index);
  };

  return (
    <div className="answers">
      <div className="answers-head">
        <p className={clsx("round-badge", left <= 5 && "is-urgent")}>
          <strong>{left}</strong> <span>seconds</span>
        </p>
        <h1 className="game-title">{data.question}</h1>
        {host && (
          <p className="round-badge" aria-live="polite">
            <strong>
              {answered}/{data.totalPlayers}
            </strong>{" "}
            <span>answers</span>
          </p>
        )}
      </div>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      {host && data.image && <img className="game-image" src={data.image} alt="" />}
      <div className="tile-grid">
        {data.answers.map((answer, index) => {
          const { Icon, className } = tileFor(index);
          return (
            <button key={index} type="button" className={clsx("tile", className)} disabled={host} onClick={() => choose(index)}>
              <Icon />
              <span>{answer}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
