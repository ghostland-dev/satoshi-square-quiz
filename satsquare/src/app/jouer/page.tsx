"use client";

import clsx from "clsx";
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { FaBolt, FaCheck, FaHome, FaTimes } from "react-icons/fa";
import Button from "@/components/Button";
import Loader from "@/components/Loader";
import SatoshiOrb from "@/components/SatoshiOrb";
import { tileFor } from "@/components/game/tiles";
import SoundToggle from "@/components/SoundToggle";
import WalletBadge from "@/components/wallet/WalletBadge";
import {
  BADGE_COPY,
  QUESTIONS,
  blankProfile,
  rankOf,
  scoreHit,
  settleRound,
  type Profile,
} from "@/lib/arcade";
import { audio } from "@/lib/audio";
import { useWallet, walletStore } from "@/lib/wallet/store";

const KEY = "sq-arcade-v1";
const ROUND = 12;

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
  const [reward, setReward] = useState<"paying" | "demo" | "lnbits" | "failed" | null>(null);
  const wallet = useWallet();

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
      return undefined;
    }
    if (left <= 4) audio.play("tick");
    const timer = window.setTimeout(() => setLeft((value) => value - 1), 1000);
    return () => window.clearTimeout(timer);
  }, [phase, left]);

  useEffect(() => {
    if (phase === "lobby") audio.playTrack("lobby");
    if (phase === "ask") {
      audio.playTrack("question");
      audio.play("show");
    }
    if (phase === "end") audio.play("results");
    if (phase === "tell" || phase === "end") audio.stopTrack();
  }, [phase, index]);
  useEffect(() => () => audio.stopTrack(), []);

  useEffect(() => {
    if (phase === "tell") audio.play(picked === QUESTIONS[index]?.answer ? "correct" : "wrong");
  }, [phase, picked, index]);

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

  const payReward = async (sats: number) => {
    setReward("paying");
    try {
      setReward(await walletStore.rewardSolo(sats));
      audio.play("coin");
    } catch {
      setReward("failed");
    }
  };

  const finish = (nextCorrect: number, nextBest: number, gained: number) => {
    const result = settleRound({ ...profile, name: name.trim() || profile.name }, gained, nextCorrect, nextBest);
    setProfile(result.profile);
    setFresh(result.fresh);
    setPhase("end");
    if (gained > 0) void payReward(gained);
    else setReward(null);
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

  if (!ready) return <Loader />;

  const asking = phase === "ask" || phase === "tell";
  const right = picked === question.answer;

  return (
    <main className="game">
      <header className="game-bar">
        <Link href="/" className="ss-icon-btn" aria-label="Back home" title="Back home">
          <FaHome aria-hidden />
        </Link>
        <span className="solo-rank">{rank.current.name}</span>
        {asking && (
          <span className="game-progress">
            Question {index + 1} of {QUESTIONS.length}, combo {combo}, {score} sats
          </span>
        )}
        <div className="game-actions">
          <WalletBadge />
          <SoundToggle />
        </div>
      </header>

      <div className="game-stage">
        {phase === "lobby" && (
          <section className="solo-split">
            <div>
              <SatoshiOrb size={84} />
              <h1 className="game-title">Solo round</h1>
              <p className="ss-lead">
                {QUESTIONS.length} questions, twelve seconds each. Fast answers earn more, and a run of right answers
                multiplies them. Every point is a sat, paid to your wallet at the end.
              </p>
            </div>
            <form
              className="ss-panel"
              onSubmit={(event) => {
                event.preventDefault();
                start();
              }}
            >
              <label className="ss-field">
                Your name
                <input
                  className="ss-input"
                  value={name}
                  minLength={2}
                  maxLength={24}
                  required
                  autoComplete="off"
                  placeholder="For example, Lina"
                  onChange={(event) => setName(event.target.value)}
                />
              </label>
              <Button type="submit">Start the round</Button>
              <p className="ss-hint">
                Best combo: {profile.bestCombo}. Earned so far: {profile.pot} sats.
              </p>
            </form>
          </section>
        )}

        {asking && (
          <section className="answers">
            <div className="answers-head">
              <p className={clsx("round-badge", phase === "ask" && left <= 4 && "is-urgent")}>
                <strong>{left}</strong> <span>seconds</span>
              </p>
              <h1 className="game-title">{question.prompt}</h1>
              <p className="round-badge">
                <strong>{combo}</strong> <span>combo</span>
              </p>
            </div>
            <div className="solo-note" role="status">
              {phase === "tell" && (
                <>
                  <strong>{right ? "Correct" : picked === "timeout" ? "Time is up" : "Wrong answer"}</strong>
                  <span>{question.note}</span>
                  <Button className="is-fit" onClick={next}>
                    {index + 1 === QUESTIONS.length ? "See the result" : "Next question"}
                  </Button>
                </>
              )}
            </div>
            <div className="tile-grid">
              {question.choices.map((choice, choiceIndex) => {
                const { Icon, className } = tileFor(choiceIndex);
                const ok = choice.id === question.answer;
                return (
                  <button
                    key={choice.id}
                    type="button"
                    className={clsx("tile", className, phase === "tell" && (ok ? "is-right" : "is-dimmed"))}
                    disabled={phase !== "ask"}
                    onClick={() => choose(choice.id)}
                  >
                    <Icon />
                    <span>{choice.label}</span>
                    {phase === "tell" && (ok || picked === choice.id) && (
                      <em>
                        {ok ? <FaCheck aria-label="Right answer" /> : <FaTimes aria-label="Your answer, wrong" />}
                      </em>
                    )}
                  </button>
                );
              })}
            </div>
          </section>
        )}

        {phase === "end" && (
          <section className="solo-split">
            <div>
              <p className="ss-kicker">Round over</p>
              <h1 className="game-title">{score} sats earned</h1>
              <p className="ss-lead">
                {correct} of {QUESTIONS.length} right, best combo {best}, rank {rankOf(profile.xp).current.name}.
              </p>
              {fresh.length > 0 && (
                <ul className="solo-badges">
                  {fresh.map((id) => (
                    <li key={id} className="ss-pill">
                      {BADGE_COPY[id]}
                    </li>
                  ))}
                </ul>
              )}
            </div>
            <div className="ss-panel">
              <h2 className="ss-card-title">Your {reward === "lnbits" ? "LNbits" : "demo"} wallet</h2>
              <p className="prize-sats text-center">
                <FaBolt aria-hidden />{" "}
                {(reward === "lnbits" || wallet.mode === "demo"
                  ? wallet.balance
                  : walletStore.demo.balance()
                ).toLocaleString("en")}{" "}
                <small>sats</small>
              </p>
              <p className="ss-hint text-center" role="status">
                {reward === null && "No right answer, no sats this time."}
                {reward === "paying" && "Paying your sats..."}
                {reward === "demo" && `${score} demo sats received. They are play money.`}
                {reward === "lnbits" && `${score} sats received through LNbits.`}
                {reward === "failed" && "LNbits could not confirm the payment. Check your wallet before you retry."}
              </p>
              <Button onClick={() => setPhase("lobby")}>Play again</Button>
              <Link className="ss-btn ss-btn-ghost" href="/lightning">
                Open the wallet
              </Link>
              <Link className="ss-btn ss-btn-ghost" href="/">
                Back home
              </Link>
            </div>
          </section>
        )}
      </div>
    </main>
  );
}
