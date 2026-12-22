"use client";

import Link from "next/link";
import { FaBolt } from "react-icons/fa";
import { useWallet } from "@/lib/wallet/store";

/** Shows the balance and links to the wallet page. */
export default function WalletBadge() {
  const { ready, balance, mode } = useWallet();
  return (
    <Link href="/lightning" className="ss-badge" title={mode === "demo" ? "Demo wallet" : "LNbits wallet"}>
      <FaBolt aria-hidden />
      <span key={balance} className="anim-pop">{ready ? balance.toLocaleString("en") : "..."}</span>
      <small>{mode === "demo" ? "demo sats" : "sats"}</small>
    </Link>
  );
}
