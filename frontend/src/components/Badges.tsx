import { BadgeCheck, Film, MailCheck, PhoneCall, ShieldCheck } from "lucide-react";
import type { VerificationBadges as BadgesType } from "@/lib/types";

export function CompensationBadge({ type }: { type: string }) {
  const normalized = type.toLowerCase();
  const styles =
    normalized === "paid"
      ? "border-sage/40 bg-sage/15 text-sage"
      : normalized === "unpaid"
        ? "border-terracotta/40 bg-terracotta/15 text-terracotta"
        : "border-amberfilm/40 bg-amberfilm/15 text-amberfilm";

  return (
    <span
      className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-[11px] font-medium capitalize ${styles}`}
    >
      {normalized.replace("_", " ")}
    </span>
  );
}

export function StageBadge({ stage }: { stage: string }) {
  return (
    <span className="inline-flex items-center rounded-full border border-white/15 bg-white/5 px-2.5 py-0.5 text-[11px] font-medium capitalize text-ink/90">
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
          className="inline-flex items-center gap-1 rounded-full border border-sage/30 bg-sage/10 px-2 py-0.5 text-[10px] font-medium text-sage"
        >
          <ShieldCheck className="h-3 w-3" />
          ID Verified
        </span>
      )}
      {badges.portfolio_reviewed && (
        <span
          title="Portfolio / work sample reviewed"
          className="inline-flex items-center gap-1 rounded-full border border-amberfilm/30 bg-amberfilm/10 px-2 py-0.5 text-[10px] font-medium text-amberfilm"
        >
          <Film className="h-3 w-3" />
          Work Reviewed
        </span>
      )}
      {badges.phone_verified && (
        <span
          title="Phone verified"
          className="inline-flex items-center gap-1 rounded-full border border-white/15 bg-white/5 px-2 py-0.5 text-[10px] text-muted"
        >
          <PhoneCall className="h-2.5 w-2.5" />
          Phone
        </span>
      )}
      {badges.email_verified && (
        <span
          title="Email verified"
          className="inline-flex items-center gap-1 rounded-full border border-white/15 bg-white/5 px-2 py-0.5 text-[10px] text-muted"
        >
          <MailCheck className="h-2.5 w-2.5" />
          Email
        </span>
      )}
      {!badges.identity_verified &&
        !badges.portfolio_reviewed &&
        !badges.phone_verified &&
        !badges.email_verified && (
          <span className="inline-flex items-center gap-1 text-[10px] text-muted">
            <BadgeCheck className="h-3 w-3 opacity-50" />
            New Member
          </span>
        )}
    </div>
  );
}
