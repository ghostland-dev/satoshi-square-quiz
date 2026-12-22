"use client";

import clsx from "clsx";
import Link from "next/link";
import { useState } from "react";
import toast from "react-hot-toast";
import Button from "@/components/Button";
import { tileFor } from "@/components/game/tiles";
import { Difficulty, QuestionState, fetchQuestions } from "@/data/ApiQuestions";

const TOTAL_QUESTIONS = 10;
const LEVELS = [
  { value: Difficulty.EASY, label: "Easy" },
  { value: Difficulty.MEDIUM, label: "Medium" },
  { value: Difficulty.HARD, label: "Hard" },
];

/** The question bank sends HTML entities. */
const decode = (html: string) => new DOMParser().parseFromString(html, "text/html").documentElement.textContent ?? "";

export default function Practice() {
  const [difficulty, setDifficulty] = useState(Difficulty.EASY);
  const [questions, setQuestions] = useState<QuestionState[]>([]);
  const [index, setIndex] = useState(0);
  const [picked, setPicked] = useState<string | null>(null);
  const [score, setScore] = useState(0);
  const [loading, setLoading] = useState(false);

  const question = questions[index];
  const over = questions.length > 0 && !question;

  const start = async () => {
    setLoading(true);
    try {
      setQuestions(await fetchQuestions(TOTAL_QUESTIONS, difficulty));
      setIndex(0);
      setScore(0);
      setPicked(null);
    } catch {
      toast.error("The questions could not be loaded. Try again in a few seconds.");
    } finally {
      setLoading(false);
    }
  };

  if (!question) {
    return (
      <main className="ss-shell">
        <section className="ss-panel">
          <h1 className="ss-card-title">General knowledge practice</h1>
          {over && (
            <p className="text-center font-semibold">
              {score} of {questions.length} right
            </p>
          )}
          <label className="ss-field">
            Difficulty
            <select
              className="ss-input"
              value={difficulty}
              onChange={(event) => setDifficulty(event.target.value as Difficulty)}
            >
              {LEVELS.map(({ value, label }) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ))}
            </select>
          </label>
          <Button onClick={start} disabled={loading}>
            {loading ? "Loading..." : over ? "Play again" : "Start"}
          </Button>
          <Link href="/" className="ss-btn ss-btn-ghost">
            Back home
          </Link>
        </section>
      </main>
    );
  }

  return (
    <main className="game">
      <div className="game-stage">
        <p>
          Question {index + 1} of {questions.length}, {score} right
        </p>
        <h1 className="game-title">{decode(question.question)}</h1>
        <div className="tile-grid">
          {question.answers.map((answer, choice) => {
            const { Icon, className } = tileFor(choice);
            const ok = answer === question.correct_answer;
            return (
              <button
                key={answer}
                type="button"
                className={clsx("tile", className, picked && (ok ? "is-right" : "is-dimmed"))}
                disabled={picked !== null}
                onClick={() => {
                  setPicked(answer);
                  if (ok) setScore(score + 1);
                }}
              >
                <Icon />
                <span>{decode(answer)}</span>
              </button>
            );
          })}
        </div>
        <Button
          className="is-fit"
          disabled={picked === null}
          onClick={() => {
            setIndex(index + 1);
            setPicked(null);
          }}
        >
          {index + 1 === questions.length ? "See the result" : "Next question"}
        </Button>
      </div>
    </main>
  );
}
