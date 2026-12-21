"use client";

import { AppRouterCacheProvider } from "@mui/material-nextjs/v13-appRouter";
import { SessionProvider } from "next-auth/react";
import { Toaster } from "react-hot-toast";
import { PlayerContextProvider } from "@/context/player";
import { SocketContextProvider } from "@/context/socket";
import { STATIC_DEMO } from "@/lib/env";

export default function Providers({ children }: { children: React.ReactNode }) {
  const game = (
    <SocketContextProvider>
      <PlayerContextProvider>
        <AppRouterCacheProvider>
          {children}
          <Toaster position="bottom-center" />
        </AppRouterCacheProvider>
      </PlayerContextProvider>
    </SocketContextProvider>
  );
  // The static demo has no authentication server to ask for a session.
  return STATIC_DEMO ? game : <SessionProvider>{game}</SessionProvider>;
}
