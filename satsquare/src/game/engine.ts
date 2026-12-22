import { bolt11Sats } from "../lib/wallet/bolt11";
import { demoInvoiceSats } from "../lib/wallet/demoLedger";
import { answerPoints, prizeFor } from "./scoring";
import type { FinalScore, GameDependencies, GameStatus, LoadedQuiz, PublicPlayer } from "./types";

const START_SECONDS = 3;
const PREPARE_SECONDS = 2;
const MAX_PLAYERS = 100;
const MAX_CODE_TRIES = 5;
const BOT_NAMES = ["Hal", "Ada", "Nick", "Wei", "Grace", "Adam", "Marta", "Joan"];

interface Player extends PublicPlayer {
  streak: number;
}

interface Prize {
  sats: number;
  rank: number;
  status: "offered" | "paying" | "paid" | "locked";
}

interface Room {
  code: string;
  hostId: string;
  quiz: LoadedQuiz;
  prizeSats: number;
  players: Map<string, Player>;
  current: number;
  phase: "lobby" | "running" | "answering" | "review" | "leaderboard" | "finished";
  answers: Map<string, { key: number; at: number }>;
  roundStart: number;
  prizes: Map<string, Prize>;
  /** Ends the current pause early. */
  skip: (() => void) | null;
  timers: Set<ReturnType<typeof setTimeout>>;
  closed: boolean;
}

/**
 * Runs the live rooms. It knows nothing about sockets, the database or LNbits:
 * the socket server and the static demo both plug their own dependencies in.
 */
export class GameEngine {
  private readonly rooms = new Map<string, Room>();
  private readonly hosts = new Map<string, Room>();
  private readonly guests = new Map<string, Room>();

  constructor(private readonly deps: GameDependencies) {}

  async handle(clientId: string, event: string, data?: any): Promise<void> {
    switch (event) {
      case "requestQuizzes":
        return this.listQuizzes(clientId);
      case "manager:createRoom":
        return this.createRoom(clientId, data);
      case "manager:addBot":
        return this.addBot(clientId);
      case "manager:kickPlayer":
        return this.kick(clientId, data);
      case "manager:startGame":
        return this.start(clientId);
      case "manager:abortQuiz":
        this.hosts.get(clientId)?.skip?.();
        return;
      case "manager:showLeaderboard":
        return this.showLeaderboard(clientId);
      case "manager:nextQuestion":
        return this.next(clientId);
      case "manager:closeRoom":
        return this.closeRoom(this.hosts.get(clientId));
      case "player:checkRoom":
        return this.checkRoom(clientId, data);
      case "player:join":
        return this.join(clientId, data);
      case "player:selectedAnswer":
        return this.answer(clientId, data);
      case "player:leave":
        return this.leave(clientId);
      case "prize:claim":
        return this.claim(clientId, data);
    }
  }

  disconnect(clientId: string) {
    this.closeRoom(this.hosts.get(clientId));
    this.leave(clientId);
  }

  hasRoom(code: string) {
    return this.rooms.has(code);
  }

  private async listQuizzes(clientId: string) {
    try {
      this.deps.send(clientId, "quizzesList", await this.deps.listQuizzes());
    } catch {
      this.error(clientId, "The quizzes could not be loaded.");
    }
  }

  private async createRoom(clientId: string, data: any) {
    let quiz: LoadedQuiz | null = null;
    try {
      quiz = await this.deps.loadQuiz(Number(data?.quizId));
    } catch {
      return this.error(clientId, "The quiz could not be loaded.");
    }
    if (!quiz) return this.error(clientId, "Select a quiz first.");
    if (!quiz.questions.length) return this.error(clientId, "This quiz has no question yet.");
    if (quiz.password !== data?.password) return this.error(clientId, "Wrong host password.");

    const prizeSats = Number(data?.prizeSats ?? 0);
    if (!Number.isSafeInteger(prizeSats) || prizeSats < 0 || prizeSats > this.deps.maxPrize) {
      return this.error(clientId, `The prize must be between 0 and ${this.deps.maxPrize} sats.`);
    }

    this.closeRoom(this.hosts.get(clientId));
    let code = this.newCode();
    let remote = true;
    if (this.deps.publishRoom) {
      let outcome = await this.deps.publishRoom(code);
      for (let tries = 1; outcome === "taken" && tries < MAX_CODE_TRIES; tries++) {
        code = this.newCode();
        outcome = await this.deps.publishRoom(code);
      }
      remote = outcome === "online";
    }
    const room: Room = {
      code,
      hostId: clientId,
      quiz,
      prizeSats,
      players: new Map(),
      current: 0,
      phase: "lobby",
      answers: new Map(),
      roundStart: 0,
      prizes: new Map(),
      skip: null,
      timers: new Set(),
      closed: false,
    };
    this.rooms.set(room.code, room);
    this.hosts.set(clientId, room);
    this.deps.send(clientId, "manager:roomCreated", {
      code: room.code,
      subject: quiz.subject,
      questions: quiz.questions.length,
      prizeSats,
      simulated: this.deps.simulatedPrizes(),
      remote,
    });
  }

  private checkRoom(clientId: string, code: any) {
    const room = this.rooms.get(String(code ?? "").trim());
    if (!room) return this.error(clientId, "No room has this code.");
    if (room.phase !== "lobby") return this.error(clientId, "This game has already started.");
    this.deps.send(clientId, "game:successRoom", room.code);
  }

  private join(clientId: string, data: any) {
    const room = this.rooms.get(String(data?.room ?? ""));
    const username = String(data?.username ?? "").trim();
    if (!room) return this.error(clientId, "No room has this code.");
    if (room.phase !== "lobby") return this.error(clientId, "This game has already started.");
    if (username.length < 2 || username.length > 20) return this.error(clientId, "Use a name of 2 to 20 characters.");
    if (room.players.size >= MAX_PLAYERS) return this.error(clientId, "This room is full.");
    if (this.nameTaken(room, username)) return this.error(clientId, "This name is already taken.");

    this.leave(clientId);
    room.players.set(clientId, { id: clientId, username, points: 0, streak: 0, bot: false });
    this.guests.set(clientId, room);
    this.deps.send(clientId, "game:successJoin", { username, subject: room.quiz.subject });
    this.sendPlayers(room);
  }

  private addBot(clientId: string) {
    const room = this.hosts.get(clientId);
    if (!room || room.phase !== "lobby") return;
    const name = BOT_NAMES.map((bot) => `${bot} (bot)`).find((bot) => !this.nameTaken(room, bot));
    if (!name) return this.error(clientId, "No more practice players available.");
    const id = `bot:${room.code}:${name}`;
    room.players.set(id, { id, username: name, points: 0, streak: 0, bot: true });
    this.sendPlayers(room);
  }

  private kick(clientId: string, playerId: any) {
    const room = this.hosts.get(clientId);
    const player = room?.players.get(String(playerId));
    if (!room || !player || room.phase !== "lobby") return;
    room.players.delete(player.id);
    this.guests.delete(player.id);
    if (!player.bot) this.deps.send(player.id, "game:kick");
    this.sendPlayers(room);
  }

  private async start(clientId: string) {
    const room = this.hosts.get(clientId);
    if (!room || room.phase !== "lobby") return;
    if (!room.players.size) return this.error(clientId, "Wait for at least one player.");
    room.phase = "running";
    this.broadcast(room, "game:status", {
      name: "SHOW_START",
      data: { time: START_SECONDS, subject: room.quiz.subject },
    });
    await this.pause(room, START_SECONDS);
    this.broadcast(room, "game:startCooldown");
    await this.pause(room, START_SECONDS, true);
    await this.playRound(room);
  }

  private async next(clientId: string) {
    const room = this.hosts.get(clientId);
    if (!room || room.phase !== "leaderboard") return;
    room.phase = "running";
    room.current += 1;
    await this.playRound(room);
  }

  private async playRound(room: Room) {
    if (room.closed) return;
    const { question, answers, image, time, cooldown, solution } = room.quiz.questions[room.current];
    const progress = { current: room.current + 1, total: room.quiz.questions.length };
    room.answers.clear();

    this.broadcast(room, "game:updateQuestion", progress);
    this.broadcast(room, "game:status", { name: "SHOW_PREPARED", data: progress });
    await this.pause(room, PREPARE_SECONDS);

    this.broadcast(room, "game:status", { name: "SHOW_QUESTION", data: { question, image, cooldown } });
    await this.pause(room, cooldown);
    if (room.closed) return;

    room.phase = "answering";
    room.roundStart = Date.now();
    this.broadcast(room, "game:status", {
      name: "SELECT_ANSWER",
      data: { question, answers, image, time, totalPlayers: room.players.size },
    });
    this.playBots(room);
    await this.pause(room, time, true);
    if (room.closed) return;

    room.phase = "review";
    const results = [...room.players.values()].map((player) => {
      const answer = room.answers.get(player.id);
      const correct = answer?.key === solution;
      player.streak = correct ? player.streak + 1 : 0;
      const points = correct ? answerPoints(answer!.at - room.roundStart, time, player.streak) : 0;
      player.points += points;
      return { player, correct, points, answered: Boolean(answer) };
    });
    const ranking = this.ranking(room);
    for (const { player, correct, points, answered } of results) {
      if (player.bot) continue;
      const rank = ranking.indexOf(player) + 1;
      this.status(player.id, {
        name: "SHOW_RESULT",
        data: {
          correct,
          answered,
          points,
          total: player.points,
          streak: player.streak,
          rank,
          ahead: ranking[rank - 2]?.username ?? null,
        },
      });
    }

    const responses = answers.map((_, key) => [...room.answers.values()].filter((answer) => answer.key === key).length);
    this.status(room.hostId, {
      name: "SHOW_RESPONSES",
      data: { question, answers, image, responses, correct: solution },
    });
  }

  private answer(clientId: string, key: any) {
    const room = this.guests.get(clientId);
    if (!room || room.phase !== "answering" || room.answers.has(clientId)) return;
    if (!Number.isInteger(key) || key < 0 || key >= room.quiz.questions[room.current].answers.length) return;
    this.recordAnswer(room, clientId, key);
    if (room.phase === "answering") this.status(clientId, { name: "WAIT", data: { text: "Answer locked in" } });
  }

  private recordAnswer(room: Room, playerId: string, key: number) {
    room.answers.set(playerId, { key, at: Date.now() });
    this.deps.send(room.hostId, "game:playerAnswer", room.answers.size);
    if (room.answers.size >= room.players.size) room.skip?.();
  }

  private playBots(room: Room) {
    const { answers, solution, time } = room.quiz.questions[room.current];
    const round = room.current;
    for (const bot of room.players.values()) {
      if (!bot.bot) continue;
      const key = Math.random() < 0.6 ? solution : Math.floor(Math.random() * answers.length);
      const timer = setTimeout(() => {
        room.timers.delete(timer);
        if (room.phase === "answering" && room.current === round) this.recordAnswer(room, bot.id, key);
      }, (0.15 + Math.random() * 0.5) * time * 1000);
      room.timers.add(timer);
    }
  }

  private async showLeaderboard(clientId: string) {
    const room = this.hosts.get(clientId);
    if (!room || room.phase !== "review") return;
    if (room.current + 1 >= room.quiz.questions.length) return this.finish(room);
    room.phase = "leaderboard";
    this.status(room.hostId, {
      name: "SHOW_LEADERBOARD",
      data: { leaderboard: this.ranking(room).slice(0, 5).map(({ username, points }) => ({ username, points })) },
    });
  }

  private async finish(room: Room) {
    room.phase = "finished";
    const ranking = this.ranking(room);
    const simulated = this.deps.simulatedPrizes();
    const top: FinalScore[] = [];

    ranking.forEach((player, index) => {
      const rank = index + 1;
      const sats = !player.bot && player.points > 0 ? prizeFor(rank, room.prizeSats) : 0;
      if (rank <= 3) top.push({ username: player.username, points: player.points, sats });
      if (player.bot) return;
      if (sats > 0) room.prizes.set(player.id, { sats, rank, status: "offered" });
      this.status(player.id, {
        name: "FINISH",
        data: { rank, players: ranking.length, points: player.points, prize: sats ? { sats, simulated } : null },
      });
    });
    this.status(room.hostId, {
      name: "FINISH",
      data: { subject: room.quiz.subject, top, prizeSats: room.prizeSats, simulated },
    });
    await this.deps.onFinish?.({ room: room.code, subject: room.quiz.subject, top }).catch(() => {});
  }

  /** Pays a winner once, and only an invoice of exactly the amount won. */
  private async claim(clientId: string, data: any) {
    const room = this.guests.get(clientId);
    const prize = room?.prizes.get(clientId);
    if (!room || !prize || prize.status !== "offered") return;

    const invoice = String(data?.invoice ?? "").trim();
    const sats = this.deps.simulatedPrizes() ? demoInvoiceSats(invoice) : bolt11Sats(invoice);
    if (sats !== prize.sats) {
      return this.deps.send(clientId, "prize:failed", `Send an invoice of exactly ${prize.sats} sats.`);
    }

    prize.status = "paying";
    try {
      await this.deps.payPrize(invoice, prize.sats);
      prize.status = "paid";
      this.deps.send(clientId, "prize:paid", { invoice, sats: prize.sats });
      const username = room.players.get(clientId)?.username;
      this.deps.send(room.hostId, "prize:sent", { username, sats: prize.sats });
    } catch (error: any) {
      const unknown = error?.answered === false;
      prize.status = unknown ? "locked" : "offered";
      this.deps.send(
        clientId,
        "prize:failed",
        unknown
          ? "The payment could not be confirmed. Check your wallet, then ask the host."
          : error?.message || "The prize could not be paid."
      );
    }
  }

  private leave(clientId: string) {
    const room = this.guests.get(clientId);
    if (!room) return;
    this.guests.delete(clientId);
    if (room.phase === "finished") return;
    room.players.delete(clientId);
    room.answers.delete(clientId);
    this.sendPlayers(room);
    if (room.phase === "answering" && room.answers.size >= room.players.size) room.skip?.();
  }

  private closeRoom(room: Room | undefined) {
    if (!room) return;
    room.closed = true;
    room.skip?.();
    room.timers.forEach(clearTimeout);
    this.rooms.delete(room.code);
    this.hosts.delete(room.hostId);
    for (const player of room.players.values()) {
      if (player.bot) continue;
      // Winners keep their final screen when the host leaves.
      if (room.phase !== "finished") this.deps.send(player.id, "game:reset");
      if (room.phase !== "finished" || !room.prizes.has(player.id)) this.guests.delete(player.id);
    }
  }

  /** Waits, optionally sending the seconds left. The host can cut it short. */
  private pause(room: Room, seconds: number, countdown = false): Promise<void> {
    if (room.closed) return Promise.resolve();
    return new Promise((resolve) => {
      const end = Date.now() + seconds * 1000;
      let last = Math.ceil(seconds);
      const tick = () => {
        const left = Math.ceil((end - Date.now()) / 1000);
        if (left <= 0) return finish();
        if (countdown && left < last) {
          last = left;
          this.broadcast(room, "game:cooldown", left);
        }
      };
      const interval = setInterval(tick, 200);
      const finish = () => {
        clearInterval(interval);
        room.skip = null;
        resolve();
      };
      room.skip = finish;
    });
  }

  private ranking(room: Room) {
    return [...room.players.values()].sort((a, b) => b.points - a.points);
  }

  private nameTaken(room: Room, name: string) {
    return [...room.players.values()].some((player) => player.username.toLowerCase() === name.toLowerCase());
  }

  private newCode(): string {
    let code: string;
    do code = String(Math.floor(100_000 + Math.random() * 900_000));
    while (this.rooms.has(code));
    return code;
  }

  private sendPlayers(room: Room) {
    const players = [...room.players.values()].map(({ id, username, points, bot }) => ({ id, username, points, bot }));
    this.deps.send(room.hostId, "manager:players", players);
  }

  private broadcast(room: Room, event: string, data?: unknown) {
    if (room.closed) return;
    this.deps.send(room.hostId, event, data);
    for (const player of room.players.values()) if (!player.bot) this.deps.send(player.id, event, data);
  }

  private status(clientId: string, status: GameStatus) {
    this.deps.send(clientId, "game:status", status);
  }

  private error(clientId: string, message: string) {
    this.deps.send(clientId, "game:errorMessage", message);
  }
}
