"use client";
import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { api, API, getToken } from "@/lib/api";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";

type Chat = { _id: string; title: string };
type Source = {
  citation: number;
  documentId: string;
  fileName: string;
  chunkIndex: number;
  pageNumber?: number;
  excerpt: string;
};
type KnowledgeDocument = {
  _id: string;
  originalName: string;
  chunkCount: number;
};
type Msg = {
  _id?: string;
  role: string;
  content: string;
  sources?: Source[];
};

export default function ChatPage() {
  const router = useRouter();
  const [chats, setChats] = useState<Chat[]>([]);
  const [active, setActive] = useState("");
  const [loadingChats, setLoadingChats] = useState(true);
  const [messages, setMessages] = useState<Msg[]>([]);
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [user, setUser] = useState<any>(null);
  const [chatSearch, setChatSearch] = useState("");
  const [pendingDelete, setPendingDelete] = useState<Chat | null>(null);
  const [deleteError, setDeleteError] = useState("");
  const [deleting, setDeleting] = useState(false);
  const [documents, setDocuments] = useState<KnowledgeDocument[]>([]);
  const [uploadingDocument, setUploadingDocument] = useState(false);
  const [documentError, setDocumentError] = useState("");
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const messageInputRef = useRef<HTMLTextAreaElement>(null);
  const cancelDeleteRef = useRef<HTMLButtonElement>(null);
  const documentInputRef = useRef<HTMLInputElement>(null);
  const activeConversationRef = useRef("");

  useEffect(() => {
    const t = getToken();
    if (!t) {
      router.replace("/");
      return;
    }
    try {
      setUser(JSON.parse(localStorage.getItem("chatbot_user") || "{}"));
    } catch {
      setUser({});
    }
    loadChats();
  }, []);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({
      behavior: busy ? "auto" : "smooth",
      block: "end",
    });
  }, [messages, busy]);

  useEffect(() => {
    if (!pendingDelete) return;
    cancelDeleteRef.current?.focus();
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape" && !deleting) setPendingDelete(null);
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [pendingDelete, deleting]);

  const filteredChats = chats.filter((chat) =>
    chat.title.toLowerCase().includes(chatSearch.trim().toLowerCase()),
  );

  async function loadChats() {
    try {
      const rows = await api("/chat/conversations");
      setChats(rows);
      if (rows.length && !activeConversationRef.current) {
        await openChat(rows[0]._id);
      }
    } catch (e: any) {
      setError(e.message);
    } finally {
      setLoadingChats(false);
    }
  }
  function selectConversation(id: string) {
    activeConversationRef.current = id;
    setActive(id);
  }
  async function loadDocuments(conversationId: string) {
    try {
      const rows = await api(
        `/chat/conversations/${conversationId}/documents`,
      );
      if (activeConversationRef.current === conversationId) {
        setDocuments(rows);
      }
    } catch (e) {
      if (activeConversationRef.current === conversationId) {
        setDocumentError(
          e instanceof Error ? e.message : "Unable to load chat documents.",
        );
      }
    }
  }
  async function uploadDocument(event: React.ChangeEvent<HTMLInputElement>) {
    const input = event.currentTarget;
    const file = input.files?.[0];
    if (!file) return;

    let conversationId = activeConversationRef.current;
    setUploadingDocument(true);
    setDocumentError("");
    try {
      if (!conversationId) {
        const chat = await api("/chat/conversations", { method: "POST" });
        conversationId = chat._id;
        setChats((current) => [chat, ...current]);
        selectConversation(conversationId);
        setMessages([]);
        setDocuments([]);
      }
      const body = new FormData();
      body.append("file", file);
      const response = await fetch(
        `${API}/chat/conversations/${conversationId}/documents`,
        {
          method: "POST",
          headers: { Authorization: `Bearer ${getToken()}` },
          body,
        },
      );
      const result = await response.json().catch(() => ({}));
      if (!response.ok) {
        const message = Array.isArray(result.message)
          ? result.message.join(", ")
          : result.message;
        throw new Error(message || "Unable to upload this document.");
      }
      await loadDocuments(conversationId);
    } catch (e) {
      if (
        !conversationId ||
        activeConversationRef.current === conversationId
      ) {
        setDocumentError(
          e instanceof Error ? e.message : "Unable to upload this document.",
        );
      }
    } finally {
      input.value = "";
      setUploadingDocument(false);
    }
  }
  async function removeDocument(document: KnowledgeDocument) {
    if (
      !window.confirm(`Remove "${document.originalName}" from your documents?`)
    )
      return;
    const conversationId = activeConversationRef.current;
    if (!conversationId) return;
    setDocumentError("");
    try {
      await api(
        `/chat/conversations/${conversationId}/documents/${document._id}`,
        { method: "DELETE" },
      );
      if (activeConversationRef.current === conversationId) {
        setDocuments((current) =>
          current.filter((item) => item._id !== document._id),
        );
      }
    } catch (e) {
      if (activeConversationRef.current === conversationId) {
        setDocumentError(
          e instanceof Error ? e.message : "Unable to remove this document.",
        );
      }
    }
  }
  async function openChat(id: string) {
    selectConversation(id);
    setDocuments([]);
    setDocumentError("");
    try {
      const d = await api(`/chat/conversations/${id}`);
      if (activeConversationRef.current !== id) return;
      setMessages(d.messages);
      await loadDocuments(id);
    } catch (e: any) {
      if (activeConversationRef.current === id) setError(e.message);
    }
  }
  async function newChat() {
    try {
      const c = await api("/chat/conversations", { method: "POST" });
      setChats((v) => [c, ...v]);
      selectConversation(c._id);
      setMessages([]);
      setDocuments([]);
      setDocumentError("");
    } catch (e: any) {
      setError(e.message);
    }
  }
  async function send(e: React.FormEvent) {
    e.preventDefault();
    const content = text.trim();
    if (!content || busy) return;
    setText("");
    setBusy(true);
    setError("");
    let id = active;
    let optimisticMessageAdded = false;
    try {
      if (!id) {
        const c = await api("/chat/conversations", { method: "POST" });
        id = c._id;
        selectConversation(id);
        setChats((v) => [c, ...v]);
        setDocuments([]);
        setDocumentError("");
      }
      setMessages((v) => [
        ...v,
        { role: "user", content },
        { role: "assistant", content: "" },
      ]);
      optimisticMessageAdded = true;
      const response = await fetch(`${API}/chat/conversations/${id}/messages`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${getToken()}`,
        },
        body: JSON.stringify({ message: content }),
      });
      if (!response.ok || !response.body)
        throw new Error("Unable to start response");
      const reader = response.body.getReader(),
        decoder = new TextDecoder();
      let buffer = "",
        answer = "";
      while (true) {
        const { value, done } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });
        const events = buffer.split("\n\n");
        buffer = events.pop() || "";
        for (const ev of events) {
          const line = ev.split("\n").find((x) => x.startsWith("data:"));
          if (!line) continue;
          const raw = line.slice(5).trim();
          if (raw === "[DONE]") continue;
          let item: { message?: string; text?: string; sources?: Source[] };
          try {
            item = JSON.parse(raw);
          } catch {
            continue;
          }
          if (ev.split("\n").some((x) => x.trim() === "event: error"))
            throw new Error(item.message || "Chat failed");
          if (Array.isArray(item.sources)) {
            setMessages((v) => {
              const copy = [...v];
              copy[copy.length - 1] = {
                ...copy[copy.length - 1],
                sources: item.sources,
              };
              return copy;
            });
          }
          answer += item.text || "";
          if (item.text) {
            setMessages((v) => {
              const copy = [...v];
              copy[copy.length - 1] = {
                ...copy[copy.length - 1],
                role: "assistant",
                content: answer,
              };
              return copy;
            });
          }
        }
      }
      await loadChats();
    } catch (err: any) {
      setError(err instanceof Error ? err.message : "Unable to send message.");
      if (optimisticMessageAdded) setMessages((v) => v.slice(0, -1));
      else setText(content);
    } finally {
      setBusy(false);
    }
  }

  async function remove(id: string) {
    setDeleting(true);
    setDeleteError("");
    try {
      await api(`/chat/conversations/${id}`, { method: "DELETE" });
      const next = chats.filter((c) => c._id !== id);
      setChats(next);
      setPendingDelete(null);
      if (active === id) {
        setMessages([]);
        if (next[0]) {
          await openChat(next[0]._id);
        } else {
          selectConversation("");
          setDocuments([]);
          setDocumentError("");
        }
      }
    } catch (err) {
      setDeleteError(
        err instanceof Error
          ? err.message
          : "Unable to delete this conversation.",
      );
    } finally {
      setDeleting(false);
    }
  }

  function choosePrompt(prompt: string) {
    setText(prompt);
    messageInputRef.current?.focus();
  }

  function logout() {
    localStorage.removeItem("chatbot_token");
    localStorage.removeItem("chatbot_user");
    router.push("/");
  }
  return (
    <div className="flex h-[100dvh] flex-col overflow-hidden bg-gradient-to-br from-slate-50 via-white to-indigo-50/60 lg:flex-row">
      <aside className="flex w-full flex-none flex-row flex-wrap items-center gap-2 border-b border-white/10 bg-slate-950 p-2.5 text-white shadow-xl shadow-slate-950/10 sm:p-3 lg:h-screen lg:w-72 lg:flex-col lg:flex-nowrap lg:items-stretch lg:gap-3 lg:overflow-hidden lg:p-5">
        <div className="flex min-w-0 flex-1 items-center justify-between lg:w-full lg:flex-none lg:px-1">
          <div className="flex items-center gap-2.5 text-lg font-bold tracking-tight">
            <span className="grid h-9 w-9 place-items-center rounded-xl bg-gradient-to-br from-indigo-400 to-violet-500 text-xl shadow-lg shadow-indigo-500/25">
              ✦
            </span>
            AstraChat
          </div>
          <span className="hidden items-center gap-1.5 rounded-full bg-emerald-400/10 px-2.5 py-1 text-[11px] font-medium text-emerald-300 lg:flex">
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
            Online
          </span>
        </div>

        <button
          className="flex flex-none items-center justify-center gap-2 rounded-xl border border-indigo-400/30 bg-gradient-to-r from-indigo-500 to-violet-500 px-3 py-2.5 text-sm font-semibold text-white shadow-lg shadow-indigo-950/30 transition duration-200 hover:-translate-y-0.5 hover:from-indigo-400 hover:to-violet-400 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-indigo-400/30 lg:justify-start lg:px-4"
          onClick={newChat}
          type="button"
        >
          <span aria-hidden="true" className="text-lg leading-none">
            ＋
          </span>
          New chat
        </button>

        <div className="hidden px-2 pt-3 text-[10px] font-semibold tracking-[0.18em] text-slate-500 lg:block">
          RECENT CONVERSATIONS
        </div>
        {chats.length > 3 && (
          <label className="relative order-4 w-full lg:order-none">
            <span className="sr-only">Search conversations</span>
            <span
              aria-hidden="true"
              className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-sm text-slate-500"
            >
              ⌕
            </span>
            <input
              className="w-full rounded-xl border border-white/10 bg-white/5 py-2 pl-9 pr-3 text-xs text-white outline-none transition placeholder:text-slate-500 focus:border-indigo-400/60 focus:bg-white/10 focus:ring-4 focus:ring-indigo-400/10"
              onChange={(event) => setChatSearch(event.target.value)}
              placeholder="Search conversations"
              type="search"
              value={chatSearch}
            />
          </label>
        )}
        <div className="order-5 flex max-h-11 w-full min-w-0 flex-row gap-1 overflow-x-auto overscroll-x-contain lg:order-none lg:max-h-none lg:flex-1 lg:flex-col lg:overflow-x-hidden lg:overflow-y-auto">
          {chats.length === 0 ? (
            <p className="hidden px-2 py-3 text-xs leading-5 text-slate-500 lg:block">
              Your conversations will show up here.
            </p>
          ) : filteredChats.length === 0 ? (
            <p className="px-2 py-3 text-xs leading-5 text-slate-500">
              No conversations match that search.
            </p>
          ) : (
            filteredChats.map((c) => (
              <div
                className="group relative flex min-w-[145px] items-center lg:min-w-0"
                key={c._id}
              >
                <button
                  aria-current={active === c._id ? "page" : undefined}
                  className={`min-w-0 flex-1 truncate rounded-xl border px-3 py-2.5 pr-9 text-left text-xs transition duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-400 ${
                    active === c._id
                      ? "border-white/10 bg-white/10 text-white shadow-inner shadow-white/5"
                      : "border-transparent text-slate-400 hover:border-white/5 hover:bg-white/5 hover:text-slate-100"
                  }`}
                  onClick={() => openChat(c._id)}
                  title={c.title}
                  type="button"
                >
                  {c.title}
                </button>
                <button
                  aria-label={`Delete conversation: ${c.title}`}
                  className="absolute right-1 grid h-7 w-7 place-items-center rounded-lg text-slate-500 opacity-100 transition hover:bg-rose-500/15 hover:text-rose-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-400 lg:opacity-0 lg:group-hover:opacity-100 lg:group-focus-within:opacity-100"
                  onClick={() => {
                    setDeleteError("");
                    setPendingDelete(c);
                  }}
                  type="button"
                >
                  ×
                </button>
              </div>
            ))
          )}
        </div>

        <div className="flex w-full gap-2 border-t border-white/10 pt-2 lg:flex-col">
          <button
            className="flex flex-1 items-center gap-2 rounded-xl px-3 py-2.5 text-left text-xs font-medium text-slate-300 transition hover:bg-white/10 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-400"
            onClick={() => router.push("/admin")}
            type="button"
          >
            <span aria-hidden="true">▦</span>
            Admin dashboard
          </button>
          <button
            className="flex flex-1 items-center gap-2 rounded-xl px-3 py-2.5 text-left text-xs font-medium text-slate-300 transition hover:bg-white/10 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-400"
            onClick={logout}
            type="button"
          >
            <span aria-hidden="true">↗</span>
            Sign out
          </button>
        </div>
      </aside>

      <main className="flex min-h-0 min-w-0 flex-1 flex-col lg:h-screen">
        <header className="z-10 flex h-14 flex-none items-center justify-between border-b border-slate-200/70 bg-white/90 px-3 backdrop-blur-xl sm:h-16 sm:px-7">
          <div>
            <p className="text-sm font-semibold text-slate-800">AI Assistant</p>
            <p className="mt-0.5 text-[11px] text-slate-400">
              A space to think, create, and explore
            </p>
          </div>
          {user?.email && (
            <span className="max-w-[45%] truncate rounded-full border border-slate-200 bg-white px-3 py-1.5 text-xs text-slate-500 shadow-sm">
              {user.email}
            </span>
          )}
        </header>

        <section className="mx-auto flex min-h-0 w-full max-w-4xl flex-1 flex-col px-3 py-2 sm:px-6 sm:py-4 lg:py-7">
          <div className="chat-scrollbar flex min-h-0 flex-1 flex-col gap-3 overflow-y-auto overscroll-contain pb-3 pl-1 pr-1 sm:pr-2 lg:pr-4">
            {messages.length === 0 ? (
              <div className="my-auto flex w-full flex-col items-center py-10 text-center motion-safe:animate-fade-up">
                <div className="mb-6 grid h-16 w-16 place-items-center rounded-[1.4rem] bg-gradient-to-br from-indigo-500 to-violet-600 text-3xl text-white shadow-xl shadow-indigo-500/25">
                  ✦
                </div>
                <p className="mb-3 text-xs font-semibold uppercase tracking-[0.2em] text-indigo-600">
                  Your thinking partner
                </p>
                <h1 className="text-3xl font-semibold tracking-tight text-slate-900 sm:text-4xl">
                  What can I help with?
                </h1>
                <p className="mt-3 max-w-md text-sm leading-6 text-slate-500 sm:text-base">
                  Ask a question, explore an idea, or get help with your work.
                  There&apos;s no wrong place to start.
                </p>
                <div className="mt-8 grid w-full max-w-xl gap-2 sm:grid-cols-3">
                  {[
                    "Help me brainstorm an idea",
                    "Explain something simply",
                    "Help me write a plan",
                  ].map((prompt) => (
                    <button
                      className="rounded-2xl border border-slate-200/80 bg-white/80 px-4 py-3 text-left text-xs font-medium leading-5 text-slate-600 shadow-sm transition duration-200 hover:-translate-y-0.5 hover:border-indigo-200 hover:bg-white hover:text-indigo-700 hover:shadow-md focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-indigo-500/15"
                      key={prompt}
                      onClick={() => choosePrompt(prompt)}
                      type="button"
                    >
                      <span className="mb-1 block text-base text-indigo-500">
                        ↗
                      </span>
                      {prompt}
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              messages.map((m, i) => (
                <div
                  key={m._id || i}
                  className={`max-w-[96%] whitespace-pre-wrap break-words rounded-2xl px-3.5 py-2.5 text-sm leading-6 shadow-sm motion-safe:animate-message-in sm:max-w-[82%] sm:px-5 ${
                    m.role === "user"
                      ? "ml-auto rounded-br-md bg-gradient-to-br from-indigo-600 to-violet-600 text-white shadow-indigo-500/15"
                      : "mr-auto rounded-bl-md border border-slate-200/80 bg-white text-slate-700 shadow-slate-900/5"
                  }`}
                >
                  <p
                    className={`text-md font-semibold tracking-wide ${
                      m.role === "user" ? "text-indigo-100" : "text-indigo-600"
                    }`}
                  >
                    {m.role === "user" ? "You" : "AstraChat"}
                  </p>
                  <div className="min-w-0">
                    {m.content ? (
                      m.role === "assistant" ? (
                        <div className="markdown-content">
                          <ReactMarkdown remarkPlugins={[remarkGfm]}>
                            {m.content}
                          </ReactMarkdown>
                        </div>
                      ) : (
                        <p className="whitespace-pre-wrap">{m.content}</p>
                      )
                    ) : (
                      busy &&
                      m.role === "assistant" && (
                        <span className="inline-flex items-center gap-2 text-slate-400">
                          <span className="flex gap-1">
                            <span className="h-1.5 w-1.5 rounded-full bg-indigo-400 motion-safe:animate-bounce [animation-delay:-.3s]" />
                            <span className="h-1.5 w-1.5 rounded-full bg-indigo-400 motion-safe:animate-bounce [animation-delay:-.15s]" />
                            <span className="h-1.5 w-1.5 rounded-full bg-indigo-400 motion-safe:animate-bounce" />
                          </span>
                          Thinking...
                        </span>
                      )
                    )}
                  </div>
                  {m.sources?.length ? (
                    <div className="mt-3 border-t border-slate-100 pt-2">
                      <p className="mb-1 text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                        Sources
                      </p>
                      {m.sources.map((source) => (
                        <details
                          className="rounded-lg px-2 py-1 text-xs text-indigo-700 hover:bg-indigo-50"
                          key={`${source.documentId}-${source.chunkIndex}-${source.citation}`}
                        >
                          <summary className="cursor-pointer">
                            [{source.citation}] {source.fileName}
                            {source.pageNumber
                              ? ` · page ${source.pageNumber}`
                              : ` · passage ${source.chunkIndex + 1}`}
                          </summary>
                          <p className="mt-1 whitespace-pre-wrap text-slate-600">
                            {source.excerpt}
                          </p>
                        </details>
                      ))}
                    </div>
                  ) : null}
                </div>
              ))
            )}
            <div aria-hidden="true" ref={messagesEndRef} />
          </div>
          {error && (
            <p
              className="mb-3 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700"
              role="alert"
            >
              {error}
            </p>
          )}
          <section
            aria-label="Knowledge documents"
            className="mb-2 min-w-0 shrink-0 rounded-2xl border border-indigo-100 bg-white/80 p-2.5 shadow-sm sm:mb-3 sm:p-3"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <p className="text-xs font-semibold text-slate-700">
                  Ask about your documents
                </p>
                <p className="mt-0.5 text-[11px] text-slate-500">
                  This chat: {documents.length}/10 documents · PDF, TXT, or
                  Markdown · up to 5 MB each
                </p>
                <p className="mt-0.5 text-[11px] text-slate-400">
                  Text is sent to Gemini for embeddings and relevant answer
                  context.
                </p>
              </div>
              <button
                className="rounded-lg border border-indigo-200 px-3 py-1.5 text-xs font-semibold text-indigo-700 transition hover:bg-indigo-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-400 disabled:cursor-not-allowed disabled:opacity-50"
                disabled={
                  loadingChats || uploadingDocument || documents.length >= 10
                }
                onClick={() => documentInputRef.current?.click()}
                type="button"
              >
                {uploadingDocument ? "Indexing…" : "Add document"}
              </button>
              <input
                accept=".pdf,.txt,.md,.markdown,application/pdf,text/plain,text/markdown"
                className="sr-only"
                onChange={uploadDocument}
                ref={documentInputRef}
                type="file"
              />
            </div>
            {documents.length > 0 && (
              <ul className="mt-2 flex max-w-full flex-nowrap gap-2 overflow-x-auto overscroll-x-contain pb-1 sm:flex-wrap sm:overflow-visible">
                {documents.map((document) => (
                  <li
                    className="flex max-w-[75vw] flex-none items-center gap-2 rounded-lg bg-slate-100 px-2.5 py-1.5 text-xs text-slate-700 sm:max-w-full"
                    key={document._id}
                  >
                    <span
                      className="max-w-48 truncate"
                      title={document.originalName}
                    >
                      {document.originalName}
                    </span>
                    <button
                      aria-label={`Remove ${document.originalName}`}
                      className="font-semibold text-slate-400 hover:text-rose-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-400"
                      onClick={() => removeDocument(document)}
                      type="button"
                    >
                      ×
                    </button>
                  </li>
                ))}
              </ul>
            )}
            {documentError && (
              <p className="mt-2 text-xs text-rose-700" role="alert">
                {documentError}
              </p>
            )}
          </section>
          <form
            className="flex flex-none items-end gap-2 rounded-2xl border border-slate-200 bg-white p-2 shadow-[0_12px_36px_-18px_rgba(30,41,59,0.28)] transition focus-within:border-indigo-300 focus-within:ring-4 focus-within:ring-indigo-500/10 sm:gap-3 sm:p-3"
            onSubmit={send}
          >
            <textarea
              aria-label="Message AstraChat"
              ref={messageInputRef}
              value={text}
              onChange={(e) => setText(e.target.value)}
              className="max-h-32 min-h-11 min-w-0 flex-1 resize-none bg-transparent px-2 py-2 text-sm leading-6 text-slate-800 outline-none placeholder:text-slate-400 sm:max-h-40 sm:resize-y"
              placeholder="Message AstraChat..."
              onKeyDown={(e) => {
                if (e.key === "Enter" && !e.shiftKey) {
                  e.preventDefault();
                  (e.currentTarget.form as HTMLFormElement)?.requestSubmit();
                }
              }}
            />
            <button
              aria-label={busy ? "Sending message" : "Send message"}
              className="flex h-11 shrink-0 items-center gap-2 rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 px-3 text-sm font-semibold text-white shadow-md shadow-indigo-600/20 transition duration-200 hover:-translate-y-0.5 hover:shadow-lg hover:shadow-indigo-600/25 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-indigo-500/25 disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:translate-y-0 sm:px-5"
              disabled={busy || !text.trim()}
              type="submit"
            >
              {busy ? "Sending" : "Send"}
              {!busy && <span aria-hidden="true">↑</span>}
            </button>
          </form>
          <p className="mt-3 text-center text-[11px] leading-5 text-slate-400">
            AI can make mistakes. Verify important information.
          </p>
        </section>
      </main>
      {pendingDelete && (
        <div
          className="fixed inset-0 z-50 grid place-items-center bg-slate-950/50 p-4 backdrop-blur-sm motion-safe:animate-fade-up"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget && !deleting) {
              setPendingDelete(null);
            }
          }}
        >
          <section
            aria-labelledby="delete-dialog-title"
            aria-modal="true"
            className="w-full max-w-md rounded-3xl border border-white/70 bg-white p-6 shadow-2xl shadow-slate-950/30 sm:p-7"
            role="alertdialog"
          >
            <div className="mb-5 grid h-12 w-12 place-items-center rounded-2xl bg-rose-50 text-xl text-rose-600">
              !
            </div>
            <h2
              className="text-lg font-semibold tracking-tight text-slate-900"
              id="delete-dialog-title"
            >
              Delete this conversation?
            </h2>
            <p className="mt-2 break-words text-sm leading-6 text-slate-500">
              <span className="font-medium text-slate-700">
                “{pendingDelete.title}”
              </span>{" "}
              and its uploaded documents will be permanently removed. This
              can&apos;t be undone.
            </p>
            {deleteError && (
              <p
                className="mt-4 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2.5 text-sm text-rose-700"
                role="alert"
              >
                {deleteError}
              </p>
            )}
            <div className="mt-7 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
              <button
                className="rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-600 transition hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-slate-500/15 disabled:opacity-50"
                disabled={deleting}
                id="cancel-delete"
                onClick={() => setPendingDelete(null)}
                ref={cancelDeleteRef}
                type="button"
              >
                Keep conversation
              </button>
              <button
                className="rounded-xl bg-rose-600 px-4 py-2.5 text-sm font-semibold text-white shadow-md shadow-rose-600/20 transition hover:bg-rose-700 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-rose-500/25 disabled:cursor-wait disabled:opacity-60"
                disabled={deleting}
                onClick={() => remove(pendingDelete._id)}
                type="button"
              >
                {deleting ? "Deleting..." : "Delete conversation"}
              </button>
            </div>
          </section>
        </div>
      )}
    </div>
  );
}
