import type { MqttClient } from "mqtt";

/**
 * Fallback for networks that block direct connections between browsers. The
 * messages go through public MQTT servers over HTTPS ports. They are encrypted
 * with a key those servers never receive, and every message is sent through
 * all of them, so one can fail without cutting the game.
 */

const SERVERS = ["wss://broker.hivemq.com:8884/mqtt", "wss://broker.emqx.io:8084/mqtt"];
const TOPIC_PREFIX = "sat-square-quiz/";
const IV_BYTES = 12;

export interface RelaySecret {
  topic: string;
  key: string;
}

type Side = "host" | "guest";

const hex = (bytes: Uint8Array) => Array.from(bytes, (byte) => byte.toString(16).padStart(2, "0")).join("");
const unhex = (text: string) => Uint8Array.from(text.match(/../g) ?? [], (pair) => parseInt(pair, 16));

export function newRelaySecret(): RelaySecret {
  return {
    topic: hex(crypto.getRandomValues(new Uint8Array(16))),
    key: hex(crypto.getRandomValues(new Uint8Array(32))),
  };
}

export function readRelaySecret(value: unknown): RelaySecret | null {
  const secret = value as RelaySecret | null | undefined;
  return secret && /^[0-9a-f]{32}$/.test(String(secret.topic)) && /^[0-9a-f]{64}$/.test(String(secret.key))
    ? { topic: secret.topic, key: secret.key }
    : null;
}

/** Encrypts one direction of a link, and refuses altered, repeated or reflected messages. */
export class RelayCipher {
  private readonly key: Promise<CryptoKey>;
  private sent = 0;
  private received = 0;

  constructor(secret: RelaySecret, private readonly side: Side) {
    this.key = crypto.subtle.importKey("raw", unhex(secret.key), "AES-GCM", false, ["encrypt", "decrypt"]);
  }

  async seal(message: unknown): Promise<Uint8Array> {
    const text = JSON.stringify([++this.sent, message]);
    const iv = crypto.getRandomValues(new Uint8Array(IV_BYTES));
    const body = await crypto.subtle.encrypt(this.options(iv, this.side), await this.key, new TextEncoder().encode(text));
    const packet = new Uint8Array(IV_BYTES + body.byteLength);
    packet.set(iv);
    packet.set(new Uint8Array(body), IV_BYTES);
    return packet;
  }

  /** Returns undefined for a message that must be ignored. */
  async open(packet: Uint8Array): Promise<unknown> {
    try {
      const bytes = new Uint8Array(packet);
      const from: Side = this.side === "host" ? "guest" : "host";
      const options = this.options(bytes.slice(0, IV_BYTES), from);
      const text = await crypto.subtle.decrypt(options, await this.key, bytes.slice(IV_BYTES));
      const [number, message] = JSON.parse(new TextDecoder().decode(text));
      if (!(number > this.received)) return undefined;
      this.received = number;
      return message;
    } catch {
      return undefined;
    }
  }

  private options(iv: Uint8Array, sender: Side) {
    return { name: "AES-GCM", iv, additionalData: new TextEncoder().encode(sender) };
  }
}

const handlers = new Map<string, (packet: Uint8Array) => void>();
let servers: Promise<MqttClient[]> | null = null;

/** Every link of this tab shares the same connections. */
function connectServers(): Promise<MqttClient[]> {
  servers ??= import("mqtt").then((module) => {
    const connect = module.connect ?? module.default.connect;
    return SERVERS.map((url) => {
      const client = connect(url, { reconnectPeriod: 2000, connectTimeout: 8000 });
      client.on("error", () => {});
      client.on("message", (topic, packet) => handlers.get(topic)?.(packet));
      return client;
    });
  });
  servers.catch(() => (servers = null));
  return servers;
}

export class RelayLink {
  private readonly cipher: RelayCipher;
  private readonly inbox: string;
  private readonly outbox: string;
  private closed = false;
  /** Encryption is asynchronous: the queues keep the messages in order. */
  private sending: Promise<void> = Promise.resolve();
  private receiving: Promise<void> = Promise.resolve();

  constructor(secret: RelaySecret, side: Side, onMessage: (message: unknown) => void) {
    this.cipher = new RelayCipher(secret, side);
    this.inbox = `${TOPIC_PREFIX}${secret.topic}/${side}`;
    this.outbox = `${TOPIC_PREFIX}${secret.topic}/${side === "host" ? "guest" : "host"}`;
    handlers.set(this.inbox, (packet) => {
      this.receiving = this.receiving.then(async () => {
        const message = await this.cipher.open(packet);
        if (message !== undefined && !this.closed) onMessage(message);
      });
    });
    void connectServers()
      .then((clients) => {
        if (!this.closed) clients.forEach((client) => client.subscribe(this.inbox, { qos: 1 }, () => {}));
      })
      .catch(() => {});
  }

  send(message: unknown) {
    this.sending = this.sending
      .then(async () => {
        const clients = await connectServers();
        const packet = await this.cipher.seal(message);
        // A server that is down must not store old messages for later.
        for (const client of clients) {
          if (client.connected) client.publish(this.outbox, packet as Buffer, { qos: 1 }, () => {});
        }
      })
      .catch(() => {});
  }

  close() {
    if (this.closed) return;
    this.closed = true;
    handlers.delete(this.inbox);
    // Lets the last message leave before the subscription ends.
    void this.sending
      .then(connectServers)
      .then((clients) => clients.forEach((client) => client.unsubscribe(this.inbox, () => {})))
      .catch(() => {});
  }
}
