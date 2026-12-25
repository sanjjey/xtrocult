"use client";

import { useCallback, useEffect, useState } from "react";
import { ShieldCheck } from "lucide-react";
import { apiFetch } from "@/lib/api";
import { useAuth } from "@/components/AuthProvider";
import type { ReportItem, VerificationRequestItem } from "@/lib/types";

interface AdminOverview {
  total_users: number;
  suspended_users: number;
  total_projects: number;
  active_projects: number;
  total_applications: number;
  formed_collaborations: number;
  open_reports: number;
  pending_verifications: number;
}

export default function AdminDashboardPage() {
  const { user } = useAuth();
  const [overview, setOverview] = useState<AdminOverview | null>(null);
  const [reports, setReports] = useState<ReportItem[]>([]);
  const [verifications, setVerifications] = useState<VerificationRequestItem[]>([]);

  const loadAdmin = useCallback(async () => {
    if (!user?.is_admin) return;
    const [ov, reps, vers] = await Promise.all([
      apiFetch<AdminOverview>("/api/admin/overview"),
      apiFetch<ReportItem[]>("/api/admin/reports"),
      apiFetch<VerificationRequestItem[]>("/api/admin/verifications"),
    ]);
    setOverview(ov);
    setReports(reps);
    setVerifications(vers);
  }, [user]);

  useEffect(() => {
    loadAdmin();
  }, [loadAdmin]);

  if (!user?.is_admin) {
    return (
      <div className="card-panel mx-auto max-w-lg p-8 text-center text-sm text-terracotta">
        Admin moderation privileges required. (Demo admin: admin@xtrocult.in)
      </div>
    );
  }

  const resolveReport = async (id: number, status: string, action: string) => {
    await apiFetch(`/api/admin/reports/${id}`, {
      method: "PATCH",
      body: JSON.stringify({ status, action, admin_notes: `Action: ${action}` }),
    });
    await loadAdmin();
  };

  const reviewVerification = async (id: number, status: string) => {
    await apiFetch(`/api/admin/verifications/${id}`, {
      method: "PATCH",
      body: JSON.stringify({ status }),
    });
    await loadAdmin();
  };

  return (
    <div className="space-y-8">
      <div className="flex items-center gap-3">
        <ShieldCheck className="h-7 w-7 text-amberfilm" />
        <div>
          <h1 className="font-serif text-3xl text-ink">Trust & Safety Moderation</h1>
          <p className="text-sm text-muted">
            Monitor collaborations, resolve safety reports, and review identity verifications.
          </p>
        </div>
      </div>

      {overview && (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div className="card-panel p-4">
            <p className="text-xs text-muted">Formed Collaborations (Primary Metric)</p>
            <p className="mt-1 text-2xl font-bold text-sage">{overview.formed_collaborations}</p>
          </div>
          <div className="card-panel p-4">
            <p className="text-xs text-muted">Active Projects / Total</p>
            <p className="mt-1 text-2xl font-bold text-ink">
              {overview.active_projects} / {overview.total_projects}
            </p>
          </div>
          <div className="card-panel p-4">
            <p className="text-xs text-muted">Open Safety Reports</p>
            <p className="mt-1 text-2xl font-bold text-terracotta">{overview.open_reports}</p>
          </div>
          <div className="card-panel p-4">
            <p className="text-xs text-muted">Pending Verifications</p>
            <p className="mt-1 text-2xl font-bold text-amberfilm">
              {overview.pending_verifications}
            </p>
          </div>
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-2">
        {/* Reports */}
        <div className="card-panel space-y-4 p-6">
          <h2 className="font-serif text-xl text-ink">Reported Content ({reports.length})</h2>
          {reports.map((r) => (
            <div key={r.id} className="rounded-xl border border-white/10 bg-canvas p-4 space-y-2">
              <div className="flex items-center justify-between text-xs">
                <span className="font-semibold uppercase text-amberfilm">
                  {r.target_type} #{r.target_id}
                </span>
                <span className="capitalize text-muted">{r.status}</span>
              </div>
              <p className="text-sm font-medium text-ink">{r.reason}</p>
              {r.details && <p className="text-xs text-muted">{r.details}</p>}
              {r.status === "open" && (
                <div className="flex flex-wrap gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => resolveReport(r.id, "dismissed", "none")}
                    className="btn-secondary py-1 text-xs"
                  >
                    Dismiss
                  </button>
                  {r.target_type === "project" ? (
                    <button
                      type="button"
                      onClick={() => resolveReport(r.id, "resolved", "remove_project")}
                      className="rounded-lg border border-terracotta/40 px-3 py-1 text-xs text-terracotta"
                    >
                      Remove Project
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => resolveReport(r.id, "resolved", "suspend_user")}
                      className="rounded-lg border border-terracotta/40 px-3 py-1 text-xs text-terracotta"
                    >
                      Suspend User
                    </button>
                  )}
                </div>
              )}
            </div>
          ))}
        </div>

        {/* Verification Requests */}
        <div className="card-panel space-y-4 p-6">
          <h2 className="font-serif text-xl text-ink">
            Verification Requests ({verifications.length})
          </h2>
          {verifications.map((v) => (
            <div key={v.id} className="rounded-xl border border-white/10 bg-canvas p-4 space-y-2">
              <div className="flex items-center justify-between text-xs">
                <span className="font-semibold uppercase text-amberfilm">
                  User #{v.user_id} · {v.verification_type}
                </span>
                <span className="capitalize text-muted">{v.status}</span>
              </div>
              {v.note && <p className="text-xs text-ink">{v.note}</p>}
              {v.evidence_url && <p className="text-xs text-muted">Evidence: {v.evidence_url}</p>}
              {v.status === "pending" && (
                <div className="flex gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => reviewVerification(v.id, "approved")}
                    className="btn-primary py-1 text-xs"
                  >
                    Approve Badge
                  </button>
                  <button
                    type="button"
                    onClick={() => reviewVerification(v.id, "rejected")}
                    className="btn-secondary py-1 text-xs"
                  >
                    Reject
                  </button>
                </div>
              )}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
