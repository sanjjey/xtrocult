"use client";

import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import {
  Calendar,
  CheckCircle2,
  Flag,
  Lock,
  MapPin,
  MessageSquare,
  ShieldCheck,
  Users,
} from "lucide-react";
import { apiFetch } from "@/lib/api";
import { useAuth } from "@/components/AuthProvider";
import type { Application, Project, ProjectRole } from "@/lib/types";
import { CompensationBadge, StageBadge, VerificationBadgeRow } from "@/components/Badges";

export default function ProjectDetailPage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const { user } = useAuth();
  const projectId = params.id;

  const [project, setProject] = useState<Project | null>(null);
  const [applications, setApplications] = useState<Application[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // Apply modal state
  const [applyRole, setApplyRole] = useState<ProjectRole | null>(null);
  const [intro, setIntro] = useState("");
  const [why, setWhy] = useState("");
  const [availNote, setAvailNote] = useState("");
  const [compExp, setCompExp] = useState("");
  const [selectedPortfolioIds, setSelectedPortfolioIds] = useState<number[]>([]);
  const [applyStatusMsg, setApplyStatusMsg] = useState("");

  // Report modal state
  const [reportOpen, setReportOpen] = useState(false);
  const [reportReason, setReportReason] = useState("Misleading payment or unpaid terms");
  const [reportDetails, setReportDetails] = useState("");
  const [feedbackBanner, setFeedbackBanner] = useState("");

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const p = await apiFetch<Project>(`/api/projects/${projectId}`);
      setProject(p);
      if (user && (user.user_id === p.creator_id || user.is_admin)) {
        const apps = await apiFetch<Application[]>(`/api/projects/${projectId}/applications`);
        setApplications(apps);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to load project");
    } finally {
      setLoading(false);
    }
  }, [projectId, user]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleApply = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!applyRole) return;
    setApplyStatusMsg("");
    try {
      await apiFetch(`/api/projects/${projectId}/applications`, {
        method: "POST",
        body: JSON.stringify({
          project_role_id: applyRole.id,
          introduction: intro,
          why_interested: why,
          portfolio_item_ids: selectedPortfolioIds,
          availability_note: availNote,
          compensation_expectation: compExp,
        }),
      });
      setApplyRole(null);
      setIntro("");
      setWhy("");
      setFeedbackBanner("Application submitted! Track it under Invitations & Applications.");
      await loadData();
    } catch (err) {
      setApplyStatusMsg(err instanceof Error ? err.message : "Application failed");
    }
  };

  const handleApplicationStatus = async (appId: number, status: string) => {
    try {
      await apiFetch(`/api/applications/${appId}`, {
        method: "PATCH",
        body: JSON.stringify({ status }),
      });
      await loadData();
    } catch (err) {
      setFeedbackBanner(err instanceof Error ? err.message : "Update failed");
    }
  };

  const handleToggleApplications = async () => {
    if (!project) return;
    await apiFetch(`/api/projects/${project.id}`, {
      method: "PUT",
      body: JSON.stringify({ applications_open: !project.applications_open }),
    });
    await loadData();
  };

  const handleMarkStatus = async (status: string) => {
    if (!project) return;
    await apiFetch(`/api/projects/${project.id}`, {
      method: "PUT",
      body: JSON.stringify({ status }),
    });
    await loadData();
  };

  const handleStartProjectChat = async () => {
    if (!project || !user) return;
    const memberIds = Array.from(
      new Set([project.creator_id, ...project.collaborators.map((c) => c.user_id)])
    );
    const conv = await apiFetch<{ id: number }>("/api/conversations", {
      method: "POST",
      body: JSON.stringify({
        project_id: project.id,
        participant_ids: memberIds,
        title: `${project.title} — Crew Chat`,
        is_group: true,
      }),
    });
    router.push(`/messages?conversation=${conv.id}`);
  };

  const handleReport = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!project) return;
    await apiFetch("/api/reports", {
      method: "POST",
      body: JSON.stringify({
        target_type: "project",
        target_id: project.id,
        reason: reportReason,
        details: reportDetails,
      }),
    });
    setReportOpen(false);
    setReportDetails("");
    setFeedbackBanner("Report submitted to community moderators.");
  };

  if (loading) {
    return <div className="card-panel h-72 animate-pulse p-8" />;
  }

  if (error || !project) {
    return (
      <div className="card-panel p-8 text-center">
        <p className="text-sm text-terracotta">{error || "Project not found"}</p>
        <Link href="/projects" className="btn-secondary mt-4">
          Back to Explore Projects
        </Link>
      </div>
    );
  }

  const isCreator = Boolean(user && user.user_id === project.creator_id);

  return (
    <div className="space-y-8">
      {feedbackBanner && (
        <div className="rounded-xl border border-sage/40 bg-sage/10 px-4 py-3 text-xs text-sage">
          {feedbackBanner}
        </div>
      )}

      {/* Header */}
      <div className="card-panel p-6 sm:p-8">
        <div className="flex flex-col justify-between gap-4 lg:flex-row">
          <div className="space-y-3">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs font-semibold uppercase tracking-wider text-amberfilm">
                {project.category} · {project.genre}
              </span>
              <StageBadge stage={project.stage} />
              <CompensationBadge type={project.compensation_summary} />
              {!project.applications_open && (
                <span className="inline-flex items-center gap-1 rounded-full border border-white/15 bg-canvas px-2.5 py-0.5 text-[11px] text-muted">
                  <Lock className="h-3 w-3" /> Applications Closed
                </span>
              )}
              {project.status !== "active" && (
                <span className="rounded-full bg-white/10 px-2.5 py-0.5 text-[11px] uppercase text-ink">
                  {project.status}
                </span>
              )}
            </div>
            <h1 className="font-serif text-3xl text-ink sm:text-4xl">{project.title}</h1>
            {project.logline && <p className="max-w-3xl text-base text-ink/90">{project.logline}</p>}
            <div className="flex flex-wrap items-center gap-4 text-xs text-muted">
              <span className="flex items-center gap-1">
                <MapPin className="h-3.5 w-3.5 text-amberfilm" />
                {project.location} ({project.work_mode.replace("_", " ")})
              </span>
              {project.expected_schedule && (
                <span className="flex items-center gap-1">
                  <Calendar className="h-3.5 w-3.5 text-amberfilm" />
                  {project.expected_schedule}
                </span>
              )}
            </div>
          </div>

          {/* Creator & Safety Actions */}
          <div className="flex flex-col items-start gap-2 lg:items-end">
            <Link
              href={`/people/${project.creator.user_id}`}
              className="rounded-xl border border-white/10 bg-canvas p-3 transition hover:border-amberfilm/40"
            >
              <p className="text-[10px] uppercase tracking-wider text-muted">Project Creator</p>
              <p className="text-sm font-semibold text-ink">{project.creator.display_name}</p>
              <div className="mt-1">
                <VerificationBadgeRow badges={project.creator.badges} />
              </div>
            </Link>
            {user && !isCreator && (
              <button
                type="button"
                onClick={() => setReportOpen(true)}
                className="inline-flex items-center gap-1 text-xs text-muted hover:text-terracotta"
              >
                <Flag className="h-3.5 w-3.5" /> Report project
              </button>
            )}
          </div>
        </div>

        {/* Creator Management Bar */}
        {isCreator && (
          <div className="mt-6 flex flex-wrap items-center gap-2 border-t border-white/10 pt-4">
            <button type="button" onClick={handleToggleApplications} className="btn-secondary text-xs">
              {project.applications_open ? "Close Applications" : "Reopen Applications"}
            </button>
            <button type="button" onClick={handleStartProjectChat} className="btn-secondary text-xs">
              <MessageSquare className="h-3.5 w-3.5" />
              Project Crew Chat
            </button>
            {project.status === "active" && (
              <button
                type="button"
                onClick={() => handleMarkStatus("completed")}
                className="btn-secondary text-xs text-sage"
              >
                <CheckCircle2 className="h-3.5 w-3.5" />
                Mark Completed
              </button>
            )}
            <Link href="/people" className="btn-primary text-xs">
              Find & Invite Talent
            </Link>
          </div>
        )}
      </div>

      {/* Main Content Grid */}
      <div className="grid gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          {/* Concept & Details */}
          <div className="card-panel space-y-4 p-6">
            <h2 className="font-serif text-xl text-ink">Story, Concept & Production</h2>
            {project.description && (
              <p className="whitespace-pre-line text-sm leading-relaxed text-ink/85">
                {project.description}
              </p>
            )}
            {project.story_concept && (
              <div className="rounded-lg border border-white/10 bg-canvas p-4">
                <p className="text-xs font-semibold uppercase tracking-wider text-amberfilm">
                  Creative Vision
                </p>
                <p className="mt-1 whitespace-pre-line text-sm text-muted">{project.story_concept}</p>
              </div>
            )}
            {project.budget_summary && (
              <p className="text-xs text-muted">
                <strong className="text-ink">Budget / Support:</strong> {project.budget_summary}
              </p>
            )}
          </div>

          {/* Open Roles */}
          <div className="card-panel space-y-4 p-6">
            <h2 className="font-serif text-xl text-ink">Required Collaborators</h2>
            <div className="space-y-3">
              {project.roles.map((r) => (
                <div
                  key={r.id}
                  className="flex flex-col justify-between gap-3 rounded-xl border border-white/10 bg-canvas p-4 sm:flex-row sm:items-center"
                >
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-sm font-semibold text-ink">
                        {r.role_name} · {r.count_required} needed
                      </span>
                      <CompensationBadge type={r.compensation_type} />
                      <span className="rounded-full border border-white/10 px-2 py-0.5 text-[10px] capitalize text-muted">
                        Exp: {r.experience_requirement}
                      </span>
                    </div>
                    {r.compensation_details && (
                      <p className="text-xs text-amberfilm/90">{r.compensation_details}</p>
                    )}
                    {r.requirements && <p className="text-xs text-muted">{r.requirements}</p>}
                  </div>
                  {!isCreator && project.applications_open && project.status === "active" && (
                    <button
                      type="button"
                      onClick={() => {
                        if (!user) {
                          router.push("/login");
                          return;
                        }
                        setApplyRole(r);
                      }}
                      className="btn-primary shrink-0 text-xs"
                    >
                      Apply for Role
                    </button>
                  )}
                </div>
              ))}
            </div>
          </div>

          {/* Creator Applications Review */}
          {isCreator && (
            <div className="card-panel space-y-4 p-6">
              <div className="flex items-center justify-between">
                <h2 className="font-serif text-xl text-ink">
                  Incoming Applications ({applications.length})
                </h2>
              </div>
              {applications.length === 0 ? (
                <p className="text-xs text-muted">No applications received yet.</p>
              ) : (
                <div className="space-y-3">
                  {applications.map((app) => (
                    <div
                      key={app.id}
                      className="rounded-xl border border-white/10 bg-canvas p-4 space-y-3"
                    >
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <div>
                          <Link
                            href={`/people/${app.applicant_id}`}
                            className="text-sm font-semibold text-ink hover:text-amberfilm"
                          >
                            {app.applicant_name}
                          </Link>
                          <p className="text-xs text-muted">
                            Applied for <strong className="text-ink">{app.role_name}</strong> ·{" "}
                            {app.applicant_location}
                          </p>
                        </div>
                        <span className="rounded-full border border-amberfilm/30 bg-amberfilm/10 px-2.5 py-0.5 text-[11px] font-medium capitalize text-amberfilm">
                          {app.status}
                        </span>
                      </div>
                      <p className="text-xs text-ink/90">{app.introduction}</p>
                      {app.why_interested && (
                        <p className="text-xs text-muted">Why interested: {app.why_interested}</p>
                      )}
                      <div className="flex flex-wrap gap-3 text-[11px] text-muted">
                        {app.availability_note && <span>Availability: {app.availability_note}</span>}
                        {app.compensation_expectation && (
                          <span>Expectation: {app.compensation_expectation}</span>
                        )}
                      </div>
                      <div className="flex flex-wrap gap-2 pt-1">
                        <button
                          type="button"
                          onClick={() => handleApplicationStatus(app.id, "shortlisted")}
                          className="btn-secondary py-1 text-xs"
                        >
                          Shortlist
                        </button>
                        <button
                          type="button"
                          onClick={() => handleApplicationStatus(app.id, "accepted")}
                          className="btn-primary py-1 text-xs"
                        >
                          Accept to Team
                        </button>
                        <button
                          type="button"
                          onClick={() => handleApplicationStatus(app.id, "rejected")}
                          className="rounded-lg border border-terracotta/30 px-3 py-1 text-xs text-terracotta hover:bg-terracotta/10"
                        >
                          Reject
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Sidebar: Team & Terms */}
        <div className="space-y-6">
          <div className="card-panel space-y-3 p-5">
            <h3 className="flex items-center gap-2 text-sm font-semibold text-ink">
              <Users className="h-4 w-4 text-amberfilm" />
              Confirmed Team ({project.collaborators.length})
            </h3>
            {project.collaborators.length === 0 ? (
              <p className="text-xs text-muted">No confirmed crew members yet.</p>
            ) : (
              <div className="space-y-2">
                {project.collaborators.map((c) => (
                  <Link
                    key={c.id}
                    href={`/people/${c.user_id}`}
                    className="flex items-center justify-between rounded-lg border border-white/10 bg-canvas px-3 py-2 text-xs hover:border-amberfilm/40"
                  >
                    <span className="font-medium text-ink">{c.display_name}</span>
                    <span className="text-amberfilm">{c.role_name}</span>
                  </Link>
                ))}
              </div>
            )}
          </div>

          <div className="card-panel space-y-3 p-5">
            <h3 className="flex items-center gap-2 text-sm font-semibold text-ink">
              <ShieldCheck className="h-4 w-4 text-sage" />
              Collaboration Terms Checklist
            </h3>
            <ul className="space-y-1.5 text-xs text-muted">
              <li>• Payment arrangement: {project.compensation_summary}</li>
              <li>
                • Credits guaranteed:{" "}
                {project.terms_checklist?.credits_guaranteed ? "Yes" : "Clarify before accepting"}
              </li>
              <li>
                • Deliverables defined:{" "}
                {project.terms_checklist?.deliverables_defined ? "Yes" : "Clarify before accepting"}
              </li>
            </ul>
            <p className="border-t border-white/10 pt-2 text-[11px] text-muted/80">
              Checklist for transparency only — not a legally binding contract without formal legal
              review.
            </p>
          </div>
        </div>
      </div>

      {/* Apply Modal */}
      {applyRole && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4">
          <form
            onSubmit={handleApply}
            className="card-panel max-h-[90vh] w-full max-w-lg space-y-4 overflow-y-auto p-6"
          >
            <div className="flex items-center justify-between">
              <h3 className="font-serif text-2xl text-ink">Apply as {applyRole.role_name}</h3>
              <button
                type="button"
                onClick={() => setApplyRole(null)}
                className="text-xs text-muted hover:text-ink"
              >
                Close
              </button>
            </div>
            {applyStatusMsg && (
              <p className="rounded-lg bg-terracotta/15 p-2.5 text-xs text-terracotta">
                {applyStatusMsg}
              </p>
            )}
            <div>
              <label className="mb-1 block text-xs text-muted">Introduction *</label>
              <textarea
                required
                minLength={10}
                rows={3}
                value={intro}
                onChange={(e) => setIntro(e.target.value)}
                className="input-field"
                placeholder="Introduce yourself and your relevant work or self-produced samples..."
              />
            </div>
            <div>
              <label className="mb-1 block text-xs text-muted">Why are you interested?</label>
              <textarea
                rows={2}
                value={why}
                onChange={(e) => setWhy(e.target.value)}
                className="input-field"
              />
            </div>
            {user && user.portfolio_items.length > 0 && (
              <div>
                <label className="mb-1.5 block text-xs text-muted">
                  Attach Portfolio Samples
                </label>
                <div className="space-y-1.5">
                  {user.portfolio_items.map((item) => (
                    <label
                      key={item.id}
                      className="flex items-center gap-2 rounded-lg border border-white/10 bg-canvas px-3 py-2 text-xs"
                    >
                      <input
                        type="checkbox"
                        checked={selectedPortfolioIds.includes(item.id)}
                        onChange={(e) =>
                          setSelectedPortfolioIds((prev) =>
                            e.target.checked
                              ? [...prev, item.id]
                              : prev.filter((id) => id !== item.id)
                          )
                        }
                      />
                      <span>{item.title}</span>
                    </label>
                  ))}
                </div>
              </div>
            )}
            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs text-muted">Availability</label>
                <input
                  value={availNote}
                  onChange={(e) => setAvailNote(e.target.value)}
                  className="input-field"
                  placeholder="Weekends / specific dates"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs text-muted">Compensation Expectation</label>
                <input
                  value={compExp}
                  onChange={(e) => setCompExp(e.target.value)}
                  className="input-field"
                  placeholder="e.g., Negotiable / unpaid OK"
                />
              </div>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setApplyRole(null)}
                className="btn-secondary text-xs"
              >
                Cancel
              </button>
              <button type="submit" className="btn-primary text-xs">
                Submit Application
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Report Modal */}
      {reportOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4">
          <form onSubmit={handleReport} className="card-panel w-full max-w-md space-y-4 p-6">
            <h3 className="font-serif text-xl text-ink">Report Project</h3>
            <div>
              <label className="mb-1 block text-xs text-muted">Reason</label>
              <select
                value={reportReason}
                onChange={(e) => setReportReason(e.target.value)}
                className="input-field"
              >
                <option value="Misleading payment or unpaid terms">
                  Misleading payment or unpaid terms
                </option>
                <option value="Suspected fake casting / scam">Suspected fake casting / scam</option>
                <option value="Harassment or unsafe conditions">Harassment or unsafe conditions</option>
                <option value="Spam">Spam</option>
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs text-muted">Details</label>
              <textarea
                rows={3}
                value={reportDetails}
                onChange={(e) => setReportDetails(e.target.value)}
                className="input-field"
                placeholder="Describe what looks misleading or unsafe..."
              />
            </div>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setReportOpen(false)}
                className="btn-secondary text-xs"
              >
                Cancel
              </button>
              <button type="submit" className="btn-primary text-xs">
                Submit Report
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
