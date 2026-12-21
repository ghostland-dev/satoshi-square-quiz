import { useEffect, useRef, useState } from "react";
import { FaBolt } from "react-icons/fa";
import Button from "@/components/Button";
import { useSocketContext } from "@/context/socket";
import { useSocketEvent } from "@/hooks/useSocketEvent";
import { audio } from "@/lib/audio";
import { useWallet, walletStore } from "@/lib/wallet/store";

interface Props {
  data: { rank: number; players: number; points: number; prize: { sats: number; simulated: boolean } | null };
}

const MEMO = "Sat Square prize";

/** Final screen of a player, where the prize is claimed. */
export default function Finish({ data: { rank, players, points, prize } }: Props) {
  const { socket } = useSocketContext();
  const wallet = useWallet();
  const [status, setStatus] = useState<"idle" | "claiming" | "paid">("idle");
  const [error, setError] = useState("");
  const [pasted, setPasted] = useState("");
  const mounted = useRef(false);

  const unit = prize?.simulated ? "demo sats" : "sats";
  /** The demo wallet cannot receive a real payment, so the player brings an invoice. */
  const needsInvoice = Boolean(prize && !prize.simulated && wallet.mode === "demo");

  useEffect(() => {
    if (mounted.current) return;
    mounted.current = true;
    audio.play(rank === 1 ? "first" : "results");
  }, [rank]);

  useSocketEvent<{ invoice: string; sats: number }>("prize:paid", async ({ invoice }) => {
    if (prize?.simulated) await walletStore.settleDemo(invoice).catch(() => {});
    else await walletStore.refresh().catch(() => {});
    audio.play("coin");
    setStatus("paid");
  });
  useSocketEvent<string>("prize:failed", (message) => {
    setError(message);
    setStatus("idle");
  });

  const claim = async () => {
    if (!prize) return;
    setError("");
    setStatus("claiming");
    try {
      const invoice = prize.simulated
        ? walletStore.demo.createInvoice(prize.sats, MEMO).invoice
        : needsInvoice
          ? pasted.trim()
          : (await walletStore.createInvoice(prize.sats, MEMO)).invoice;
      socket.emit("prize:claim", { invoice });
    } catch (problem: any) {
      setError(problem.message);
      setStatus("idle");
    }
  };

  return (
    <div className="finish anim-pop">
      <p className="ss-kicker">Final result</p>
      <h1 className="game-title">
        {rank === 1 ? "You won" : `Number ${rank}`}
      </h1>
      <p>
        {points} points, {players} {players === 1 ? "player" : "players"}.
      </p>

      {prize && (
        <section className="ss-panel prize">
          <p className="prize-sats">
            <FaBolt aria-hidden /> {prize.sats} <small>{unit}</small>
          </p>
          {status === "paid" ? (
            <p role="status">
              Paid. {prize.simulated ? "The sats are in your demo wallet." : "Check your Lightning wallet."}
            </p>
          ) : (
            <>
              {needsInvoice && (
                <label className="ss-field">
                  Invoice of exactly {prize.sats} sats, from any Lightning wallet
                  <textarea
                    className="ss-input"
                    rows={3}
                    placeholder="lnbc..."
                    value={pasted}
                    onChange={(event) => setPasted(event.target.value)}
                  />
                </label>
              )}
              <Button onClick={claim} disabled={status === "claiming" || (needsInvoice && !pasted.trim())}>
                {status === "claiming" ? "Paying..." : "Claim the prize"}
              </Button>
            </>
          )}
          {error && (
            <p className="ss-error" role="alert">
              {error}
            </p>
          )}
        </section>
      )}
      {!prize && <p>No prize for this rank.</p>}
    </div>
  );
}
