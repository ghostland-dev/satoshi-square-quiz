"use client";

import React, { useState } from "react";
import { FaPowerOff } from "react-icons/fa";
import SoundToggle from "@/components/SoundToggle";
import { useSocketEvent } from "@/hooks/useSocketEvent";

interface Props {
  code: string;
  onLeave: () => void;
  leaveLabel: string;
  action?: React.ReactNode;
  footer?: React.ReactNode;
  children: React.ReactNode;
}

/** Frame shared by the host and the players during a live game. */
export default function GameShell({ code, onLeave, leaveLabel, action, footer, children }: Props) {
  const [progress, setProgress] = useState<{ current: number; total: number } | null>(null);
  useSocketEvent("game:updateQuestion", setProgress);

  return (
    <main className="game">
      <header className="game-bar">
        <button type="button" className="ss-icon-btn" onClick={onLeave} aria-label={leaveLabel} title={leaveLabel}>
          <FaPowerOff aria-hidden />
        </button>
        <p className="game-code">
          Room <strong>{code}</strong>
        </p>
        {progress && (
          <p className="game-progress">
            Question {progress.current} of {progress.total}
          </p>
        )}
        <div className="game-actions">
          <SoundToggle />
          {action}
        </div>
      </header>
      <div className="game-stage">{children}</div>
      {footer && <footer className="game-footer">{footer}</footer>}
    </main>
  );
}
