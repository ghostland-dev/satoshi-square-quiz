import Link from "next/link";

export default function Lightning() {
  return (
    <main className="survey-main flex min-h-screen w-full flex-col items-center justify-center gap-6 px-6 py-12 text-white">
      <h1 className="text-4xl font-bold">Lightning wallet</h1>
      <p className="max-w-lg text-center text-white/90">
        Wallet linking, invoices, and Lightning auth need the full Next.js API routes and your Lightning node settings.
        Never paste a seed into a quiz page.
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
