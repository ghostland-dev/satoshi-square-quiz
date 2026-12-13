"use client";

import Image from "next/image";
import Form from "@/components/Form";
import Button from "@/components/Button";
import { useEffect, useState, KeyboardEvent, ChangeEvent } from "react";
import logo from "@/assets/logo-header.png";
import toast, { Renderable, Toast, ValueFunction } from "react-hot-toast";
import { socket } from "@/context/socket";
import SelectQuiz from "./game/SelectQuiz";
import SatoshiOrb from "@/components/SatoshiOrb";
import { DEMO } from "@/lib/demo";
import { useUiSound } from "@/hooks/useUiSound";
import Link from "next/link";

export default function ManagerPassword() {
  const [loading, setLoading] = useState(false);
  const [password, setPassword] = useState<string>("");
  const { click } = useUiSound();

  const handleCreate = () => {
    click();
    setLoading(true);
    socket.emit("manager:createRoom", password);
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === "Enter") handleCreate();
  };

  const handleChange = (event: ChangeEvent<HTMLInputElement>) => {
    setPassword(event.target.value);
  };

  useEffect(() => {
    const handleErrorMessage = (message: Renderable | ValueFunction<Renderable, Toast>) => {
      toast.error(message);
      setLoading(false);
    };
    socket.on("game:errorMessage", handleErrorMessage);
    return () => {
      socket.off("game:errorMessage", handleErrorMessage);
    };
  }, []);

  return (
    <section className="ss-shell survey-main">
      <Image src={logo} className="relative z-10 mb-4" alt="Sat Square" />
      <Form>
        <SatoshiOrb size={72} />
        <p className="ss-card-title">Session manager</p>
        <SelectQuiz />
        <input
          type="password"
          className="ss-input"
          onChange={handleChange}
          onKeyDown={handleKeyDown}
          value={password}
          placeholder="Host password"
          aria-label="Host password"
        />
        <Button onClick={handleCreate} disabled={loading}>
          {loading ? "Opening…" : "Open room"}
        </Button>
        <button
          type="button"
          className="ss-btn ss-btn-ghost"
          onClick={() => {
            click();
            setPassword(DEMO.managerPassword);
            toast.success("Demo host password filled.");
          }}
        >
          Use demo host password
        </button>
        <div className="ss-demo">
          Demo host password: <strong>{DEMO.managerPassword}</strong>
          <br />
          Set the same password on the quiz you select.
        </div>
        <Link href="/" className="ss-btn ss-btn-ghost" onClick={() => click()}>
          Back home
        </Link>
      </Form>
    </section>
  );
}