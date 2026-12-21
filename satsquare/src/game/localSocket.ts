import { walletStore } from "../lib/wallet/store";
import { GameEngine } from "./engine";
import { DEMO_QUIZZES } from "./quizzes";
import type { GameSocket } from "./types";

type Message =
  | { to: string; event: string; data?: unknown }
  | { from: string; event: string; data?: unknown };

const CHANNEL = "sat-square";
const LOOKUP_MS = 900;

/**
 * Stands in for the socket server on the static site. The host's tab runs the
 * game engine and talks to the player tabs of the same browser.
 */
export class LocalGameSocket implements GameSocket {
  private readonly id = `tab:${crypto.randomUUID()}`;
  private readonly channel = new BroadcastChannel(CHANNEL);
  private readonly listeners = new Map<string, Set<(data: any) => void>>();
  private readonly engine: GameEngine;
  private lookup: ReturnType<typeof setTimeout> | undefined;

  constructor() {
    this.engine = new GameEngine({
      listQuizzes: async () => DEMO_QUIZZES.map(({ id, subject }) => ({ id, subject })),
      loadQuiz: async (id) => DEMO_QUIZZES.find((quiz) => quiz.id === id) ?? null,
      send: (clientId, event, data) => {
        if (clientId === this.id) queueMicrotask(() => this.dispatch(event, data));
        else this.channel.postMessage({ to: clientId, event, data } satisfies Message);
      },
      payPrize: (invoice, sats) => walletStore.payPrize(invoice, sats),
      simulatedPrizes: () => !walletStore.connection()?.prizeKey,
      maxPrize: 1000,
    });
    this.channel.onmessage = ({ data }: MessageEvent<Message>) => this.receive(data);
    window.addEventListener("pagehide", () => {
      this.engine.disconnect(this.id);
      this.channel.postMessage({ from: this.id, event: "player:leave" } satisfies Message);
    });
  }

  on(event: string, listener: (data: any) => void) {
    if (!this.listeners.has(event)) this.listeners.set(event, new Set());
    this.listeners.get(event)!.add(listener);
  }

  off(event: string, listener?: (data: any) => void) {
    if (listener) this.listeners.get(event)?.delete(listener);
    else this.listeners.delete(event);
  }

  emit(event: string, data?: any) {
    if (event === "requestQuizzes" || event.startsWith("manager:")) {
      void this.engine.handle(this.id, event, data);
      return;
    }
    this.channel.postMessage({ from: this.id, event, data } satisfies Message);
    if (event === "player:checkRoom") {
      clearTimeout(this.lookup);
      this.lookup = setTimeout(
        () => this.dispatch("game:errorMessage", "No open room has this code. Keep the host tab open in this browser."),
        LOOKUP_MS
      );
    }
  }

  private receive(message: Message) {
    if ("to" in message) {
      if (message.to !== this.id) return;
      clearTimeout(this.lookup);
      this.dispatch(message.event, message.data);
      return;
    }
    const { from, event, data } = message;
    const code = event === "player:checkRoom" ? data : event === "player:join" ? (data as any)?.room : null;
    if (code !== null && !this.engine.hasRoom(String(code).trim())) return;
    if (event.startsWith("player:") || event === "prize:claim") void this.engine.handle(from, event, data);
  }

  private dispatch(event: string, data?: unknown) {
    this.listeners.get(event)?.forEach((listener) => listener(data));
  }
}
