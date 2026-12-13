"use client";

import Image from "next/image";
import logo from "@/assets/logo-header.png";
import toast, { Renderable, Toast, ValueFunction } from "react-hot-toast";
import { useEffect } from "react";

import Room from "@/components/game/join/Room";
import { usePlayerContext } from "@/context/player";
import { useSocketContext } from "@/context/socket";
import Username from "@/components/game/join/Username/page";

export default function Home() {
  const { player } = usePlayerContext();
  const { socket } = useSocketContext();

  useEffect(() => {
    const handleErrorMessage = (message: Renderable | ValueFunction<Renderable, Toast>) => {
      toast.error(message);
    };
    socket.on("game:errorMessage", handleErrorMessage);
    return () => {
      socket.off("game:errorMessage", handleErrorMessage);
    };
  }, [socket]);

  return (
    <section className="ss-shell survey-main">
      <Image src={logo} className="relative z-10 mb-4" alt="Sat Square" />
      {!player ? <Room /> : <Username />}
    </section>
  );
}
