"use client";

import React, { createContext, useContext, useState } from "react";
import { io } from "socket.io-client";
import { LocalGameSocket } from "@/game/localSocket";
import type { GameSocket } from "@/game/types";
import { STATIC_DEMO } from "@/lib/env";
import { socketUrl } from "@/lib/socketUrl";

const SocketContext = createContext<GameSocket | null>(null);

const idleSocket: GameSocket = { on: () => {}, off: () => {}, emit: () => {} };
let shared: GameSocket | null = null;

function connect(): GameSocket {
  if (typeof window === "undefined") return idleSocket;
  shared ??= STATIC_DEMO
    ? new LocalGameSocket()
    : io(socketUrl(process.env.NEXT_PUBLIC_SOCKET_URL, window.location), {
        path: "/ws/",
        transports: ["websocket"],
      });
  return shared;
}

export function SocketContextProvider({ children }: { children: React.ReactNode }) {
  const [socket] = useState(connect);
  return <SocketContext.Provider value={socket}>{children}</SocketContext.Provider>;
}

export function useSocketContext(): { socket: GameSocket } {
  const socket = useContext(SocketContext);
  if (!socket) throw new Error("useSocketContext must be used inside a SocketContextProvider");
  return { socket };
}
