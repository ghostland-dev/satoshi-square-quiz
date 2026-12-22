"use client";

import QRCode from "qrcode.react";
import { useEffect, useState } from "react";
import toast from "react-hot-toast";
import Button from "@/components/Button";
import { audio } from "@/lib/audio";
import { DEMO_TOP_UP_LIMIT } from "@/lib/wallet/demoLedger";
import type { LnbitsInvoice } from "@/lib/wallet/lnbits";
import { useWallet, walletStore } from "@/lib/wallet/store";

const POLL_MS = 3000;

function Receive() {
  const { mode } = useWallet();
  const [amount, setAmount] = useState(100);
  const [memo, setMemo] = useState("Sat Square");
  const [pending, setPending] = useState<LnbitsInvoice | null>(null);

  useEffect(() => setPending(null), [mode]);

  // Watch the invoice until it is paid.
  useEffect(() => {
    if (!pending) return;
    const timer = setInterval(async () => {
      if (!(await walletStore.isPaid(pending.paymentHash).catch(() => false))) return;
      clearInterval(timer);
      setPending(null);
      audio.play("coin");
      toast.success("Payment received.");
      await walletStore.refresh().catch(() => {});
    }, POLL_MS);
    return () => clearInterval(timer);
  }, [pending]);

  const create = async (event: React.FormEvent) => {
    event.preventDefault();
    try {
      setPending(await walletStore.createInvoice(amount, memo));
    } catch (error: any) {
      toast.error(error.message);
    }
  };

  const payFromBank = async () => {
    if (!pending) return;
    await walletStore.settleDemo(pending.invoice);
    setPending(null);
    audio.play("coin");
    toast.success(`${amount} demo sats received.`);
  };

  if (pending) {
    return (
      <div className="wallet-form">
        <div className="wallet-qr">
          <QRCode value={pending.invoice} size={190} includeMargin />
        </div>
        <code className="wallet-invoice">{pending.invoice}</code>
        <Button
          ghost
          onClick={() =>
            navigator.clipboard.writeText(pending.invoice).then(
              () => toast.success("Invoice copied."),
              () => toast.error("The invoice could not be copied.")
            )
          }
        >
          Copy the invoice
        </Button>
        {mode === "demo" ? (
          <Button onClick={payFromBank}>Pay it from the demo bank</Button>
        ) : (
          <p className="ss-hint" role="status">Waiting for the payment...</p>
        )}
        <Button ghost onClick={() => setPending(null)}>
          Cancel
        </Button>
      </div>
    );
  }

  return (
    <form className="wallet-form" onSubmit={create}>
      <label className="ss-field">
        Amount in sats
        <input
          className="ss-input"
          type="number"
          required
          min={1}
          max={mode === "demo" ? DEMO_TOP_UP_LIMIT : undefined}
          value={amount || ""}
          onChange={(event) => setAmount(Number(event.target.value))}
        />
      </label>
      <label className="ss-field">
        Note
        <input className="ss-input" maxLength={100} value={memo} onChange={(event) => setMemo(event.target.value)} />
      </label>
      <Button type="submit">Create an invoice</Button>
    </form>
  );
}

function Send() {
  const { mode } = useWallet();
  const [invoice, setInvoice] = useState("");
  const [busy, setBusy] = useState(false);

  const pay = async (event: React.FormEvent) => {
    event.preventDefault();
    setBusy(true);
    try {
      await walletStore.pay(invoice);
      audio.play("sent");
      toast.success("Payment sent.");
      setInvoice("");
    } catch (error: any) {
      toast.error(error.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <form className="wallet-form" onSubmit={pay}>
      <label className="ss-field">
        Invoice
        <textarea
          className="ss-input"
          rows={4}
          required
          placeholder={mode === "demo" ? "lnfake..." : "lnbc..."}
          value={invoice}
          onChange={(event) => setInvoice(event.target.value)}
        />
      </label>
      <Button type="submit" disabled={busy}>
        {busy ? "Sending..." : "Pay the invoice"}
      </Button>
      {mode === "demo" ? (
        <Button ghost onClick={() => setInvoice(walletStore.demo.createInvoice(21, "Coffee at the demo shop", "shop").invoice)}>
          Get a 21 sat invoice from the demo shop
        </Button>
      ) : (
        <p className="ss-hint">Sending needs an admin key. A wallet connected with an invoice key can only receive.</p>
      )}
    </form>
  );
}

export default function ReceiveSend() {
  const [tab, setTab] = useState<"receive" | "send">("receive");
  return (
    <section className="ss-panel">
      <div className="ss-tabs" role="group" aria-label="Payment direction">
        {(["receive", "send"] as const).map((name) => (
          <button key={name} type="button" aria-pressed={tab === name} onClick={() => setTab(name)}>
            {name === "receive" ? "Receive" : "Send"}
          </button>
        ))}
      </div>
      {tab === "receive" ? <Receive /> : <Send />}
    </section>
  );
}
