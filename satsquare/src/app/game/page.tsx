"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import toast from "react-hot-toast";
import GameScreen from "@/components/game/GameScreen";
import GameShell from "@/components/game/GameShell";
import WalletBadge from "@/components/wallet/WalletBadge";
import { usePlayerContext } from "@/context/player";
import { useSocketContext } from "@/context/socket";
import type { GameStatus } from "@/game/types";
import { useSocketEvent } from "@/hooks/useSocketEvent";

const WAITING: GameStatus = { name: "WAIT", data: { text: "Waiting for the host to start" } };

export default function Game() {
  const { socket } = useSocketContext();
  const { player, leave } = usePlayerContext();
  const router = useRouter();
  const [status, setStatus] = useState<GameStatus>(WAITING);

  useEffect(() => {
    if (!player?.username) router.replace("/home");
  }, [player, router]);

  const exit = (message?: string) => {
    if (message) toast(message);
    leave();
    router.replace("/home");
  };

  useSocketEvent<GameStatus>("game:status", setStatus);
  useSocketEvent("game:reset", () => exit("The host closed the room."));
  useSocketEvent("game:kick", () => exit("The host removed you from the room."));
  useSocketEvent("disconnect", () => exit("The connection to the game server was lost."));

  if (!player?.username) return null;
  return (
    <GameShell
      code={player.room}
      leaveLabel="Leave the game"
      onLeave={() => {
        socket.emit("player:leave");
        exit();
      }}
      action={<WalletBadge />}
      footer={
        <>
          <strong>{player.username}</strong>
          <span>{player.points} points</span>
        </>
      }
    >
      <GameScreen key={status.name} status={status} />
    </GameShell>
  );
}
