import clsx from "clsx";
import { useEffect } from "react";
import { FaCheck, FaTimes } from "react-icons/fa";
import { usePlayerContext } from "@/context/player";
import { audio } from "@/lib/audio";

interface Props {
  data: {
    correct: boolean;
    answered: boolean;
    points: number;
    total: number;
    streak: number;
    rank: number;
    ahead: string | null;
  };
}

export default function Result({ data }: Props) {
  const { update } = usePlayerContext();

  useEffect(() => {
    update({ points: data.total });
    audio.play(data.correct ? "correct" : "wrong");
    // The screen is mounted once per question.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div className="result anim-pop">
      <span className={clsx("result-mark", data.correct ? "is-right" : "is-wrong")}>
        {data.correct ? <FaCheck aria-hidden /> : <FaTimes aria-hidden />}
      </span>
      <h1 className="game-title">{data.correct ? "Correct" : data.answered ? "Wrong answer" : "Time is up"}</h1>
      {data.correct && <p className="result-points">+{data.points}</p>}
      {data.streak > 1 && <p className="ss-pill">{data.streak} right answers in a row</p>}
      <p>
        You are number {data.rank}
        {data.ahead && `, behind ${data.ahead}`}.
      </p>
    </div>
  );
}
