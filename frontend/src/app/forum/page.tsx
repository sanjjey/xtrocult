"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { ArrowBigUp, Film, Lock, MessageCircle, Pin, Plus, Search } from "lucide-react";
import { apiFetch, buildQuery } from "@/lib/api";
import { useAuth } from "@/components/AuthProvider";
import { ClientOnly } from "@/components/ClientOnly";
import { FORUM_CATEGORIES, type ForumPost } from "@/lib/types";

export default function ForumPage() {
  const router = useRouter();
  const { user } = useAuth();
  const [posts, setPosts] = useState<ForumPost[]>([]);
  const [loading, setLoading] = useState(true);
  const [q, setQ] = useState("");
  const [category, setCategory] = useState("");
  const [scope, setScope] = useState<"public" | "private">("public");

  // New discussion modal
  const [newOpen, setNewOpen] = useState(false);
  const [title, setTitle] = useState("");
  const [movieTitle, setMovieTitle] = useState("");
  const [newCategory, setNewCategory] = useState<string>(FORUM_CATEGORIES[0]);
  const [newVisibility, setNewVisibility] = useState<"public" | "private">("public");
  const [body, setBody] = useState("");
  const [tagsText, setTagsText] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  const loadPosts = useCallback(async () => {
    setLoading(true);
    try {
      const qs = buildQuery({ q, category, scope });
      const data = await apiFetch<ForumPost[]>(`/api/forum/posts${qs}`);
      setPosts(data);
    } catch {
      setPosts([]);
    } finally {
      setLoading(false);
    }
  }, [q, category, scope]);

  useEffect(() => {
    loadPosts();
  }, [loadPosts]);

  const handleUpvote = async (postId: number) => {
    if (!user) {
      router.push("/login");
      return;
    }
    const res = await apiFetch<{
      post_id: number;
      upvotes_count: number;
      viewer_has_upvoted: boolean;
    }>(`/api/forum/posts/${postId}/upvote`, { method: "POST" });
    setPosts((prev) =>
      prev.map((p) =>
        p.id === postId
          ? { ...p, upvotes_count: res.upvotes_count, viewer_has_upvoted: res.viewer_has_upvoted }
          : p
      )
    );
  };

  const handleCreatePost = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setSubmitting(true);
    try {
      const created = await apiFetch<ForumPost>("/api/forum/posts", {
        method: "POST",
        body: JSON.stringify({
          title,
          movie_title: movieTitle,
          category: newCategory,
          visibility: newVisibility,
          body,
          tags: tagsText
            .split(",")
            .map((t) => t.trim())
            .filter(Boolean),
        }),
      });
      setNewOpen(false);
      setTitle("");
      setMovieTitle("");
      setBody("");
      setTagsText("");
      router.push(`/forum/${created.id}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to publish thread");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <h1 className="font-serif text-3xl text-ink">Movie Discussion Forum</h1>
          <p className="text-sm text-muted">
            Break down films, debate cinematography and screenwriting, and connect with Chennai
            cinephiles.
          </p>
        </div>
        <button
          type="button"
          suppressHydrationWarning
          onClick={() => {
            if (!user) {
              router.push("/login");
              return;
            }
            setNewOpen(true);
          }}
          className="btn-primary"
        >
          <Plus className="h-4 w-4" />
          Start Discussion
        </button>
      </div>

      {/* Filters */}
      <ClientOnly fallback={<div className="card-panel h-24 animate-pulse p-4" />}>
        <div className="card-panel space-y-3 p-4">
          {user && (
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setScope("public")}
                className={`rounded-lg px-3 py-1.5 text-xs font-medium ${
                  scope === "public" ? "bg-amberfilm text-canvas" : "bg-canvas text-muted"
                }`}
              >
                Community Discussions
              </button>
              <button
                type="button"
                onClick={() => setScope("private")}
                className={`inline-flex items-center gap-1 rounded-lg px-3 py-1.5 text-xs font-medium ${
                  scope === "private" ? "bg-amberfilm text-canvas" : "bg-canvas text-muted"
                }`}
              >
                <Lock className="h-3 w-3" />
                My Private Notes
              </button>
            </div>
          )}
          <div className="relative">
            <Search className="absolute left-3 top-3 h-4 w-4 text-muted" />
            <input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Search movie title, director, lighting, screenplay topic..."
              className="input-field pl-9"
            />
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => setCategory("")}
              className={`rounded-full border px-3 py-1 text-xs font-medium transition ${
                category === ""
                  ? "border-amberfilm bg-amberfilm/20 text-amberfilm"
                  : "border-white/10 bg-canvas text-muted hover:text-ink"
              }`}
            >
              All Topics
            </button>
            {FORUM_CATEGORIES.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setCategory(cat === category ? "" : cat)}
                className={`rounded-full border px-3 py-1 text-xs font-medium transition ${
                  category === cat
                    ? "border-amberfilm bg-amberfilm/20 text-amberfilm"
                    : "border-white/10 bg-canvas text-muted hover:text-ink"
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
        </div>
      </ClientOnly>

      {/* Posts Feed */}
      {loading ? (
        <div className="space-y-3">
          {[1, 2, 3].map((i) => (
            <div key={i} className="card-panel h-36 animate-pulse p-5" />
          ))}
        </div>
      ) : posts.length === 0 ? (
        <div className="card-panel p-10 text-center text-sm text-muted">
          No discussions match your filter yet. Start the first thread!
        </div>
      ) : (
        <div className="space-y-4">
          {posts.map((post) => (
            <div
              key={post.id}
              className="card-panel flex gap-4 p-5 transition hover:border-amberfilm/40"
            >
              {/* Upvote Column */}
              <button
                type="button"
                onClick={() => handleUpvote(post.id)}
                className={`flex h-fit shrink-0 flex-col items-center rounded-xl border px-3 py-2 text-xs font-semibold transition ${
                  post.viewer_has_upvoted
                    ? "border-amberfilm bg-amberfilm/15 text-amberfilm"
                    : "border-white/10 bg-canvas text-muted hover:text-ink"
                }`}
              >
                <ArrowBigUp className="h-5 w-5" />
                <span>{post.upvotes_count}</span>
              </button>

              {/* Post Body */}
              <div className="min-w-0 flex-1 space-y-2">
                <div className="flex flex-wrap items-center gap-2">
                  {post.visibility === "private" && (
                    <span className="inline-flex items-center gap-1 rounded-full border border-terracotta/40 bg-terracotta/15 px-2 py-0.5 text-[10px] font-semibold text-terracotta">
                      <Lock className="h-3 w-3" /> Private Note
                    </span>
                  )}
                  {post.is_pinned && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-amberfilm/15 px-2 py-0.5 text-[10px] font-semibold text-amberfilm">
                      <Pin className="h-3 w-3" /> Pinned
                    </span>
                  )}
                  <span className="text-[11px] font-semibold uppercase tracking-wider text-amberfilm">
                    {post.category}
                  </span>
                  {post.movie_title && (
                    <span className="inline-flex items-center gap-1 rounded-full border border-white/15 bg-canvas px-2.5 py-0.5 text-[11px] text-ink">
                      <Film className="h-3 w-3 text-amberfilm" />
                      {post.movie_title}
                    </span>
                  )}
                </div>

                <Link
                  href={`/forum/${post.id}`}
                  className="block text-lg font-semibold text-ink hover:text-amberfilm"
                >
                  {post.title}
                </Link>
                <p className="line-clamp-2 text-xs leading-relaxed text-muted">{post.body}</p>

                <div className="flex flex-wrap items-center justify-between gap-2 pt-1 text-[11px] text-muted">
                  <div className="flex flex-wrap items-center gap-2">
                    <Link href={`/people/${post.author.user_id}`} className="text-ink hover:underline">
                      {post.author.display_name}
                    </Link>
                    <span>·</span>
                    <span>{new Date(post.created_at).toLocaleDateString()}</span>
                    {post.tags.map((tag) => (
                      <span
                        key={tag}
                        className="rounded border border-white/10 bg-canvas px-1.5 py-0.5 text-[10px]"
                      >
                        #{tag}
                      </span>
                    ))}
                  </div>
                  <Link
                    href={`/forum/${post.id}`}
                    className="inline-flex items-center gap-1 font-medium text-amberfilm hover:underline"
                  >
                    <MessageCircle className="h-3.5 w-3.5" />
                    {post.replies_count} replies
                  </Link>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* New Discussion Modal */}
      {newOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4">
          <form
            onSubmit={handleCreatePost}
            className="card-panel max-h-[90vh] w-full max-w-lg space-y-4 overflow-y-auto p-6"
          >
            <div className="flex items-center justify-between">
              <h2 className="font-serif text-2xl text-ink">Start a Movie Discussion</h2>
              <button
                type="button"
                onClick={() => setNewOpen(false)}
                className="text-xs text-muted hover:text-ink"
              >
                Close
              </button>
            </div>
            {error && (
              <p className="rounded-lg bg-terracotta/15 p-2.5 text-xs text-terracotta">{error}</p>
            )}
            <div>
              <label className="mb-1 block text-xs text-muted">Discussion Title *</label>
              <input
                required
                minLength={4}
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="input-field"
                placeholder="e.g., Why single-take staging worked in..."
              />
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs text-muted">Movie / Topic (optional)</label>
                <input
                  value={movieTitle}
                  onChange={(e) => setMovieTitle(e.target.value)}
                  className="input-field"
                  placeholder="e.g., Vada Chennai"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs text-muted">Category</label>
                <select
                  value={newCategory}
                  onChange={(e) => setNewCategory(e.target.value)}
                  className="input-field"
                >
                  {FORUM_CATEGORIES.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>
            </div>
            <div>
              <label className="mb-1 block text-xs text-muted">Visibility</label>
              <select
                value={newVisibility}
                onChange={(e) => setNewVisibility(e.target.value as "public" | "private")}
                className="input-field"
              >
                <option value="public">Public — Community Discussion</option>
                <option value="private">Private — Personal Script / Film Note (only you)</option>
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs text-muted">Your Thoughts / Breakdown *</label>
              <textarea
                required
                minLength={8}
                rows={4}
                value={body}
                onChange={(e) => setBody(e.target.value)}
                className="input-field"
                placeholder="Share scene notes, craft observations, or questions..."
              />
            </div>
            <div>
              <label className="mb-1 block text-xs text-muted">Tags (comma separated)</label>
              <input
                value={tagsText}
                onChange={(e) => setTagsText(e.target.value)}
                className="input-field"
                placeholder="Tamil Cinema, Lighting, Sound"
              />
            </div>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setNewOpen(false)}
                className="btn-secondary text-xs"
              >
                Cancel
              </button>
              <button type="submit" disabled={submitting} className="btn-primary text-xs">
                {submitting ? "Posting..." : "Post Discussion"}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
