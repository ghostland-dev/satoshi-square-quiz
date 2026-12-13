"use client";

import LogoHeader from "../components/LogoHeader/LogoHeader";
import SatoshiOrb from "@/components/SatoshiOrb";
import { usePlayerContext } from "@/context/player";
import { useSocketContext } from "@/context/socket";
import { useUiSound } from "@/hooks/useUiSound";
import { DEMO } from "@/lib/demo";
import { useEffect } from "react";
import toast, { Renderable, Toast, ValueFunction } from "react-hot-toast";
import Link from "next/link";

function Action({ href, children, external = false }: { href: string; children: string; external?: boolean }) {
  const { click } = useUiSound();
  const props = external
    ? { href, target: "_blank", rel: "noreferrer" as const }
    : { href };
  return (
    <Link
      {...props}
      className="ss-btn"
      onClick={() => click()}
    >
      {children}
    </Link>
  );
}

export default function Home() {
  const { dispatch } = usePlayerContext();
  const { socket } = useSocketContext();
  const { soft } = useUiSound();

  useEffect(() => {
    soft();
  }, [soft]);

  useEffect(() => {
    const onSuccess = (roomId: string) => {
      dispatch({ type: "JOIN", payload: roomId });
    };
    socket.on("game:successRoom", onSuccess);
    return () => {
      socket.off("game:successRoom", onSuccess);
    };
  }, [dispatch, socket]);

  useEffect(() => {
    const onError = (message: Renderable | ValueFunction<Renderable, Toast>) => {
      toast.error(message);
    };
    socket.on("game:errorMessage", onError);
    return () => {
      socket.off("game:errorMessage", onError);
    };
  }, [socket]);

  return (
    <main className="ss-shell survey-main">
      <div className="relative z-10 flex flex-col items-center gap-4">
        <SatoshiOrb size={92} />
        <LogoHeader />
        <p className="ss-kicker">Bitcoin · Lightning · live quiz</p>
        <h1 className="ss-title">One square. Live rooms and solo practice.</h1>
        <p className="ss-lead">
          Players join with a room code. Hosts run the session manager. Admins keep quizzes,
          events, and rewards. Colors, button sounds, and Satoshi motion stay the same everywhere.
        </p>
      </div>

      <div className="ss-grid-cards">
        <section className="ss-panel">
          <p className="ss-card-title">Play</p>
          <Action href="/home" external>Join a room</Action>
          <Action href="/jouer" external>Solo practice</Action>
          <Action href="/lightning" external>Lightning wallet</Action>
        </section>

        <section className="ss-panel">
          <p className="ss-card-title">Account</p>
          <Action href="/auth/signin">Sign in</Action>
          <Action href="/auth/signup">Sign up</Action>
          <Action href="/manager" external>Session manager</Action>
          <div className="ss-demo">
            Demo admin: <strong>{DEMO.email}</strong>
            <br />
            Password: <strong>{DEMO.password}</strong>
          </div>
        </section>

        <section className="ss-panel">
          <p className="ss-card-title">Admin</p>
          <p className="text-sm leading-relaxed text-[var(--ss-muted)] text-center">
            Users, quizzes, events, associations, rankings, and rewards after you sign in.
            Host password for tests: <strong className="font-mono text-[var(--ss-ink)]">{DEMO.managerPassword}</strong>
          </p>
          <Action href="/dashboard">Admin dashboard</Action>
        </section>
      </div>
    </main>
  );
}
