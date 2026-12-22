import type { GameStatus } from "@/game/types";
import Answers from "./screens/Answers";
import Finish from "./screens/Finish";
import Leaderboard from "./screens/Leaderboard";
import Podium from "./screens/Podium";
import Prepared from "./screens/Prepared";
import Question from "./screens/Question";
import Responses from "./screens/Responses";
import Result from "./screens/Result";
import Start from "./screens/Start";
import Wait from "./screens/Wait";

/** Picks the screen for a status sent by the game engine. */
export default function GameScreen({ status: { name, data }, host = false }: { status: GameStatus; host?: boolean }) {
  switch (name) {
    case "SHOW_START":
      return <Start data={data} />;
    case "SHOW_PREPARED":
      return <Prepared data={data} />;
    case "SHOW_QUESTION":
      return <Question data={data} />;
    case "SELECT_ANSWER":
      return <Answers data={data} host={host} />;
    case "SHOW_RESPONSES":
      return <Responses data={data} />;
    case "SHOW_RESULT":
      return <Result data={data} />;
    case "SHOW_LEADERBOARD":
      return <Leaderboard data={data} />;
    case "FINISH":
      return host ? <Podium data={data} /> : <Finish data={data} />;
    case "WAIT":
      return <Wait data={data} />;
    default:
      return null;
  }
}
