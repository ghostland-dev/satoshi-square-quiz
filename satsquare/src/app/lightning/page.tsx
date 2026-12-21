"use client";

import Link from "next/link";
import { FaArrowDown, FaArrowUp, FaBolt } from "react-icons/fa";
import Button from "@/components/Button";
import LogoHeader from "@/components/LogoHeader/LogoHeader";
import SoundToggle from "@/components/SoundToggle";
import ConnectLnbits from "@/components/wallet/ConnectLnbits";
import ReceiveSend from "@/components/wallet/ReceiveSend";
import { useWallet, walletStore } from "@/lib/wallet/store";

export default function Wallet() {
  const wallet = useWallet();
  const demo = wallet.mode === "demo";

  return (
    <main className="ss-shell survey-main wallet">
      <div className="wallet-top">
        <LogoHeader width={200} />
        <SoundToggle />
      </div>

      <section className="wallet-balance">
        <p className="ss-kicker">{demo ? "Demo wallet" : `LNbits, ${wallet.name}`}</p>
        <h1>
          <FaBolt aria-hidden />
          <span key={wallet.balance} className="anim-pop">
            {wallet.ready ? wallet.balance.toLocaleString("en") : "..."}
          </span>
          <small>{demo ? "demo sats" : "sats"}</small>
        </h1>
        <p>
          {demo
            ? "Play money kept in this browser. It has no value and cannot leave this site."
            : "Balance and payments come from your LNbits server."}
        </p>
      </section>

      <div className="wallet-grid">
        <ReceiveSend />
        <section className="ss-panel">
          <h2 className="ss-card-title">Payments</h2>
          {wallet.payments.length === 0 ? (
            <p className="ss-hint">
              Nothing yet. <Link href="/jouer">Play a solo round</Link> to earn your first sats.
            </p>
          ) : (
            <ul className="wallet-payments">
              {wallet.payments.slice(0, 8).map((payment) => (
                <li key={payment.hash}>
                  {payment.sats > 0 ? <FaArrowDown className="is-in" aria-label="Received" /> : <FaArrowUp aria-label="Sent" />}
                  <span>
                    {payment.memo || "Payment"}
                    <small>
                      {payment.pending
                        ? "Pending"
                        : new Date(payment.time).toLocaleString("en", { dateStyle: "medium", timeStyle: "short" })}
                    </small>
                  </span>
                  <strong>{payment.sats > 0 ? `+${payment.sats}` : payment.sats}</strong>
                </li>
              ))}
            </ul>
          )}
          {demo && (wallet.payments.length > 0 || wallet.balance > 0) && (
            <Button
              ghost
              onClick={() => {
                walletStore.demo.reset();
                void walletStore.refresh();
              }}
            >
              Reset the demo wallet
            </Button>
          )}
        </section>
        <ConnectLnbits />
      </div>

      <Link href="/" className="ss-link">
        Back home
      </Link>
    </main>
  );
}
