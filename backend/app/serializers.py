from app.models import Profile, User
from app.schemas import CreatorMini, ProfileDetailOut, ProfileSummaryOut, VerificationBadges


def build_badges(user: User) -> VerificationBadges:
    return VerificationBadges(
        email_verified=user.email_verified,
        phone_verified=user.phone_verified,
        identity_verified=user.identity_verified,
        portfolio_reviewed=user.portfolio_reviewed,
    )


def build_creator_mini(user: User) -> CreatorMini:
    profile: Profile | None = user.profile
    return CreatorMini(
        user_id=user.id,
        display_name=profile.display_name if profile else user.email.split("@")[0],
        headline=profile.headline if profile else "",
        avatar_url=profile.avatar_url if profile else "",
        location=profile.location if profile else "",
        badges=build_badges(user),
    )


def build_profile_summary(user: User, collaborations_count: int = 0, include_private: bool = False) -> ProfileSummaryOut:
    p = user.profile
    visible_items = [
        item for item in user.portfolio_items if include_private or item.visibility != "private"
    ]
    return ProfileSummaryOut(
        user_id=user.id,
        display_name=p.display_name if p else user.email.split("@")[0],
        headline=p.headline if p else "",
        avatar_url=p.avatar_url if p else "",
        location=p.location if p else "Chennai, Tamil Nadu",
        bio=p.bio if p else "",
        experience_level=p.experience_level if p else "beginner",
        roles=p.roles if p else [],
        specializations=p.specializations if p else [],
        skills=p.skills if p else [],
        genres=p.genres if p else [],
        collaboration_prefs=p.collaboration_prefs if p else [],
        availability=p.availability if p else "available",
        social_links=p.social_links if p else {},
        credits=p.credits if p else [],
        onboarding_completed=p.onboarding_completed if p else False,
        badges=build_badges(user),
        portfolio_count=len(visible_items),
        collaborations_count=collaborations_count,
    )


def build_profile_detail(user: User, include_private: bool = False, collaborations_count: int = 0) -> ProfileDetailOut:
    summary = build_profile_summary(user, collaborations_count=collaborations_count, include_private=include_private)
    visible_items = [
        item for item in user.portfolio_items if include_private or item.visibility != "private"
    ]
    return ProfileDetailOut(
        **summary.model_dump(),
        email=user.email if include_private else None,
        is_admin=user.is_admin if include_private else False,
        is_suspended=user.is_suspended if include_private else False,
        portfolio_items=visible_items,
    )
