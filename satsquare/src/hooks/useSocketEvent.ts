"use client";

import { useEffect, useRef } from "react";
import { useSocketContext } from "@/context/socket";

/** Subscribes to a game event for the life of the component. */
export function useSocketEvent<T = any>(event: string, handler: (data: T) => void) {
  const { socket } = useSocketContext();
  const latest = useRef(handler);
  latest.current = handler;

  useEffect(() => {
    const listener = (data: T) => latest.current(data);
    socket.on(event, listener);
    return () => {
      socket.off(event, listener);
    };
  }, [socket, event]);
}
