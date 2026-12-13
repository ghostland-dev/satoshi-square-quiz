"use client";

import Link from "next/link";

export default function Home() {
  return (
    <main className="ss-shell survey-main">
      <div className="relative z-10 flex flex-col items-center gap-3">
        <div className="sat-orb" style={{ width: 88, height: 88 }} aria-hidden="true">
          <span className="sat-orb__ring" />
          <span className="sat-orb__ring sat-orb__ring--late" />
          <strong>₿</strong>
        </div>
        <img src="/imgs/logo-header.png" alt="Sat Square" width={300} height={80} />
        <p className="ss-kicker">Bitcoin · Lightning · live quiz</p>
        <h1 className="ss-title">One square. Live rooms and solo practice.</h1>
        <p className="ss-lead">
          GitHub Pages hosts the practice round. Live rooms, admin, and Lightning need the full Next.js app,
          the socket server, and PostgreSQL.
        </p>
      </div>

      <div className="ss-grid-cards">
        <section className="ss-panel">
          <p className="ss-card-title">Play</p>
          <Link className="ss-btn" href="/jouer/">Solo practice</Link>
          <Link className="ss-btn ss-btn-ghost" href="/home/">Join a room</Link>
          <Link className="ss-btn ss-btn-ghost" href="/lightning/">Lightning wallet</Link>
        </section>
        <section className="ss-panel">
          <p className="ss-card-title">Account</p>
          <Link className="ss-btn" href="/auth/signin/">Sign in</Link>
          <Link className="ss-btn ss-btn-ghost" href="/auth/signup/">Sign up</Link>
          <Link className="ss-btn ss-btn-ghost" href="/manager/">Session manager</Link>
          <div className="ss-demo">
            Demo admin: <strong>admin@satsquare.test</strong>
            <br />
            Password: <strong>SatSquareDemo1!</strong>
          </div>
        </section>
        <section className="ss-panel">
          <p className="ss-card-title">Admin</p>
          <p className="text-sm leading-relaxed text-center text-[var(--ss-muted)]">
            Host password for tests: <strong className="font-mono text-[var(--ss-ink)]">host-demo</strong>
          </p>
          <Link className="ss-btn" href="/dashboard/">Admin dashboard</Link>
        </section>
      </div>
    </main>
  );
}
