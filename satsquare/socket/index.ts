import { PrismaClient } from "@prisma/client";
import { config } from "dotenv";
import { Server } from "socket.io";
import { GameEngine } from "../src/game/engine";
import { LnbitsClient, normalizeLnbitsUrl } from "../src/lib/wallet/lnbits";
import { listQuizzes, loadQuiz } from "./quizzes";

config({ path: [".env.local", ".env"] });

const PORT = Number(process.env.SOCKET_PORT || 5157);
const MAX_PRIZE = Number(process.env.MAX_PRIZE_SATS || 1000);
const { LNBITS_URL, LNBITS_PRIZE_ADMIN_KEY } = process.env;

const prisma = new PrismaClient();
const io = new Server({
  path: "/ws/",
  cors: { origin: process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000" },
});

/** Without a prize wallet, the game still runs and pays play money. */
const prizeWallet =
  LNBITS_URL && LNBITS_PRIZE_ADMIN_KEY
    ? new LnbitsClient(normalizeLnbitsUrl(LNBITS_URL), LNBITS_PRIZE_ADMIN_KEY)
    : null;

const engine = new GameEngine({
  listQuizzes: () => listQuizzes(prisma),
  loadQuiz: (id) => loadQuiz(prisma, id),
  send: (clientId, event, data) => void io.to(clientId).emit(event, data),
  payPrize: async (invoice) => void (await prizeWallet?.pay(invoice)),
  simulatedPrizes: () => prizeWallet === null,
  maxPrize: MAX_PRIZE,
  onFinish: async ({ room, subject, top }) => {
    await prisma.topScore.createMany({
      data: top.map(({ username, points, sats }) => ({ username, points, room, sujet: subject, satsWinner: sats })),
    });
  },
});

io.on("connection", (socket) => {
  socket.onAny((event: string, data: unknown) => {
    engine.handle(socket.id, event, data).catch((error) => console.error(`Event ${event} failed:`, error));
  });
  socket.on("disconnect", () => engine.disconnect(socket.id));
});

io.listen(PORT);
console.log(`Game server on port ${PORT}, prizes in ${prizeWallet ? "LNbits sats" : "demo sats"}`);
