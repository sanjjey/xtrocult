"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { Film, Loader2, MapPin, Search } from "lucide-react";
import { apiFetchCached, buildQuery, getCachedData } from "@/lib/api";
import { ClientOnly } from "@/components/ClientOnly";
import { CREATIVE_ROLES, PROJECT_GENRES, type ProfileSummary } from "@/lib/types";
import { AvailabilityBadge, ExperienceBadge, VerificationBadgeRow } from "@/components/Badges";

export default function ExplorePeoplePage() {
  const [people, setPeople] = useState<ProfileSummary[]>(() => getCachedData<ProfileSummary[]>("/api/profiles") || []);
  const [loading, setLoading] = useState(() => !getCachedData("/api/profiles"));
  const [slowNotice, setSlowNotice] = useState(false);
  const [q, setQ] = useState("");
  const [role, setRole] = useState("");
  const [skill, setSkill] = useState("");
  const [location, setLocation] = useState("");
  const [experienceLevel, setExperienceLevel] = useState("");
  const [genre, setGenre] = useState("");
  const [availability, setAvailability] = useState("");
  const [compensation, setCompensation] = useState("");

  const loadPeople = useCallback(async () => {
    const qs = buildQuery({
      q,
      role,
      skill,
      location,
      experience_level: experienceLevel,
      genre,
      availability,
      compensation,
    });
    const path = `/api/profiles${qs}`;
    const cached = getCachedData<ProfileSummary[]>(path);
    if (cached) {
      setPeople(cached);
      setLoading(false);
    } else {
      setLoading(true);
    }
    const timer = setTimeout(() => setSlowNotice(true), 3000);
    try {
      const data = await apiFetchCached<ProfileSummary[]>(path);
      setPeople(data);
    } catch {
      if (!cached) setPeople([]);
    } finally {
      clearTimeout(timer);
      setLoading(false);
      setSlowNotice(false);
    }
  }, [q, role, skill, location, experienceLevel, genre, availability, compensation]);

  useEffect(() => {
    loadPeople();
  }, [loadPeople]);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-serif text-3xl font-bold text-ink">Explore Creative Talent</h1>
        <p className="text-sm text-muted">
          Find directors, actors, cinematographers, editors, and musicians by role, location,
          availability, and collaboration terms.
        </p>
      </div>

      {/* Filters */}
      <ClientOnly fallback={<div className="card-panel h-24 animate-pulse p-4" />}>
        <div className="card-panel grid gap-3 p-4 sm:grid-cols-2 lg:grid-cols-4">
          <div className="relative lg:col-span-2">
            <Search className="absolute left-3 top-3 h-4 w-4 text-muted" />
            <input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Search name, bio, skills, or specializations..."
              className="input-field pl-9"
            />
          </div>
          <select value={role} onChange={(e) => setRole(e.target.value)} className="input-field">
            <option value="">All Roles</option>
            {CREATIVE_ROLES.map((r) => (
              <option key={r} value={r}>
                {r}
              </option>
            ))}
          </select>
          <input
            value={location}
            onChange={(e) => setLocation(e.target.value)}
            placeholder="Location (e.g., Chennai)"
            className="input-field"
          />

          <input
            value={skill}
            onChange={(e) => setSkill(e.target.value)}
            placeholder="Skill (e.g., Sony FX3, Tamil Diction)"
            className="input-field"
          />
          <select value={genre} onChange={(e) => setGenre(e.target.value)} className="input-field">
            <option value="">All Preferred Genres</option>
            {PROJECT_GENRES.map((g) => (
              <option key={g} value={g}>
                {g}
              </option>
            ))}
          </select>
          <select
            value={experienceLevel}
            onChange={(e) => setExperienceLevel(e.target.value)}
            className="input-field"
          >
            <option value="">Any Experience Level</option>
            <option value="beginner">Beginner Friendly</option>
            <option value="intermediate">Intermediate</option>
            <option value="experienced">Expert / Pro</option>
          </select>
          <div className="grid grid-cols-2 gap-2">
            <select
              value={availability}
              onChange={(e) => setAvailability(e.target.value)}
              className="input-field"
            >
              <option value="">Availability</option>
              <option value="available">Available Now</option>
              <option value="selectively_available">Selective</option>
              <option value="unavailable">Unavailable</option>
            </select>
            <select
              value={compensation}
              onChange={(e) => setCompensation(e.target.value)}
              className="input-field"
            >
              <option value="">Terms</option>
              <option value="paid">Paid Role</option>
              <option value="negotiable">Negotiable</option>
              <option value="unpaid">Credit / Passion</option>
            </select>
          </div>
        </div>
      </ClientOnly>

      {/* Results */}
      {loading && people.length === 0 ? (
        <div className="space-y-4">
          {slowNotice && (
            <div className="flex items-center gap-2 rounded-xl border border-amberfilm/30 bg-amberfilm/10 px-4 py-2.5 text-xs text-amberfilm">
              <Loader2 className="h-4 w-4 animate-spin" />
              Loading talent directory (free server may take ~20s on initial cold start)...
            </div>
          )}
          <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
            {[1, 2, 3].map((i) => (
              <div key={i} className="card-panel h-56 animate-pulse p-5" />
            ))}
          </div>
        </div>
      ) : people.length === 0 ? (
        <div className="card-panel p-10 text-center text-sm text-muted">
          No creators match these filters.
        </div>
      ) : (
        <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
          {people.map((person) => (
            <Link
              key={person.user_id}
              href={`/people/${person.user_id}`}
              className="card-panel flex flex-col justify-between p-5 transition hover:border-amberfilm/40"
            >
              <div className="space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h2 className="text-base font-semibold text-ink">{person.display_name}</h2>
                    <p className="flex items-center gap-1 text-xs text-muted">
                      <MapPin className="h-3.5 w-3.5 text-amberfilm" />
                      {person.location}
                    </p>
                  </div>
                  <ExperienceBadge level={person.experience_level} />
                </div>
                <p className="line-clamp-2 text-xs leading-relaxed text-ink/85">
                  {person.headline || person.bio}
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {person.roles.map((r) => (
                    <span
                      key={r}
                      className="rounded-md bg-amberfilm/10 px-2.5 py-1 text-xs font-medium text-amberfilm"
                    >
                      {r}
                    </span>
                  ))}
                </div>
                {person.skills.length > 0 && (
                  <p className="line-clamp-1 text-xs text-muted">
                    Skills: {person.skills.join(" · ")}
                  </p>
                )}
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
      )}
    </div>
  );
}
