/**
 * @jest-environment node
 */
import { newRelaySecret, readRelaySecret, RelayCipher } from "../relay";

describe("relay", () => {
  it("lets each side read the other, once", async () => {
    const secret = newRelaySecret();
    const [host, guest] = [new RelayCipher(secret, "host"), new RelayCipher(secret, "guest")];
    const packet = await guest.seal({ event: "player:join", data: "Alice" });
    expect(Buffer.from(packet).toString("latin1")).not.toContain("Alice");
    expect(await host.open(packet)).toEqual({ event: "player:join", data: "Alice" });
    expect(await host.open(packet)).toBeUndefined();
  });

  it("refuses altered, reflected and foreign messages", async () => {
    const secret = newRelaySecret();
    const [host, guest] = [new RelayCipher(secret, "host"), new RelayCipher(secret, "guest")];
    const packet = await guest.seal("answer");
    expect(await guest.open(packet)).toBeUndefined();
    expect(await new RelayCipher(newRelaySecret(), "host").open(packet)).toBeUndefined();
    packet[packet.length - 1] ^= 1;
    expect(await host.open(packet)).toBeUndefined();
    expect(await host.open(new Uint8Array(3))).toBeUndefined();
  });

  it("checks the secret sent by a player", () => {
    const secret = newRelaySecret();
    expect(readRelaySecret(secret)).toEqual(secret);
    for (const bad of [undefined, null, {}, { ...secret, topic: "#" }, { ...secret, key: "00" }]) {
      expect(readRelaySecret(bad)).toBeNull();
    }
  });
});
