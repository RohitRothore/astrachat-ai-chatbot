"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { api } from "@/lib/api";

export default function Home() {
  const router = useRouter();
  const [mode, setMode] = useState<"login" | "register">("login");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const passwordStrength =
    password.length < 8
      ? 0
      : [
          password.length >= 12,
          /[a-z]/.test(password) && /[A-Z]/.test(password),
          /[\d\W]/.test(password),
        ].filter(Boolean).length + 1;

  useEffect(() => {
    if (localStorage.getItem("chatbot_token")) router.replace("/chat");
  }, [router]);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError("");

    try {
      const data = await api(`/auth/${mode}`, {
        method: "POST",
        body: JSON.stringify(
          mode === "register" ? { name, email, password } : { email, password },
        ),
      });
      localStorage.setItem("chatbot_token", data.accessToken);
      localStorage.setItem("chatbot_user", JSON.stringify(data.user));
      router.push("/chat");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="relative grid min-h-screen place-items-center overflow-hidden bg-gradient-to-br from-slate-950 via-slate-900 to-indigo-950 px-4 py-10 sm:px-6">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -left-32 -top-32 h-96 w-96 rounded-full bg-indigo-500/20 blur-3xl"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-40 -right-20 h-[30rem] w-[30rem] rounded-full bg-violet-500/15 blur-3xl"
      />

      <div className="relative grid w-full max-w-5xl overflow-hidden rounded-[2rem] border border-white/40 bg-white shadow-2xl shadow-black/30 motion-safe:animate-fade-up md:grid-cols-[1.05fr_0.95fr]">
        <section className="relative hidden flex-col justify-between overflow-hidden bg-gradient-to-br from-indigo-600 via-indigo-700 to-violet-800 p-12 text-white md:flex">
          <div
            aria-hidden="true"
            className="absolute -bottom-20 -right-20 h-80 w-80 rounded-full border-[48px] border-white/5"
          />
          <div className="relative">
            <div className="flex items-center gap-3 text-xl font-bold tracking-tight">
              <span className="grid h-10 w-10 place-items-center rounded-xl bg-white/15 text-2xl shadow-inner shadow-white/10">
                ✦
              </span>
              AstraChat
            </div>
            <div className="mt-28 max-w-sm">
              <p className="mb-4 text-sm font-semibold uppercase tracking-[0.2em] text-indigo-200">
                Your ideas, in motion
              </p>
              <h1 className="text-4xl font-semibold leading-tight tracking-tight">
                A little more clarity. A lot more possibility.
              </h1>
              <p className="mt-5 text-base leading-7 text-indigo-100/85">
                Think out loud, get unstuck, and turn your next big idea into a
                plan.
              </p>
            </div>
          </div>
          <p className="relative text-sm text-indigo-200/75">
            Your AI-powered conversation space
          </p>
        </section>

        <section className="px-7 py-9 sm:px-12 sm:py-12">
          <div className="mb-8 md:hidden">
            <div className="flex items-center gap-2 text-lg font-bold tracking-tight text-slate-900">
              <span className="grid h-9 w-9 place-items-center rounded-xl bg-indigo-600 text-xl text-white shadow-lg shadow-indigo-600/25">
                ✦
              </span>
              AstraChat
            </div>
            <p className="mt-3 text-sm text-slate-500">
              Your AI-powered conversation space
            </p>
          </div>

          <div className="mx-auto max-w-sm">
            <div className="mb-8">
              <p className="text-sm font-semibold text-indigo-600">
                {mode === "login" ? "WELCOME BACK" : "GET STARTED"}
              </p>
              <h2 className="mt-2 text-3xl font-semibold tracking-tight text-slate-900">
                {mode === "login"
                  ? "Sign in to AstraChat"
                  : "Create your account"}
              </h2>
              <p className="mt-2 text-sm leading-6 text-slate-500">
                {mode === "login"
                  ? "Pick up right where your ideas left off."
                  : "Your next great conversation starts here."}
              </p>
            </div>

            <form className="space-y-5" onSubmit={submit}>
              {mode === "register" && (
                <div>
                  <label
                    className="mb-2 block text-sm font-medium text-slate-700"
                    htmlFor="name"
                  >
                    Your name
                  </label>
                  <input
                    autoComplete="name"
                    className="w-full rounded-xl border border-slate-200 bg-slate-50/70 px-4 py-3 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 hover:border-slate-300 focus:border-indigo-500 focus:bg-white focus:ring-4 focus:ring-indigo-500/10"
                    id="name"
                    minLength={2}
                    onChange={(e) => setName(e.target.value)}
                    required
                    value={name}
                  />
                </div>
              )}
              <div>
                <label
                  className="mb-2 block text-sm font-medium text-slate-700"
                  htmlFor="email"
                >
                  Email address
                </label>
                <input
                  autoComplete="email"
                  className="w-full rounded-xl border border-slate-200 bg-slate-50/70 px-4 py-3 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 hover:border-slate-300 focus:border-indigo-500 focus:bg-white focus:ring-4 focus:ring-indigo-500/10"
                  id="email"
                  onChange={(e) => setEmail(e.target.value)}
                  required
                  type="email"
                  value={email}
                />
              </div>
              <div>
                <div className="mb-2 flex items-center justify-between">
                  <label
                    className="text-sm font-medium text-slate-700"
                    htmlFor="password"
                  >
                    Password
                  </label>
                  <button
                    aria-label={
                      showPassword ? "Hide characters" : "Show characters"
                    }
                    aria-pressed={showPassword}
                    className="rounded-md text-xs font-semibold text-indigo-600 transition hover:text-indigo-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
                    onClick={() => setShowPassword((visible) => !visible)}
                    type="button"
                  >
                    {showPassword ? "Hide" : "Show"}
                  </button>
                </div>
                <input
                  autoComplete={
                    mode === "login" ? "current-password" : "new-password"
                  }
                  className="w-full rounded-xl border border-slate-200 bg-slate-50/70 px-4 py-3 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 hover:border-slate-300 focus:border-indigo-500 focus:bg-white focus:ring-4 focus:ring-indigo-500/10"
                  id="password"
                  minLength={8}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                  type={showPassword ? "text" : "password"}
                  value={password}
                />
                {mode === "register" && password && (
                  <div
                    aria-live="polite"
                    className="mt-2"
                    id="password-strength"
                  >
                    <div className="flex gap-1.5" aria-hidden="true">
                      {[0, 1, 2, 3].map((level) => (
                        <span
                          className={`h-1 flex-1 rounded-full transition-colors ${
                            passwordStrength > level
                              ? passwordStrength > 2
                                ? "bg-emerald-500"
                                : passwordStrength > 1
                                  ? "bg-amber-400"
                                  : "bg-rose-400"
                              : "bg-slate-200"
                          }`}
                          key={level}
                        />
                      ))}
                    </div>
                    <p className="mt-1.5 text-xs text-slate-500">
                      Password strength:{" "}
                      <span className="font-medium text-slate-700">
                        {
                          [
                            "Use 8+ characters",
                            "Weak",
                            "Fair",
                            "Good",
                            "Strong",
                          ][passwordStrength]
                        }
                      </span>
                      <span className="sr-only">
                        . Use at least 8 characters, with a mix of letters,
                        numbers, and symbols.
                      </span>
                    </p>
                  </div>
                )}
              </div>

              {error && (
                <p
                  className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700"
                  role="alert"
                >
                  {error}
                </p>
              )}

              <button
                className="group flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 px-4 py-3.5 text-sm font-semibold text-white shadow-lg shadow-indigo-600/20 transition duration-200 hover:-translate-y-0.5 hover:from-indigo-500 hover:to-violet-500 hover:shadow-xl hover:shadow-indigo-600/25 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-indigo-500/30 disabled:cursor-not-allowed disabled:opacity-60 disabled:hover:translate-y-0"
                disabled={busy}
                type="submit"
              >
                {busy
                  ? "Please wait..."
                  : mode === "login"
                    ? "Sign in"
                    : "Create account"}
                {!busy && (
                  <span
                    aria-hidden="true"
                    className="transition-transform group-hover:translate-x-1"
                  >
                    →
                  </span>
                )}
              </button>
            </form>

            <p className="mt-7 text-center text-sm text-slate-500">
              {mode === "login"
                ? "New to AstraChat?"
                : "Already have an account?"}{" "}
              <button
                className="font-semibold text-indigo-600 transition hover:text-indigo-500 hover:underline focus-visible:rounded-sm"
                onClick={() => {
                  setError("");
                  setShowPassword(false);
                  setMode(mode === "login" ? "register" : "login");
                }}
                type="button"
              >
                {mode === "login" ? "Create an account" : "Sign in"}
              </button>
            </p>
          </div>
        </section>
      </div>
      <p className="relative mt-6 text-center text-xs text-slate-400">
        Thoughtful conversations start here.
      </p>
    </main>
  );
}
