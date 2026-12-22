import { walletStore } from "../lib/wallet/store";
import { GameEngine } from "./engine";
import { DEMO_QUIZZES } from "./quizzes";
import { RemoteGuest, RemoteHost } from "./remote";
import type { GameSocket } from "./types";

type Message =
  | { to: string; event: string; data?: unknown }
  | { from: string; event: string; data?: unknown };

const CHANNEL = "sat-square";
/** Time given to a host in this browser to answer before looking on the network. */
const LOCAL_LOOKUP_MS = 250;
/** Time for the goodbye message to leave before the connection is cut. */
const GOODBYE_MS = 500;

const isPlayerEvent = (event: string) => event.startsWith("player:") || event === "prize:claim";

/**
 * Stands in for the socket server on the static site. The host's tab runs the
 * game engine. It talks to the tabs of the same browser through a
 * BroadcastChannel, and to other machines through WebRTC.
 */
export class LocalGameSocket implements GameSocket {
  private readonly id = `tab:${crypto.randomUUID()}`;
  private readonly channel = new BroadcastChannel(CHANNEL);
  private readonly listeners = new Map<string, Set<(data: any) => void>>();
  private readonly engine: GameEngine;
  private readonly remoteHost: RemoteHost;
  /** Connection to a host on another machine, when this tab is a player. */
  private guest: RemoteGuest | null = null;
  private lookup: ReturnType<typeof setTimeout> | undefined;
  private finished = false;
  private hostGone = false;

  constructor() {
    this.remoteHost = new RemoteHost({
      message: (clientId, { event, data }) => {
        if (isPlayerEvent(event)) void this.engine.handle(clientId, event, data);
      },
      gone: (clientId) => this.engine.disconnect(clientId),
    });
    this.engine = new GameEngine({
      listQuizzes: async () => DEMO_QUIZZES.map(({ id, subject }) => ({ id, subject })),
      loadQuiz: async (id) => DEMO_QUIZZES.find((quiz) => quiz.id === id) ?? null,
      send: (clientId, event, data) => {
        if (clientId === this.id) queueMicrotask(() => this.dispatch(event, data));
        else if (this.remoteHost.has(clientId)) this.remoteHost.send(clientId, { event, data });
        else this.channel.postMessage({ to: clientId, event, data } satisfies Message);
      },
      publishRoom: (code) => this.remoteHost.publish(code),
      payPrize: (invoice, sats) => walletStore.payPrize(invoice, sats),
      simulatedPrizes: () => !walletStore.connection()?.prizeKey,
      maxPrize: 1000,
    });
    this.channel.onmessage = ({ data }: MessageEvent<Message>) => this.receive(data);
    window.addEventListener("pagehide", () => {
      this.engine.disconnect(this.id);
      this.remoteHost.unpublish();
      this.channel.postMessage({ from: this.id, event: "player:leave" } satisfies Message);
      this.guest?.send({ event: "player:leave" });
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
      if (event === "manager:closeRoom") this.remoteHost.unpublish();
      return;
    }
    if (event === "player:checkRoom") return this.findRoom(String(data ?? "").trim());
    if (event === "prize:claim" && this.hostGone) {
      queueMicrotask(() => this.dispatch("prize:failed", "The host has left, so the prize can no longer be claimed."));
      return;
    }
    if (!this.guest) {
      this.channel.postMessage({ from: this.id, event, data } satisfies Message);
      return;
    }
    this.guest.send({ event, data });
    if (event === "player:leave") this.dropGuest(GOODBYE_MS);
  }

  /** Asks the other tabs first, then the other machines. */
  private findRoom(code: string) {
    clearTimeout(this.lookup);
    this.dropGuest();
    this.finished = false;
    this.hostGone = false;
    if (!/^\d{6}$/.test(code)) {
      queueMicrotask(() => this.dispatch("game:errorMessage", "A room code has 6 digits."));
      return;
    }
    this.channel.postMessage({ from: this.id, event: "player:checkRoom", data: code } satisfies Message);
    this.lookup = setTimeout(() => this.connectTo(code), LOCAL_LOOKUP_MS);
  }

  private connectTo(code: string) {
    const guest: RemoteGuest = new RemoteGuest(code, {
      open: () => guest.send({ event: "player:checkRoom", data: code }),
      message: ({ event, data }) => {
        if (event === "game:status") this.finished = (data as any)?.name === "FINISH";
        // The host is done with this player: a later cut must stay silent.
        if (event === "game:reset" || event === "game:kick") this.dropGuest();
        this.dispatch(event, data);
      },
      closed: (reason, opened) => {
        this.guest = null;
        if (!opened) {
          this.dispatch(
            "game:errorMessage",
            reason === "no-room"
              ? "No open room has this code. Check it with the host."
              : "This room does not answer. Check the code, and ask the host to keep the room open on screen."
          );
        } else if (this.finished) {
          // The final screen stays, but nobody is left to pay the prize.
          this.hostGone = true;
          this.dispatch("prize:failed", "The host has left, so the prize can no longer be claimed.");
        } else {
          this.dispatch("disconnect");
        }
      },
    });
    this.guest = guest;
  }

  private dropGuest(delay = 0) {
    const guest = this.guest;
    this.guest = null;
    if (!guest) return;
    if (delay) setTimeout(() => guest.close(), delay);
    else guest.close();
  }

  private receive(message: Message) {
    if ("to" in message) {
      if (message.to !== this.id) return;
      clearTimeout(this.lookup);
      this.dropGuest();
      this.dispatch(message.event, message.data);
      return;
    }
    const { from, event, data } = message;
    const code = event === "player:checkRoom" ? data : event === "player:join" ? (data as any)?.room : null;
    if (code !== null && !this.engine.hasRoom(String(code).trim())) return;
    if (isPlayerEvent(event)) void this.engine.handle(from, event, data);
  }

  private dispatch(event: string, data?: unknown) {
    this.listeners.get(event)?.forEach((listener) => listener(data));
  }
}
