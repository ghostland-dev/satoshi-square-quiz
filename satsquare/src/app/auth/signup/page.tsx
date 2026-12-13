"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import toast from "react-hot-toast";
import Link from "next/link";
import SatoshiOrb from "@/components/SatoshiOrb";
import { useUiSound } from "@/hooks/useUiSound";

export default function SignUp() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const { click } = useUiSound();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    click();
    setBusy(true);
    try {
      const response = await fetch("/api/users", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, username, password }),
      });
      if (!response.ok) {
        throw new Error("Could not create the account.");
      }
      toast.success("Account created. You can sign in now.");
      await new Promise((resolve) => setTimeout(resolve, 800));
      router.push("/auth/signin");
    } catch (error) {
      toast.error((error as Error).message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <main className="ss-shell survey-main">
      <form className="ss-panel" onSubmit={handleSubmit}>
        <SatoshiOrb size={72} />
        <p className="ss-card-title">Sign up</p>
        <input
          type="email"
          placeholder="Email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          className="ss-input"
          required
        />
        <input
          type="text"
          placeholder="Display name"
          value={username}
          onChange={(e) => setUsername(e.target.value)}
          className="ss-input"
          required
        />
        <input
          type="password"
          placeholder="Password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          className="ss-input"
          required
        />
        <button type="submit" className="ss-btn" disabled={busy}>
          {busy ? "Creating…" : "Create account"}
        </button>
        <Link href="/auth/signin" className="ss-btn ss-btn-ghost" onClick={() => click()}>
          Already have an account
        </Link>
        <Link href="/" className="ss-btn ss-btn-ghost" onClick={() => click()}>
          Back home
        </Link>
      </form>
    </main>
  );
}
