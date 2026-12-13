import Link from "next/link";

export default function DashboardStub() {
  return (
    <main className="survey-main flex min-h-screen w-full flex-col items-center justify-center gap-6 px-6 py-12 text-white">
      <h1 className="text-4xl font-bold">Admin dashboard</h1>
      <p className="max-w-lg text-center text-white/90">
        The admin sidebar covers users, roles, quizzes, ranking, sponsors, associations, rewards, events, and profile.
        Those screens need authentication, Prisma, and PostgreSQL from the full app.
      </p>
      <div className="flex flex-wrap gap-3">
        <Link className="rounded-md bg-[#F8D99B] px-5 py-3 font-semibold text-[#6a6b74]" href="/">
          Back home
        </Link>
      </div>
    </main>
  );
}
