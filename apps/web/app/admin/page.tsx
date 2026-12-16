"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { api, getToken } from "@/lib/api";
export default function Admin() {
  const router = useRouter();
  const [data, setData] = useState<any>(null);
  const [users, setUsers] = useState<any[]>([]);
  const [error, setError] = useState("");
  useEffect(() => {
    if (!getToken()) {
      router.replace("/");
      return;
    }
    Promise.all([api("/admin/dashboard"), api("/admin/users")])
      .then(([d, u]) => {
        setData(d);
        setUsers(u.items);
      })
      .catch((e) => setError(e.message));
  }, [router]);
  async function toggle(u: any) {
    await api(`/admin/users/${u._id}/status`, {
      method: "PATCH",
      body: JSON.stringify({ isActive: !u.isActive }),
    });
    setUsers((v) =>
      v.map((x) => (x._id === u._id ? { ...x, isActive: !x.isActive } : x)),
    );
  }
  return (
    <main style={{ maxWidth: 1100, margin: "35px auto", padding: 20 }}>
      <div className="row space">
        <div>
          <h1>Admin dashboard</h1>
          <p className="muted">Application overview and user management</p>
        </div>
        <button className="smallbtn" onClick={() => router.push("/chat")}>
          Back to chat
        </button>
      </div>
      {error && (
        <p className="danger">{error} — Ensure your account role is admin.</p>
      )}
      {data && (
        <div className="grid">
          {Object.entries(data).map(([k, v]) => (
            <div className="panel" key={k}>
              <div className="muted">{k.replace(/[A-Z]/g, " $&")}</div>
              <div className="metric">{String(v)}</div>
            </div>
          ))}
        </div>
      )}
      <h2 style={{ marginTop: 32 }}>Users</h2>
      <div className="panel" style={{ overflowX: "auto" }}>
        <table width="100%" cellPadding="12">
          <thead>
            <tr>
              <th>Name</th>
              <th>Email</th>
              <th>Role</th>
              <th>Status</th>
              <th>Action</th>
            </tr>
          </thead>
          <tbody>
            {users.map((u) => (
              <tr key={u._id} style={{ borderTop: "1px solid #eee" }}>
                <td>{u.name}</td>
                <td>{u.email}</td>
                <td>{u.role}</td>
                <td>{u.isActive ? "Active" : "Disabled"}</td>
                <td>
                  <button className="smallbtn" onClick={() => toggle(u)}>
                    {u.isActive ? "Disable" : "Enable"}
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </main>
  );
}
