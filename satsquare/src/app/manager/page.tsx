"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import toast from "react-hot-toast";
import Button from "@/components/Button";
import GameScreen from "@/components/game/GameScreen";
import GameShell from "@/components/game/GameShell";
import HostSetup from "@/components/game/HostSetup";
import Lobby from "@/components/game/Lobby";
import LogoHeader from "@/components/LogoHeader/LogoHeader";
import { useSocketContext } from "@/context/socket";
import type { GameStatus, PublicPlayer, RoomInfo } from "@/game/types";
import { useSocketEvent } from "@/hooks/useSocketEvent";

/** What the host's main button does on each screen. */
const ACTIONS: Partial<Record<GameStatus["name"], { label: string; event: string }>> = {
  SHOW_ROOM: { label: "Start the game", event: "manager:startGame" },
  SHOW_QUESTION: { label: "Show the answers", event: "manager:abortQuiz" },
  SELECT_ANSWER: { label: "End the question", event: "manager:abortQuiz" },
  SHOW_RESPONSES: { label: "Next", event: "manager:showLeaderboard" },
  SHOW_LEADERBOARD: { label: "Next question", event: "manager:nextQuestion" },
};

const LOBBY: GameStatus = { name: "SHOW_ROOM", data: null };

export default function Manager() {
  const { socket } = useSocketContext();
  const router = useRouter();
  const [room, setRoom] = useState<RoomInfo | null>(null);
  const [players, setPlayers] = useState<PublicPlayer[]>([]);
  const [status, setStatus] = useState<GameStatus>(LOBBY);

  useSocketEvent<RoomInfo>("manager:roomCreated", (info) => {
    setPlayers([]);
    setStatus(LOBBY);
    setRoom(info);
  });
  useSocketEvent<PublicPlayer[]>("manager:players", setPlayers);
  useSocketEvent<GameStatus>("game:status", setStatus);
  useSocketEvent<string>("game:errorMessage", (message) => room && toast.error(message));
  useSocketEvent("disconnect", () => {
    if (!room) return;
    toast.error("The connection to the game server was lost.");
    setRoom(null);
  });

  const close = () => {
    socket.emit("manager:closeRoom");
    setRoom(null);
  };

  if (!room) {
    return (
      <main className="ss-shell survey-main">
        <LogoHeader />
        <HostSetup />
      </main>
    );
  }

  const action = ACTIONS[status.name];
  const inLobby = status.name === "SHOW_ROOM";
  return (
    <GameShell
      code={room.code}
      leaveLabel="Close the room"
      onLeave={() => {
        close();
        router.push("/");
      }}
      action={
        action ? (
          <Button disabled={inLobby && players.length === 0} onClick={() => socket.emit(action.event)}>
            {action.label}
          </Button>
        ) : (
          status.name === "FINISH" && <Button onClick={close}>New game</Button>
        )
      }
    >
      {inLobby ? <Lobby room={room} players={players} /> : <GameScreen key={status.name} status={status} host />}
    </GameShell>
  );
}
