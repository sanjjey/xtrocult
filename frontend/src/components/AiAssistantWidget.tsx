"use client";

import { usePathname, useRouter } from "next/navigation";
import { useState } from "react";
import { ArrowUpRight, Bot, Send, Sparkles, X } from "lucide-react";
import { apiFetch } from "@/lib/api";
import type { AssistantAction, AssistantChatResponse } from "@/lib/types";

interface ChatTurn {
  role: "user" | "assistant";
  content: string;
  actions?: AssistantAction[];
}

const STARTER_PROMPTS = [
  "Find thriller projects in Chennai",
  "Where do I upload my audition reel?",
  "Find a cinematographer or music director",
  "Take me to the movie discussion forum",
];

export function AiAssistantWidget() {
  const pathname = usePathname();
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [turns, setTurns] = useState<ChatTurn[]>([
    {
      role: "assistant",
      content:
        "Hi! I'm Xtrocult Guide. Ask me where to find projects, talent, portfolio uploads, movie discussions, or how collaboration terms work.",
      actions: [
        { label: "Explore Projects", href: "/projects", description: "Browse open roles" },
        { label: "Movie Forum", href: "/forum", description: "Discuss cinema craft" },
        { label: "Explore Talent", href: "/people", description: "Find collaborators" },
      ],
    },
  ]);

  const sendQuery = async (text: string) => {
    const trimmed = text.trim();
    if (!trimmed || loading) return;

    const nextTurns: ChatTurn[] = [...turns, { role: "user", content: trimmed }];
    setTurns(nextTurns);
    setInput("");
    setLoading(true);

    try {
      const res = await apiFetch<AssistantChatResponse>("/api/assistant/chat", {
        method: "POST",
        body: JSON.stringify({
          message: trimmed,
          current_path: pathname,
          history: nextTurns.slice(-6).map((t) => ({ role: t.role, content: t.content })),
        }),
      });
      setTurns((prev) => [
        ...prev,
        { role: "assistant", content: res.reply, actions: res.actions },
      ]);
    } catch {
      setTurns((prev) => [
        ...prev,
        {
          role: "assistant",
          content: "Couldn't reach the guide service right now. You can jump directly using the quick links below:",
          actions: [
            { label: "Explore Projects", href: "/projects", description: "" },
            { label: "Movie Forum", href: "/forum", description: "" },
            { label: "My Profile", href: "/profile", description: "" },
          ],
        },
      ]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed bottom-5 right-5 z-50">
      {open ? (
        <div className="flex h-[500px] w-[360px] max-w-[calc(100vw-2rem)] flex-col overflow-hidden rounded-2xl border border-amberfilm/35 bg-surface shadow-2xl">
          {/* Header */}
          <div className="flex items-center justify-between border-b border-white/10 bg-[#181B22] px-4 py-3">
            <div className="flex items-center gap-2">
              <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-amberfilm/20 text-amberfilm">
                <Sparkles className="h-4 w-4" />
              </span>
              <div>
                <p className="text-xs font-bold text-ink">Xtrocult AI Guide</p>
                <p className="text-[10px] text-muted">Navigation & collaboration assistant</p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setOpen(false)}
              className="rounded-lg p-1 text-muted hover:text-ink"
              aria-label="Close AI Guide"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          {/* Messages */}
          <div className="flex-1 space-y-3 overflow-y-auto p-3.5">
            {turns.map((turn, idx) => (
              <div
                key={idx}
                className={`flex flex-col ${turn.role === "user" ? "items-end" : "items-start"}`}
              >
                <div
                  className={`max-w-[88%] whitespace-pre-line rounded-xl px-3 py-2 text-xs leading-relaxed ${
                    turn.role === "user"
                      ? "bg-amberfilm text-canvas"
                      : "border border-white/10 bg-canvas text-ink"
                  }`}
                >
                  {turn.content}
                </div>
                {turn.actions && turn.actions.length > 0 && (
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {turn.actions.map((act) => (
                      <button
                        key={`${act.href}-${act.label}`}
                        type="button"
                        onClick={() => {
                          router.push(act.href);
                          setOpen(false);
                        }}
                        className="inline-flex items-center gap-1 rounded-full border border-amberfilm/40 bg-amberfilm/10 px-2.5 py-1 text-[11px] font-medium text-amberfilm transition hover:bg-amberfilm/20"
                      >
                        {act.label}
                        <ArrowUpRight className="h-3 w-3" />
                      </button>
                    ))}
                  </div>
                )}
              </div>
            ))}
            {loading && (
              <div className="inline-flex items-center gap-1.5 rounded-xl border border-white/10 bg-canvas px-3 py-2 text-xs text-muted">
                <Bot className="h-3.5 w-3.5 animate-pulse text-amberfilm" />
                Searching Xtrocult...
              </div>
            )}
          </div>

          {/* Quick prompts */}
          <div className="flex gap-1.5 overflow-x-auto border-t border-white/10 px-3 py-2">
            {STARTER_PROMPTS.map((prompt) => (
              <button
                key={prompt}
                type="button"
                onClick={() => sendQuery(prompt)}
                className="shrink-0 rounded-full border border-white/10 bg-canvas px-2.5 py-1 text-[10px] text-muted hover:border-amberfilm/40 hover:text-ink"
              >
                {prompt}
              </button>
            ))}
          </div>

          {/* Input */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              sendQuery(input);
            }}
            className="flex gap-2 border-t border-white/10 bg-[#121419] p-2.5"
          >
            <input
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Ask how to navigate or find..."
              className="input-field py-2 text-xs"
            />
            <button
              type="submit"
              disabled={loading || !input.trim()}
              className="btn-primary shrink-0 px-3 py-2"
              aria-label="Send"
            >
              <Send className="h-3.5 w-3.5" />
            </button>
          </form>
        </div>
      ) : (
        <button
          type="button"
          onClick={() => setOpen(true)}
          className="inline-flex items-center gap-2 rounded-full border border-amberfilm/50 bg-surface px-4 py-2.5 text-xs font-semibold text-amberfilm shadow-xl transition hover:bg-amberfilm hover:text-canvas"
        >
          <Sparkles className="h-4 w-4" />
          AI Guide
        </button>
      )}
    </div>
  );
}
