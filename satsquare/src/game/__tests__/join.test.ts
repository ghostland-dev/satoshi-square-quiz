/**
 * @jest-environment node
 */
import { socketUrl } from "../../lib/socketUrl";
import { readRoomCode } from "../roomCode";

describe("readRoomCode", () => {
  it.each([
    ["123456", "123456"],
    [" 123 456\n", "123456"],
    ["Room 123-456", "123456"],
    ["https://sq2.example/home/?code=654321", "654321"],
    ["1234567", "123456"],
    ["hello", ""],
  ])("reads %j", (text, code) => expect(readRoomCode(text)).toBe(code));
});

describe("socketUrl", () => {
  const local = { protocol: "http:", hostname: "localhost" };
  const lan = { protocol: "http:", hostname: "192.168.1.20" };

  it("keeps the configured address on the machine of the server", () => {
    expect(socketUrl("http://localhost:5157", local)).toBe("http://localhost:5157");
    expect(socketUrl(undefined, local)).toBe("http://localhost:5157");
  });
  it("replaces localhost on another device", () => {
    expect(socketUrl("ws://localhost:5157", lan)).toBe("http://192.168.1.20:5157");
    expect(socketUrl(undefined, lan)).toBe("http://192.168.1.20:5157");
  });
  it("never changes a public address", () => {
    expect(socketUrl("https://socket.example.com", lan)).toBe("https://socket.example.com");
  });
});
