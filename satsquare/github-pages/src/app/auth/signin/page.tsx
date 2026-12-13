import Link from "next/link";

export default function SignInStub() {
  return (
    <main className="survey-main flex min-h-screen w-full flex-col items-center justify-center gap-6 px-6 py-12 text-white">
      <h1 className="text-4xl font-bold">Sign in</h1>
      <p className="max-w-lg text-center text-white/90">
        NextAuth sign-in needs the full app and your <code className="rounded bg-black/30 px-2 py-1">.env.local</code>.
      </p>
      <Link className="rounded-md bg-[#F8D99B] px-5 py-3 font-semibold text-[#6a6b74]" href="/">
        Back home
      </Link>
    </main>
  );
}
