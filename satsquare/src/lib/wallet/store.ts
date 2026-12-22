"use client";

import { useEffect, useSyncExternalStore } from "react";
import { DemoLedger, demoInvoiceSats, isDemoInvoice } from "./demoLedger";
import { LnbitsClient, normalizeLnbitsUrl, type LnbitsInvoice, type LnbitsPayment } from "./lnbits";

export interface LnbitsConnection {
  url: string;
  /** Invoice key to receive, or admin key to also send. */
  key: string;
  /** Admin key of the wallet that pays the prizes when this browser hosts a room. */
  prizeKey?: string;
}

export interface WalletState {
  mode: "demo" | "lnbits";
  ready: boolean;
  name: string;
  url: string | null;
  canPayPrizes: boolean;
  balance: number;
  payments: LnbitsPayment[];
}

const CONNECTION_KEY = "sq-lnbits-v1";
const INITIAL: WalletState = {
  mode: "demo",
  ready: false,
  name: "Demo wallet",
  url: null,
  canPayPrizes: false,
  balance: 0,
  payments: [],
};

/**
 * The player's wallet. It starts as the demo wallet and switches to LNbits once
 * a server is connected. Keys stay in this browser and only go to that server.
 */
class WalletStore {
  private state = INITIAL;
  private readonly listeners = new Set<() => void>();
  private started = false;

  readonly subscribe = (listener: () => void) => {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  };

  readonly snapshot = () => this.state;
  readonly serverSnapshot = () => INITIAL;

  start() {
    if (this.started) return;
    this.started = true;
    window.addEventListener("storage", (event) => {
      if (event.key === DemoLedger.storageKey || event.key === CONNECTION_KEY) void this.refresh().catch(() => {});
    });
    void this.refresh().catch(() => {});
  }

  get demo() {
    return new DemoLedger(window.localStorage);
  }

  connection(): LnbitsConnection | null {
    try {
      const raw = sessionStorage.getItem(CONNECTION_KEY) || localStorage.getItem(CONNECTION_KEY);
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  }

  async refresh(): Promise<void> {
    const connection = this.connection();
    if (!connection) {
      this.set({
        ...INITIAL,
        ready: true,
        balance: this.demo.balance(),
        payments: this.demo.payments(),
      });
      return;
    }
    const base = {
      mode: "lnbits" as const,
      ready: true,
      url: connection.url,
      canPayPrizes: Boolean(connection.prizeKey),
    };
    try {
      const client = new LnbitsClient(connection.url, connection.key);
      const [wallet, payments] = await Promise.all([client.wallet(), client.payments()]);
      this.set({ ...base, name: wallet.name, balance: wallet.balance, payments });
    } catch (error) {
      this.set({ ...this.state, ...base });
      throw error;
    }
  }

  /** Checks the keys against the server before keeping them. */
  async connect(input: LnbitsConnection, remember: boolean): Promise<void> {
    const url = normalizeLnbitsUrl(input.url);
    const connection: LnbitsConnection = { url, key: input.key.trim() };
    const prizeKey = input.prizeKey?.trim();
    if (!connection.key) throw new Error("Paste the invoice key of your wallet.");
    await new LnbitsClient(url, connection.key).wallet();
    if (prizeKey) {
      await new LnbitsClient(url, prizeKey).wallet();
      connection.prizeKey = prizeKey;
    }
    this.forgetConnection();
    (remember ? localStorage : sessionStorage).setItem(CONNECTION_KEY, JSON.stringify(connection));
    await this.refresh();
  }

  async disconnect(): Promise<void> {
    this.forgetConnection();
    await this.refresh();
  }

  async createInvoice(sats: number, memo: string): Promise<LnbitsInvoice> {
    const connection = this.connection();
    return connection
      ? new LnbitsClient(connection.url, connection.key).createInvoice(sats, memo)
      : this.demo.createInvoice(sats, memo);
  }

  async isPaid(hash: string): Promise<boolean> {
    const connection = this.connection();
    return connection ? new LnbitsClient(connection.url, connection.key).isPaid(hash) : this.demo.isPaid(hash);
  }

  async pay(invoice: string): Promise<void> {
    const connection = this.connection();
    if (connection) {
      if (isDemoInvoice(invoice)) throw new Error("This is a demo invoice. LNbits cannot pay it.");
      await new LnbitsClient(connection.url, connection.key).pay(invoice.trim());
    } else {
      if (!isDemoInvoice(invoice)) throw new Error("The demo wallet only pays demo invoices.");
      this.demo.pay(invoice);
    }
    await this.refresh();
  }

  /** Credits a demo invoice. Used when a prize or a top-up is play money. */
  async settleDemo(invoice: string): Promise<number> {
    const sats = this.demo.settle(invoice);
    await this.refresh().catch(() => {});
    return sats;
  }

  /**
   * Pays an invoice from the prize wallet of this browser. Without one, demo
   * invoices are accepted and settled by the wallet that created them.
   */
  async payPrize(invoice: string, sats: number): Promise<void> {
    const connection = this.connection();
    if (connection?.prizeKey) {
      await new LnbitsClient(connection.url, connection.prizeKey).pay(invoice);
    } else if (demoInvoiceSats(invoice) !== sats) {
      throw new Error("This room pays in demo sats.");
    }
  }

  /** Pays the reward of a solo round and says which wallet received it. */
  async rewardSolo(sats: number): Promise<"demo" | "lnbits"> {
    const memo = "Sat Square solo round";
    if (this.connection()?.prizeKey) {
      const { invoice } = await this.createInvoice(sats, memo);
      await this.payPrize(invoice, sats);
      await this.refresh().catch(() => {});
      return "lnbits";
    }
    await this.settleDemo(this.demo.createInvoice(sats, memo).invoice);
    return "demo";
  }

  private forgetConnection() {
    sessionStorage.removeItem(CONNECTION_KEY);
    localStorage.removeItem(CONNECTION_KEY);
  }

  private set(state: WalletState) {
    this.state = state;
    this.listeners.forEach((listener) => listener());
  }
}

export const walletStore = new WalletStore();

export function useWallet(): WalletState {
  useEffect(() => walletStore.start(), []);
  return useSyncExternalStore(walletStore.subscribe, walletStore.snapshot, walletStore.serverSnapshot);
}
