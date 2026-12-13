import Link from "next/link";

export default function ManagerStub() {
  return (
    <main className="survey-main flex min-h-screen w-full flex-col items-center justify-center gap-6 px-6 py-12 text-white">
      <h1 className="text-4xl font-bold">Session manager</h1>
      <p className="max-w-lg text-center text-white/90">
        Hosts create rooms, advance questions, and see waiting players here. That flow needs the socket server from
        <code className="mx-1 rounded bg-black/30 px-2 py-1">npm run socket</code>.
      </p>
      <Link className="rounded-md bg-[#F8D99B] px-5 py-3 font-semibold text-[#6a6b74]" href="/">
        Back home
      </Link>
    </main>
  );
}
