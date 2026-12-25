"use client";

import Link from "next/link";
import { Suspense, useCallback, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { Send } from "lucide-react";
import { API_BASE, apiFetch, getToken } from "@/lib/api";
import { useAuth } from "@/components/AuthProvider";
import type { Conversation, Message } from "@/lib/types";

function MessagesInner() {
  const { user } = useAuth();
  const searchParams = useSearchParams();
  const initialConv = Number(searchParams.get("conversation") || 0);

  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [activeId, setActiveId] = useState<number>(initialConv);
  const [messages, setMessages] = useState<Message[]>([]);
  const [text, setText] = useState("");
  const [mediaUrl, setMediaUrl] = useState("");
  const [sending, setSending] = useState(false);

  const loadConversations = useCallback(async () => {
    if (!user) return;
    const data = await apiFetch<Conversation[]>("/api/conversations");
    setConversations(data);
    setActiveId((curr) => (curr || (data[0]?.id ?? 0)));
  }, [user]);

  const loadMessages = useCallback(async (convId: number) => {
    if (!convId || !user) return;
    const msgs = await apiFetch<Message[]>(`/api/conversations/${convId}/messages`);
    setMessages(msgs);
  }, [user]);

  useEffect(() => {
    loadConversations();
  }, [loadConversations]);

  useEffect(() => {
    if (!activeId || !user) return;
    loadMessages(activeId);

    const token = getToken();
    if (!token) return;
    const wsBase = API_BASE.replace(/^http/, "ws");
    const ws = new WebSocket(`${wsBase}/api/ws/conversations/${activeId}?token=${token}`);
    ws.onmessage = (event) => {
      try {
        const incoming = JSON.parse(event.data) as Message;
        setMessages((prev) =>
          prev.some((m) => m.id === incoming.id) ? prev : [...prev, incoming]
        );
      } catch {
        // ignore malformed frame
      }
    };
    return () => ws.close();
  }, [activeId, user, loadMessages]);

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeId || (!text.trim() && !mediaUrl.trim())) return;
    setSending(true);
    try {
      const created = await apiFetch<Message>(`/api/conversations/${activeId}/messages`, {
        method: "POST",
        body: JSON.stringify({ content: text, media_url: mediaUrl }),
      });
      setMessages((prev) => (prev.some((m) => m.id === created.id) ? prev : [...prev, created]));
      setText("");
      setMediaUrl("");
    } finally {
      setSending(false);
    }
  };

  if (!user) {
    return (
      <div className="card-panel mx-auto max-w-lg p-8 text-center">
        <h1 className="font-serif text-2xl text-ink">Sign in to view messages</h1>
        <Link href="/login" className="btn-primary mt-4">
          Sign in
        </Link>
      </div>
    );
  }

  const activeConv = conversations.find((c) => c.id === activeId);

  return (
    <div className="space-y-4">
      <div>
        <h1 className="font-serif text-3xl text-ink">Messages</h1>
        <p className="text-sm text-muted">
          1-on-1 conversations and project crew rooms kept safely inside the platform.
        </p>
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        {/* Conversation List */}
        <div className="card-panel divide-y divide-white/10 overflow-hidden">
          {conversations.length === 0 ? (
            <div className="p-6 text-center text-xs text-muted">
              No conversations yet. Message any creator from their profile or start a Project Crew
              Chat.
            </div>
          ) : (
            conversations.map((conv) => (
              <button
                key={conv.id}
                type="button"
                onClick={() => setActiveId(conv.id)}
                className={`w-full p-4 text-left transition ${
                  conv.id === activeId ? "bg-amberfilm/15" : "hover:bg-white/5"
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <p className="truncate text-sm font-semibold text-ink">{conv.title}</p>
                  {conv.is_group && (
                    <span className="rounded bg-white/10 px-1.5 py-0.5 text-[10px] text-amberfilm">
                      Crew
                    </span>
                  )}
                </div>
                <p className="mt-1 truncate text-xs text-muted">
                  {conv.last_message ? conv.last_message.content : "No messages yet"}
                </p>
              </button>
            ))
          )}
        </div>

        {/* Thread */}
        <div className="card-panel flex h-[540px] flex-col lg:col-span-2">
          {activeConv ? (
            <>
              <div className="border-b border-white/10 px-5 py-3.5">
                <h2 className="text-sm font-semibold text-ink">{activeConv.title}</h2>
                <p className="text-[11px] text-muted">
                  {activeConv.participants.map((p) => p.display_name).join(", ")}
                </p>
              </div>
              <div className="flex-1 space-y-3 overflow-y-auto p-5">
                {messages.map((m) => {
                  const mine = m.sender_id === user.user_id;
                  return (
                    <div
                      key={m.id}
                      className={`flex flex-col ${mine ? "items-end" : "items-start"}`}
                    >
                      <span className="mb-1 text-[10px] text-muted">{m.sender_name}</span>
                      <div
                        className={`max-w-[78%] rounded-xl px-3.5 py-2.5 text-xs ${
                          mine
                            ? "bg-amberfilm text-canvas"
                            : "border border-white/10 bg-canvas text-ink"
                        }`}
                      >
                        {m.content && <p>{m.content}</p>}
                        {m.media_url && (
                          <a
                            href={m.media_url}
                            target="_blank"
                            rel="noreferrer"
                            className="mt-1 block underline"
                          >
                            Shared reference link
                          </a>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
              <form onSubmit={handleSend} className="border-t border-white/10 p-3 space-y-2">
                <div className="flex gap-2">
                  <input
                    value={text}
                    onChange={(e) => setText(e.target.value)}
                    placeholder="Write a message..."
                    className="input-field flex-1"
                  />
                  <button type="submit" disabled={sending} className="btn-primary shrink-0">
                    <Send className="h-4 w-4" />
                  </button>
                </div>
                <input
                  value={mediaUrl}
                  onChange={(e) => setMediaUrl(e.target.value)}
                  placeholder="Optional reference link (script PDF, lookbook, audio URL)"
                  className="input-field py-1.5 text-xs"
                />
              </form>
            </>
          ) : (
            <div className="flex flex-1 items-center justify-center text-xs text-muted">
              Select a conversation to start messaging.
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default function MessagesPage() {
  return (
    <Suspense fallback={<div className="card-panel h-72 animate-pulse p-8" />}>
      <MessagesInner />
    </Suspense>
  );
}
