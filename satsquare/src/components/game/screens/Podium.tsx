import clsx from "clsx";
import dynamic from "next/dynamic";
import { useEffect, useState } from "react";
import { FaBolt } from "react-icons/fa";
import { useSocketEvent } from "@/hooks/useSocketEvent";
import { audio } from "@/lib/audio";
import type { FinalScore } from "@/game/types";

const Confetti = dynamic(() => import("react-confetti"), { ssr: false });

const STEP_MS = 1800;
/** Places from left to right. */
const ORDER = [2, 1, 3];

interface Props {
  data: { subject: string; top: FinalScore[]; prizeSats: number; simulated: boolean };
}

/** Reveals the third, the second, then the winner after a drum roll. */
export default function Podium({ data: { subject, top, prizeSats, simulated } }: Props) {
  const [revealed, setRevealed] = useState(top.length + 1);
  const [paid, setPaid] = useState<string[]>([]);

  useEffect(() => {
    const timer = setTimeout(() => setRevealed((place) => Math.max(1, place - 1)), STEP_MS);
    if (revealed === 3) audio.play("third");
    if (revealed === 2) {
      if (top.length > 1) audio.play("second");
      audio.playTrack("drumroll");
    }
    if (revealed === 1) {
      audio.stopTrack("drumroll");
      audio.play("first");
    }
    return () => clearTimeout(timer);
  }, [revealed, top.length]);
  useEffect(() => () => audio.stopTrack("drumroll"), []);

  useSocketEvent<{ username: string; sats: number }>("prize:sent", ({ username }) => {
    audio.play("coin");
    setPaid((names) => [...names, username]);
  });

  return (
    <div className="podium">
      {revealed === 1 && <Confetti recycle={false} numberOfPieces={280} className="!fixed" />}
      <h1 className="game-title">{subject}</h1>
      <div className="podium-steps">
        {ORDER.filter((place) => top[place - 1]).map((place) => {
          const player = top[place - 1];
          return (
            <div key={place} className={clsx("podium-step", `place-${place}`, revealed <= place && "is-shown")}>
              <strong>{player.username}</strong>
              <div>
                <span>{place}</span>
                <p>{player.points} points</p>
                {player.sats > 0 && (
                  <p className="podium-sats">
                    <FaBolt aria-hidden /> {player.sats} {simulated ? "demo sats" : "sats"}
                    <small>{paid.includes(player.username) ? "Paid" : "Waiting for the player"}</small>
                  </p>
                )}
              </div>
            </div>
          );
        })}
      </div>
      {prizeSats === 0 && <p className="game-note">This game had no prize.</p>}
    </div>
  );
}
