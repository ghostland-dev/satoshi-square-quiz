/**
 * @jest-environment node
 */
import { getServerSession } from "next-auth/next";
import { NextRequest } from "next/server";
import prisma from "@/db/prisma";
import { GET as checkInvoice } from "./check-invoice-status/route";
import { POST as createInvoice } from "./create-invoice/route";
import { POST as decodeInvoice } from "./decode-invoice/route";
import { POST as unlink } from "./disassociate-wallet/route";
import { GET as walletDetails } from "./get-wallet-details/route";
import { POST as payInvoice } from "./pay-invoice/route";
import { POST as link } from "./update-wallet/route";

jest.mock("next-auth/next");
jest.mock("@/app/api/auth/[...nextauth]/options", () => ({ authOptions: {} }));
jest.mock("@/db/prisma", () => ({
  __esModule: true,
  default: { utilisateur: { findUnique: jest.fn(), update: jest.fn() } },
}));

const session = getServerSession as jest.Mock;
const { findUnique, update } = prisma.utilisateur as unknown as { findUnique: jest.Mock; update: jest.Mock };
const lnbits = jest.fn();

const post = (body: unknown = {}) =>
  new NextRequest("http://localhost/api", { method: "POST", body: typeof body === "string" ? body : JSON.stringify(body) });
const reply = (status: number, body: unknown) => lnbits.mockResolvedValueOnce(new Response(JSON.stringify(body), { status }));
const request = () => {
  const [url, options] = lnbits.mock.calls.at(-1)!;
  return { url, key: options.headers["X-Api-Key"], body: options.body && JSON.parse(options.body) };
};

beforeEach(() => {
  process.env.LNBITS_URL = "https://ln.example.com";
  global.fetch = lnbits as any;
  lnbits.mockReset();
  session.mockResolvedValue({ user: { email: "ada@example.com" } });
  findUnique.mockResolvedValue({ id: 7, email: "ada@example.com", walletId: "ada-invoice-key" });
});

describe("without a session", () => {
  beforeEach(() => session.mockResolvedValue(null));

  it.each([
    ["create", () => createInvoice(post({ amount: 10 }))],
    ["pay", () => payInvoice(post({ invoice: "lnbc", adminKey: "key" }))],
    ["decode", () => decodeInvoice(post({ invoice: "lnbc" }))],
    ["check", () => checkInvoice(new NextRequest("http://localhost/api?payment_hash=abc"))],
    ["details", () => walletDetails()],
    ["link", () => link(post({ userId: 1, invoiceKey: "key" }))],
    ["unlink", () => unlink()],
  ])("%s is refused", async (_name, call) => {
    expect((await call()).status).toBe(401);
    expect(lnbits).not.toHaveBeenCalled();
    expect(update).not.toHaveBeenCalled();
  });
});

describe("create an invoice", () => {
  it("uses the user's own invoice key", async () => {
    reply(201, { payment_hash: "hash", bolt11: "lnbc100n1" });
    const response = await createInvoice(post({ amount: 10, memo: "Prize" }));
    expect(response.status).toBe(201);
    expect(await response.json()).toEqual({ paymentHash: "hash", invoice: "lnbc100n1" });
    expect(request()).toMatchObject({ key: "ada-invoice-key", body: { out: false, amount: 10 } });
  });

  it.each([0, -1, 1.5, "10", undefined])("refuses the amount %p", async (amount) => {
    expect((await createInvoice(post({ amount }))).status).toBe(400);
  });

  it("asks for a linked wallet", async () => {
    findUnique.mockResolvedValue({ id: 7, walletId: null });
    expect((await createInvoice(post({ amount: 10 }))).status).toBe(400);
  });
});

describe("pay an invoice", () => {
  it("only spends with the key sent by the user", async () => {
    process.env.LNBITS_PRIZE_ADMIN_KEY = "server-prize-key";
    expect((await payInvoice(post({ invoice: "lnbc100n1" }))).status).toBe(400);
    expect(lnbits).not.toHaveBeenCalled();
    reply(201, { payment_hash: "hash" });
    expect((await payInvoice(post({ invoice: "lnbc100n1", adminKey: "ada-admin-key" }))).status).toBe(201);
    expect(request()).toMatchObject({ key: "ada-admin-key", body: { out: true, bolt11: "lnbc100n1" } });
  });

  it("passes on the reason given by LNbits", async () => {
    reply(403, { detail: "Admin key required." });
    const response = await payInvoice(post({ invoice: "lnbc100n1", adminKey: "wrong" }));
    expect(response.status).toBe(400);
    expect(await response.json()).toEqual({ error: "Admin key required." });
  });

  it("handles a malformed body", async () => {
    expect((await payInvoice(post("not json"))).status).toBe(400);
  });
});

describe("linked wallet", () => {
  it("is checked with LNbits, then saved for the session user only", async () => {
    reply(200, { name: "Ada", balance: 42_000 });
    const response = await link(post({ userId: 1, invoiceKey: " new-key " }));
    expect(await response.json()).toEqual({ name: "Ada", balance: 42 });
    expect(update).toHaveBeenCalledWith({ where: { id: 7 }, data: { walletId: "new-key", balance: BigInt(42) } });
  });

  it("is not saved when LNbits refuses the key", async () => {
    reply(404, { detail: "Wallet not found." });
    expect((await link(post({ invoiceKey: "bad" }))).status).toBe(400);
    expect(update).not.toHaveBeenCalled();
  });

  it("is read and unlinked", async () => {
    reply(200, { name: "Ada", balance: 1000, id: "private" });
    expect(await (await walletDetails()).json()).toEqual({ name: "Ada", balance: 1 });
    expect((await unlink()).status).toBe(200);
    expect(update).toHaveBeenCalledWith({ where: { id: 7 }, data: { walletId: null, balance: null } });
  });

  it("answers 404 when there is none", async () => {
    findUnique.mockResolvedValue({ id: 7, walletId: null });
    expect((await walletDetails()).status).toBe(404);
  });
});

it("tells whether an invoice is paid", async () => {
  reply(200, { paid: true, preimage: "secret" });
  const response = await checkInvoice(new NextRequest("http://localhost/api?payment_hash=abc"));
  expect(await response.json()).toEqual({ paid: true });
});

it("explains a missing configuration", async () => {
  delete process.env.LNBITS_URL;
  expect((await walletDetails()).status).toBe(503);
});

it("reports LNbits being down", async () => {
  lnbits.mockRejectedValueOnce(new Error("network"));
  expect((await walletDetails()).status).toBe(502);
});
