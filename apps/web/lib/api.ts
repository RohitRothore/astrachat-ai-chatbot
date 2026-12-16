const API = process.env.NEXT_PUBLIC_API_URL || "http://localhost:4000/api";
export function getToken() {
  if (typeof window === "undefined") return "";
  return localStorage.getItem("chatbot_token") || "";
}
export async function api(path: string, options: RequestInit = {}) {
  const token = getToken();
  const res = await fetch(`${API}${path}`, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(options.headers || {}),
    },
  });
  if (!res.ok) {
    const data = await res.json().catch(() => ({}));
    throw new Error(data.message || "Request failed");
  }
  return res.json();
}
export { API };
