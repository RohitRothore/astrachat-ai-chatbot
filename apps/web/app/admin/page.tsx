"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { api, getToken } from "@/lib/api";

export default function Admin() {
  const router = useRouter();
  const [data, setData] = useState<any>(null);
  const [users, setUsers] = useState<any[]>([]);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const [updating, setUpdating] = useState<string | null>(null);

  useEffect(() => {
    if (!getToken()) {
      router.replace("/");
      return;
    }

    Promise.all([api("/admin/dashboard"), api("/admin/users")])
      .then(([dashboard, result]) => {
        setData(dashboard);
        setUsers(result.items);
      })
      .catch((err) => {
        setError(
          err instanceof Error
            ? err.message
            : "Unable to load the admin dashboard.",
        );
      })
      .finally(() => setLoading(false));
  }, [router]);

  async function toggle(user: any) {
    setUpdating(user._id);
    setError("");
    try {
      await api(`/admin/users/${user._id}/status`, {
        method: "PATCH",
        body: JSON.stringify({ isActive: !user.isActive }),
      });
      setUsers((current) =>
        current.map((item) =>
          item._id === user._id ? { ...item, isActive: !item.isActive } : item,
        ),
      );
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to update this user.",
      );
    } finally {
      setUpdating(null);
    }
  }

  return (
    <main className="min-h-screen bg-gradient-to-br from-slate-50 via-white to-indigo-50/60 px-4 py-8 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-6xl">
        <header className="mb-8 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="grid h-12 w-12 place-items-center rounded-2xl bg-gradient-to-br from-indigo-600 to-violet-600 text-xl text-white shadow-lg shadow-indigo-600/20">
              ▦
            </div>
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.18em] text-indigo-600">
                AstraChat
              </p>
              <h1 className="mt-1 text-2xl font-semibold tracking-tight text-slate-900 sm:text-3xl">
                Admin dashboard
              </h1>
              <p className="mt-1 text-sm text-slate-500">
                Application overview and user management
              </p>
            </div>
          </div>
          <button
            className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 shadow-sm transition hover:-translate-y-0.5 hover:border-indigo-200 hover:text-indigo-700 hover:shadow-md focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-indigo-500/15"
            onClick={() => router.push("/chat")}
            type="button"
          >
            <span aria-hidden="true">←</span>
            Back to chat
          </button>
        </header>

        {error && (
          <div
            className="mb-6 flex items-start gap-3 rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3.5 text-sm text-rose-700"
            role="alert"
          >
            <span aria-hidden="true" className="font-bold">
              !
            </span>
            <p>
              {error}
              <span className="mt-1 block text-rose-600/80">
                If you expected access, verify your account has admin
                permissions.
              </span>
            </p>
          </div>
        )}

        <section aria-label="Application metrics">
          <div className="mb-4 flex items-end justify-between">
            <div>
              <h2 className="text-lg font-semibold text-slate-800">
                At a glance
              </h2>
              <p className="mt-1 text-sm text-slate-500">
                A snapshot of your application
              </p>
            </div>
          </div>
          {loading ? (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {[1, 2, 3, 4].map((item) => (
                <div
                  aria-hidden="true"
                  className="h-28 rounded-2xl border border-slate-200 bg-white motion-safe:animate-pulse"
                  key={item}
                />
              ))}
            </div>
          ) : data ? (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {Object.entries(data).map(([key, value]) => (
                <div
                  className="group rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm transition duration-200 hover:-translate-y-1 hover:border-indigo-200 hover:shadow-lg hover:shadow-indigo-950/5"
                  key={key}
                >
                  <div className="mb-4 flex items-center justify-between">
                    <span className="text-xs font-semibold uppercase tracking-[0.12em] text-slate-500">
                      {key.replace(/[A-Z]/g, " $&")}
                    </span>
                    <span className="h-2 w-2 rounded-full bg-indigo-400 ring-4 ring-indigo-50 transition group-hover:bg-violet-500" />
                  </div>
                  <div className="text-3xl font-semibold tracking-tight text-slate-900">
                    {String(value)}
                  </div>
                </div>
              ))}
            </div>
          ) : (
            !error && (
              <p className="rounded-2xl border border-slate-200 bg-white p-5 text-sm text-slate-500">
                No dashboard metrics are available.
              </p>
            )
          )}
        </section>

        <section className="mt-10">
          <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
            <div>
              <h2 className="text-lg font-semibold text-slate-800">Users</h2>
              <p className="mt-1 text-sm text-slate-500">
                Manage access to your application
              </p>
            </div>
            {!loading && (
              <span className="rounded-full bg-indigo-50 px-3 py-1 text-xs font-semibold text-indigo-700">
                {users.length} {users.length === 1 ? "user" : "users"}
              </span>
            )}
          </div>

          <div className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-sm">
            {loading ? (
              <div className="space-y-3 p-5">
                {[1, 2, 3].map((item) => (
                  <div
                    aria-hidden="true"
                    className="h-12 rounded-xl bg-slate-100 motion-safe:animate-pulse"
                    key={item}
                  />
                ))}
              </div>
            ) : users.length === 0 ? (
              <div className="px-6 py-14 text-center">
                <div className="mx-auto grid h-12 w-12 place-items-center rounded-2xl bg-slate-100 text-xl text-slate-400">
                  ♙
                </div>
                <h3 className="mt-4 text-sm font-semibold text-slate-800">
                  No users to show
                </h3>
                <p className="mt-1 text-sm text-slate-500">
                  User accounts will appear here.
                </p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full min-w-[620px] border-collapse text-left">
                  <thead>
                    <tr className="border-b border-slate-100 bg-slate-50/80">
                      {["Name", "Email", "Role", "Status", "Action"].map(
                        (heading) => (
                          <th
                            className="px-5 py-3.5 text-[11px] font-semibold uppercase tracking-[0.12em] text-slate-500"
                            key={heading}
                            scope="col"
                          >
                            {heading}
                          </th>
                        ),
                      )}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {users.map((user) => (
                      <tr
                        className="transition-colors hover:bg-slate-50/70"
                        key={user._id}
                      >
                        <td className="whitespace-nowrap px-5 py-4 text-sm font-medium text-slate-800">
                          {user.name}
                        </td>
                        <td className="whitespace-nowrap px-5 py-4 text-sm text-slate-500">
                          {user.email}
                        </td>
                        <td className="whitespace-nowrap px-5 py-4 text-sm capitalize text-slate-600">
                          {user.role}
                        </td>
                        <td className="whitespace-nowrap px-5 py-4">
                          <span
                            className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium ${
                              user.isActive
                                ? "bg-emerald-50 text-emerald-700"
                                : "bg-slate-100 text-slate-500"
                            }`}
                          >
                            <span
                              className={`h-1.5 w-1.5 rounded-full ${
                                user.isActive
                                  ? "bg-emerald-500"
                                  : "bg-slate-400"
                              }`}
                            />
                            {user.isActive ? "Active" : "Disabled"}
                          </span>
                        </td>
                        <td className="whitespace-nowrap px-5 py-4">
                          <button
                            className={`rounded-lg border px-3 py-1.5 text-xs font-semibold transition focus-visible:outline-none focus-visible:ring-4 disabled:cursor-wait disabled:opacity-60 ${
                              user.isActive
                                ? "border-rose-200 text-rose-700 hover:bg-rose-50 focus-visible:ring-rose-500/15"
                                : "border-emerald-200 text-emerald-700 hover:bg-emerald-50 focus-visible:ring-emerald-500/15"
                            }`}
                            disabled={updating === user._id}
                            onClick={() => toggle(user)}
                            type="button"
                          >
                            {updating === user._id
                              ? "Saving..."
                              : user.isActive
                                ? "Disable"
                                : "Enable"}
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </section>
      </div>
    </main>
  );
}
