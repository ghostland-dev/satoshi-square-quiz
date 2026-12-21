"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { FaBolt } from "react-icons/fa";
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

  if (!ready) return <main className="square"><p className="sq-kicker">Loading...</p></main>;

  return (
    <main className="square">
      <header className="sq-bar">
        <Link href="/" className="sq-mark">Sat Square</Link>
        <div className="sq-hud">
          <span>{rank.current.name}</span>
          <span>Combo {combo}</span>
          <span>{score} sats</span>
          <WalletBadge />
          <SoundToggle />
        </div>
      </header>

      {phase === "lobby" && (
        <section className="sq-lobby">
          <div>
            <div className="sat-orb mb-5" style={{ width: 72, height: 72 }} aria-hidden="true">
              <span className="sat-orb__ring" />
              <span className="sat-orb__ring sat-orb__ring--late" />
              <strong>₿</strong>
            </div>
            <p className="sq-kicker">Solo round, {QUESTIONS.length} questions</p>
            <h1>Answer before the square closes.</h1>
            <p className="sq-lead">
              Twelve seconds a question. Fast answers earn more, and a run of right answers multiplies them. Every point
              is a sat, paid to your wallet at the end of the round.
            </p>
          </div>
          <form
            className="sq-ticket"
            onSubmit={(event) => {
              event.preventDefault();
              start();
            }}
          >
            <label htmlFor="player-name">Your name</label>
            <input id="player-name" value={name} maxLength={24} placeholder="For example, Lina" onChange={(event) => setName(event.target.value)} />
            <button className="sq-gold" type="submit">Start the round</button>
            <p className="sq-note">Best combo: {profile.bestCombo}. Earned so far: {profile.pot} sats.</p>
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
                {index + 1 === QUESTIONS.length ? "See the result" : "Next question"}
              </button>
            </div>
          )}
        </section>
      )}

      {phase === "end" && (
        <section className="sq-end">
          <div>
            <p className="sq-kicker">Round closed</p>
            <h1>{score} sats earned.</h1>
            <p className="sq-lead">
              {correct} of {QUESTIONS.length} right, best combo {best}, rank {rankOf(profile.xp).current.name}
            </p>
            {fresh.length > 0 && (
              <ul className="sq-badges">
                {fresh.map((id) => <li key={id}>{BADGE_COPY[id]}</li>)}
              </ul>
            )}
          </div>
          <div className="sq-ticket">
            <p className="sq-kicker">Your {reward === "lnbits" ? "LNbits" : "demo"} wallet</p>
            <p className="sq-rank">
              <FaBolt aria-hidden /> {(reward === "lnbits" || wallet.mode === "demo" ? wallet.balance : walletStore.demo.balance()).toLocaleString("en")}
            </p>
            <p className="sq-note" role="status">
              {reward === null && "No right answer, no sats this time."}
              {reward === "paying" && "Paying your sats..."}
              {reward === "demo" && `${score} demo sats received. They are play money.`}
              {reward === "lnbits" && `${score} sats received through LNbits.`}
              {reward === "failed" && "LNbits could not confirm the payment. Check your wallet before you retry."}
            </p>
            <div className="sq-actions">
              <button type="button" className="sq-gold" onClick={() => setPhase("lobby")}>Play again</button>
              <Link className="sq-ghost" href="/lightning">Open the wallet</Link>
              <Link className="sq-ghost" href="/">Back home</Link>
            </div>
          </div>
        </section>
      )}
    </main>
  );
}
