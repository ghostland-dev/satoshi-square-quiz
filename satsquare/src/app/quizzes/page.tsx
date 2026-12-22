"use client";

import CrudPage from "@/components/admin/CrudPage";
import { date } from "@/components/admin/DataTable";
import { Quiz } from "@/types/main-types/main";

export default function QuizzesPage() {
  return (
    <CrudPage<Quiz>
      title="Quizzes"
      item="quiz"
      endpoint="/api/quizform"
      itemEndpoint="/api/quizzes"
      editor="/quizzes"
      nameOf={(quiz) => quiz.subject}
      columns={[
        { label: "Title", render: (quiz) => quiz.subject },
        { label: "Questions", number: true, render: (quiz) => quiz.questions?.length ?? 0 },
        { label: "Created", render: (quiz) => date(quiz.createdAt) },
        { label: "Updated", render: (quiz) => date(quiz.updatedAt) },
      ]}
    />
  );
}
