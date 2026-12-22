/**
 * @jest-environment node
 */
import { GameEngine } from "../engine";
import { answerPoints, prizeFor } from "../scoring";
import type { GameDependencies, LoadedQuiz } from "../types";

const quiz: LoadedQuiz = {
  id: 1,
  subject: "Test quiz",
  password: "secret",
  questions: [0, 1].map((solution) => ({ question: `Q${solution}`, answers: ["a", "b", "c"], solution, time: 10, cooldown: 1 })),
};
const invoiceOf = (sats: number) => `lnfake${sats}x${"a".repeat(40)}`;

function setup(overrides: Partial<GameDependencies> = {}) {
  const sent: { to: string; event: string; data: any }[] = [];
  const payPrize = jest.fn().mockResolvedValue(undefined);
  const onFinish = jest.fn().mockResolvedValue(undefined);
  const engine = new GameEngine({
    listQuizzes: async () => [{ id: 1, subject: quiz.subject }],
    loadQuiz: async (id) => (id === 1 ? quiz : null),
    send: (to, event, data) => void sent.push({ to, event, data }),
    simulatedPrizes: () => true,
    maxPrize: 1000,
    payPrize,
    onFinish,
    ...overrides,
  });
  const last = (to: string, event: string) => sent.filter((item) => item.to === to && item.event === event).at(-1)?.data;
  const open = async (prizeSats = 100) => {
    await engine.handle("host", "manager:createRoom", { quizId: 1, password: "secret", prizeSats });
    return last("host", "manager:roomCreated").code as string;
  };
  const join = async (room: string, ...names: string[]) => {
    for (const name of names) await engine.handle(name, "player:join", { room, username: `${name} player` });
  };
  const toAnswers = () => jest.advanceTimersByTimeAsync(3000 + 3000 + 2000 + 1000 + 1200);
  return { engine, sent, last, open, join, toAnswers, payPrize, onFinish };
}

/** Plays both questions: alice is always right, bob is right once. */
async function playGame(game: ReturnType<typeof setup>, prizeSats = 100) {
  const room = await game.open(prizeSats);
  await game.join(room, "alice", "bob");
  void game.engine.handle("host", "manager:startGame");
  await game.toAnswers();
  await game.engine.handle("alice", "player:selectedAnswer", 0);
  await game.engine.handle("bob", "player:selectedAnswer", 0);
  await jest.advanceTimersByTimeAsync(10);
  await game.engine.handle("host", "manager:showLeaderboard");
  void game.engine.handle("host", "manager:nextQuestion");
  await jest.advanceTimersByTimeAsync(3600);
  await game.engine.handle("alice", "player:selectedAnswer", 1);
  await game.engine.handle("bob", "player:selectedAnswer", 2);
  await jest.advanceTimersByTimeAsync(10);
  await game.engine.handle("host", "manager:showLeaderboard");
}

beforeEach(() => jest.useFakeTimers());
afterEach(() => jest.useRealTimers());

describe("scoring", () => {
  it("rewards speed and streaks", () => {
    expect(answerPoints(0, 10, 1)).toBe(1000);
    expect(answerPoints(10_000, 10, 1)).toBe(500);
    expect(answerPoints(0, 10, 3)).toBe(1200);
    expect(answerPoints(0, 10, 50)).toBe(1500);
  });

  it("never shares more than the pot", () => {
    for (const pot of [0, 1, 7, 99, 100, 1000]) {
      expect(prizeFor(1, pot) + prizeFor(2, pot) + prizeFor(3, pot)).toBeLessThanOrEqual(pot);
    }
    expect(prizeFor(4, 1000)).toBe(0);
  });
});

describe("rooms", () => {
  it("checks the password, the quiz and the prize", async () => {
    const { engine, last } = setup();
    const create = (data: any) => engine.handle("host", "manager:createRoom", { quizId: 1, password: "secret", ...data });
    await create({ password: "nope" });
    expect(last("host", "game:errorMessage")).toBe("Wrong host password.");
    await create({ quizId: 9 });
    expect(last("host", "game:errorMessage")).toBe("Select a quiz first.");
    for (const prizeSats of [-1, 1.5, 1001, "x"]) await create({ prizeSats });
    expect(last("host", "game:errorMessage")).toContain("between 0 and 1000");
    expect(last("host", "manager:roomCreated")).toBeUndefined();
  });

  it("asks for another code when one is taken, and says if the room is offline", async () => {
    const publishRoom = jest.fn().mockResolvedValueOnce("taken").mockResolvedValueOnce("online").mockResolvedValue("offline");
    const { open, last } = setup({ publishRoom });
    const code = await open();
    expect(publishRoom).toHaveBeenCalledTimes(2);
    expect(publishRoom).toHaveBeenLastCalledWith(code);
    expect(last("host", "manager:roomCreated").remote).toBe(true);
    await open();
    expect(last("host", "manager:roomCreated").remote).toBe(false);
  });

  it("keeps two rooms apart", async () => {
    const { engine, last, join } = setup();
    for (const host of ["h1", "h2"]) {
      await engine.handle(host, "manager:createRoom", { quizId: 1, password: "secret", prizeSats: 0 });
    }
    await join(last("h1", "manager:roomCreated").code, "alice");
    expect(last("h1", "manager:players")).toHaveLength(1);
    expect(last("h2", "manager:players")).toBeUndefined();
  });

  it("refuses duplicate names, late players and host actions from a player", async () => {
    const { engine, last, open, join } = setup();
    const room = await open();
    await join(room, "alice");
    await engine.handle("eve", "player:join", { room, username: "ALICE player" });
    expect(last("eve", "game:errorMessage")).toBe("This name is already taken.");
    await engine.handle("alice", "manager:startGame");
    expect(last("alice", "game:status")).toBeUndefined();
    void engine.handle("host", "manager:startGame");
    await engine.handle("eve", "player:join", { room, username: "eve" });
    expect(last("eve", "game:errorMessage")).toBe("This game has already started.");
  });

  it("tells the players when the host leaves and stops the round", async () => {
    const { engine, sent, open, join, toAnswers } = setup();
    await join(await open(), "alice");
    void engine.handle("host", "manager:startGame");
    await toAnswers();
    engine.disconnect("host");
    const count = sent.length;
    expect(sent.at(-1)).toMatchObject({ to: "alice", event: "game:reset" });
    await jest.advanceTimersByTimeAsync(30_000);
    expect(sent).toHaveLength(count);
  });
});

describe("a game", () => {
  it("counts one valid answer per player and never sends the solution early", async () => {
    const { engine, sent, last, open, join, toAnswers } = setup();
    await join(await open(), "alice", "bob");
    void engine.handle("host", "manager:startGame");
    await toAnswers();
    const status = last("alice", "game:status");
    expect(status.name).toBe("SELECT_ANSWER");
    expect(JSON.stringify(sent.filter((item) => item.event === "game:status"))).not.toMatch(/solution|correct/);
    await engine.handle("alice", "player:selectedAnswer", 7);
    await engine.handle("alice", "player:selectedAnswer", 2);
    await engine.handle("alice", "player:selectedAnswer", 0);
    await jest.advanceTimersByTimeAsync(10_500);
    expect(last("alice", "game:status")).toMatchObject({ name: "SHOW_RESULT", data: { correct: false, answered: true } });
    expect(last("bob", "game:status")).toMatchObject({ name: "SHOW_RESULT", data: { answered: false } });
    expect(last("host", "game:status")).toMatchObject({ name: "SHOW_RESPONSES", data: { responses: [0, 0, 1], correct: 0 } });
  });

  it("ranks the players, shares the prize and saves the result", async () => {
    const game = setup();
    await playGame(game);
    expect(game.last("alice", "game:status").data).toMatchObject({ rank: 1, prize: { sats: 50, simulated: true } });
    expect(game.last("bob", "game:status").data).toMatchObject({ rank: 2, prize: { sats: 30, simulated: true } });
    expect(game.onFinish).toHaveBeenCalledWith(
      expect.objectContaining({ top: [expect.objectContaining({ sats: 50 }), expect.objectContaining({ sats: 30 })] })
    );
  });

  it("never pays practice players", async () => {
    const { engine, last, open, join, toAnswers } = setup();
    await join(await open(), "alice");
    await engine.handle("host", "manager:addBot");
    void engine.handle("host", "manager:startGame");
    await toAnswers();
    for (let round = 0; round < 2; round += 1) {
      await jest.advanceTimersByTimeAsync(15_000);
      await engine.handle("host", "manager:showLeaderboard");
      void engine.handle("host", "manager:nextQuestion");
    }
    const { name, data } = last("host", "game:status");
    expect(name).toBe("FINISH");
    expect(data.top.every((player: any) => player.sats === 0)).toBe(true);
  });
});

describe("prizes", () => {
  it("pays the exact amount, once", async () => {
    const game = setup();
    await playGame(game);
    await game.engine.handle("alice", "prize:claim", { invoice: invoiceOf(5000) });
    expect(game.last("alice", "prize:failed")).toContain("exactly 50");
    await Promise.all([1, 2, 3].map(() => game.engine.handle("alice", "prize:claim", { invoice: invoiceOf(50) })));
    expect(game.payPrize).toHaveBeenCalledTimes(1);
    expect(game.last("alice", "prize:paid")).toMatchObject({ sats: 50 });
    expect(game.last("host", "prize:sent")).toEqual({ username: "alice player", sats: 50 });
  });

  it("asks for a real invoice when LNbits pays", async () => {
    const game = setup({ simulatedPrizes: () => false });
    await playGame(game);
    await game.engine.handle("alice", "prize:claim", { invoice: invoiceOf(50) });
    expect(game.payPrize).not.toHaveBeenCalled();
    await game.engine.handle("alice", "prize:claim", { invoice: "lnbc500n1pvjluez" });
    expect(game.payPrize).toHaveBeenCalledWith("lnbc500n1pvjluez", 50);
  });

  it("allows another try after a refusal, but locks an unknown outcome", async () => {
    const game = setup();
    await playGame(game);
    const claim = () => game.engine.handle("alice", "prize:claim", { invoice: invoiceOf(50) });
    game.payPrize.mockRejectedValueOnce(new Error("Insufficient balance."));
    await claim();
    expect(game.last("alice", "prize:failed")).toBe("Insufficient balance.");
    game.payPrize.mockRejectedValueOnce(Object.assign(new Error("timeout"), { answered: false }));
    await claim();
    await claim();
    expect(game.payPrize).toHaveBeenCalledTimes(2);
    expect(game.last("alice", "prize:failed")).toContain("could not be confirmed");
  });

  it("gives nothing to someone who did not win", async () => {
    const game = setup();
    await playGame(game, 0);
    await game.engine.handle("alice", "prize:claim", { invoice: invoiceOf(50) });
    await game.engine.handle("mallory", "prize:claim", { invoice: invoiceOf(50) });
    expect(game.payPrize).not.toHaveBeenCalled();
  });
});
