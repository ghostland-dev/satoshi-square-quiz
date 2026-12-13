"use client";

import { signIn } from "next-auth/react";
import { useState } from "react";
import { useRouter } from "next/navigation";
import toast from "react-hot-toast";
import Link from "next/link";
import SatoshiOrb from "@/components/SatoshiOrb";
import { DEMO } from "@/lib/demo";
import { useUiSound } from "@/hooks/useUiSound";

export default function SignIn() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const router = useRouter();
  const { click } = useUiSound();

  const handleSignIn = async (e: React.FormEvent) => {
    e.preventDefault();
    click();
    setBusy(true);
    const result = await signIn("credentials", {
      redirect: false,
      email,
      password,
    });
    setBusy(false);

    if (result?.error) {
      toast.error("Sign-in failed. Check your email and password, or use the demo account.");
      return;
    }
    toast.success("Signed in.");
    router.push("/dashboard");
  };

  const fillDemo = () => {
    click();
    setEmail(DEMO.email);
    setPassword(DEMO.password);
    toast.success("Demo credentials filled.");
  };

  return (
    <main className="ss-shell survey-main">
      <form className="ss-panel" onSubmit={handleSignIn}>
        <SatoshiOrb size={72} />
        <p className="ss-card-title">Sign in</p>
        <input
          id="email"
          type="email"
          placeholder="Email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          className="ss-input"
          required
        />
        <input
          id="password"
          type="password"
          placeholder="Password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          className="ss-input"
          required
        />
        <button type="submit" className="ss-btn" disabled={busy}>
          {busy ? "Signing in…" : "Sign in"}
        </button>
        <button type="button" className="ss-btn ss-btn-ghost" onClick={fillDemo}>
          Use demo account
        </button>
        <div className="ss-demo">
          <strong>{DEMO.email}</strong>
          <br />
          <strong>{DEMO.password}</strong>
        </div>
        <Link href="/" className="ss-btn ss-btn-ghost" onClick={() => click()}>
          Back home
        </Link>
      </form>
    </main>
  );
}
