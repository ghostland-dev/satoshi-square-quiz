"use client";

import { usePlayerContext } from "@/context/player";
import Form from "@/components/Form";
import Button from "@/components/Button";
import { SetStateAction, useEffect, useState } from "react";
import { useSocketContext } from "@/context/socket";
import { useRouter } from "next/navigation";
import SatoshiOrb from "@/components/SatoshiOrb";
import { useUiSound } from "@/hooks/useUiSound";
import Link from "next/link";

export default function Username() {
  const { socket } = useSocketContext();
  const { player, dispatch } = usePlayerContext();
  const router = useRouter();
  const [username, setUsername] = useState("");
  const { click } = useUiSound();

  const handleJoin = () => {
    click();
    socket.emit("player:join", { username, room: player.room });
  };

  const handleKeyDown = (event: { key: string }) => {
    if (event.key === "Enter") handleJoin();
  };

  useEffect(() => {
    const handleSuccessJoin = () => {
      dispatch({ type: "LOGIN", payload: username });
      router.replace("/game");
    };
    socket.on("game:successJoin", handleSuccessJoin);
    return () => {
      socket.off("game:successJoin", handleSuccessJoin);
    };
  }, [username, socket, dispatch, router]);

  return (
    <Form>
      <SatoshiOrb size={72} />
      <p className="ss-card-title">Your name</p>
      <input
        name="username"
        className="ss-input text-center"
        onChange={(e: { target: { value: SetStateAction<string> } }) => setUsername(e.target.value)}
        onKeyDown={handleKeyDown}
        placeholder="Display name"
        aria-label="Display name"
      />
      <Button onClick={handleJoin}>Enter the room</Button>
      <Link href="/" className="ss-btn ss-btn-ghost" onClick={() => click()}>
        Back home
      </Link>
    </Form>
  );
}
