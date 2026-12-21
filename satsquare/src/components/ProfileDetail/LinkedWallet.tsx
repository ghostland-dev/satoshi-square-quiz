"use client";

import QRCode from "qrcode.react";
import React, { useCallback, useEffect, useState } from "react";
import toast from "react-hot-toast";
import Button from "@/components/Button";
import { audio } from "@/lib/audio";

interface Wallet {
  name: string;
  balance: number;
}

async function api(path: string, body?: unknown) {
  const response = await fetch(`/api/${path}`, {
    method: body ? "POST" : "GET",
    headers: { "Content-Type": "application/json" },
    body: body ? JSON.stringify(body) : undefined,
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw Object.assign(new Error(data.error || "The request failed."), { status: response.status });
  return data;
}

/** LNbits wallet saved on the user's account. Only its invoice key is stored. */
export default function LinkedWallet() {
  const [wallet, setWallet] = useState<Wallet | null>(null);
  const [invoiceKey, setInvoiceKey] = useState("");
  const [amount, setAmount] = useState(100);
  const [invoice, setInvoice] = useState("");
  const [payment, setPayment] = useState({ invoice: "", adminKey: "" });

  const run = async (task: () => Promise<void>) => {
    try {
      await task();
    } catch (error: any) {
      toast.error(error.message);
    }
  };

  const load = useCallback(async () => {
    try {
      setWallet(await api("get-wallet-details"));
    } catch (error: any) {
      setWallet(null);
      if (error.status !== 404) toast.error(error.message);
    }
  }, []);
  useEffect(() => {
    void load();
  }, [load]);

  const submit = (task: () => Promise<void>) => (event: React.FormEvent) => {
    event.preventDefault();
    void run(task);
  };

  if (!wallet) {
    return (
      <form
        className="ss-panel"
        onSubmit={submit(async () => {
          setWallet(await api("update-wallet", { invoiceKey }));
          setInvoiceKey("");
          toast.success("Wallet linked.");
        })}
      >
        <h2 className="ss-card-title">LNbits wallet</h2>
        <label className="ss-field">
          Invoice key
          <input
            className="ss-input"
            type="password"
            autoComplete="off"
            required
            value={invoiceKey}
            onChange={(event) => setInvoiceKey(event.target.value)}
          />
        </label>
        <Button type="submit">Link the wallet</Button>
        <p className="ss-hint">Use the invoice key, not the admin key. It can receive sats and never spend them.</p>
      </form>
    );
  }

  return (
    <section className="ss-panel">
      <h2 className="ss-card-title">{wallet.name}</h2>
      <p className="text-center text-2xl font-bold text-slate-800">{wallet.balance.toLocaleString("en")} sats</p>

      <form
        className="wallet-form"
        onSubmit={submit(async () => {
          setInvoice((await api("create-invoice", { amount, memo: "Sat Square" })).invoice);
        })}
      >
        <label className="ss-field">
          Receive, in sats
          <input
            className="ss-input"
            type="number"
            min={1}
            required
            value={amount || ""}
            onChange={(event) => setAmount(Number(event.target.value))}
          />
        </label>
        <Button type="submit">Create an invoice</Button>
      </form>
      {invoice && (
        <div className="wallet-form">
          <div className="wallet-qr">
            <QRCode value={invoice} size={180} includeMargin />
          </div>
          <code className="wallet-invoice">{invoice}</code>
        </div>
      )}

      <details>
        <summary>Pay an invoice</summary>
        <form
          className="wallet-form"
          onSubmit={submit(async () => {
            await api("pay-invoice", payment);
            setPayment({ invoice: "", adminKey: "" });
            audio.play("sent");
            toast.success("Payment sent.");
            await load();
          })}
        >
          <label className="ss-field">
            Invoice
            <textarea
              className="ss-input"
              rows={3}
              required
              value={payment.invoice}
              onChange={(event) => setPayment({ ...payment, invoice: event.target.value })}
            />
          </label>
          <label className="ss-field">
            Admin key, used once and not saved
            <input
              className="ss-input"
              type="password"
              autoComplete="off"
              required
              value={payment.adminKey}
              onChange={(event) => setPayment({ ...payment, adminKey: event.target.value })}
            />
          </label>
          <Button type="submit">Pay</Button>
        </form>
      </details>

      <Button
        ghost
        onClick={() =>
          run(async () => {
            await api("disassociate-wallet", {});
            setWallet(null);
            setInvoice("");
            toast.success("Wallet unlinked.");
          })
        }
      >
        Unlink the wallet
      </Button>
    </section>
  );
}
