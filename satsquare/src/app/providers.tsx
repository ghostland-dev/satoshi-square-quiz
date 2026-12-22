"use client";

import { SessionProvider } from "next-auth/react";
import { Toaster } from "react-hot-toast";
import { PlayerContextProvider } from "@/context/player";
import { SocketContextProvider } from "@/context/socket";
import { STATIC_DEMO } from "@/lib/env";

export default function Providers({ children }: { children: React.ReactNode }) {
  const game = (
    <SocketContextProvider>
      <PlayerContextProvider>
        {children}
        <Toaster
          position="bottom-center"
          toastOptions={{
            style: { borderRadius: "0.85rem", color: "var(--ss-ink)", fontWeight: 600 },
            success: { iconTheme: { primary: "var(--ss-green)", secondary: "var(--ss-surface)" } },
            error: { iconTheme: { primary: "var(--ss-red)", secondary: "var(--ss-surface)" } },
          }}
        />
      </PlayerContextProvider>
    </SocketContextProvider>
  );
  // The static demo has no authentication server to ask for a session.
  return STATIC_DEMO ? game : <SessionProvider>{game}</SessionProvider>;
}
