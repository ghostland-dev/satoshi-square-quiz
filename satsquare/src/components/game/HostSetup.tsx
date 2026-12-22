"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import toast from "react-hot-toast";
import Button from "@/components/Button";
import SatoshiOrb from "@/components/SatoshiOrb";
import { useSocketContext } from "@/context/socket";
import { useSocketEvent } from "@/hooks/useSocketEvent";
import type { QuizSummary } from "@/game/types";
import { DEMO } from "@/lib/demo";
import { STATIC_DEMO } from "@/lib/env";
import { useWallet } from "@/lib/wallet/store";

export default function HostSetup() {
  const { socket } = useSocketContext();
  const { canPayPrizes } = useWallet();
  const [quizzes, setQuizzes] = useState<QuizSummary[] | null>(null);
  const [quizId, setQuizId] = useState(0);
  const [password, setPassword] = useState<string>(STATIC_DEMO ? DEMO.managerPassword : "");
  const [prizeSats, setPrizeSats] = useState(100);
  const [opening, setOpening] = useState(false);

  useSocketEvent<QuizSummary[]>("quizzesList", (list) => {
    setQuizzes(list);
    setQuizId((current) => current || list[0]?.id || 0);
  });
  useSocketEvent<string>("game:errorMessage", (message) => {
    toast.error(message);
    setOpening(false);
  });
  useEffect(() => {
    socket.emit("requestQuizzes");
  }, [socket]);

  const open = (event: React.FormEvent) => {
    event.preventDefault();
    setOpening(true);
    socket.emit("manager:createRoom", { quizId, password, prizeSats });
  };

  return (
    <form className="ss-panel" onSubmit={open}>
      <SatoshiOrb size={64} />
      <h1 className="ss-card-title">Host a game</h1>
      <label className="ss-field">
        Quiz
        <select className="ss-input" value={quizId} onChange={(event) => setQuizId(Number(event.target.value))}>
          {!quizzes && <option value={0}>Loading...</option>}
          {quizzes?.map((quiz) => (
            <option key={quiz.id} value={quiz.id}>
              {quiz.subject}
            </option>
          ))}
        </select>
      </label>
      <label className="ss-field">
        Prize for the top three, in sats
        <input
          className="ss-input"
          type="number"
          min={0}
          max={1000}
          step={1}
          value={prizeSats}
          onChange={(event) => setPrizeSats(Number(event.target.value))}
        />
      </label>
      <label className="ss-field">
        Host password
        <input
          className="ss-input"
          type="password"
          autoComplete="off"
          value={password}
          onChange={(event) => setPassword(event.target.value)}
        />
      </label>
      <Button type="submit" disabled={opening || !quizId}>
        {opening ? "Opening..." : "Open the room"}
      </Button>
      <p className="ss-hint">
        {STATIC_DEMO
          ? canPayPrizes
            ? "Prizes are paid by the LNbits prize wallet connected in this browser."
            : "Prizes are paid in demo sats. Connect a prize wallet to pay through LNbits."
          : `The seeded quiz uses the password ${DEMO.managerPassword}.`}
      </p>
      <Link href="/" className="ss-btn ss-btn-ghost">
        Back home
      </Link>
    </form>
  );
}
