"use client";

import { usePlayerContext } from "@/context/player";
import Form from "@/components/Form";
import Button from "@/components/Button";
import { SetStateAction, useEffect, useState } from "react";
import { socket } from "@/context/socket";
import Link from "next/link";
import SatoshiOrb from "@/components/SatoshiOrb";
import { DEMO } from "@/lib/demo";
import { useUiSound } from "@/hooks/useUiSound";

export default function Room() {
  const { dispatch } = usePlayerContext();
  const [roomId, setRoomId] = useState("");
  const { click } = useUiSound();

  const handleLogin = () => {
    click();
    socket.emit("player:checkRoom", roomId);
  };

  const handleKeyDown = (event: { key: string }) => {
    if (event.key === "Enter") handleLogin();
  };

  useEffect(() => {
    socket.on("game:successRoom", (nextRoomId) => {
      dispatch({ type: "JOIN", payload: nextRoomId });
    });
    return () => {
      socket.off("game:successRoom");
    };
  }, [dispatch]);

  return (
    <Form>
      <SatoshiOrb size={72} />
      <p className="ss-card-title">Join a room</p>
      <input
        className="ss-input text-center"
        value={roomId}
        onChange={(e: { target: { value: SetStateAction<string> } }) => setRoomId(e.target.value)}
        onKeyDown={handleKeyDown}
        placeholder="Room code"
        aria-label="Room code"
      />
      <Button onClick={handleLogin}>Join</Button>
      <div className="ss-demo">{DEMO.roomHint}</div>
      <Link href="/" className="ss-btn ss-btn-ghost" onClick={() => click()}>
        Back home
      </Link>
    </Form>
  );
}
