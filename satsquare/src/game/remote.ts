import type { DataConnection, Peer } from "peerjs";

/**
 * Links browsers on different machines for the static demo. The public PeerJS
 * server only introduces them to each other: the game itself goes through an
 * encrypted WebRTC connection between the host and each player.
 */

const PEER_PREFIX = "sat-square-quiz-";
const PUBLISH_MS = 8000;
const CONNECT_MS = 15_000;
const RECONNECT_MS = 5000;
/** The player asks the host for a sign of life, and gives up after several silent rounds. */
const PING = "ping";
const PING_MS = 2000;
const MAX_SILENT_PINGS = 6;
/** A little more than the players of a full room, for those still typing a name. */
const MAX_CONNECTIONS = 130;

export interface RemoteMessage {
  event: string;
  data?: unknown;
}

const peerId = (code: string) => `${PEER_PREFIX}${code}`;

function readMessage(value: unknown): RemoteMessage | null {
  const message = value as RemoteMessage | null;
  return message && typeof message === "object" && typeof message.event === "string" ? message : null;
}

interface HostHandlers {
  message(clientId: string, message: RemoteMessage): void;
  gone(clientId: string): void;
}

/** The host's side: one address per room, and one connection per remote player. */
export class RemoteHost {
  private readonly clients = new Map<string, DataConnection>();
  private published: { peer: Peer; retry: ReturnType<typeof setInterval> } | null = null;

  constructor(private readonly handlers: HostHandlers) {}

  /** Makes a room reachable by its code. */
  async publish(code: string): Promise<"online" | "taken" | "offline"> {
    let peer: Peer;
    try {
      const { Peer } = await import("peerjs");
      peer = new Peer(peerId(code), { debug: 0 });
    } catch {
      return "offline";
    }
    const outcome = await new Promise<"online" | "taken" | "offline">((resolve) => {
      const timer = setTimeout(() => resolve("offline"), PUBLISH_MS);
      const settle = (result: "online" | "taken" | "offline") => {
        clearTimeout(timer);
        resolve(result);
      };
      peer.on("open", () => settle("online"));
      peer.on("error", (error) => settle(error.type === "unavailable-id" ? "taken" : "offline"));
      peer.on("connection", (connection) => this.accept(connection));
    });
    if (outcome !== "online") {
      peer.destroy();
      return outcome;
    }
    this.unpublish();
    // Without this, a short network cut would hide the room from new players.
    const retry = setInterval(() => {
      if (peer.disconnected && !peer.destroyed) peer.reconnect();
    }, RECONNECT_MS);
    this.published = { peer, retry };
    return "online";
  }

  /** Stops new arrivals. Open connections stay, so winners can still claim a prize. */
  unpublish() {
    if (!this.published) return;
    clearInterval(this.published.retry);
    this.published.peer.disconnect();
    this.published = null;
  }

  has(clientId: string) {
    return this.clients.has(clientId);
  }

  send(clientId: string, message: RemoteMessage) {
    const connection = this.clients.get(clientId);
    if (connection?.open) void connection.send(message);
  }

  private accept(connection: DataConnection) {
    if (this.clients.size >= MAX_CONNECTIONS) {
      connection.on("open", () => connection.close());
      return;
    }
    // The host names the client, so a player cannot speak for another one.
    const clientId = `remote:${crypto.randomUUID()}`;
    this.clients.set(clientId, connection);
    const drop = () => {
      if (this.clients.delete(clientId)) this.handlers.gone(clientId);
    };
    connection.on("data", (value) => {
      const message = readMessage(value);
      if (!message || !this.clients.has(clientId)) return;
      if (message.event === PING) this.send(clientId, { event: PING });
      else this.handlers.message(clientId, message);
    });
    connection.on("close", drop);
    connection.on("error", () => {
      if (!connection.open) drop();
    });
    // A player whose connection never opens must not keep a place.
    setTimeout(() => {
      if (connection.open) return;
      connection.close();
      drop();
    }, CONNECT_MS);
  }
}

interface GuestHandlers {
  open(): void;
  message(message: RemoteMessage): void;
  /** `opened` is false when the room was never reached. */
  closed(reason: "no-room" | "unreachable", opened: boolean): void;
}

/** The player's side: a single connection to the host of a room. */
export class RemoteGuest {
  private peer: Peer | null = null;
  private connection: DataConnection | null = null;
  private opened = false;
  private ended = false;
  private silent = 0;
  private heartbeat: ReturnType<typeof setInterval> | undefined;
  private readonly timer: ReturnType<typeof setTimeout>;

  constructor(code: string, private readonly handlers: GuestHandlers) {
    this.timer = setTimeout(() => {
      if (!this.opened) this.end("unreachable");
    }, CONNECT_MS);
    void this.connect(code).catch(() => this.end("unreachable"));
  }

  send(message: RemoteMessage) {
    if (this.connection?.open) void this.connection.send(message);
  }

  /** Closes without telling the handlers. */
  close() {
    this.ended = true;
    clearTimeout(this.timer);
    clearInterval(this.heartbeat);
    this.peer?.destroy();
  }

  private async connect(code: string) {
    const { Peer } = await import("peerjs");
    if (this.ended) return;
    const peer = new Peer({ debug: 0 });
    this.peer = peer;
    peer.on("open", () => {
      if (this.connection || this.ended) return;
      const connection = peer.connect(peerId(code), { reliable: true, serialization: "json" });
      this.connection = connection;
      connection.on("open", () => {
        if (this.ended) return;
        this.opened = true;
        // Rounds are counted instead of time, so a phone waking up is not cut off.
        this.heartbeat = setInterval(() => {
          if (++this.silent > MAX_SILENT_PINGS) this.end("unreachable");
          else this.send({ event: PING });
        }, PING_MS);
        this.handlers.open();
      });
      connection.on("data", (value) => {
        const message = readMessage(value);
        if (!message || this.ended) return;
        this.silent = 0;
        if (message.event !== PING) this.handlers.message(message);
      });
      connection.on("close", () => this.end("unreachable"));
    });
    // Once the browsers are linked, losing the introduction server changes nothing.
    peer.on("error", (error) => {
      if (!this.opened) this.end(error.type === "peer-unavailable" ? "no-room" : "unreachable");
    });
  }

  private end(reason: "no-room" | "unreachable") {
    if (this.ended) return;
    this.close();
    this.handlers.closed(reason, this.opened);
  }
}
