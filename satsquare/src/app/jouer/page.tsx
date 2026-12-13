"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import useSound from "use-sound";
import {
  BADGE_COPY,
  QUESTIONS,
  blankProfile,
  rankOf,
  scoreHit,
  settleRound,
  type Profile,
} from "@/lib/arcade";
import {
  SFX_ANSWERS_MUSIC,
  SFX_ANSWERS_SOUND,
  SFX_BOUMP_SOUND,
  SFX_RESULTS_SOUND,
  SFX_SHOW_SOUND,
} from "@/lib/sounds";

const KEY = "sq-arcade-v1";
const ROUND = 12;

const SHAPES = ["▲", "◆", "●", "■"];

type Phase = "lobby" | "ask" | "tell" | "end";

export default function Play() {
  const [profile, setProfile] = useState<Profile>(blankProfile(""));
  const [ready, setReady] = useState(false);
  const [name, setName] = useState("");
  const [phase, setPhase] = useState<Phase>("lobby");
  const [index, setIndex] = useState(0);
  const [left, setLeft] = useState(ROUND);
  const [combo, setCombo] = useState(0);
  const [best, setBest] = useState(0);
  const [score, setScore] = useState(0);
  const [correct, setCorrect] = useState(0);
  const [picked, setPicked] = useState<string | null>(null);
  const [fresh, setFresh] = useState<string[]>([]);
  const [playShow] = useSound(SFX_SHOW_SOUND, { volume: 0.35 });
  const [playPop] = useSound(SFX_BOUMP_SOUND, { volume: 0.4 });
  const [playRight] = useSound(SFX_ANSWERS_SOUND, { volume: 0.35 });
  const [playResults] = useSound(SFX_RESULTS_SOUND, { volume: 0.3 });
  const [playMusic, { stop: stopMusic }] = useSound(SFX_ANSWERS_MUSIC, {
    volume: 0.18,
    loop: true,
  });

  useEffect(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(KEY) || "null");
      if (saved) {
        const next = { ...blankProfile(), ...saved, badges: saved.badges || [] };
        setProfile(next);
        setName(next.name || "");
      }
    } catch {
          /* unread profile */
    }
    setReady(true);
  }, []);

  useEffect(() => {
    if (ready) localStorage.setItem(KEY, JSON.stringify(profile));
  }, [profile, ready]);

  useEffect(() => {
    if (phase !== "ask") return undefined;
    if (left <= 0) {
      setPicked("timeout");
      setCombo(0);
      setPhase("tell");
      playPop();
      return undefined;
    }
    const timer = window.setTimeout(() => setLeft((value) => value - 1), 1000);
    return () => window.clearTimeout(timer);
  }, [phase, left, playPop]);

  useEffect(() => {
    if (phase === "ask") {
      playMusic();
      playShow();
      return () => stopMusic();
    }
    stopMusic();
    return undefined;
  }, [phase, index, playMusic, stopMusic, playShow]);

  useEffect(() => {
    if (phase === "tell") {
      if (picked && picked !== "timeout" && picked === QUESTIONS[index]?.answer) playRight();
      else playPop();
    }
    if (phase === "end") playResults();
  }, [phase, picked, index, playRight, playPop, playResults]);

  const question = QUESTIONS[index];
  const rank = useMemo(() => rankOf(profile.xp), [profile.xp]);

  const start = () => {
    const trimmed = name.trim();
    if (trimmed.length < 2) return;
    setProfile((prev) => ({ ...prev, name: trimmed }));
    setIndex(0);
    setCombo(0);
    setBest(0);
    setScore(0);
    setCorrect(0);
    setPicked(null);
    setFresh([]);
    setLeft(ROUND);
    setPhase("ask");
  };

  const finish = (nextCorrect: number, nextBest: number, gained: number) => {
    stopMusic();
    const result = settleRound({ ...profile, name: name.trim() || profile.name }, gained, nextCorrect, nextBest);
    setProfile(result.profile);
    setFresh(result.fresh);
    setPhase("end");
  };

  const choose = (id: string) => {
    if (phase !== "ask") return;
    const ok = id === question.answer;
    const nextCombo = ok ? combo + 1 : 0;
    const gain = ok ? scoreHit(left, combo) : 0;
    const nextScore = score + gain;
    const nextCorrect = correct + (ok ? 1 : 0);
    const nextBest = Math.max(best, nextCombo);
    setPicked(id);
    setCombo(nextCombo);
    setBest(nextBest);
    setScore(nextScore);
    setCorrect(nextCorrect);
    setPhase("tell");
  };

  const next = () => {
    if (index + 1 >= QUESTIONS.length) {
      finish(correct, best, score);
      return;
    }
    setIndex((value) => value + 1);
    setPicked(null);
    setLeft(ROUND);
    setPhase("ask");
  };

  if (!ready) return <main className="square"><p className="sq-kicker">The square is opening…</p></main>;

  return (
    <main className="square">
      <header className="sq-bar">
        <Link href="/" className="sq-mark">Sat Square</Link>
        <p className="sq-hud">
          <span>{rank.current.name}</span>
          <span>combo {combo}</span>
          <span>{score} pts</span>
        </p>
      </header>

      {phase === "lobby" && (
        <section className="sq-lobby">
          <div>
            <div className="sat-orb mb-5" style={{ width: 72, height: 72 }} aria-hidden="true">
              <span className="sat-orb__ring" />
              <span className="sat-orb__ring sat-orb__ring--late" />
              <strong>₿</strong>
            </div>
            <p className="sq-kicker">Solo round · {QUESTIONS.length} questions</p>
            <h1>Answer before the square closes.</h1>
            <p className="sq-lead">
              Twelve seconds a question. A run of right answers lights the combo.
              Points are added to your game pot.
            </p>
          </div>
          <form
            className="sq-ticket"
            onSubmit={(event) => {
              event.preventDefault();
              start();
            }}
          >
            <label htmlFor="player-name">Name on the square</label>
            <input id="player-name" value={name} maxLength={24} placeholder="For example, Lina" onChange={(event) => setName(event.target.value)} />
            <button className="sq-gold" type="submit">Start the round</button>
            <p className="sq-note">Best combo: {profile.bestCombo}. Pot: {profile.pot} pts.</p>
          </form>
        </section>
      )}

      {(phase === "ask" || phase === "tell") && (
        <section className="sq-play">
          <div className="sq-clock" style={{ ["--p" as string]: `${(left / ROUND) * 100}%` }}>
            <strong>{left}</strong>
            <span>question {index + 1}/{QUESTIONS.length}</span>
          </div>
          <h1>{question.prompt}</h1>
          <div className="sq-grid">
            {question.choices.map((choice, choiceIndex) => {
              const ok = choice.id === question.answer;
              const state = phase === "tell" ? (ok ? "is-yes" : picked === choice.id ? "is-no" : "") : "";
              return (
                <button
                  key={choice.id}
                  type="button"
                  className={`sq-tile tile-${choiceIndex} ${state}`}
                  disabled={phase !== "ask"}
                  onClick={() => choose(choice.id)}
                >
                  <i>{SHAPES[choiceIndex]}</i>
                  {choice.label}
                </button>
              );
            })}
          </div>
          {phase === "tell" && (
            <div className="sq-tell">
              <p>{picked && picked !== "timeout" && picked === question.answer ? "Right." : "Not quite."}</p>
              <span>{question.note}</span>
              <button type="button" className="sq-gold" onClick={next}>
                {index + 1 === QUESTIONS.length ? "See the square" : "Next question"}
              </button>
            </div>
          )}
        </section>
      )}

      {phase === "end" && (
        <section className="sq-end">
          <div>
            <p className="sq-kicker">Round closed</p>
            <h1>{score} points.</h1>
            <p className="sq-lead">
              {correct}/{QUESTIONS.length} right · combo {best} · {rankOf(profile.xp).current.name}
            </p>
            {fresh.length > 0 && (
              <ul className="sq-badges">
                {fresh.map((id) => <li key={id}>{BADGE_COPY[id]}</li>)}
              </ul>
            )}
          </div>
          <div className="sq-ticket">
            <p className="sq-kicker">Game pot</p>
            <p className="sq-rank">{profile.pot}</p>
            <p className="sq-note">These points stay in the browser. They do not send a Lightning payment.</p>
            <div className="sq-actions">
              <button type="button" className="sq-gold" onClick={() => setPhase("lobby")}>Play again</button>
              <Link className="sq-ghost" href="/">Back home</Link>
            </div>
          </div>
        </section>
      )}
    </main>
  );
}
