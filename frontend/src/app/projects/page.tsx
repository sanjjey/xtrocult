"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { Loader2, Lock, MapPin, Plus, Search } from "lucide-react";
import { apiFetchCached, buildQuery, getCachedData } from "@/lib/api";
import { ClientOnly } from "@/components/ClientOnly";
import {
  CREATIVE_ROLES,
  PROJECT_CATEGORIES,
  PROJECT_GENRES,
  PROJECT_STAGES,
  type Project,
} from "@/lib/types";
import { CompensationBadge, StageBadge } from "@/components/Badges";

export default function ExploreProjectsPage() {
  const [projects, setProjects] = useState<Project[]>(() => getCachedData<Project[]>("/api/projects") || []);
  const [loading, setLoading] = useState(() => !getCachedData("/api/projects"));
  const [slowNotice, setSlowNotice] = useState(false);
  const [q, setQ] = useState("");
  const [category, setCategory] = useState("");
  const [genre, setGenre] = useState("");
  const [location, setLocation] = useState("");
  const [role, setRole] = useState("");
  const [compensation, setCompensation] = useState("");
  const [stage, setStage] = useState("");

  const loadProjects = useCallback(async () => {
    const qs = buildQuery({ q, category, genre, location, role, compensation, stage });
    const path = `/api/projects${qs}`;
    const cached = getCachedData<Project[]>(path);
    if (cached) {
      setProjects(cached);
      setLoading(false);
    } else {
      setLoading(true);
    }
    const timer = setTimeout(() => setSlowNotice(true), 3000);
    try {
      const data = await apiFetchCached<Project[]>(path, { auth: false });
      setProjects(data);
    } catch {
      if (!cached) setProjects([]);
    } finally {
      clearTimeout(timer);
      setLoading(false);
      setSlowNotice(false);
    }
  }, [q, category, genre, location, role, compensation, stage]);

  useEffect(() => {
    loadProjects();
  }, [loadProjects]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <h1 className="font-serif text-3xl font-bold text-ink">Explore Projects</h1>
          <p className="text-sm text-muted">
            Discover indie films, music videos, and creative shoots looking for collaborators.
          </p>
        </div>
        <Link href="/projects/new" className="btn-primary">
          <Plus className="h-4 w-4" />
          Publish Project
        </Link>
      </div>

      {/* Filters */}
      <ClientOnly fallback={<div className="card-panel h-24 animate-pulse p-4" />}>
        <div className="card-panel grid gap-3 p-4 sm:grid-cols-2 lg:grid-cols-4">
          <div className="relative lg:col-span-2">
            <Search className="absolute left-3 top-3 h-4 w-4 text-muted" />
            <input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Search by title, logline, concept, or role..."
              className="input-field pl-9"
            />
          </div>
          <input
            value={location}
            onChange={(e) => setLocation(e.target.value)}
            placeholder="Location (e.g., Chennai)"
            className="input-field"
          />
          <select value={role} onChange={(e) => setRole(e.target.value)} className="input-field">
            <option value="">All Required Roles</option>
            {CREATIVE_ROLES.map((r) => (
              <option key={r} value={r}>
                {r}
              </option>
            ))}
          </select>

          <select value={category} onChange={(e) => setCategory(e.target.value)} className="input-field">
            <option value="">All Categories</option>
            {PROJECT_CATEGORIES.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
          <select value={genre} onChange={(e) => setGenre(e.target.value)} className="input-field">
            <option value="">All Genres</option>
            {PROJECT_GENRES.map((g) => (
              <option key={g} value={g}>
                {g}
              </option>
            ))}
          </select>
          <select value={stage} onChange={(e) => setStage(e.target.value)} className="input-field">
            <option value="">All Stages</option>
            {PROJECT_STAGES.map((s) => (
              <option key={s.value} value={s.value}>
                {s.label}
              </option>
            ))}
          </select>
          <select
            value={compensation}
            onChange={(e) => setCompensation(e.target.value)}
            className="input-field"
          >
            <option value="">Any Compensation</option>
            <option value="paid">Paid Role</option>
            <option value="negotiable">Negotiable</option>
            <option value="unpaid">Credit / Passion</option>
          </select>
        </div>
      </ClientOnly>

      {/* Results */}
      {loading && projects.length === 0 ? (
        <div className="space-y-4">
          {slowNotice && (
            <div className="flex items-center gap-2 rounded-xl border border-amberfilm/30 bg-amberfilm/10 px-4 py-2.5 text-xs text-amberfilm">
              <Loader2 className="h-4 w-4 animate-spin" />
              Loading projects (free server may take ~20s on initial cold start)...
            </div>
          )}
          <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
            {[1, 2, 3].map((i) => (
              <div key={i} className="card-panel h-60 animate-pulse p-5" />
            ))}
          </div>
        </div>
      ) : projects.length === 0 ? (
        <div className="card-panel p-10 text-center text-sm text-muted">
          No projects match these filters. Try clearing a filter or publish a new project.
        </div>
      ) : (
        <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
          {projects.map((p) => (
            <Link
              key={p.id}
              href={`/projects/${p.id}`}
              className="card-panel group flex flex-col justify-between p-5 transition hover:border-amberfilm/40"
            >
              <div className="space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold uppercase tracking-wider text-amberfilm">
                    {p.category} · {p.genre}
                  </span>
                  <div className="flex items-center gap-1.5">
                    {p.visibility !== "public" && (
                      <span className="inline-flex items-center gap-1 rounded-full border border-terracotta/40 bg-terracotta/15 px-2.5 py-0.5 text-xs capitalize text-terracotta">
                        <Lock className="h-3 w-3" /> {p.visibility.replace("_", " ")}
                      </span>
                    )}
                    <StageBadge stage={p.stage} />
                  </div>
                </div>
                <h2 className="text-lg font-semibold text-ink group-hover:text-amberfilm">
                  {p.title}
                </h2>
                <p className="line-clamp-2 text-xs leading-relaxed text-muted">
                  {p.logline || p.description}
                </p>

                <div className="space-y-1.5 pt-1">
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-muted">
                    Open Roles
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {p.roles.map((r) => (
                      <span
                        key={r.id}
                        className="rounded-md border border-white/10 bg-canvas px-2.5 py-1 text-xs font-medium text-ink"
                      >
                        {r.role_name} ({r.count_required})
                      </span>
                    ))}
                  </div>
                </div>
              </div>

              <div className="mt-5 space-y-2 border-t border-white/10 pt-3">
                <div className="flex items-center justify-between gap-2 text-xs text-muted">
                  <span className="flex items-center gap-1 truncate">
                    <MapPin className="h-3.5 w-3.5 shrink-0 text-amberfilm" />
                    {p.location}
                  </span>
                  <CompensationBadge type={p.compensation_summary} />
                </div>
                <div className="flex items-center justify-between text-xs text-muted">
                  <span>By {p.creator.display_name}</span>
                  <span>{p.applications_count} applications</span>
                </div>
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
