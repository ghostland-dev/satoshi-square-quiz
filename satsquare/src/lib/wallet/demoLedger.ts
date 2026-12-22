import type { LnbitsInvoice, LnbitsPayment } from "./lnbits";

/**
 * A wallet that lives in the browser and mirrors what the quiz needs from
 * LNbits: a balance, invoices and a payment list. Its sats are play money and
 * its invoices start with `lnfake`, so no real wallet can mistake them.
 */
export const DEMO_PREFIX = "lnfake";
export const DEMO_TOP_UP_LIMIT = 10_000;

const KEY = "sq-demo-wallet-v1";
const MAX_HISTORY = 50;

interface DemoInvoice {
  sats: number;
  memo: string;
  paid: boolean;
  /** Invoices of the demo shop are there to try sending sats. */
  owner: "player" | "shop";
}

interface Ledger {
  balance: number;
  payments: LnbitsPayment[];
  invoices: Record<string, DemoInvoice>;
}

const empty = (): Ledger => ({ balance: 0, payments: [], invoices: {} });

const randomHex = (bytes: number) =>
  Array.from(crypto.getRandomValues(new Uint8Array(bytes)), (byte) => byte.toString(16).padStart(2, "0")).join("");

export const isDemoInvoice = (invoice: string) => invoice.trim().toLowerCase().startsWith(DEMO_PREFIX);

export function demoInvoiceSats(invoice: string): number | null {
  const match = /^lnfake(\d+)x[0-9a-f]{40}$/.exec(invoice.trim().toLowerCase());
  const sats = match ? Number(match[1]) : 0;
  return Number.isSafeInteger(sats) && sats > 0 ? sats : null;
}

export class DemoLedger {
  constructor(private readonly storage: Pick<Storage, "getItem" | "setItem" | "removeItem">) {}

  static readonly storageKey = KEY;

  balance(): number {
    return this.read().balance;
  }

  payments(): LnbitsPayment[] {
    return this.read().payments;
  }

  createInvoice(sats: number, memo: string, owner: DemoInvoice["owner"] = "player"): LnbitsInvoice {
    if (!Number.isSafeInteger(sats) || sats <= 0) throw new Error("Enter a whole number of sats.");
    const ledger = this.read();
    const hash = randomHex(20);
    ledger.invoices[hash] = { sats, memo, paid: false, owner };
    this.write(ledger);
    return { paymentHash: hash, invoice: `${DEMO_PREFIX}${sats}x${hash}` };
  }

  isPaid(hash: string): boolean {
    return this.read().invoices[hash]?.paid === true;
  }

  /** The demo bank pays one of the player's invoices. Paying twice has no effect. */
  settle(invoice: string): number {
    const { ledger, hash, entry } = this.find(invoice);
    if (entry.owner !== "player") throw new Error("This invoice belongs to the demo shop.");
    if (entry.paid) return 0;
    entry.paid = true;
    ledger.balance += entry.sats;
    this.record(ledger, hash, entry.sats, entry.memo);
    return entry.sats;
  }

  /** The player pays an invoice of the demo shop. */
  pay(invoice: string): number {
    const { ledger, hash, entry } = this.find(invoice);
    if (entry.owner === "player") throw new Error("You cannot pay your own invoice.");
    if (entry.paid) throw new Error("This invoice is already paid.");
    if (ledger.balance < entry.sats) throw new Error("Not enough demo sats. Play a round to earn some.");
    entry.paid = true;
    ledger.balance -= entry.sats;
    this.record(ledger, hash, -entry.sats, entry.memo);
    return entry.sats;
  }

  reset() {
    this.storage.removeItem(KEY);
  }

  private find(invoice: string) {
    const hash = invoice.trim().toLowerCase().split("x")[1] || "";
    const ledger = this.read();
    const entry = Object.hasOwn(ledger.invoices, hash) ? ledger.invoices[hash] : undefined;
    if (!entry || demoInvoiceSats(invoice) !== entry.sats) throw new Error("Unknown demo invoice.");
    return { ledger, hash, entry };
  }

  private record(ledger: Ledger, hash: string, sats: number, memo: string) {
    ledger.payments = [{ hash, sats, memo, pending: false, time: Date.now() }, ...ledger.payments].slice(0, MAX_HISTORY);
    this.write(ledger);
  }

  private read(): Ledger {
    try {
      return { ...empty(), ...JSON.parse(this.storage.getItem(KEY) || "{}") };
    } catch {
      return empty();
    }
  }

  private write(ledger: Ledger) {
    this.storage.setItem(KEY, JSON.stringify(ledger));
  }
}
