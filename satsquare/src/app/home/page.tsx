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
import { STATIC_DEMO } from "@/lib/env";

export default function JoinRoom() {
  const { socket } = useSocketContext();
  const { player, enterRoom, update, leave } = usePlayerContext();
  const router = useRouter();
  const [code, setCode] = useState("");
  const [name, setName] = useState("");

  useEffect(() => {
    // A name left from an earlier game would point to a room that is gone.
    leave();
    const invited = new URLSearchParams(window.location.search).get("code");
    if (!invited) return;
    setCode(invited);
    socket.emit("player:checkRoom", invited);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useSocketEvent<string>("game:successRoom", enterRoom);
  useSocketEvent<{ username: string }>("game:successJoin", ({ username }) => {
    update({ username });
    router.replace("/game");
  });
  useSocketEvent<string>("game:errorMessage", (message) => toast.error(message));

  const submit = (event: React.FormEvent) => {
    event.preventDefault();
    if (player) socket.emit("player:join", { username: name, room: player.room });
    else socket.emit("player:checkRoom", code);
  };

  return (
    <main className="ss-shell survey-main">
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
              maxLength={6}
              placeholder="000000"
              value={code}
              onChange={(event) => setCode(event.target.value)}
            />
          </label>
        )}
        <Button type="submit">{player ? "Enter the room" : "Join"}</Button>
        <p className="ss-hint">
          {STATIC_DEMO
            ? "Host a game in another tab of this browser, then type its code here."
            : "The host shows the code on the shared screen."}
        </p>
        <Link href="/" className="ss-btn ss-btn-ghost">
          Back home
        </Link>
      </form>
    </main>
  );
}
