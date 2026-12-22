import { useEffect } from "react";
import { audio } from "@/lib/audio";

export default function Leaderboard({ data }: { data: { leaderboard: { username: string; points: number }[] } }) {
  useEffect(() => audio.play("results"), []);
  return (
    <div className="leaderboard">
      <h1 className="game-title">Leaderboard</h1>
      <ol>
        {data.leaderboard.map(({ username, points }, index) => (
          <li key={username} style={{ animationDelay: `${index * 0.08}s` }}>
            <span>{index + 1}</span>
            <strong>{username}</strong>
            <em>{points}</em>
          </li>
        ))}
      </ol>
    </div>
  );
}
