"use client";

import Link from "next/link";

export default function Home() {
  return (
    <main className="survey-main flex min-h-screen w-full flex-col items-center justify-center gap-8 px-6 py-12">
      <img src="/imgs/logo-header.png" alt="Sat Square" width={320} height={86} />
      <p className="max-w-xl text-center text-lg text-white/90">
        Live quiz rooms, Lightning, admin tools, and a solo practice round.
        GitHub Pages hosts the practice round. The full app needs Next.js, the socket server, and the database.
      </p>

      <div className="grid w-full max-w-5xl gap-4 md:grid-cols-3">
        <section className="rounded-2xl bg-white/95 p-6 shadow-lg">
          <h2 className="mb-4 text-center text-xl font-semibold text-[#3037ce]">Play</h2>
          <div className="flex flex-col gap-3">
            <Link className="rounded-md bg-[#F8D99B] px-4 py-3 text-center font-semibold text-[#6a6b74]" href="/jouer/">
              Solo practice
            </Link>
            <Link className="rounded-md bg-[#F8D99B] px-4 py-3 text-center font-semibold text-[#6a6b74]" href="/home/">
              Join a room
            </Link>
            <Link className="rounded-md bg-[#F8D99B] px-4 py-3 text-center font-semibold text-[#6a6b74]" href="/lightning/">
              Lightning wallet
            </Link>
          </div>
        </section>

        <section className="rounded-2xl bg-white/95 p-6 shadow-lg">
          <h2 className="mb-4 text-center text-xl font-semibold text-[#3037ce]">Account</h2>
          <div className="flex flex-col gap-3">
            <Link className="rounded-md bg-[#F8D99B] px-4 py-3 text-center font-semibold text-[#6a6b74]" href="/auth/signin/">
              Sign in
            </Link>
            <Link className="rounded-md bg-[#F8D99B] px-4 py-3 text-center font-semibold text-[#6a6b74]" href="/auth/signup/">
              Sign up
            </Link>
            <Link className="rounded-md bg-[#F8D99B] px-4 py-3 text-center font-semibold text-[#6a6b74]" href="/manager/">
              Session manager
            </Link>
          </div>
        </section>

        <section className="rounded-2xl bg-white/95 p-6 shadow-lg">
          <h2 className="mb-4 text-center text-xl font-semibold text-[#3037ce]">Admin</h2>
          <p className="mb-4 text-sm leading-relaxed text-[#6a6b74]">
            Users, quizzes, events, associations, rankings, and rewards live in the full Next.js app with the socket server.
          </p>
          <Link className="block rounded-md bg-[#F8D99B] px-4 py-3 text-center font-semibold text-[#6a6b74]" href="/dashboard/">
            Admin dashboard
          </Link>
        </section>
      </div>
    </main>
  );
}
