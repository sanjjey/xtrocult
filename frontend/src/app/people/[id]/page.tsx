"use client";

import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { ExternalLink, Film, Flag, MapPin, MessageSquare, Send } from "lucide-react";
import { apiFetch, resolveMediaUrl } from "@/lib/api";
import { useAuth } from "@/components/AuthProvider";
import type { ProfileDetail, Project } from "@/lib/types";
import { VerificationBadgeRow } from "@/components/Badges";

export default function PersonDetailPage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const { user } = useAuth();
  const personId = Number(params.id);

  const [profile, setProfile] = useState<ProfileDetail | null>(null);
  const [myProjects, setMyProjects] = useState<Project[]>([]);
  const [loading, setLoading] = useState(true);
  const [inviteOpen, setInviteOpen] = useState(false);
  const [selectedProjectId, setSelectedProjectId] = useState<number | "">("");
  const [inviteRole, setInviteRole] = useState("");
  const [inviteMsg, setInviteMsg] = useState("");
  const [banner, setBanner] = useState("");

  const loadProfile = useCallback(async () => {
    setLoading(true);
    try {
      const data = await apiFetch<ProfileDetail>(`/api/profiles/${personId}`);
      setProfile(data);
      if (user && user.user_id !== personId) {
        const projs = await apiFetch<Project[]>(`/api/projects?creator_id=${user.user_id}`);
        setMyProjects(projs);
        if (projs.length > 0) {
          setSelectedProjectId(projs[0].id);
        }
      }
    } catch {
      setProfile(null);
    } finally {
      setLoading(false);
    }
  }, [personId, user]);

  useEffect(() => {
    loadProfile();
  }, [loadProfile]);

  const handleMessage = async () => {
    if (!user) {
      router.push("/login");
      return;
    }
    const conv = await apiFetch<{ id: number }>("/api/conversations", {
      method: "POST",
      body: JSON.stringify({ participant_ids: [personId] }),
    });
    router.push(`/messages?conversation=${conv.id}`);
  };

  const handleInvite = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedProjectId) return;
    try {
      await apiFetch("/api/invitations", {
        method: "POST",
        body: JSON.stringify({
          project_id: Number(selectedProjectId),
          recipient_id: personId,
          role_name: inviteRole || "Collaborator",
          message: inviteMsg,
        }),
      });
      setInviteOpen(false);
      setInviteMsg("");
      setBanner("Invitation sent!");
    } catch (err) {
      setBanner(err instanceof Error ? err.message : "Failed to send invitation");
    }
  };

  const handleReportUser = async () => {
    if (!user) return;
    await apiFetch("/api/reports", {
      method: "POST",
      body: JSON.stringify({
        target_type: "user",
        target_id: personId,
        reason: "Suspicious profile or spam",
      }),
    });
    setBanner("User reported to moderators.");
  };

  if (loading) {
    return <div className="card-panel h-72 animate-pulse p-8" />;
  }

  if (!profile) {
    return (
      <div className="card-panel p-8 text-center">
        <p className="text-sm text-terracotta">Profile not found.</p>
        <Link href="/people" className="btn-secondary mt-4">
          Back to Explore People
        </Link>
      </div>
    );
  }

  const isOwn = user?.user_id === profile.user_id;

  return (
    <div className="space-y-8">
      {banner && (
        <div className="rounded-xl border border-sage/40 bg-sage/10 px-4 py-3 text-xs text-sage">
          {banner}
        </div>
      )}

      {/* Header */}
      <div className="card-panel flex flex-col justify-between gap-6 p-6 sm:flex-row sm:items-start sm:p-8">
        <div className="space-y-3">
          <div className="flex flex-wrap items-center gap-2">
            {profile.roles.map((r) => (
              <span
                key={r}
                className="rounded-full bg-amberfilm/15 px-3 py-0.5 text-xs font-semibold text-amberfilm"
              >
                {r}
              </span>
            ))}
            <span className="rounded-full border border-white/10 bg-canvas px-2.5 py-0.5 text-xs capitalize text-muted">
              {profile.experience_level} · {profile.availability.replace("_", " ")}
            </span>
          </div>
          <h1 className="font-serif text-3xl text-ink sm:text-4xl">{profile.display_name}</h1>
          {profile.headline && <p className="text-base text-ink/90">{profile.headline}</p>}
          <p className="flex items-center gap-1 text-xs text-muted">
            <MapPin className="h-3.5 w-3.5 text-amberfilm" />
            {profile.location}
          </p>
          <VerificationBadgeRow badges={profile.badges} />
        </div>

        <div className="flex flex-wrap gap-2">
          {isOwn ? (
            <Link href="/profile" className="btn-primary text-xs">
              Edit My Profile
            </Link>
          ) : (
            <>
              <button
                type="button"
                onClick={() => {
                  if (!user) {
                    router.push("/login");
                    return;
                  }
                  setInviteOpen(true);
                }}
                className="btn-primary text-xs"
              >
                <Send className="h-3.5 w-3.5" />
                Invite to Project
              </button>
              <button type="button" onClick={handleMessage} className="btn-secondary text-xs">
                <MessageSquare className="h-3.5 w-3.5" />
                Message
              </button>
              {user && (
                <button
                  type="button"
                  onClick={handleReportUser}
                  className="rounded-lg border border-white/10 px-3 py-2 text-xs text-muted hover:text-terracotta"
                  title="Report user"
                >
                  <Flag className="h-3.5 w-3.5" />
                </button>
              )}
            </>
          )}
        </div>
      </div>

      {/* Bio, Skills & Credits */}
      <div className="grid gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          <div className="card-panel space-y-4 p-6">
            <h2 className="font-serif text-xl text-ink">About & Creative Focus</h2>
            <p className="whitespace-pre-line text-sm leading-relaxed text-ink/85">
              {profile.bio || "No bio added yet."}
            </p>
            {profile.skills.length > 0 && (
              <div>
                <p className="mb-1.5 text-xs font-semibold uppercase tracking-wider text-muted">
                  Skills
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {profile.skills.map((s) => (
                    <span
                      key={s}
                      className="rounded-md border border-white/10 bg-canvas px-2.5 py-1 text-xs text-ink"
                    >
                      {s}
                    </span>
                  ))}
                </div>
              </div>
            )}
            {profile.genres.length > 0 && (
              <div>
                <p className="mb-1.5 text-xs font-semibold uppercase tracking-wider text-muted">
                  Genre Interests
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {profile.genres.map((g) => (
                    <span
                      key={g}
                      className="rounded-md border border-amberfilm/20 bg-amberfilm/10 px-2.5 py-1 text-xs text-amberfilm"
                    >
                      {g}
                    </span>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Portfolio */}
          <div className="card-panel space-y-4 p-6">
            <h2 className="flex items-center gap-2 font-serif text-xl text-ink">
              <Film className="h-5 w-5 text-amberfilm" />
              Portfolio & Work Samples ({profile.portfolio_items.length})
            </h2>
            {profile.portfolio_items.length === 0 ? (
              <p className="text-xs text-muted">No portfolio items uploaded yet.</p>
            ) : (
              <div className="grid gap-4 sm:grid-cols-2">
                {profile.portfolio_items.map((item) => (
                  <div key={item.id} className="rounded-xl border border-white/10 bg-canvas p-4 space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[10px] uppercase tracking-wider text-amberfilm">
                        {item.role_tag || item.media_type}
                      </span>
                      {item.is_self_produced && (
                        <span className="rounded-full border border-white/10 px-2 py-0.5 text-[10px] text-muted">
                          Self-produced
                        </span>
                      )}
                    </div>
                    <h3 className="text-sm font-semibold text-ink">{item.title}</h3>
                    {item.description && <p className="text-xs text-muted">{item.description}</p>}
                    {item.media_url && (
                      <img
                        src={resolveMediaUrl(item.media_url)}
                        alt={item.title}
                        className="mt-2 h-36 w-full rounded-lg object-cover"
                      />
                    )}
                    {item.external_url && (
                      <a
                        href={item.external_url}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1 pt-1 text-xs font-medium text-amberfilm hover:underline"
                      >
                        Watch / View Sample <ExternalLink className="h-3 w-3" />
                      </a>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Sidebar */}
        <div className="space-y-6">
          <div className="card-panel space-y-3 p-5">
            <h3 className="text-sm font-semibold text-ink">Collaboration Preferences</h3>
            <div className="flex flex-wrap gap-1.5">
              {profile.collaboration_prefs.map((p) => (
                <span
                  key={p}
                  className="rounded-full border border-white/10 bg-canvas px-2.5 py-0.5 text-[11px] capitalize text-ink"
                >
                  {p.replace("_", " ")}
                </span>
              ))}
            </div>
          </div>

          <div className="card-panel space-y-3 p-5">
            <h3 className="text-sm font-semibold text-ink">Credits & Experience</h3>
            {profile.credits.length === 0 ? (
              <p className="text-xs text-muted">
                Emerging creator — portfolio showcases self-produced / independent samples.
              </p>
            ) : (
              <div className="space-y-2">
                {profile.credits.map((c, idx) => (
                  <div key={idx} className="rounded-lg border border-white/10 bg-canvas p-2.5 text-xs">
                    <p className="font-semibold text-ink">{c.title}</p>
                    <p className="text-muted">
                      {c.role} · {c.year}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Invite Modal */}
      {inviteOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4">
          <form onSubmit={handleInvite} className="card-panel w-full max-w-md space-y-4 p-6">
            <h3 className="font-serif text-2xl text-ink">Invite {profile.display_name}</h3>
            {myProjects.length === 0 ? (
              <div className="space-y-3 text-xs text-muted">
                <p>You need an active project before sending an invitation.</p>
                <Link href="/projects/new" className="btn-primary text-xs">
                  Create a Project
                </Link>
              </div>
            ) : (
              <>
                <div>
                  <label className="mb-1 block text-xs text-muted">Select Project</label>
                  <select
                    value={selectedProjectId}
                    onChange={(e) => setSelectedProjectId(Number(e.target.value))}
                    className="input-field"
                  >
                    {myProjects.map((mp) => (
                      <option key={mp.id} value={mp.id}>
                        {mp.title}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-xs text-muted">Role Name</label>
                  <input
                    required
                    value={inviteRole}
                    onChange={(e) => setInviteRole(e.target.value)}
                    className="input-field"
                    placeholder="e.g., Cinematographer, Lead Actor"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs text-muted">Personal Message *</label>
                  <textarea
                    required
                    minLength={5}
                    rows={3}
                    value={inviteMsg}
                    onChange={(e) => setInviteMsg(e.target.value)}
                    className="input-field"
                    placeholder="Share your concept and why you'd like to collaborate..."
                  />
                </div>
                <div className="flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setInviteOpen(false)}
                    className="btn-secondary text-xs"
                  >
                    Cancel
                  </button>
                  <button type="submit" className="btn-primary text-xs">
                    Send Invitation
                  </button>
                </div>
              </>
            )}
          </form>
        </div>
      )}
    </div>
  );
}
