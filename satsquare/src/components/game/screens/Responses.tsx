import clsx from "clsx";
import { useEffect } from "react";
import { FaCheck } from "react-icons/fa";
import { audio } from "@/lib/audio";
import { tileFor } from "../tiles";

interface Props {
  data: { question: string; answers: string[]; responses: number[]; correct: number };
}

export default function Responses({ data: { question, answers, responses, correct } }: Props) {
  const most = Math.max(1, ...responses);
  useEffect(() => audio.play("results"), []);

  return (
    <div className="answers">
      <h1 className="game-title">{question}</h1>
      <div className="bars" style={{ gridTemplateColumns: `repeat(${answers.length}, 1fr)` }} aria-hidden="true">
        {responses.map((count, index) => (
          <div key={index} className="bar">
            <strong>{count}</strong>
            <span className={tileFor(index).className} style={{ height: `${Math.max(3, (count / most) * 100)}%` }} />
          </div>
        ))}
      </div>
      <ul className="tile-grid">
        {answers.map((answer, index) => {
          const { Icon, className } = tileFor(index);
          const right = index === correct;
          return (
            <li key={index} className={clsx("tile", className, !right && "is-dimmed")}>
              <Icon />
              <span>{answer}</span>
              <em>
                {right && <FaCheck aria-label="Right answer" />} {responses[index]}
              </em>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
