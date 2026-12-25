"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { apiFetch } from "@/lib/api";
import { useAuth } from "@/components/AuthProvider";
import type { Application, Invitation } from "@/lib/types";

export default function InvitationsAndApplicationsPage() {
  const { user, refreshNotifications } = useAuth();
  const [receivedInv, setReceivedInv] = useState<Invitation[]>([]);
  const [sentInv, setSentInv] = useState<Invitation[]>([]);
  const [myApps, setMyApps] = useState<Application[]>([]);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState<"received" | "sent" | "applications">("received");

  const loadAll = useCallback(async () => {
    if (!user) {
      setLoading(false);
      return;
    }
    setLoading(true);
    try {
      const [invData, appsData] = await Promise.all([
        apiFetch<{ received: Invitation[]; sent: Invitation[] }>("/api/invitations/me"),
        apiFetch<Application[]>("/api/applications/me"),
      ]);
      setReceivedInv(invData.received);
      setSentInv(invData.sent);
      setMyApps(appsData);
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const respondInvitation = async (id: number, status: string) => {
    const responseNote =
      status === "info_requested"
        ? window.prompt("Optional note / question for the creator:") || ""
        : "";
    await apiFetch(`/api/invitations/${id}`, {
      method: "PATCH",
      body: JSON.stringify({ status, response_note: responseNote }),
    });
    await loadAll();
    await refreshNotifications();
  };

  if (!user) {
    return (
      <div className="card-panel mx-auto max-w-lg p-8 text-center">
        <h1 className="font-serif text-2xl text-ink">Sign in to manage invitations & applications</h1>
        <Link href="/login" className="btn-primary mt-4">
          Sign in
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-serif text-3xl text-ink">Invitations & Applications</h1>
        <p className="text-sm text-muted">
          Respond to direct collaboration invites and track your project applications.
        </p>
      </div>

      <div className="flex flex-wrap gap-2 border-b border-white/10 pb-3">
        <button
          type="button"
          onClick={() => setTab("received")}
          className={`rounded-lg px-3.5 py-1.5 text-xs font-medium ${
            tab === "received" ? "bg-amberfilm text-canvas" : "bg-surface text-muted"
          }`}
        >
          Received Invitations ({receivedInv.length})
        </button>
        <button
          type="button"
          onClick={() => setTab("applications")}
          className={`rounded-lg px-3.5 py-1.5 text-xs font-medium ${
            tab === "applications" ? "bg-amberfilm text-canvas" : "bg-surface text-muted"
          }`}
        >
          My Applications ({myApps.length})
        </button>
        <button
          type="button"
          onClick={() => setTab("sent")}
          className={`rounded-lg px-3.5 py-1.5 text-xs font-medium ${
            tab === "sent" ? "bg-amberfilm text-canvas" : "bg-surface text-muted"
          }`}
        >
          Sent Invitations ({sentInv.length})
        </button>
      </div>

      {loading ? (
        <div className="card-panel h-44 animate-pulse p-6" />
      ) : tab === "received" ? (
        receivedInv.length === 0 ? (
          <div className="card-panel p-8 text-center text-sm text-muted">
            No invitations received yet.
          </div>
        ) : (
          <div className="space-y-3">
            {receivedInv.map((inv) => (
              <div key={inv.id} className="card-panel space-y-3 p-5">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <Link
                      href={`/projects/${inv.project_id}`}
                      className="text-base font-semibold text-ink hover:text-amberfilm"
                    >
                      {inv.project_title}
                    </Link>
                    <p className="text-xs text-muted">
                      From {inv.sender_name} · Role:{" "}
                      <span className="text-amberfilm">{inv.role_name}</span>
                    </p>
                  </div>
                  <span className="rounded-full border border-white/15 px-2.5 py-0.5 text-[11px] capitalize text-ink">
                    {inv.status.replace("_", " ")}
                  </span>
                </div>
                <p className="text-xs text-ink/90">{inv.message}</p>
                {inv.status === "pending" && (
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => respondInvitation(inv.id, "accepted")}
                      className="btn-primary py-1.5 text-xs"
                    >
                      Accept Collaboration
                    </button>
                    <button
                      type="button"
                      onClick={() => respondInvitation(inv.id, "info_requested")}
                      className="btn-secondary py-1.5 text-xs"
                    >
                      Request More Info
                    </button>
                    <button
                      type="button"
                      onClick={() => respondInvitation(inv.id, "declined")}
                      className="rounded-lg border border-terracotta/30 px-3 py-1.5 text-xs text-terracotta hover:bg-terracotta/10"
                    >
                      Decline
                    </button>
                  </div>
                )}
              </div>
            ))}
          </div>
        )
      ) : tab === "applications" ? (
        myApps.length === 0 ? (
          <div className="card-panel p-8 text-center text-sm text-muted">
            You haven&apos;t applied to any projects yet.{" "}
            <Link href="/projects" className="text-amberfilm underline">
              Explore projects
            </Link>
          </div>
        ) : (
          <div className="space-y-3">
            {myApps.map((app) => (
              <div key={app.id} className="card-panel space-y-2 p-5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <Link
                      href={`/projects/${app.project_id}`}
                      className="text-base font-semibold text-ink hover:text-amberfilm"
                    >
                      {app.project_title}
                    </Link>
                    <p className="text-xs text-muted">Role: {app.role_name}</p>
                  </div>
                  <span
                    className={`rounded-full border px-2.5 py-0.5 text-[11px] font-medium capitalize ${
                      app.status === "accepted"
                        ? "border-sage/40 bg-sage/15 text-sage"
                        : app.status === "rejected"
                          ? "border-terracotta/40 bg-terracotta/15 text-terracotta"
                          : "border-amberfilm/40 bg-amberfilm/15 text-amberfilm"
                    }`}
                  >
                    {app.status}
                  </span>
                </div>
                <p className="text-xs text-muted">{app.introduction}</p>
              </div>
            ))}
          </div>
        )
      ) : sentInv.length === 0 ? (
        <div className="card-panel p-8 text-center text-sm text-muted">
          No invitations sent yet. Visit{" "}
          <Link href="/people" className="text-amberfilm underline">
            Explore People
          </Link>{" "}
          to invite collaborators.
        </div>
      ) : (
        <div className="space-y-3">
          {sentInv.map((inv) => (
            <div key={inv.id} className="card-panel space-y-2 p-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <p className="text-sm font-semibold text-ink">
                    To {inv.recipient_name} · {inv.role_name}
                  </p>
                  <Link
                    href={`/projects/${inv.project_id}`}
                    className="text-xs text-amberfilm hover:underline"
                  >
                    {inv.project_title}
                  </Link>
                </div>
                <span className="rounded-full border border-white/15 px-2.5 py-0.5 text-[11px] capitalize text-ink">
                  {inv.status.replace("_", " ")}
                </span>
              </div>
              <p className="text-xs text-muted">{inv.message}</p>
              {inv.response_note && (
                <p className="text-xs text-amberfilm">Response: {inv.response_note}</p>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
