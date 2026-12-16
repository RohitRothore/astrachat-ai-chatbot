const API = process.env.NEXT_PUBLIC_API_URL || "http://localhost:4000/api";
export function getToken() {
  if (typeof window === "undefined") return "";
  return localStorage.getItem("chatbot_token") || "";
}
export async function api(path: string, options: RequestInit = {}) {
  const token = getToken();
  let res: Response;
  try {
    res = await fetch(`${API}${path}`, {
      ...options,
      headers: {
        "Content-Type": "application/json",
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
        ...(options.headers || {}),
      },
    });
  } catch (error) {
    if (error instanceof TypeError) {
      throw new Error(
        "Unable to reach AstraChat right now. Check your connection and try again.",
        { cause: error },
      );
    }
    throw error;
  }
  if (!res.ok) {
    const data = await res.json().catch(() => ({}));
    throw new Error(data.message || "Request failed");
  }
  return res.json();
}
export { API };
