"use client";

import QRCode from "qrcode.react";
import { useEffect, useRef, useState } from "react";
import toast from "react-hot-toast";
import { FaBolt, FaCopy, FaLink, FaRobot, FaUserPlus } from "react-icons/fa";
import Button from "@/components/Button";
import { useSocketContext } from "@/context/socket";
import type { PublicPlayer, RoomInfo } from "@/game/types";
import { audio } from "@/lib/audio";
import { copyText } from "@/lib/clipboard";
import { asset, STATIC_DEMO } from "@/lib/env";
import { isLoopback } from "@/lib/socketUrl";

export default function Lobby({ room, players }: { room: RoomInfo; players: PublicPlayer[] }) {
  const { socket } = useSocketContext();
  const [joinUrl, setJoinUrl] = useState("");
  const [loopback, setLoopback] = useState(false);
  const count = useRef(0);

  useEffect(() => {
    setJoinUrl(`${window.location.origin}${asset("/home/")}?code=${room.code}`);
    setLoopback(isLoopback(window.location.hostname));
    audio.playTrack("lobby");
    return () => audio.stopTrack("lobby");
  }, [room.code]);

  useEffect(() => {
    if (players.length > count.current) audio.play("join");
    count.current = players.length;
  }, [players.length]);

  const note = STATIC_DEMO
    ? room.remote
      ? "Send the code to your players. They can join from any computer or phone. Keep this tab open and visible."
      : "This room could not go online, so only the tabs of this browser can join. Check your connection and open a new room."
    : loopback
      ? "To invite other devices, open this page with the network address of this computer instead of localhost."
      : "Send the code to your players. They can join from any device that opens this site.";

  const copy = async (text: string, done: string) => {
    audio.play("click");
    if (await copyText(text)) toast.success(done);
    else toast.error("The browser refused to copy. Select the code by hand.");
  };

  return (
    <div className="lobby">
      <section className="lobby-code">
        {room.remote && !loopback && joinUrl && <QRCode value={joinUrl} size={148} includeMargin />}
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
        <Button onClick={() => copy(room.code, "Room code copied")}>
          <FaCopy aria-hidden /> Copy the code
        </Button>
        <Button ghost className="on-dark" onClick={() => copy(joinUrl, "Invite link copied")}>
          <FaLink aria-hidden /> Copy the invite link
        </Button>
      </div>
      <div className="lobby-actions">
        <a className="ss-btn ss-btn-ghost on-dark" href={joinUrl || undefined} target="_blank" rel="noopener" onClick={() => audio.play("click")}>
          <FaUserPlus aria-hidden /> Open a player tab
        </a>
        <Button ghost className="on-dark" onClick={() => socket.emit("manager:addBot")}>
          <FaRobot aria-hidden /> Add a practice player
        </Button>
      </div>
      <p className="game-note">{note}</p>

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
