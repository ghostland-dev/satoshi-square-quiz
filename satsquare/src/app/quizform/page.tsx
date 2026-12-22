import { redirect } from "next/navigation";

/** Old address of the quiz editor. */
export default function QuizForm() {
  redirect("/quizzes/create");
}
