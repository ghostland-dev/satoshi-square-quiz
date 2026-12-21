"use client";

import QRCode from "qrcode.react";
import { useEffect, useRef, useState } from "react";
import { FaBolt, FaRobot, FaUserPlus } from "react-icons/fa";
import Button from "@/components/Button";
import { useSocketContext } from "@/context/socket";
import type { PublicPlayer, RoomInfo } from "@/game/types";
import { audio } from "@/lib/audio";
import { asset, STATIC_DEMO } from "@/lib/env";

export default function Lobby({ room, players }: { room: RoomInfo; players: PublicPlayer[] }) {
  const { socket } = useSocketContext();
  const [joinUrl, setJoinUrl] = useState("");
  const count = useRef(0);

  useEffect(() => {
    setJoinUrl(`${window.location.origin}${asset("/home/")}?code=${room.code}`);
    audio.playTrack("lobby");
    return () => audio.stopTrack("lobby");
  }, [room.code]);

  useEffect(() => {
    if (players.length > count.current) audio.play("join");
    count.current = players.length;
  }, [players.length]);

  return (
    <div className="lobby">
      <section className="lobby-code">
        {!STATIC_DEMO && joinUrl && <QRCode value={joinUrl} size={148} includeMargin />}
        <div>
          <p className="ss-kicker">{room.subject}</p>
          <h1>{room.code}</h1>
          <p>
            {room.questions} questions
            {room.prizeSats > 0 && (
              <>
                , <FaBolt aria-hidden /> {room.prizeSats} {room.simulated ? "demo sats" : "sats"} to win
              </>
            )}
          </p>
        </div>
      </section>

      <div className="lobby-actions">
        <a className="ss-btn" href={joinUrl || undefined} target="_blank" rel="noopener" onClick={() => audio.play("click")}>
          <FaUserPlus aria-hidden /> Open a player tab
        </a>
        <Button ghost className="on-dark" onClick={() => socket.emit("manager:addBot")}>
          <FaRobot aria-hidden /> Add a practice player
        </Button>
      </div>
      {STATIC_DEMO && (
        <p className="game-note">
          On this demo, players join from other tabs of the same browser. Keep this tab open and visible.
        </p>
      )}

      <h2>
        {players.length} {players.length === 1 ? "player" : "players"}
      </h2>
      <ul className="lobby-players">
        {players.map((player) => (
          <li key={player.id} className="anim-pop">
            <button type="button" title={`Remove ${player.username}`} onClick={() => socket.emit("manager:kickPlayer", player.id)}>
              {player.username}
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}
