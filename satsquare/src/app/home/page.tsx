"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import toast from "react-hot-toast";
import Button from "@/components/Button";
import LogoHeader from "@/components/LogoHeader/LogoHeader";
import SatoshiOrb from "@/components/SatoshiOrb";
import { usePlayerContext } from "@/context/player";
import { useSocketContext } from "@/context/socket";
import { useSocketEvent } from "@/hooks/useSocketEvent";
import { readRoomCode } from "@/game/roomCode";
import { STATIC_DEMO } from "@/lib/env";

export default function JoinRoom() {
  const { socket } = useSocketContext();
  const { player, enterRoom, update, leave } = usePlayerContext();
  const router = useRouter();
  const [code, setCode] = useState("");
  const [name, setName] = useState("");
  const [searching, setSearching] = useState(false);

  const findRoom = (room: string) => {
    setSearching(true);
    socket.emit("player:checkRoom", room);
  };

  useEffect(() => {
    // A name left from an earlier game would point to a room that is gone.
    leave();
    const invited = readRoomCode(new URLSearchParams(window.location.search).get("code") ?? "");
    if (!invited) return;
    setCode(invited);
    findRoom(invited);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useSocketEvent<string>("game:successRoom", (room) => {
    setSearching(false);
    enterRoom(room);
  });
  useSocketEvent<{ username: string }>("game:successJoin", ({ username }) => {
    update({ username });
    router.replace("/game");
  });
  useSocketEvent<string>("game:errorMessage", (message) => {
    setSearching(false);
    toast.error(message);
  });
  useSocketEvent("disconnect", () => {
    setSearching(false);
    if (!player) return;
    leave();
    toast.error("The connection to the room was lost.");
  });

  const submit = (event: React.FormEvent) => {
    event.preventDefault();
    if (player) socket.emit("player:join", { username: name, room: player.room });
    else findRoom(code);
  };

  return (
    <main className="ss-shell">
      <LogoHeader />
      <form className="ss-panel" onSubmit={submit}>
        <SatoshiOrb size={64} />
        <h1 className="ss-card-title">{player ? `Room ${player.room}` : "Join a room"}</h1>
        {player ? (
          <label className="ss-field">
            Your name
            <input
              key="name"
              className="ss-input"
              autoFocus
              autoComplete="off"
              maxLength={20}
              value={name}
              onChange={(event) => setName(event.target.value)}
            />
          </label>
        ) : (
          <label className="ss-field">
            Room code
            <input
              key="code"
              className="ss-input ss-input-code"
              inputMode="numeric"
              autoComplete="off"
              placeholder="000000"
              value={code}
              onChange={(event) => setCode(readRoomCode(event.target.value))}
            />
          </label>
        )}
        <Button type="submit" disabled={!player && (searching || code.length < 6)}>
          {player ? "Enter the room" : searching ? "Looking for the room..." : "Join"}
        </Button>
        <p className="ss-hint">
          {STATIC_DEMO
            ? "Paste the code sent by the host. The room can be on another computer or phone."
            : "Paste the code sent by the host, or read it on the shared screen."}
        </p>
        <Link href="/" className="ss-btn ss-btn-ghost">
          Back home
        </Link>
      </form>
    </main>
  );
}
