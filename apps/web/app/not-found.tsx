import Link from "next/link";

export default function NotFound() {
  return (
    <main className="relative grid min-h-screen place-items-center overflow-hidden bg-gradient-to-br from-slate-950 via-slate-900 to-indigo-950 px-5 py-12 text-white">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -left-32 -top-32 h-96 w-96 rounded-full bg-indigo-500/20 blur-3xl"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-40 -right-20 h-[30rem] w-[30rem] rounded-full bg-violet-500/15 blur-3xl"
      />
      <section className="relative mx-auto flex max-w-xl flex-col items-center text-center motion-safe:animate-fade-up">
        <div className="mb-8 grid h-20 w-20 place-items-center rounded-[1.75rem] border border-white/10 bg-white/5 text-4xl shadow-2xl shadow-indigo-950/30 backdrop-blur">
          ✦
        </div>
        <p className="text-sm font-semibold uppercase tracking-[0.3em] text-indigo-300">
          Lost in the cosmos
        </p>
        <p className="mt-4 bg-gradient-to-r from-white to-indigo-200 bg-clip-text text-8xl font-semibold tracking-[-0.08em] text-transparent sm:text-9xl">
          404
        </p>
        <h1 className="mt-3 text-2xl font-semibold tracking-tight sm:text-3xl">
          This page took a little detour.
        </h1>
        <p className="mt-3 max-w-md text-sm leading-6 text-slate-400 sm:text-base">
          The page you&apos;re looking for isn&apos;t here—but your next great
          conversation is only a click away.
        </p>
        <Link
          className="group mt-8 inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-indigo-500 to-violet-500 px-5 py-3 text-sm font-semibold text-white shadow-lg shadow-indigo-950/30 transition duration-200 hover:-translate-y-0.5 hover:shadow-xl hover:shadow-indigo-950/40 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-indigo-300/40"
          href="/"
        >
          Back to AstraChat
          <span
            aria-hidden="true"
            className="transition-transform group-hover:translate-x-1"
          >
            →
          </span>
        </Link>
        <p className="mt-10 text-xs text-slate-600">
          ASTRACHAT · YOUR IDEAS, IN MOTION
        </p>
      </section>
    </main>
  );
}
