/**
 * @jest-environment node
 */
import { bolt11Sats } from "../bolt11";
import { DemoLedger, demoInvoiceSats, isDemoInvoice } from "../demoLedger";
import { LnbitsClient, normalizeLnbitsUrl } from "../lnbits";

const memoryStorage = () => {
  const data = new Map<string, string>();
  return {
    getItem: (key: string) => data.get(key) ?? null,
    setItem: (key: string, value: string) => void data.set(key, value),
    removeItem: (key: string) => void data.delete(key),
  };
};

describe("bolt11Sats", () => {
  it.each([
    // Invoice created by LNbits 1.7.1 with FakeWallet for 210 sats.
    ["lnbc2100n1p4jje3hdqgwpexj7n9xqrrsssp5rawfpte8a85gq0gn0", 210],
    // Examples of the BOLT11 specification.
    ["lnbc2500u1pvjluezpp5qqqsyqcyq5rqwzqfqqqsyqcyq5rqwzqf", 250_000],
    ["lnbc20m1pvjluezhp58yjmdan79s6qqdhdzgynm4zwqd5d7xmw5fk98", 2_000_000],
    ["LIGHTNING:LNTB10U1PVJLUEZ", 1000],
    ["lnbcrt500n1pvjluez", 50],
  ])("reads %s", (invoice, sats) => expect(bolt11Sats(invoice)).toBe(sats));

  it.each(["", "lnbc1pvjluez", "lnfake210xabc", "bc1qexample", "lnbc10p1pvjluez", "lnbc0n1pvjluez"])(
    "rejects %p",
    (invoice) => expect(bolt11Sats(invoice)).toBeNull()
  );
});

describe("demo ledger", () => {
  let ledger: DemoLedger;
  beforeEach(() => {
    ledger = new DemoLedger(memoryStorage());
  });

  it("credits an invoice once", () => {
    const { invoice, paymentHash } = ledger.createInvoice(120, "Prize");
    expect(isDemoInvoice(invoice)).toBe(true);
    expect(demoInvoiceSats(invoice)).toBe(120);
    expect(ledger.isPaid(paymentHash)).toBe(false);
    expect(ledger.settle(invoice)).toBe(120);
    expect(ledger.settle(invoice)).toBe(0);
    expect(ledger.balance()).toBe(120);
    expect(ledger.payments()).toHaveLength(1);
    expect(ledger.isPaid(paymentHash)).toBe(true);
  });

  it("pays the shop once, and only with enough sats", () => {
    const { invoice } = ledger.createInvoice(21, "Coffee", "shop");
    expect(() => ledger.pay(invoice)).toThrow("Not enough demo sats");
    ledger.settle(ledger.createInvoice(50, "Top-up").invoice);
    ledger.pay(invoice);
    expect(ledger.balance()).toBe(29);
    expect(() => ledger.pay(invoice)).toThrow("already paid");
  });

  it("refuses unknown and altered invoices", () => {
    const { invoice } = ledger.createInvoice(10, "Prize");
    expect(() => ledger.settle(invoice.replace("lnfake10", "lnfake9999"))).toThrow("Unknown demo invoice");
    expect(() => ledger.settle("lnfake10x" + "0".repeat(40))).toThrow("Unknown demo invoice");
    expect(() => ledger.pay(invoice)).toThrow("your own invoice");
    expect(() => ledger.createInvoice(-5, "")).toThrow();
    expect(() => ledger.createInvoice(1.5, "")).toThrow();
  });
});

describe("LNbits client", () => {
  const answer = (status: number, body: string) =>
    (global.fetch = jest.fn().mockResolvedValue(new Response(body, { status })) as any);

  it("only accepts https, or http on localhost", () => {
    expect(normalizeLnbitsUrl(" https://ln.example.com/wallet?usr=secret ")).toBe("https://ln.example.com");
    expect(normalizeLnbitsUrl("https://example.com/lnbits/")).toBe("https://example.com/lnbits");
    expect(normalizeLnbitsUrl("http://localhost:5055")).toBe("http://localhost:5055");
    expect(() => normalizeLnbitsUrl("http://ln.example.com")).toThrow("https");
    expect(() => normalizeLnbitsUrl("ln.example.com")).toThrow("full address");
  });

  it("converts the balance to sats and sends the key as a header", async () => {
    const fetch = answer(200, JSON.stringify({ name: "Player", balance: 210_999 }));
    await expect(new LnbitsClient("https://ln.example.com", "key").wallet()).resolves.toMatchObject({ balance: 210 });
    expect(fetch).toHaveBeenCalledWith(
      "https://ln.example.com/api/v1/wallet",
      expect.objectContaining({ headers: expect.objectContaining({ "X-Api-Key": "key" }) })
    );
  });

  it("reports a refusal as answered", async () => {
    answer(403, JSON.stringify({ detail: "Invoice (or Admin) key required." }));
    await expect(new LnbitsClient("https://ln.example.com").pay("lnbc")).rejects.toMatchObject({
      message: "Invoice (or Admin) key required.",
      answered: true,
    });
  });

  it("reports a lost or cut connection as unknown", async () => {
    global.fetch = jest.fn().mockRejectedValue(new Error("network"));
    await expect(new LnbitsClient("https://ln.example.com").pay("lnbc")).rejects.toMatchObject({ answered: false });
    answer(504, "<html>Gateway timeout</html>");
    await expect(new LnbitsClient("https://ln.example.com").pay("lnbc")).rejects.toMatchObject({ answered: false });
  });
});
