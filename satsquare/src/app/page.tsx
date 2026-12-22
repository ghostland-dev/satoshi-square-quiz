"use client";

import Link from "next/link";
import LogoHeader from "@/components/LogoHeader/LogoHeader";
import SatoshiOrb from "@/components/SatoshiOrb";
import SoundToggle from "@/components/SoundToggle";
import WalletBadge from "@/components/wallet/WalletBadge";
import { audio } from "@/lib/audio";
import { DEMO } from "@/lib/demo";
import { STATIC_DEMO } from "@/lib/env";

function Action({ href, children, ghost }: { href: string; children: React.ReactNode; ghost?: boolean }) {
  return (
    <Link href={href} className={ghost ? "ss-btn ss-btn-ghost" : "ss-btn"} onClick={() => audio.play("click")}>
      {children}
    </Link>
  );
}

export default function Home() {
  return (
    <main className="ss-shell">
      <div className="home-tools">
        <WalletBadge />
        <SoundToggle />
      </div>
      <div className="relative z-10 flex flex-col items-center gap-4">
        <SatoshiOrb size={92} />
        <LogoHeader />
        <h1 className="ss-title">The bitcoin quiz that pays in sats</h1>
        <p className="ss-lead">
          Host a live game, answer fast and climb the podium. Winners are paid to a Lightning wallet through LNbits, or in
          demo sats while you try it.
        </p>
      </div>

      <div className="ss-grid-cards">
        <section className="ss-panel">
          <h2 className="ss-card-title">Play</h2>
          <Action href="/jouer">Solo round</Action>
          <Action href="/home" ghost>
            Join a room
          </Action>
        </section>
        <section className="ss-panel">
          <h2 className="ss-card-title">Host</h2>
          <Action href="/manager">Host a game</Action>
          <Action href="/lightning" ghost>
            Lightning wallet
          </Action>
        </section>
        {STATIC_DEMO ? (
          <section className="ss-panel">
            <h2 className="ss-card-title">About this demo</h2>
            <p className="ss-hint">
              Rooms work between computers and phones: share the code to invite players. Accounts and the admin dashboard
              need the full app.
            </p>
            <a className="ss-btn ss-btn-ghost" href="https://github.com/ghostland-dev/satoshi-square-quiz">
              Source and documentation
            </a>
          </section>
        ) : (
          <section className="ss-panel">
            <h2 className="ss-card-title">Account</h2>
            <Action href="/auth/signin">Sign in</Action>
            <Action href="/auth/signup" ghost>
              Sign up
            </Action>
            <Action href="/dashboard" ghost>
              Admin dashboard
            </Action>
            <p className="ss-hint">
              Local demo account: {DEMO.email}, password {DEMO.password}
            </p>
          </section>
        )}
      </div>
    </main>
  );
}
