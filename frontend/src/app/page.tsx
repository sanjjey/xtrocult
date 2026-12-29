"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import {
  ArrowRight,
  Clapperboard,
  Film,
  Loader2,
  MapPin,
  ShieldAlert,
  Sparkles,
  Users,
} from "lucide-react";
import { apiFetchCached, getCachedData } from "@/lib/api";
import type { ProfileSummary, Project } from "@/lib/types";
import {
  AvailabilityBadge,
  CompensationBadge,
  ExperienceBadge,
  StageBadge,
  VerificationBadgeRow,
} from "@/components/Badges";

export default function HomePage() {
  const [projects, setProjects] = useState<Project[]>(() => getCachedData<Project[]>("/api/projects")?.slice(0, 6) || []);
  const [people, setPeople] = useState<ProfileSummary[]>(() => {
    const cached = getCachedData<ProfileSummary[]>("/api/profiles");
    return cached ? cached.filter((p) => !p.roles.includes("Producer") || p.portfolio_count > 0).slice(0, 6) : [];
  });
  const [loading, setLoading] = useState(() => !getCachedData("/api/projects"));
  const [slowNotice, setSlowNotice] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => setSlowNotice(true), 3000);
    Promise.all([
      apiFetchCached<Project[]>("/api/projects", { auth: false }, (cached) => {
        setProjects(cached.slice(0, 6));
        setLoading(false);
      }),
      apiFetchCached<ProfileSummary[]>("/api/profiles", { auth: false }, (cached) => {
        setPeople(cached.filter((p) => !p.roles.includes("Producer") || p.portfolio_count > 0).slice(0, 6));
      }),
    ])
      .then(([projData, peopleData]) => {
        setProjects(projData.slice(0, 6));
        setPeople(peopleData.filter((p) => !p.roles.includes("Producer") || p.portfolio_count > 0).slice(0, 6));
      })
      .catch(() => {})
      .finally(() => {
        clearTimeout(timer);
        setLoading(false);
        setSlowNotice(false);
      });
    return () => clearTimeout(timer);
  }, []);

  return (
    <div className="space-y-14">
      {/* Editorial Hero */}
      <section className="relative overflow-hidden rounded-2xl border border-white/10 bg-gradient-to-br from-[#161920] via-surface to-[#191410] p-8 sm:p-12">
        <div className="flex flex-col justify-between gap-8 lg:flex-row lg:items-center">
          <div className="max-w-3xl space-y-5">
            <div className="inline-flex items-center gap-2 rounded-full border border-amberfilm/30 bg-amberfilm/10 px-3 py-1 text-xs font-medium text-amberfilm">
              <Sparkles className="h-3.5 w-3.5" />
              Chennai Independent Filmmaking Community · Release 1
            </div>
            <h1 className="font-serif text-3xl font-bold leading-snug tracking-tight text-ink sm:text-5xl">
              Where emerging creative minds find the people they need to bring their ideas to life.
            </h1>
            <p className="max-w-2xl text-base leading-relaxed text-muted">
              Project-first collaboration for directors, actors, cinematographers, editors, writers,
              and music directors. Transparent terms, beginner-friendly portfolios, and zero fake
              casting clutter.
            </p>
            <div className="flex flex-wrap gap-3 pt-2">
              <Link href="/projects" className="btn-primary">
                <Clapperboard className="h-4 w-4" />
                Explore Active Projects
              </Link>
              <Link href="/projects/new" className="btn-secondary">
                Publish a Project
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link href="/people" className="btn-secondary">
                <Users className="h-4 w-4" />
                Discover Talent
              </Link>
            </div>
          </div>
          <div className="hidden shrink-0 items-center justify-center lg:flex">
            <div className="rounded-2xl border border-amberfilm/20 bg-canvas/70 p-6 shadow-2xl">
              <img
                src="/logo.png"
                alt="Xtrocult Emblem"
                className="h-36 w-36 object-contain"
              />
            </div>
          </div>
        </div>

        <div className="mt-10 grid gap-4 border-t border-white/10 pt-6 sm:grid-cols-3">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-amberfilm">
              Project-First Discovery
            </p>
            <p className="mt-1 text-xs text-muted">
              Every listing states stage, exact open roles, shoot location, and schedule upfront.
            </p>
          </div>
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-amberfilm">
              Transparent Terms
            </p>
            <p className="mt-1 text-xs text-muted">
              Paid roles, credit-only passion shoots, or negotiable terms clearly tagged per role.
            </p>
          </div>
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-amberfilm">
              Beginners Welcome
            </p>
            <p className="mt-1 text-xs text-muted">
              Showcase self-produced monologues, sketches, and test reels without prior studio credits.
            </p>
          </div>
        </div>
      </section>

      {/* Active Projects */}
      <section className="space-y-5">
        <div className="flex items-end justify-between">
          <div>
            <h2 className="font-serif text-2xl font-bold text-ink">Active Productions & Concepts</h2>
            <p className="text-sm text-muted">Projects currently seeking collaborators in Chennai & remote.</p>
          </div>
          <Link href="/projects" className="text-xs font-semibold text-amberfilm hover:underline">
            View all projects →
          </Link>
        </div>

        {loading && projects.length === 0 ? (
          <div className="space-y-4">
            {slowNotice && (
              <div className="flex items-center gap-2 rounded-xl border border-amberfilm/30 bg-amberfilm/10 px-4 py-2.5 text-xs text-amberfilm">
                <Loader2 className="h-4 w-4 animate-spin" />
                Waking up backend server (free-tier cold start can take ~20–30s on first visit)...
              </div>
            )}
            <div className="grid gap-5 md:grid-cols-3">
              {[1, 2, 3].map((i) => (
                <div key={i} className="card-panel h-56 animate-pulse p-5" />
              ))}
            </div>
          </div>
        ) : projects.length === 0 ? (
          <div className="card-panel p-8 text-center text-sm text-muted">
            No active projects yet.{" "}
            <Link href="/projects/new" className="text-amberfilm underline">
              Publish the first project
            </Link>
            .
          </div>
        ) : (
          <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
            {projects.map((project) => (
              <Link
                key={project.id}
                href={`/projects/${project.id}`}
                className="card-panel group flex flex-col justify-between p-5 transition hover:border-amberfilm/40"
              >
                <div className="space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-xs font-semibold uppercase tracking-wider text-amberfilm">
                      {project.category} · {project.genre}
                    </span>
                    <StageBadge stage={project.stage} />
                  </div>
                  <h3 className="text-lg font-semibold text-ink group-hover:text-amberfilm">
                    {project.title}
                  </h3>
                  <p className="line-clamp-2 text-xs leading-relaxed text-muted">
                    {project.logline || project.description}
                  </p>
                  <div className="flex flex-wrap gap-1.5 pt-1">
                    {project.roles.slice(0, 3).map((r) => (
                      <span
                        key={r.id}
                        className="rounded-md border border-white/10 bg-canvas px-2.5 py-1 text-xs font-medium text-ink"
                      >
                        {r.role_name}
                      </span>
                    ))}
                    {project.roles.length > 3 && (
                      <span className="self-center text-xs text-muted">
                        +{project.roles.length - 3} more
                      </span>
                    )}
                  </div>
                </div>

                <div className="mt-5 flex items-center justify-between gap-2 border-t border-white/10 pt-3 text-xs text-muted">
                  <span className="flex items-center gap-1 truncate">
                    <MapPin className="h-3.5 w-3.5 shrink-0 text-amberfilm" />
                    {project.location}
                  </span>
                  <CompensationBadge type={project.compensation_summary} />
                </div>
              </Link>
            ))}
          </div>
        )}
      </section>

      {/* Emerging Talent Spotlight */}
      <section className="space-y-5">
        <div className="flex items-end justify-between">
          <div>
            <h2 className="font-serif text-2xl font-bold text-ink">Emerging Talent & Crew</h2>
            <p className="text-sm text-muted">
              Multi-role creators open for short films, music videos, and indie shoots.
            </p>
          </div>
          <Link href="/people" className="text-xs font-semibold text-amberfilm hover:underline">
            Explore all talent →
          </Link>
        </div>

        <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
          {people.map((person) => (
            <Link
              key={person.user_id}
              href={`/people/${person.user_id}`}
              className="card-panel flex flex-col justify-between p-5 transition hover:border-amberfilm/40"
            >
              <div className="space-y-3">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h3 className="text-base font-semibold text-ink">{person.display_name}</h3>
                    <p className="text-xs text-muted">{person.location}</p>
                  </div>
                  <ExperienceBadge level={person.experience_level} />
                </div>
                <p className="line-clamp-2 text-xs leading-relaxed text-ink/85">
                  {person.headline || person.bio}
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {person.roles.map((role) => (
                    <span
                      key={role}
                      className="rounded-md bg-amberfilm/10 px-2.5 py-1 text-xs font-medium text-amberfilm"
                    >
                      {role}
                    </span>
                  ))}
                </div>
              </div>

              <div className="mt-4 space-y-2.5 border-t border-white/10 pt-3">
                <VerificationBadgeRow badges={person.badges} />
                <div className="flex items-center justify-between gap-2 text-xs text-muted">
                  <span className="flex items-center gap-1">
                    <Film className="h-3.5 w-3.5" /> {person.portfolio_count} samples
                  </span>
                  <AvailabilityBadge availability={person.availability} />
                </div>
              </div>
            </Link>
          ))}
        </div>
      </section>

      {/* Community Trust Charter */}
      <section className="card-panel flex flex-col items-start justify-between gap-4 p-6 sm:flex-row sm:items-center">
        <div className="flex items-start gap-3">
          <ShieldAlert className="mt-0.5 h-5 w-5 shrink-0 text-amberfilm" />
          <div>
            <h3 className="text-sm font-semibold text-ink">Safe, Transparent Collaboration</h3>
            <p className="mt-1 text-xs text-muted">
              Identity verification is kept distinct from professional credits. Report suspicious
              listings or unclear unpaid terms directly from any project or profile page.
            </p>
          </div>
        </div>
        <Link href="/register" className="btn-secondary shrink-0 text-xs">
          Create Free Profile
        </Link>
      </section>
    </div>
  );
}
