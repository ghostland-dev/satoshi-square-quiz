"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { blankProfile, rankOf, type Profile } from "@/lib/arcade";

const KEY = "sq-arcade-v1";

export default function Home() {
  const [profile, setProfile] = useState<Profile>(blankProfile());

  useEffect(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(KEY) || "null");
      if (saved?.xp !== undefined) setProfile({ ...blankProfile(), ...saved });
    } catch {
      /* first visit */
    }
  }, []);

  const rank = rankOf(profile.xp);

  return (
    <main className="square">
      <header className="sq-bar">
        <p className="sq-mark">Sat Square</p>
        <p className="sq-pill">{rank.current.name} · {profile.xp} pts</p>
      </header>

      <section className="sq-hero">
        <div>
          <p className="sq-kicker">Quiz · Lightning · game pot</p>
          <h1>The square where you answer faster than lightning.</h1>
          <p className="sq-lead">
            A solo round to learn bitcoin without touching a key.
            A live room when everyone plays together.
            Points fill a pot on screen. That pot is not a payment.
          </p>
          <div className="sq-actions">
            <Link className="sq-gold" href="/jouer">Play a round</Link>
            <Link className="sq-ghost" href="/home">Join a room</Link>
          </div>
        </div>

        <aside className="sq-ticket">
          <p className="sq-kicker">Your square</p>
          <p className="sq-rank">{rank.current.name}</p>
          <dl>
            <div><dt>Points</dt><dd>{profile.xp}</dd></div>
            <div><dt>Pot</dt><dd>{profile.pot}</dd></div>
            <div><dt>Rounds</dt><dd>{profile.rounds}</dd></div>
            <div><dt>Streak</dt><dd>{profile.streak} d</dd></div>
          </dl>
          <p className="sq-note">
            {rank.next ? `${rank.remain} pts until ${rank.next.name}.` : "Last rank on the square."}
          </p>
        </aside>
      </section>

      <p className="sq-shapes" aria-hidden="true"><span>▲</span><span>◆</span><span>●</span><span>■</span> Four shapes, one of them right.</p>

      <section className="sq-lanes">
        {[
          ["01", "Solo round", "Eight questions, a timer, a combo. Right answers feed the game pot.", "/jouer"],
          ["02", "Live room", "A code, a name, and the shared game. The room socket is unchanged.", "/home"],
          ["03", "Lightning", "The wallet stays separate. Never paste a seed into it here.", "/lightning"],
        ].map(([index, title, copy, href]) => (
          <Link key={index} href={href} className="sq-lane">
            <span>{index}</span>
            <strong>{title}</strong>
            <em>{copy}</em>
          </Link>
        ))}
      </section>
    </main>
  );
}
