import type { PrismaClient } from "@prisma/client";
import type { LoadedQuiz, QuizSummary } from "../src/game/types";

export const listQuizzes = (prisma: PrismaClient): Promise<QuizSummary[]> =>
  prisma.quiz.findMany({ select: { id: true, subject: true }, orderBy: { id: "asc" } });

export async function loadQuiz(prisma: PrismaClient, id: number): Promise<LoadedQuiz | null> {
  if (!Number.isInteger(id)) return null;
  const quiz = await prisma.quiz.findUnique({
    where: { id },
    include: { questions: { orderBy: { id: "asc" } } },
  });
  if (!quiz) return null;
  return {
    id: quiz.id,
    subject: quiz.subject,
    password: quiz.password,
    questions: quiz.questions.map((question) => ({
      question: question.question,
      answers: Array.isArray(question.answers) ? question.answers.map(String) : [],
      solution: question.solution,
      time: question.time,
      cooldown: question.cooldown,
      image: question.image,
    })),
  };
}
