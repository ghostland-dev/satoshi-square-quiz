"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import Button from "@/components/Button";
import AdminShell from "@/components/admin/AdminShell";

export default function Dashboard() {
  const router = useRouter();
  const [code, setCode] = useState("");

  return (
    <AdminShell title="Dashboard">
      <div className="admin-grid is-three">
        <section className="ss-panel">
          <h2 className="ss-card-title">Host</h2>
          <p className="ss-hint">Open a room on a shared screen and let the players join with a code.</p>
          <Link className="ss-btn" href="/manager">
            Host a game
          </Link>
          <Link className="ss-btn ss-btn-ghost" href="/ranking">
            See the ranking
          </Link>
        </section>

        <section className="ss-panel">
          <h2 className="ss-card-title">Create</h2>
          <p className="ss-hint">Write the questions of a quiz, or plan an event with its dates and shares.</p>
          <Link className="ss-btn" href="/quizzes/create">
            Create a quiz
          </Link>
          <Link className="ss-btn ss-btn-ghost" href="/evenements?new">
            Create an event
          </Link>
        </section>

        <form
          className="ss-panel"
          onSubmit={(event) => {
            event.preventDefault();
            router.push(`/home?code=${encodeURIComponent(code.trim())}`);
          }}
        >
          <h2 className="ss-card-title">Join</h2>
          <label className="ss-field">
            Room code
            <input
              className="ss-input ss-input-code"
              inputMode="numeric"
              autoComplete="off"
              maxLength={6}
              placeholder="000000"
              required
              value={code}
              onChange={(event) => setCode(event.target.value)}
            />
          </label>
          <Button type="submit">Join the room</Button>
        </form>
      </div>
    </AdminShell>
  );
}
