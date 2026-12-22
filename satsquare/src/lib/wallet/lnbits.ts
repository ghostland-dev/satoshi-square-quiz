export interface LnbitsWallet {
  id?: string;
  name: string;
  /** Balance in sats. */
  balance: number;
}

export interface LnbitsInvoice {
  paymentHash: string;
  invoice: string;
}

export interface LnbitsPayment {
  hash: string;
  /** Positive when received, negative when sent, in sats. */
  sats: number;
  memo: string;
  pending: boolean;
  /** Milliseconds since the epoch. */
  time: number;
}

/** `answered` is false when the server never replied, so a payment may still have gone through. */
export class LnbitsError extends Error {
  constructor(message: string, readonly status: number, readonly answered: boolean) {
    super(message);
    this.name = "LnbitsError";
  }
}

const TIMEOUT_MS = 15_000;

/** Accepts a pasted LNbits address and keeps only its origin and base path. */
export function normalizeLnbitsUrl(value: string): string {
  let url: URL;
  try {
    url = new URL(value.trim());
  } catch {
    throw new LnbitsError("Enter the full address of your LNbits server.", 0, true);
  }
  const local = ["localhost", "127.0.0.1", "[::1]"].includes(url.hostname);
  if (url.protocol !== "https:" && !(local && url.protocol === "http:")) {
    throw new LnbitsError("Use an https address. Plain http only works for localhost.", 0, true);
  }
  return `${url.origin}${url.pathname.replace(/\/(wallet|api|admin)?(\/.*)?$/, "")}`;
}

/** Small client for the LNbits wallet API. Works in the browser and in Node. */
export class LnbitsClient {
  constructor(private readonly url: string, private readonly key = "") {}

  async wallet(): Promise<LnbitsWallet> {
    const data = await this.request("GET", "/api/v1/wallet");
    return { id: data.id, name: data.name, balance: Math.floor(data.balance / 1000) };
  }

  /** Works with an invoice key: it can receive, never spend. */
  async createInvoice(sats: number, memo: string): Promise<LnbitsInvoice> {
    const data = await this.request("POST", "/api/v1/payments", {
      out: false,
      amount: sats,
      unit: "sat",
      memo,
      expiry: 3600,
    });
    return { paymentHash: data.payment_hash, invoice: data.bolt11 || data.payment_request };
  }

  /** Needs an admin key. */
  async pay(invoice: string): Promise<{ paymentHash: string }> {
    const data = await this.request("POST", "/api/v1/payments", { out: true, bolt11: invoice });
    return { paymentHash: data.payment_hash };
  }

  async isPaid(paymentHash: string): Promise<boolean> {
    const data = await this.request("GET", `/api/v1/payments/${encodeURIComponent(paymentHash)}`);
    return data.paid === true;
  }

  async payments(limit = 20): Promise<LnbitsPayment[]> {
    const data = await this.request("GET", `/api/v1/payments?limit=${limit}`);
    return data.map((item: any) => ({
      hash: item.checking_id || item.payment_hash,
      sats: Math.trunc(item.amount / 1000),
      memo: item.memo || "",
      pending: item.status ? item.status === "pending" : Boolean(item.pending),
      time: typeof item.time === "number" ? item.time * 1000 : Date.parse(item.time),
    }));
  }

  decode(invoice: string): Promise<any> {
    return this.request("POST", "/api/v1/payments/decode", { data: invoice });
  }

  private async request(method: string, path: string, body?: unknown): Promise<any> {
    let response: Response;
    try {
      response = await fetch(this.url + path, {
        method,
        headers: {
          Accept: "application/json",
          ...(this.key ? { "X-Api-Key": this.key } : {}),
          ...(body ? { "Content-Type": "application/json" } : {}),
        },
        body: body ? JSON.stringify(body) : undefined,
        signal: AbortSignal.timeout(TIMEOUT_MS),
      });
    } catch {
      const hint = /\/\/(localhost|127\.0\.0\.1|\[::1\])/.test(this.url)
        ? "Check that it is running, and allow this site to reach your computer if the browser asks."
        : "Check the address and your connection.";
      throw new LnbitsError(`LNbits did not answer. ${hint}`, 0, false);
    }
    const data = await response.json().catch(() => null);
    if (!response.ok || data === null) {
      const detail = typeof data?.detail === "string" ? data.detail : `LNbits answered ${response.status}`;
      throw new LnbitsError(detail, response.status, data !== null);
    }
    return data;
  }
}
