"use client";

import { Button, Card } from "flowbite-react";
import { FaGamepad, FaLightbulb, FaBolt } from "react-icons/fa";
import LogoHeader from "../components/LogoHeader/LogoHeader";
import { usePlayerContext } from "@/context/player";
import { useSocketContext } from "@/context/socket";
import { useEffect } from "react";
import toast, { Renderable, Toast, ValueFunction } from "react-hot-toast";
import Link from "next/link";

export default function Home() {
  const { dispatch } = usePlayerContext();
  const { socket } = useSocketContext();

  useEffect(() => {
    const onSuccess = (roomId: string) => {
      dispatch({ type: "JOIN", payload: roomId });
    };
    socket.on("game:successRoom", onSuccess);
    return () => {
      socket.off("game:successRoom", onSuccess);
    };
  }, [dispatch, socket]);

  useEffect(() => {
    const onError = (message: Renderable | ValueFunction<Renderable, Toast>) => {
      toast.error(message);
    };
    socket.on("game:errorMessage", onError);
    return () => {
      socket.off("game:errorMessage", onError);
    };
  }, [socket]);

  return (
    <main className="flex flex-col w-full min-h-screen px-6 pt-10 pb-16 survey-main justify-evenly">
      <div className="flex flex-col items-center justify-center w-full h-full gap-6">
        <div className="mb-2">
          <LogoHeader />
        </div>
        <p className="max-w-xl text-center text-white/90 text-lg">
          Live quiz rooms, Lightning, and a solo practice round. Hosts manage sessions.
          Players join with a room code.
        </p>

        <div className="flex gap-4 flex-col lg:flex-row md:flex-row">
          <Card className="p-6 bg-opacity-90 bg-white min-w-[280px]">
            <div className="flex flex-col items-center justify-center">
              <div className="p-8 rounded-full bg-main">
                <FaGamepad className="text-5xl text-white" />
              </div>
            </div>
            <Button
              onClick={() => window.open("/home", "_blank")}
              className="outline-none py-3 rounded-md ring-[#6a6b74!important] bg-action hover:bg-[#c9aa6c!important] text-[#6a6b74] px-16 font-semibold text-center shadow-sm"
            >
              Join a room
            </Button>
            <Button
              onClick={() => window.open("/jouer", "_blank")}
              className="outline-none py-3 rounded-md ring-[#6a6b74!important] bg-action hover:bg-[#c9aa6c!important] text-[#6a6b74] px-16 font-semibold text-center shadow-sm"
            >
              Solo practice
            </Button>
            <Button
              onClick={() => window.open("/lightning", "_blank")}
              className="outline-none py-3 rounded-md ring-[#6a6b74!important] bg-action hover:bg-[#c9aa6c!important] text-[#6a6b74] px-16 font-semibold text-center shadow-sm"
            >
              Lightning wallet
            </Button>
          </Card>

          <Card className="p-6 bg-opacity-90 bg-white min-w-[280px]">
            <div className="flex flex-col items-center justify-center">
              <div className="p-8 rounded-full bg-main">
                <FaLightbulb className="text-5xl text-white" />
              </div>
            </div>
            <Button
              onClick={() => {
                window.location.href = "/auth/signin";
              }}
              className="outline-none py-3 rounded-md ring-[#6a6b74!important] bg-action hover:bg-[#c9aa6c!important] text-[#6a6b74] px-16 font-semibold text-center shadow-sm"
            >
              Sign in
            </Button>
            <Button
              onClick={() => {
                window.location.href = "/auth/signup";
              }}
              className="outline-none py-3 rounded-md ring-[#6a6b74!important] bg-action hover:bg-[#c9aa6c!important] text-[#6a6b74] px-16 font-semibold text-center shadow-sm"
            >
              Sign up
            </Button>
            <Button
              onClick={() => window.open("/manager", "_blank")}
              className="outline-none py-3 rounded-md ring-[#6a6b74!important] bg-action hover:bg-[#c9aa6c!important] text-[#6a6b74] px-16 font-semibold text-center shadow-sm"
            >
              Session manager
            </Button>
          </Card>

          <Card className="p-6 bg-opacity-90 bg-white min-w-[280px]">
            <div className="flex flex-col items-center justify-center">
              <div className="p-8 rounded-full bg-main">
                <FaBolt className="text-5xl text-white" />
              </div>
            </div>
            <p className="text-center text-[#6a6b74] text-sm leading-relaxed">
              Admins open the dashboard after signing in. Hosts start rooms from the manager.
              The socket server must be running for live play.
            </p>
            <Link
              href="/dashboard"
              className="outline-none py-3 rounded-md bg-action hover:bg-[#c9aa6c] text-[#6a6b74] px-8 font-semibold text-center shadow-sm block"
            >
              Admin dashboard
            </Link>
          </Card>
        </div>
      </div>
    </main>
  );
}
