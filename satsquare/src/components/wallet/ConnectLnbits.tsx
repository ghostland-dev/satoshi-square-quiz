"use client";

import { useState } from "react";
import toast from "react-hot-toast";
import Button from "@/components/Button";
import { useWallet, walletStore } from "@/lib/wallet/store";

export default function ConnectLnbits() {
  const wallet = useWallet();
  const [url, setUrl] = useState("");
  const [key, setKey] = useState("");
  const [prizeKey, setPrizeKey] = useState("");
  const [remember, setRemember] = useState(false);
  const [busy, setBusy] = useState(false);

  if (wallet.mode === "lnbits") {
    return (
      <section className="ss-panel">
        <h2 className="ss-card-title">LNbits is connected</h2>
        <p className="ss-hint">
          {wallet.url}
          <br />
          {wallet.canPayPrizes
            ? "This browser can also pay prizes and solo rewards from your prize wallet."
            : "No prize wallet: rooms hosted here pay demo sats."}
        </p>
        <Button ghost onClick={() => walletStore.disconnect().then(() => toast.success("Keys removed from this browser."))}>
          Disconnect and forget the keys
        </Button>
      </section>
    );
  }

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    setBusy(true);
    try {
      await walletStore.connect({ url, key, prizeKey }, remember);
      toast.success("LNbits wallet connected.");
    } catch (error: any) {
      toast.error(error.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <form className="ss-panel" onSubmit={submit}>
      <h2 className="ss-card-title">Use your LNbits wallet</h2>
      <label className="ss-field">
        LNbits address
        <input
          className="ss-input"
          type="url"
          required
          placeholder="https://lnbits.example.com"
          value={url}
          onChange={(event) => setUrl(event.target.value)}
        />
      </label>
      <label className="ss-field">
        Invoice key, to receive
        <input
          className="ss-input"
          type="password"
          autoComplete="off"
          required
          value={key}
          onChange={(event) => setKey(event.target.value)}
        />
      </label>
      <details>
        <summary>Pay prizes from a second wallet</summary>
        <label className="ss-field">
          Admin key of the prize wallet
          <input
            className="ss-input"
            type="password"
            autoComplete="off"
            value={prizeKey}
            onChange={(event) => setPrizeKey(event.target.value)}
          />
        </label>
        <p className="ss-hint">An admin key can spend everything in its wallet. Use a wallet that only holds test sats.</p>
      </details>
      <label className="ss-check">
        <input type="checkbox" checked={remember} onChange={(event) => setRemember(event.target.checked)} />
        Remember the keys in this browser. Needed to play from several tabs.
      </label>
      <Button type="submit" disabled={busy}>
        {busy ? "Checking..." : "Connect"}
      </Button>
      <p className="ss-hint">The keys stay in this browser and are only sent to your server.</p>
    </form>
  );
}
