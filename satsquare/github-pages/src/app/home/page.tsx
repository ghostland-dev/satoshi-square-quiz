import Link from "next/link";

export default function LiveRoom() {
  return (
    <main className="survey-main flex min-h-screen w-full flex-col items-center justify-center gap-6 px-6 py-12 text-white">
      <h1 className="text-4xl font-bold">Join a room</h1>
      <p className="max-w-lg text-center text-white/90">
        The player join screen, waiting list, answers, podium, and room sounds need the socket server.
        Run the full app locally with <code className="rounded bg-black/30 px-2 py-1">npm run all-dev</code>.
      </p>
      <div className="flex flex-wrap gap-3">
        <Link className="rounded-md bg-[#F8D99B] px-5 py-3 font-semibold text-[#6a6b74]" href="/jouer/">
          Solo practice
        </Link>
        <Link className="rounded-md border border-white/40 px-5 py-3 font-semibold text-white" href="/">
          Back home
        </Link>
      </div>
    </main>
  );
}
