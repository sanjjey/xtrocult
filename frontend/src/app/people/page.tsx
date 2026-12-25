"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { Film, MapPin, Search } from "lucide-react";
import { apiFetch, buildQuery } from "@/lib/api";
import { ClientOnly } from "@/components/ClientOnly";
import { CREATIVE_ROLES, PROJECT_GENRES, type ProfileSummary } from "@/lib/types";
import { VerificationBadgeRow } from "@/components/Badges";

export default function ExplorePeoplePage() {
  const [people, setPeople] = useState<ProfileSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [q, setQ] = useState("");
  const [role, setRole] = useState("");
  const [skill, setSkill] = useState("");
  const [location, setLocation] = useState("");
  const [experienceLevel, setExperienceLevel] = useState("");
  const [genre, setGenre] = useState("");
  const [availability, setAvailability] = useState("");
  const [compensation, setCompensation] = useState("");

  const loadPeople = useCallback(async () => {
    setLoading(true);
    try {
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
      const data = await apiFetch<ProfileSummary[]>(`/api/profiles${qs}`);
      setPeople(data);
    } catch {
      setPeople([]);
    } finally {
      setLoading(false);
    }
  }, [q, role, skill, location, experienceLevel, genre, availability, compensation]);

  useEffect(() => {
    loadPeople();
  }, [loadPeople]);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-serif text-3xl text-ink">Explore Creative Talent</h1>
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
          <option value="beginner">Beginner (emerging)</option>
          <option value="intermediate">Intermediate</option>
          <option value="experienced">Experienced</option>
        </select>
        <div className="grid grid-cols-2 gap-2">
          <select
            value={availability}
            onChange={(e) => setAvailability(e.target.value)}
            className="input-field"
          >
            <option value="">Availability</option>
            <option value="available">Available</option>
            <option value="selectively_available">Selective</option>
            <option value="unavailable">Unavailable</option>
          </select>
          <select
            value={compensation}
            onChange={(e) => setCompensation(e.target.value)}
            className="input-field"
          >
            <option value="">Terms</option>
            <option value="paid">Paid</option>
            <option value="negotiable">Negotiable</option>
            <option value="unpaid">Unpaid OK</option>
          </select>
        </div>
      </div>
      </ClientOnly>

      {/* Results */}
      {loading ? (
        <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3].map((i) => (
            <div key={i} className="card-panel h-56 animate-pulse p-5" />
          ))}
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
                      <MapPin className="h-3 w-3 text-amberfilm" />
                      {person.location}
                    </p>
                  </div>
                  <span className="rounded-full border border-white/10 bg-canvas px-2 py-0.5 text-[10px] capitalize text-muted">
                    {person.experience_level}
                  </span>
                </div>
                <p className="line-clamp-2 text-xs text-ink/85">{person.headline || person.bio}</p>
                <div className="flex flex-wrap gap-1.5">
                  {person.roles.map((r) => (
                    <span
                      key={r}
                      className="rounded-md bg-amberfilm/10 px-2 py-0.5 text-[11px] font-medium text-amberfilm"
                    >
                      {r}
                    </span>
                  ))}
                </div>
                {person.skills.length > 0 && (
                  <p className="line-clamp-1 text-[11px] text-muted">
                    Skills: {person.skills.join(" · ")}
                  </p>
                )}
              </div>

              <div className="mt-4 space-y-2 border-t border-white/10 pt-3">
                <VerificationBadgeRow badges={person.badges} />
                <div className="flex items-center justify-between text-[11px] text-muted">
                  <span className="flex items-center gap-1">
                    <Film className="h-3 w-3" /> {person.portfolio_count} portfolio items
                  </span>
                  <span className="capitalize">{person.availability.replace("_", " ")}</span>
                </div>
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
