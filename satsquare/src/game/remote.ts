import type { DataConnection, Peer } from "peerjs";
import { newRelaySecret, readRelaySecret, RelayLink } from "./relay";

/**
 * Links browsers on different machines for the static demo. The public PeerJS
 * server only introduces them to each other: the game itself goes through an
 * encrypted WebRTC connection between the host and each player. When a network
 * blocks that connection, both sides move to the encrypted relay.
 */

const PEER_PREFIX = "sat-square-quiz-";
const PUBLISH_MS = 8000;
const CONNECT_MS = 18_000;
/** Time given to the direct connection before the relay is tried too. */
const DIRECT_MS = 3000;
const HELLO = "hello";
const HELLO_MS = 1000;
const RECONNECT_MS = 5000;
/** The player asks the host for a sign of life, and gives up after several silent rounds. */
const PING = "ping";
const PING_MS = 2000;
const MAX_SILENT_PINGS = 6;
/** Silent rounds before the host removes a relayed player, whose departure is not signaled. */
const MAX_IDLE_ROUNDS = 15;
/** A little more than the players of a full room, for those still typing a name. */
const MAX_CONNECTIONS = 130;

const PEER_OPTIONS = {
  debug: 0,
  config: { iceServers: [{ urls: ["stun:stun.l.google.com:19302", "stun:stun.cloudflare.com:3478"] }] },
};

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

interface Client {
  connection: DataConnection;
  relay: RelayLink | null;
  /** The path the player used last, so the answers take the same one. */
  path: "direct" | "relay";
  idle: number;
}

/** The host's side: one address per room, and one connection per remote player. */
export class RemoteHost {
  private readonly clients = new Map<string, Client>();
  private published: { peer: Peer; retry: ReturnType<typeof setInterval> } | null = null;

  constructor(private readonly handlers: HostHandlers) {}

  /** Makes a room reachable by its code. */
  async publish(code: string): Promise<"online" | "taken" | "offline"> {
    let peer: Peer;
    try {
      const { Peer } = await import("peerjs");
      peer = new Peer(peerId(code), PEER_OPTIONS);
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
    const client = this.clients.get(clientId);
    if (client?.path === "relay") client.relay?.send(message);
    else if (client?.connection.open) void client.connection.send(message);
  }

  private accept(connection: DataConnection) {
    if (this.clients.size >= MAX_CONNECTIONS) {
      connection.on("open", () => connection.close());
      return;
    }
    // The host names the client, so a player cannot speak for another one.
    const clientId = `remote:${crypto.randomUUID()}`;
    const client: Client = { connection, relay: null, path: "direct", idle: 0 };
    this.clients.set(clientId, client);
    const secret = readRelaySecret((connection.metadata as { relay?: unknown } | undefined)?.relay);

    const receive = (path: Client["path"], value: unknown) => {
      const message = readMessage(value);
      if (!message || !this.clients.has(clientId)) return;
      client.idle = 0;
      if (message.event === HELLO) {
        client.relay?.send({ event: HELLO });
        return;
      }
      client.path = path;
      if (message.event === PING) this.send(clientId, { event: PING });
      else this.handlers.message(clientId, message);
    };
    const drop = () => {
      clearTimeout(fallback);
      clearTimeout(deadline);
      clearInterval(rounds);
      client.relay?.close();
      if (this.clients.delete(clientId)) this.handlers.gone(clientId);
    };

    const fallback = setTimeout(() => {
      if (!connection.open && secret) client.relay = new RelayLink(secret, "host", (value) => receive("relay", value));
    }, DIRECT_MS / 2);
    // A player whose connection never opens must not keep a place.
    const deadline = setTimeout(() => {
      if (connection.open || client.path === "relay") return;
      connection.close();
      drop();
    }, CONNECT_MS);
    const rounds = setInterval(() => {
      if (client.path === "relay" && ++client.idle > MAX_IDLE_ROUNDS) drop();
    }, PING_MS);

    connection.on("data", (value) => receive("direct", value));
    connection.on("close", () => {
      // A direct connection that failed says nothing about the relay.
      if (client.path === "direct" && !client.relay) drop();
    });
    connection.on("error", () => {});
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
  private relay: RelayLink | null = null;
  private relayed = false;
  private fallback: ReturnType<typeof setTimeout> | undefined;
  private hello: ReturnType<typeof setInterval> | undefined;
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
    if (this.relayed) this.relay?.send(message);
    else if (this.connection?.open) void this.connection.send(message);
  }

  /** Closes without telling the handlers. */
  close() {
    this.ended = true;
    clearTimeout(this.timer);
    clearInterval(this.heartbeat);
    clearTimeout(this.fallback);
    clearInterval(this.hello);
    this.relay?.close();
    this.peer?.destroy();
  }

  private async connect(code: string) {
    const { Peer } = await import("peerjs");
    if (this.ended) return;
    const peer = new Peer(PEER_OPTIONS);
    this.peer = peer;
    peer.on("open", () => {
      if (this.connection || this.ended) return;
      const secret = newRelaySecret();
      const connection = peer.connect(peerId(code), {
        reliable: true,
        serialization: "json",
        metadata: { relay: secret },
      });
      this.connection = connection;
      connection.on("open", () => this.opens(false));
      connection.on("data", (value) => {
        if (!this.relayed) this.receive(value);
      });
      connection.on("close", () => {
        if (this.opened && !this.relayed) this.end("unreachable");
      });
      connection.on("error", () => {});
      this.fallback = setTimeout(() => this.tryRelay(secret), DIRECT_MS);
    });
    // Once the browsers are linked, losing the introduction server changes nothing.
    peer.on("error", (error) => {
      if (this.opened) return;
      if (error.type === "peer-unavailable") this.end("no-room");
      // After the introduction, the relay can still succeed.
      else if (!this.connection) this.end("unreachable");
    });
  }

  private tryRelay(secret: ReturnType<typeof newRelaySecret>) {
    if (this.opened || this.ended) return;
    const relay = new RelayLink(secret, "guest", (value) => {
      if (!this.opened && readMessage(value)?.event === HELLO) this.opens(true);
      else if (this.relayed) this.receive(value);
    });
    this.relay = relay;
    this.hello = setInterval(() => relay.send({ event: HELLO }), HELLO_MS);
  }

  /** The first path that answers carries the whole game. */
  private opens(relayed: boolean) {
    if (this.opened || this.ended) return;
    this.opened = true;
    this.relayed = relayed;
    clearTimeout(this.fallback);
    clearInterval(this.hello);
    if (!relayed) this.relay?.close();
    // Rounds are counted instead of time, so a phone waking up is not cut off.
    this.heartbeat = setInterval(() => {
      if (++this.silent > MAX_SILENT_PINGS) this.end("unreachable");
      else this.send({ event: PING });
    }, PING_MS);
    this.handlers.open();
  }

  private receive(value: unknown) {
    const message = readMessage(value);
    if (!message || this.ended) return;
    this.silent = 0;
    if (message.event !== PING && message.event !== HELLO) this.handlers.message(message);
  }

  private end(reason: "no-room" | "unreachable") {
    if (this.ended) return;
    this.close();
    this.handlers.closed(reason, this.opened);
  }
}
