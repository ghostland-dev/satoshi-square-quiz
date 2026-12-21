import { DEMO_HOST_PASSWORD } from "@/game/quizzes";

/** Shared demo credentials for local testing. */
export const DEMO = {
  email: "admin@satsquare.test",
  password: "SatSquareDemo1!",
  username: "DemoAdmin",
  managerPassword: DEMO_HOST_PASSWORD,
} as const;
