"use client";

import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { ArrowBigUp, ArrowLeft, Film, Lock, Send, Trash2 } from "lucide-react";
import { apiFetch } from "@/lib/api";
import { useAuth } from "@/components/AuthProvider";
import type { ForumPostDetail } from "@/lib/types";
import { VerificationBadgeRow } from "@/components/Badges";

export default function ForumPostDetailPage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const { user } = useAuth();
  const postId = params.id;

  const [post, setPost] = useState<ForumPostDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [replyBody, setReplyBody] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const loadPost = useCallback(async () => {
    setLoading(true);
    try {
      const data = await apiFetch<ForumPostDetail>(`/api/forum/posts/${postId}`);
      setPost(data);
    } catch {
      setPost(null);
    } finally {
      setLoading(false);
    }
  }, [postId]);

  useEffect(() => {
    loadPost();
  }, [loadPost]);

  const handleUpvote = async () => {
    if (!user) {
      router.push("/login");
      return;
    }
    if (!post) return;
    const res = await apiFetch<{
      upvotes_count: number;
      viewer_has_upvoted: boolean;
    }>(`/api/forum/posts/${post.id}/upvote`, { method: "POST" });
    setPost((prev) =>
      prev
        ? { ...prev, upvotes_count: res.upvotes_count, viewer_has_upvoted: res.viewer_has_upvoted }
        : prev
    );
  };

  const handleReply = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
      router.push("/login");
      return;
    }
    if (!replyBody.trim()) return;
    setSubmitting(true);
    try {
      await apiFetch(`/api/forum/posts/${postId}/replies`, {
        method: "POST",
        body: JSON.stringify({ body: replyBody }),
      });
      setReplyBody("");
      await loadPost();
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async () => {
    if (!post) return;
    await apiFetch(`/api/forum/posts/${post.id}`, { method: "DELETE" });
    router.push("/forum");
  };

  if (loading) {
    return <div className="card-panel h-64 animate-pulse p-8" />;
  }

  if (!post) {
    return (
      <div className="card-panel p-8 text-center">
        <p className="text-sm text-terracotta">Discussion thread not found.</p>
        <Link href="/forum" className="btn-secondary mt-4">
          Back to Movie Forum
        </Link>
      </div>
    );
  }

  const canDelete = Boolean(user && (user.user_id === post.author.user_id || user.is_admin));

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <Link href="/forum" className="inline-flex items-center gap-1.5 text-xs text-muted hover:text-ink">
        <ArrowLeft className="h-3.5 w-3.5" />
        Back to Movie Forum
      </Link>

      <div className="card-panel space-y-4 p-6 sm:p-8">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2">
            {post.visibility === "private" && (
              <span className="inline-flex items-center gap-1 rounded-full border border-terracotta/40 bg-terracotta/15 px-2.5 py-0.5 text-xs font-semibold text-terracotta">
                <Lock className="h-3 w-3" /> Private Note
              </span>
            )}
            <span className="text-xs font-semibold uppercase tracking-wider text-amberfilm">
              {post.category}
            </span>
            {post.movie_title && (
              <span className="inline-flex items-center gap-1 rounded-full border border-white/15 bg-canvas px-2.5 py-0.5 text-xs text-ink">
                <Film className="h-3 w-3 text-amberfilm" />
                {post.movie_title}
              </span>
            )}
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleUpvote}
              className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold transition ${
                post.viewer_has_upvoted
                  ? "border-amberfilm bg-amberfilm/15 text-amberfilm"
                  : "border-white/10 bg-canvas text-muted hover:text-ink"
              }`}
            >
              <ArrowBigUp className="h-4 w-4" />
              {post.upvotes_count}
            </button>
            {canDelete && (
              <button
                type="button"
                onClick={handleDelete}
                className="rounded-lg border border-terracotta/30 p-2 text-terracotta hover:bg-terracotta/10"
                title="Delete discussion"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            )}
          </div>
        </div>

        <h1 className="font-serif text-3xl text-ink">{post.title}</h1>
        <p className="whitespace-pre-line text-sm leading-relaxed text-ink/90">{post.body}</p>

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-white/10 pt-4">
          <Link href={`/people/${post.author.user_id}`} className="space-y-1">
            <p className="text-xs font-semibold text-ink hover:text-amberfilm">
              {post.author.display_name} · {post.author.location}
            </p>
            <VerificationBadgeRow badges={post.author.badges} />
          </Link>
          <span className="text-xs text-muted">{new Date(post.created_at).toLocaleString()}</span>
        </div>
      </div>

      {/* Replies */}
      <div className="card-panel space-y-4 p-6">
        <h2 className="font-serif text-xl text-ink">Replies ({post.replies.length})</h2>
        {post.replies.length === 0 ? (
          <p className="text-xs text-muted">No replies yet. Add your perspective below.</p>
        ) : (
          <div className="space-y-3">
            {post.replies.map((r) => (
              <div key={r.id} className="rounded-xl border border-white/10 bg-canvas p-4 space-y-1.5">
                <div className="flex items-center justify-between text-xs">
                  <Link
                    href={`/people/${r.author.user_id}`}
                    className="font-semibold text-amberfilm hover:underline"
                  >
                    {r.author.display_name}
                  </Link>
                  <span className="text-[11px] text-muted">
                    {new Date(r.created_at).toLocaleString()}
                  </span>
                </div>
                <p className="whitespace-pre-line text-xs leading-relaxed text-ink/90">{r.body}</p>
              </div>
            ))}
          </div>
        )}

        <form onSubmit={handleReply} className="space-y-3 border-t border-white/10 pt-4">
          {user ? (
            <>
              <textarea
                required
                minLength={2}
                rows={3}
                value={replyBody}
                onChange={(e) => setReplyBody(e.target.value)}
                className="input-field"
                placeholder="Write a thoughtful reply..."
              />
              <button type="submit" disabled={submitting} className="btn-primary text-xs">
                <Send className="h-3.5 w-3.5" />
                {submitting ? "Posting..." : "Post Reply"}
              </button>
            </>
          ) : (
            <div className="flex items-center justify-between text-xs text-muted">
              <span>Sign in to reply or upvote discussions.</span>
              <Link href="/login" className="btn-primary py-1.5 text-xs">
                Sign in
              </Link>
            </div>
          )}
        </form>
      </div>
    </div>
  );
}
