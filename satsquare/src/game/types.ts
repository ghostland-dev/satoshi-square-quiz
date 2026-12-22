export interface QuizSummary {
  id: number;
  subject: string;
}

export interface GameQuestion {
  question: string;
  answers: string[];
  /** Index of the right answer. */
  solution: number;
  /** Seconds to answer. */
  time: number;
  /** Seconds the question is shown before the answers. */
  cooldown: number;
  image?: string | null;
}

export interface LoadedQuiz extends QuizSummary {
  password: string;
  questions: GameQuestion[];
}

export interface PublicPlayer {
  id: string;
  username: string;
  points: number;
  bot: boolean;
}

export interface RoomInfo {
  code: string;
  subject: string;
  questions: number;
  prizeSats: number;
  simulated: boolean;
  /** True when players on other machines can use the code. */
  remote: boolean;
}

export interface FinalScore {
  username: string;
  points: number;
  sats: number;
}

export interface GameStatus<T = any> {
  name:
    | "SHOW_ROOM"
    | "WAIT"
    | "SHOW_START"
    | "SHOW_PREPARED"
    | "SHOW_QUESTION"
    | "SELECT_ANSWER"
    | "SHOW_RESULT"
    | "SHOW_RESPONSES"
    | "SHOW_LEADERBOARD"
    | "FINISH";
  data: T;
}

export interface GameDependencies {
  listQuizzes(): Promise<QuizSummary[]>;
  loadQuiz(id: number): Promise<LoadedQuiz | null>;
  /**
   * Makes a code reachable from other machines. "taken" asks for another code,
   * "offline" keeps the room on this machine. Not needed on a server.
   */
  publishRoom?(code: string): Promise<"online" | "taken" | "offline">;
  /** Sends an event to one connected client. */
  send(clientId: string, event: string, data?: unknown): void;
  /**
   * Pays a prize. Throw an error with `answered: false` when the outcome is
   * unknown, so the prize is locked instead of being paid twice.
   */
  payPrize(invoice: string, sats: number): Promise<void>;
  /** True when prizes are play money. */
  simulatedPrizes(): boolean;
  maxPrize: number;
  onFinish?(result: { room: string; subject: string; top: FinalScore[] }): Promise<void>;
}

/** The part of a socket.io client the interface relies on. */
export interface GameSocket {
  on(event: string, listener: (data: any) => void): unknown;
  off(event: string, listener?: (data: any) => void): unknown;
  emit(event: string, data?: unknown): unknown;
}
