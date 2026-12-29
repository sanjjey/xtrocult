"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Loader2, Plus, Sparkles, Trash2 } from "lucide-react";
import { apiFetch } from "@/lib/api";
import { useAuth } from "@/components/AuthProvider";
import { CREATIVE_ROLES, PROJECT_CATEGORIES, PROJECT_GENRES, PROJECT_STAGES } from "@/lib/types";

interface RoleDraft {
  role_name: string;
  count_required: number;
  compensation_type: string;
  compensation_details: string;
  experience_requirement: string;
  requirements: string;
}

export default function CreateProjectPage() {
  const router = useRouter();
  const { user } = useAuth();
  const [title, setTitle] = useState("");
  const [logline, setLogline] = useState("");
  const [description, setDescription] = useState("");
  const [storyConcept, setStoryConcept] = useState("");
  const [category, setCategory] = useState("Short Film");
  const [genre, setGenre] = useState("Thriller");
  const [location, setLocation] = useState("Chennai, Tamil Nadu");
  const [workMode, setWorkMode] = useState("on_location");
  const [expectedSchedule, setExpectedSchedule] = useState("");
  const [stage, setStage] = useState("idea");
  const [budgetSummary, setBudgetSummary] = useState("");
  const [compensationSummary, setCompensationSummary] = useState("negotiable");
  const [visibility, setVisibility] = useState("public");
  const [creditsGuaranteed, setCreditsGuaranteed] = useState(true);
  const [deliverablesDefined, setDeliverablesDefined] = useState(true);
  const [roles, setRoles] = useState<RoleDraft[]>([
    {
      role_name: "Lead Actor",
      count_required: 1,
      compensation_type: "negotiable",
      compensation_details: "",
      experience_requirement: "any",
      requirements: "",
    },
  ]);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [aiIdea, setAiIdea] = useState("");
  const [aiLoading, setAiLoading] = useState(false);
  const [aiStatus, setAiStatus] = useState("");

  const handleAiPrefill = async (ideaOverride?: string) => {
    const prompt = (ideaOverride ?? aiIdea).trim();
    if (prompt.length < 8 || aiLoading) return;
    setAiLoading(true);
    setAiStatus("");
    setError("");
    try {
      const res = await apiFetch<{
        title: string;
        logline: string;
        description: string;
        story_concept: string;
        category: string;
        genre: string;
        location: string;
        work_mode: string;
        expected_schedule: string;
        stage: string;
        budget_summary: string;
        compensation_summary: string;
        roles: RoleDraft[];
      }>("/api/assistant/prefill-project", {
        method: "POST",
        body: JSON.stringify({ idea: prompt }),
      });
      setTitle(res.title);
      setLogline(res.logline);
      setDescription(res.description);
      setStoryConcept(res.story_concept);
      setCategory(res.category);
      setGenre(res.genre);
      setLocation(res.location);
      setWorkMode(res.work_mode);
      setExpectedSchedule(res.expected_schedule);
      setStage(res.stage);
      setBudgetSummary(res.budget_summary);
      setCompensationSummary(res.compensation_summary);
      if (res.roles?.length) setRoles(res.roles);
      setAiStatus("Form auto-filled from your brief! Review any field below before publishing.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not auto-fill brief");
    } finally {
      setAiLoading(false);
    }
  };

  if (!user) {
    return (
      <div className="card-panel mx-auto max-w-lg p-8 text-center">
        <h1 className="font-serif text-2xl text-ink">Sign in to publish a project</h1>
        <p className="mt-2 text-sm text-muted">
          Create a project brief and invite emerging Chennai talent.
        </p>
        <div className="mt-5 flex justify-center gap-3">
          <Link href="/login" className="btn-primary">
            Sign in
          </Link>
          <Link href="/register" className="btn-secondary">
            Register
          </Link>
        </div>
      </div>
    );
  }

  const updateRole = (idx: number, patch: Partial<RoleDraft>) => {
    setRoles((prev) => prev.map((r, i) => (i === idx ? { ...r, ...patch } : r)));
  };

  const addRole = () => {
    setRoles((prev) => [
      ...prev,
      {
        role_name: "Cinematographer",
        count_required: 1,
        compensation_type: "negotiable",
        compensation_details: "",
        experience_requirement: "any",
        requirements: "",
      },
    ]);
  };

  const removeRole = (idx: number) => {
    setRoles((prev) => prev.filter((_, i) => i !== idx));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setBusy(true);
    try {
      const created = await apiFetch<{ id: number }>("/api/projects", {
        method: "POST",
        body: JSON.stringify({
          title,
          logline,
          description,
          story_concept: storyConcept,
          category,
          genre,
          location,
          work_mode: workMode,
          expected_schedule: expectedSchedule,
          stage,
          budget_summary: budgetSummary,
          compensation_summary: compensationSummary,
          visibility,
          terms_checklist: {
            compensation_disclosed: true,
            credits_guaranteed: creditsGuaranteed,
            deliverables_defined: deliverablesDefined,
            non_legal_notice:
              "Collaboration checklist only — not a legally binding contract.",
          },
          roles,
        }),
      });
      router.push(`/projects/${created.id}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to publish project");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div>
        <h1 className="font-serif text-3xl font-bold text-ink">Publish a Creative Project</h1>
        <p className="text-sm text-muted">
          Describe your idea to AI Quick-Fill or fill the brief manually below.
        </p>
      </div>

      {/* AI Auto-Prefill Assistant */}
      <div className="card-panel border-amberfilm/30 bg-gradient-to-br from-[#171A21] to-surface p-6 space-y-3">
        <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-amberfilm">
          <Sparkles className="h-4 w-4" />
          AI Quick-Fill — Paste Your Idea & Requirements
        </div>
        <p className="text-xs text-muted">
          Write 1–3 sentences about your story, mood, shoot city, schedule, and crew you need — AI
          pre-fills title, category, genre, budget, and every required role automatically.
        </p>
        <textarea
          rows={3}
          value={aiIdea}
          onChange={(e) => setAiIdea(e.target.value)}
          className="input-field"
          placeholder='e.g., Shooting a 12-min neo-noir thriller "Last Bus from Koyambedu" in Chennai over 3 night shifts next month. Need 2 actors (beginners welcome), a DOP with camera (paid ₹10k), and an experimental music director.'
        />
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap gap-1.5">
            {[
              'Shooting a sci-fi short "Neon Auto" in Adyar, Chennai on weekends, need 2 actors and a paid DOP (₹8k) + remote editor',
              "Passion music video on Besant Nagar beach at dawn, need 1 actor, videographer & colorist, credit + meals covered",
            ].map((sample, i) => (
              <button
                key={i}
                type="button"
                onClick={() => {
                  setAiIdea(sample);
                  handleAiPrefill(sample);
                }}
                className="rounded-full border border-white/10 bg-canvas px-2.5 py-1 text-[11px] text-muted hover:border-amberfilm/40 hover:text-ink"
              >
                Try sample #{i + 1}
              </button>
            ))}
          </div>
          <button
            type="button"
            disabled={aiLoading || aiIdea.trim().length < 8}
            onClick={() => handleAiPrefill()}
            className="btn-primary py-2 text-xs"
          >
            {aiLoading ? (
              <>
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                Extracting...
              </>
            ) : (
              <>
                <Sparkles className="h-3.5 w-3.5" />
                Auto-Fill Project Form
              </>
            )}
          </button>
        </div>
        {aiStatus && (
          <p className="rounded-lg border border-sage/40 bg-sage/10 px-3 py-2 text-xs text-sage">
            {aiStatus}
          </p>
        )}
      </div>

      <form onSubmit={handleSubmit} className="space-y-6">
        {error && (
          <div className="rounded-lg border border-terracotta/40 bg-terracotta/10 px-4 py-3 text-xs text-terracotta">
            {error}
          </div>
        )}

        <div className="card-panel space-y-4 p-6">
          <h2 className="text-sm font-semibold uppercase tracking-wider text-amberfilm">
            1. Project Overview
          </h2>
          <div>
            <label className="mb-1.5 block text-xs font-medium text-muted">Project Title *</label>
            <input
              required
              minLength={3}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="input-field"
              placeholder="e.g., Midnight Local (MRTS)"
            />
          </div>
          <div>
            <label className="mb-1.5 block text-xs font-medium text-muted">One-line Logline</label>
            <input
              value={logline}
              onChange={(e) => setLogline(e.target.value)}
              className="input-field"
              placeholder="Short hook summarizing the premise..."
            />
          </div>
          <div className="grid gap-4 sm:grid-cols-3">
            <div>
              <label className="mb-1.5 block text-xs font-medium text-muted">Category</label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="input-field"
              >
                {PROJECT_CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-medium text-muted">Genre</label>
              <select
                value={genre}
                onChange={(e) => setGenre(e.target.value)}
                className="input-field"
              >
                {PROJECT_GENRES.map((g) => (
                  <option key={g} value={g}>
                    {g}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-medium text-muted">Current Stage</label>
              <select
                value={stage}
                onChange={(e) => setStage(e.target.value)}
                className="input-field"
              >
                {PROJECT_STAGES.map((s) => (
                  <option key={s.value} value={s.value}>
                    {s.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-3">
            <div>
              <label className="mb-1.5 block text-xs font-medium text-muted">Location</label>
              <input
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                className="input-field"
              />
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-medium text-muted">Work Mode</label>
              <select
                value={workMode}
                onChange={(e) => setWorkMode(e.target.value)}
                className="input-field"
              >
                <option value="on_location">On-location</option>
                <option value="remote">Remote</option>
                <option value="hybrid">Hybrid</option>
              </select>
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-medium text-muted">Visibility</label>
              <select
                value={visibility}
                onChange={(e) => setVisibility(e.target.value)}
                className="input-field"
              >
                <option value="public">Public (open applications)</option>
                <option value="invitation_only">Invitation-only</option>
                <option value="private">Private / Unlisted</option>
              </select>
            </div>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-medium text-muted">
              Description & Production Plan
            </label>
            <textarea
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="input-field"
              placeholder="Runtime, shoot days, crew expectations, festival plans..."
            />
          </div>
          <div>
            <label className="mb-1.5 block text-xs font-medium text-muted">Story / Visual Concept</label>
            <textarea
              rows={2}
              value={storyConcept}
              onChange={(e) => setStoryConcept(e.target.value)}
              className="input-field"
              placeholder="Tone, visual references, thematic notes..."
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-3">
            <div>
              <label className="mb-1.5 block text-xs font-medium text-muted">Expected Schedule</label>
              <input
                value={expectedSchedule}
                onChange={(e) => setExpectedSchedule(e.target.value)}
                className="input-field"
                placeholder="e.g., 4 weekend night shoots"
              />
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-medium text-muted">Overall Compensation</label>
              <select
                value={compensationSummary}
                onChange={(e) => setCompensationSummary(e.target.value)}
                className="input-field"
              >
                <option value="paid">Paid</option>
                <option value="negotiable">Negotiable</option>
                <option value="unpaid">Unpaid / Passion</option>
              </select>
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-medium text-muted">Budget / Expense Note</label>
              <input
                value={budgetSummary}
                onChange={(e) => setBudgetSummary(e.target.value)}
                className="input-field"
                placeholder="e.g., Food & travel covered"
              />
            </div>
          </div>
        </div>

        {/* Required Roles */}
        <div className="card-panel space-y-4 p-6">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold uppercase tracking-wider text-amberfilm">
              2. Required Collaborators
            </h2>
            <button type="button" onClick={addRole} className="btn-secondary py-1.5 text-xs">
              <Plus className="h-3.5 w-3.5" /> Add Role
            </button>
          </div>

          <div className="space-y-4">
            {roles.map((r, idx) => (
              <div key={idx} className="rounded-xl border border-white/10 bg-canvas p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-ink">Role #{idx + 1}</span>
                  {roles.length > 1 && (
                    <button
                      type="button"
                      onClick={() => removeRole(idx)}
                      className="text-xs text-terracotta hover:underline inline-flex items-center gap-1"
                    >
                      <Trash2 className="h-3.5 w-3.5" /> Remove
                    </button>
                  )}
                </div>
                <div className="grid gap-3 sm:grid-cols-4">
                  <div className="sm:col-span-2">
                    <label className="mb-1 block text-[11px] text-muted">Role Name</label>
                    <input
                      required
                      list="role-suggestions"
                      value={r.role_name}
                      onChange={(e) => updateRole(idx, { role_name: e.target.value })}
                      className="input-field"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-[11px] text-muted">Count</label>
                    <input
                      type="number"
                      min={1}
                      max={25}
                      value={r.count_required}
                      onChange={(e) => updateRole(idx, { count_required: Number(e.target.value) })}
                      className="input-field"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-[11px] text-muted">Compensation</label>
                    <select
                      value={r.compensation_type}
                      onChange={(e) => updateRole(idx, { compensation_type: e.target.value })}
                      className="input-field"
                    >
                      <option value="paid">Paid</option>
                      <option value="negotiable">Negotiable</option>
                      <option value="unpaid">Unpaid</option>
                    </select>
                  </div>
                </div>
                <div className="grid gap-3 sm:grid-cols-3">
                  <div>
                    <label className="mb-1 block text-[11px] text-muted">Experience</label>
                    <select
                      value={r.experience_requirement}
                      onChange={(e) => updateRole(idx, { experience_requirement: e.target.value })}
                      className="input-field"
                    >
                      <option value="any">Any / Beginners welcome</option>
                      <option value="beginner">Beginner</option>
                      <option value="intermediate">Intermediate</option>
                      <option value="experienced">Experienced</option>
                    </select>
                  </div>
                  <div className="sm:col-span-2">
                    <label className="mb-1 block text-[11px] text-muted">
                      Compensation Details & Expectations
                    </label>
                    <input
                      value={r.compensation_details}
                      onChange={(e) => updateRole(idx, { compensation_details: e.target.value })}
                      className="input-field"
                      placeholder="e.g., Meals + travel + end credit"
                    />
                  </div>
                </div>
                <div>
                  <label className="mb-1 block text-[11px] text-muted">Requirements</label>
                  <input
                    value={r.requirements}
                    onChange={(e) => updateRole(idx, { requirements: e.target.value })}
                    className="input-field"
                    placeholder="Languages, equipment, availability notes..."
                  />
                </div>
              </div>
            ))}
          </div>

          <datalist id="role-suggestions">
            {CREATIVE_ROLES.map((cr) => (
              <option key={cr} value={cr} />
            ))}
          </datalist>
        </div>

        {/* Transparency Checklist */}
        <div className="card-panel space-y-3 p-6">
          <h2 className="text-sm font-semibold uppercase tracking-wider text-amberfilm">
            3. Collaboration Transparency Checklist
          </h2>
          <label className="flex items-center gap-2 text-xs text-ink">
            <input
              type="checkbox"
              checked={creditsGuaranteed}
              onChange={(e) => setCreditsGuaranteed(e.target.checked)}
              className="rounded border-white/20"
            />
            Screen / IMDb credits clearly guaranteed for all confirmed collaborators
          </label>
          <label className="flex items-center gap-2 text-xs text-ink">
            <input
              type="checkbox"
              checked={deliverablesDefined}
              onChange={(e) => setDeliverablesDefined(e.target.checked)}
              className="rounded border-white/20"
            />
            Expected deliverables, schedule, and unpaid/paid terms are transparently disclosed
          </label>
          <p className="text-[11px] text-muted">
            Note: This checklist promotes clear expectations and is not a legally binding contract.
          </p>
        </div>

        <div className="flex justify-end gap-3">
          <Link href="/projects" className="btn-secondary">
            Cancel
          </Link>
          <button type="submit" disabled={busy} className="btn-primary">
            {busy ? "Publishing..." : "Publish Project"}
          </button>
        </div>
      </form>
    </div>
  );
}
