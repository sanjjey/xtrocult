import { BadgeCheck, Banknote, Film, Handshake, HeartHandshake, MailCheck, PhoneCall, ShieldCheck } from "lucide-react";
import type { VerificationBadges as BadgesType } from "@/lib/types";

export function CompensationBadge({ type }: { type: string }) {
  const normalized = type.toLowerCase();
  if (normalized === "paid") {
    return (
      <span className="inline-flex items-center gap-1 rounded-full border border-sage/50 bg-sage/15 px-3 py-1 text-xs font-semibold text-sage">
        <Banknote className="h-3.5 w-3.5" />
        Paid Role
      </span>
    );
  }
  if (normalized === "unpaid") {
    return (
      <span
        title="Unpaid passion collaboration — screen credit & reel footage"
        className="inline-flex items-center gap-1 rounded-full border border-terracotta/50 bg-terracotta/15 px-3 py-1 text-xs font-semibold text-[#F08C67]"
      >
        <HeartHandshake className="h-3.5 w-3.5" />
        Credit / Passion
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1 rounded-full border border-amberfilm/50 bg-amberfilm/15 px-3 py-1 text-xs font-semibold text-amberfilm">
      <Handshake className="h-3.5 w-3.5" />
      Negotiable
    </span>
  );
}

export function ExperienceBadge({ level }: { level: string }) {
  const norm = level.toLowerCase();
  const styles =
    norm === "beginner"
      ? "border-sky-400/40 bg-sky-400/15 text-sky-300"
      : norm === "experienced" || norm === "expert"
        ? "border-sage/45 bg-sage/15 text-sage"
        : "border-amberfilm/40 bg-amberfilm/15 text-amberfilm";
  const label =
    norm === "beginner"
      ? "Beginner Friendly"
      : norm === "experienced" || norm === "expert"
        ? "Expert / Pro"
        : "Intermediate";

  return (
    <span className={`inline-flex items-center rounded-full border px-2.5 py-1 text-xs font-semibold ${styles}`}>
      {label}
    </span>
  );
}

export function AvailabilityBadge({ availability }: { availability: string }) {
  const norm = availability.toLowerCase();
  const dotColor =
    norm === "available"
      ? "bg-sage"
      : norm === "selectively_available"
        ? "bg-amberfilm"
        : "bg-muted";
  const textColor =
    norm === "available"
      ? "text-sage border-sage/35 bg-sage/10"
      : norm === "selectively_available"
        ? "text-amberfilm border-amberfilm/35 bg-amberfilm/10"
        : "text-muted border-white/15 bg-white/5";
  const label =
    norm === "available"
      ? "Available Now"
      : norm === "selectively_available"
        ? "Selective"
        : "Unavailable";

  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-medium ${textColor}`}>
      <span className={`h-2 w-2 rounded-full ${dotColor}`} />
      {label}
    </span>
  );
}

export function StageBadge({ stage }: { stage: string }) {
  return (
    <span className="inline-flex items-center rounded-full border border-white/20 bg-white/5 px-2.5 py-1 text-xs font-medium capitalize text-ink">
      {stage.replace("_", " ")}
    </span>
  );
}

export function VerificationBadgeRow({ badges }: { badges: BadgesType }) {
  return (
    <div className="flex flex-wrap items-center gap-1.5">
      {badges.identity_verified && (
        <span
          title="Identity verified (distinct from professional credits)"
          className="inline-flex items-center gap-1 rounded-full border border-sage/35 bg-sage/10 px-2.5 py-0.5 text-[11px] font-medium text-sage"
        >
          <ShieldCheck className="h-3 w-3" />
          ID Verified
        </span>
      )}
      {badges.portfolio_reviewed && (
        <span
          title="Portfolio / work sample reviewed"
          className="inline-flex items-center gap-1 rounded-full border border-amberfilm/35 bg-amberfilm/10 px-2.5 py-0.5 text-[11px] font-medium text-amberfilm"
        >
          <Film className="h-3 w-3" />
          Work Reviewed
        </span>
      )}
      {badges.phone_verified && (
        <span
          title="Phone verified"
          className="inline-flex items-center gap-1 rounded-full border border-white/15 bg-white/5 px-2 py-0.5 text-[11px] text-muted"
        >
          <PhoneCall className="h-3 w-3" />
          Phone
        </span>
      )}
      {badges.email_verified && (
        <span
          title="Email verified"
          className="inline-flex items-center gap-1 rounded-full border border-white/15 bg-white/5 px-2 py-0.5 text-[11px] text-muted"
        >
          <MailCheck className="h-3 w-3" />
          Email
        </span>
      )}
      {!badges.identity_verified &&
        !badges.portfolio_reviewed &&
        !badges.phone_verified &&
        !badges.email_verified && (
          <span className="inline-flex items-center gap-1 text-[11px] text-muted">
            <BadgeCheck className="h-3.5 w-3.5 opacity-60" />
            New Member
          </span>
        )}
    </div>
  );
}
