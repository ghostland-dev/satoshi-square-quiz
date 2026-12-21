"use client";

import React, { createContext, useContext, useMemo, useState } from "react";

export interface CurrentPlayer {
  room: string;
  username?: string;
  points: number;
}

interface PlayerContextValue {
  player: CurrentPlayer | null;
  enterRoom(room: string): void;
  update(change: Partial<CurrentPlayer>): void;
  leave(): void;
}

const PlayerContext = createContext<PlayerContextValue | null>(null);

export function PlayerContextProvider({ children }: { children: React.ReactNode }) {
  const [player, setPlayer] = useState<CurrentPlayer | null>(null);
  const value = useMemo<PlayerContextValue>(
    () => ({
      player,
      enterRoom: (room) => setPlayer({ room, points: 0 }),
      update: (change) => setPlayer((current) => (current ? { ...current, ...change } : current)),
      leave: () => setPlayer(null),
    }),
    [player]
  );
  return <PlayerContext.Provider value={value}>{children}</PlayerContext.Provider>;
}

export function usePlayerContext() {
  const context = useContext(PlayerContext);
  if (!context) throw new Error("usePlayerContext must be used inside a PlayerContextProvider");
  return context;
}
