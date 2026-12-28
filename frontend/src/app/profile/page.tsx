"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Lock, Plus, Trash2, Upload } from "lucide-react";
import { apiFetch, resolveMediaUrl } from "@/lib/api";
import { useAuth } from "@/components/AuthProvider";
import { COLLAB_PREFS, CREATIVE_ROLES, PROJECT_GENRES, type Project } from "@/lib/types";
import { VerificationBadgeRow } from "@/components/Badges";

export default function MyProfilePage() {
  const { user, refreshUser } = useAuth();

  const [displayName, setDisplayName] = useState("");
  const [headline, setHeadline] = useState("");
  const [location, setLocation] = useState("");
  const [bio, setBio] = useState("");
  const [experienceLevel, setExperienceLevel] = useState("beginner");
  const [availability, setAvailability] = useState("available");
  const [roles, setRoles] = useState<string[]>([]);
  const [skillsText, setSkillsText] = useState("");
  const [genres, setGenres] = useState<string[]>([]);
  const [collabPrefs, setCollabPrefs] = useState<string[]>([]);
  const [instagram, setInstagram] = useState("");
  const [youtube, setYoutube] = useState("");

  // New portfolio item
  const [itemTitle, setItemTitle] = useState("");
  const [itemDesc, setItemDesc] = useState("");
  const [itemRoleTag, setItemRoleTag] = useState("Actor");
  const [itemType, setItemType] = useState("video_link");
  const [itemExternalUrl, setItemExternalUrl] = useState("");
  const [itemMediaUrl, setItemMediaUrl] = useState("");
  const [itemSelfProduced, setItemSelfProduced] = useState(true);
  const [itemVisibility, setItemVisibility] = useState<"public" | "private">("public");
  const [myProjects, setMyProjects] = useState<Project[]>([]);

  const [banner, setBanner] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!user) return;
    setDisplayName(user.display_name);
    setHeadline(user.headline);
    setLocation(user.location);
    setBio(user.bio);
    setExperienceLevel(user.experience_level);
    setAvailability(user.availability);
    setRoles(user.roles);
    setSkillsText(user.skills.join(", "));
    setGenres(user.genres);
    setCollabPrefs(user.collaboration_prefs);
    setInstagram(user.social_links?.instagram || "");
    setYoutube(user.social_links?.youtube || "");
    apiFetch<Project[]>(`/api/projects?creator_id=${user.user_id}&include_all_statuses=true`)
      .then(setMyProjects)
      .catch(() => {});
  }, [user]);

  if (!user) {
    return (
      <div className="card-panel mx-auto max-w-lg p-8 text-center">
        <h1 className="font-serif text-2xl text-ink">Sign in to edit your creative profile</h1>
        <Link href="/login" className="btn-primary mt-4">
          Sign in
        </Link>
      </div>
    );
  }

  const toggleItem = (arr: string[], val: string, setter: (v: string[]) => void) => {
    setter(arr.includes(val) ? arr.filter((x) => x !== val) : [...arr, val]);
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setBanner("");
    try {
      await apiFetch("/api/profiles/me", {
        method: "PUT",
        body: JSON.stringify({
          display_name: displayName,
          headline,
          location,
          bio,
          experience_level: experienceLevel,
          availability,
          roles,
          skills: skillsText
            .split(",")
            .map((s) => s.trim())
            .filter(Boolean),
          genres,
          collaboration_prefs: collabPrefs,
          social_links: { instagram, youtube },
        }),
      });
      await refreshUser();
      setBanner("Profile saved.");
    } finally {
      setSaving(false);
    }
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const form = new FormData();
    form.append("file", file);
    const res = await apiFetch<{ url: string }>("/api/portfolios/upload", {
      method: "POST",
      body: form,
    });
    setItemMediaUrl(res.url);
    setItemType(file.type.startsWith("image") ? "image" : "video_upload");
  };

  const handleAddPortfolio = async (e: React.FormEvent) => {
    e.preventDefault();
    await apiFetch("/api/portfolios", {
      method: "POST",
      body: JSON.stringify({
        title: itemTitle,
        description: itemDesc,
        media_type: itemType,
        media_url: itemMediaUrl,
        external_url: itemExternalUrl,
        role_tag: itemRoleTag,
        is_self_produced: itemSelfProduced,
        visibility: itemVisibility,
      }),
    });
    setItemTitle("");
    setItemDesc("");
    setItemExternalUrl("");
    setItemMediaUrl("");
    setItemVisibility("public");
    await refreshUser();
    setBanner("Portfolio item added.");
  };

  const handleDeletePortfolio = async (id: number) => {
    await apiFetch(`/api/portfolios/${id}`, { method: "DELETE" });
    await refreshUser();
  };

  const handleVerifyEmail = async () => {
    await apiFetch("/api/auth/verify-email", { method: "POST" });
    await refreshUser();
    setBanner("Email marked verified.");
  };

  const handleRequestIdentityVerification = async () => {
    await apiFetch("/api/profiles/me/verification-requests", {
      method: "POST",
      body: JSON.stringify({
        verification_type: "identity",
        evidence_url: instagram || youtube || "",
        note: "Requesting identity badge review",
      }),
    });
    setBanner("Identity verification request submitted to moderators.");
  };

  return (
    <div className="space-y-8">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="font-serif text-3xl text-ink">My Creative Profile & Portfolio</h1>
          <p className="text-sm text-muted">
            Showcase self-produced work, multi-role skills, and collaboration preferences.
          </p>
        </div>
        <Link href={`/people/${user.user_id}`} className="btn-secondary text-xs">
          View Public Profile
        </Link>
      </div>

      {banner && (
        <div className="rounded-xl border border-sage/40 bg-sage/10 px-4 py-3 text-xs text-sage">
          {banner}
        </div>
      )}

      {/* Credibility Section */}
      <div className="card-panel flex flex-col justify-between gap-4 p-5 sm:flex-row sm:items-center">
        <div className="space-y-1.5">
          <p className="text-xs font-semibold uppercase tracking-wider text-amberfilm">
            Profile Credibility (Identity vs Experience kept separate)
          </p>
          <VerificationBadgeRow badges={user.badges} />
        </div>
        <div className="flex flex-wrap gap-2">
          {!user.badges.email_verified && (
            <button type="button" onClick={handleVerifyEmail} className="btn-secondary text-xs">
              Verify Email
            </button>
          )}
          {!user.badges.identity_verified && (
            <button
              type="button"
              onClick={handleRequestIdentityVerification}
              className="btn-primary text-xs"
            >
              Request ID Verification
            </button>
          )}
        </div>
      </div>

      <div className="grid gap-8 lg:grid-cols-5">
        {/* Profile Form */}
        <form onSubmit={handleSaveProfile} className="card-panel space-y-4 p-6 lg:col-span-3">
          <h2 className="font-serif text-xl text-ink">Identity, Roles & Preferences</h2>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs text-muted">Display Name</label>
              <input
                required
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                className="input-field"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs text-muted">Location</label>
              <input
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                className="input-field"
              />
            </div>
          </div>
          <div>
            <label className="mb-1 block text-xs text-muted">Headline</label>
            <input
              value={headline}
              onChange={(e) => setHeadline(e.target.value)}
              className="input-field"
              placeholder="e.g., Independent Director & Editor · Tamil Sci-Fi"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs text-muted">About / Bio</label>
            <textarea
              rows={3}
              value={bio}
              onChange={(e) => setBio(e.target.value)}
              className="input-field"
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs text-muted">Experience Level</label>
              <select
                value={experienceLevel}
                onChange={(e) => setExperienceLevel(e.target.value)}
                className="input-field"
              >
                <option value="beginner">Beginner (emerging)</option>
                <option value="intermediate">Intermediate</option>
                <option value="experienced">Experienced</option>
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs text-muted">Availability</label>
              <select
                value={availability}
                onChange={(e) => setAvailability(e.target.value)}
                className="input-field"
              >
                <option value="available">Available</option>
                <option value="selectively_available">Selectively Available</option>
                <option value="unavailable">Unavailable</option>
              </select>
            </div>
          </div>

          <div>
            <label className="mb-1.5 block text-xs text-muted">Creative Roles (multi-select)</label>
            <div className="flex flex-wrap gap-1.5">
              {CREATIVE_ROLES.map((r) => (
                <button
                  key={r}
                  type="button"
                  onClick={() => toggleItem(roles, r, setRoles)}
                  className={`rounded-full border px-2.5 py-1 text-xs ${
                    roles.includes(r)
                      ? "border-amberfilm bg-amberfilm/20 text-amberfilm"
                      : "border-white/10 bg-canvas text-muted"
                  }`}
                >
                  {r}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs text-muted">Skills (comma separated)</label>
            <input
              value={skillsText}
              onChange={(e) => setSkillsText(e.target.value)}
              className="input-field"
              placeholder="Screenwriting, DaVinci Resolve, Sony FX3"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-xs text-muted">Genre Interests</label>
            <div className="flex flex-wrap gap-1.5">
              {PROJECT_GENRES.map((g) => (
                <button
                  key={g}
                  type="button"
                  onClick={() => toggleItem(genres, g, setGenres)}
                  className={`rounded-full border px-2.5 py-1 text-xs ${
                    genres.includes(g)
                      ? "border-amberfilm bg-amberfilm/20 text-amberfilm"
                      : "border-white/10 bg-canvas text-muted"
                  }`}
                >
                  {g}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="mb-1.5 block text-xs text-muted">Collaboration Preferences</label>
            <div className="flex flex-wrap gap-1.5">
              {COLLAB_PREFS.map((cp) => (
                <button
                  key={cp.value}
                  type="button"
                  onClick={() => toggleItem(collabPrefs, cp.value, setCollabPrefs)}
                  className={`rounded-full border px-2.5 py-1 text-xs ${
                    collabPrefs.includes(cp.value)
                      ? "border-sage bg-sage/20 text-sage"
                      : "border-white/10 bg-canvas text-muted"
                  }`}
                >
                  {cp.label}
                </button>
              ))}
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs text-muted">Instagram Handle / Link</label>
              <input
                value={instagram}
                onChange={(e) => setInstagram(e.target.value)}
                className="input-field"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs text-muted">YouTube / Vimeo Link</label>
              <input
                value={youtube}
                onChange={(e) => setYoutube(e.target.value)}
                className="input-field"
              />
            </div>
          </div>

          <button type="submit" disabled={saving} className="btn-primary">
            {saving ? "Saving..." : "Save Profile"}
          </button>
        </form>

        {/* Portfolio Builder */}
        <div className="space-y-6 lg:col-span-2">
          <form onSubmit={handleAddPortfolio} className="card-panel space-y-3 p-6">
            <h2 className="font-serif text-xl text-ink">Add Portfolio / Work Sample</h2>
            <p className="text-xs text-muted">
              Self-produced audition tapes, concepts, stills, and showreels are all welcome.
            </p>
            <div>
              <label className="mb-1 block text-xs text-muted">Title *</label>
              <input
                required
                value={itemTitle}
                onChange={(e) => setItemTitle(e.target.value)}
                className="input-field"
                placeholder="e.g., Monsoon Monologue (Self-Tape)"
              />
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="mb-1 block text-xs text-muted">Role Tag</label>
                <select
                  value={itemRoleTag}
                  onChange={(e) => setItemRoleTag(e.target.value)}
                  className="input-field"
                >
                  {CREATIVE_ROLES.map((r) => (
                    <option key={r} value={r}>
                      {r}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs text-muted">Type</label>
                <select
                  value={itemType}
                  onChange={(e) => setItemType(e.target.value)}
                  className="input-field"
                >
                  <option value="video_link">Showreel / Video Link</option>
                  <option value="image">Image / Still</option>
                  <option value="concept">Concept / Pitch</option>
                  <option value="script">Script Sample</option>
                </select>
              </div>
            </div>
            <div>
              <label className="mb-1 block text-xs text-muted">External Link (YouTube/Vimeo)</label>
              <input
                value={itemExternalUrl}
                onChange={(e) => setItemExternalUrl(e.target.value)}
                className="input-field"
                placeholder="https://..."
              />
            </div>
            <div>
              <label className="mb-1 block text-xs text-muted">Or Upload Image / Video</label>
              <label className="flex cursor-pointer items-center gap-2 rounded-lg border border-dashed border-white/20 bg-canvas px-3 py-2 text-xs text-muted hover:border-amberfilm/50">
                <Upload className="h-3.5 w-3.5 text-amberfilm" />
                <span>{itemMediaUrl ? "Uploaded! Ready to save" : "Choose file (max 25MB)"}</span>
                <input type="file" className="hidden" onChange={handleFileUpload} />
              </label>
            </div>
            <div>
              <label className="mb-1 block text-xs text-muted">Description</label>
              <textarea
                rows={2}
                value={itemDesc}
                onChange={(e) => setItemDesc(e.target.value)}
                className="input-field"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs text-muted">Visibility</label>
              <select
                value={itemVisibility}
                onChange={(e) => setItemVisibility(e.target.value as "public" | "private")}
                className="input-field"
              >
                <option value="public">Public — Visible on profile</option>
                <option value="private">Private — Vault only (hidden from public)</option>
              </select>
            </div>
            <label className="flex items-center gap-2 text-xs text-ink">
              <input
                type="checkbox"
                checked={itemSelfProduced}
                onChange={(e) => setItemSelfProduced(e.target.checked)}
              />
              Self-produced / independent sample
            </label>
            <button type="submit" className="btn-primary w-full text-xs">
              <Plus className="h-3.5 w-3.5" /> Add to Portfolio
            </button>
          </form>

          <div className="card-panel space-y-3 p-6">
            <h3 className="text-sm font-semibold text-ink">
              Saved Portfolio Items ({user.portfolio_items.length})
            </h3>
            {user.portfolio_items.map((item) => (
              <div key={item.id} className="rounded-lg border border-white/10 bg-canvas p-3">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="flex items-center gap-2">
                      <p className="text-xs font-semibold text-ink">{item.title}</p>
                      {item.visibility === "private" && (
                        <span className="inline-flex items-center gap-1 rounded bg-terracotta/15 px-1.5 py-0.5 text-[10px] text-terracotta">
                          <Lock className="h-2.5 w-2.5" /> Private
                        </span>
                      )}
                    </div>
                    <p className="text-[11px] text-amberfilm">{item.role_tag}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleDeletePortfolio(item.id)}
                    className="text-muted hover:text-terracotta"
                    title="Delete item"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
                {item.media_url && (
                  <img
                    src={resolveMediaUrl(item.media_url)}
                    alt={item.title}
                    className="mt-2 h-24 w-full rounded object-cover"
                  />
                )}
              </div>
            ))}
          </div>

          <div className="card-panel space-y-3 p-6">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-semibold text-ink">
                My Projects ({myProjects.length})
              </h3>
              <Link href="/projects/new" className="text-xs text-amberfilm hover:underline">
                + New
              </Link>
            </div>
            {myProjects.length === 0 ? (
              <p className="text-xs text-muted">No published or private projects yet.</p>
            ) : (
              myProjects.map((proj) => (
                <Link
                  key={proj.id}
                  href={`/projects/${proj.id}`}
                  className="block rounded-lg border border-white/10 bg-canvas p-3 hover:border-amberfilm/40"
                >
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-xs font-semibold text-ink">{proj.title}</p>
                    <span className="rounded bg-white/10 px-2 py-0.5 text-[10px] capitalize text-amberfilm">
                      {proj.visibility.replace("_", " ")}
                    </span>
                  </div>
                  <p className="mt-0.5 text-[11px] text-muted">
                    {proj.category} · {proj.genre} · {proj.status}
                  </p>
                </Link>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
