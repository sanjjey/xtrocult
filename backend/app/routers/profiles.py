from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import select
from sqlalchemy.orm import Session, joinedload

from app.database import get_db
from app.models import Collaboration, Profile, User, UserBlock, VerificationRequest
from app.schemas import (
    ProfileDetailOut,
    ProfileSummaryOut,
    ProfileUpdate,
    VerificationRequestCreate,
    VerificationRequestOut,
)
from app.security import get_current_user, get_current_user_optional
from app.serializers import build_profile_detail, build_profile_summary

router = APIRouter(prefix="/api/profiles", tags=["profiles"])


@router.get("", response_model=list[ProfileSummaryOut])
def search_people(
    q: str | None = Query(default=None),
    role: str | None = Query(default=None),
    skill: str | None = Query(default=None),
    location: str | None = Query(default=None),
    experience_level: str | None = Query(default=None),
    genre: str | None = Query(default=None),
    availability: str | None = Query(default=None),
    compensation: str | None = Query(default=None),
    db: Session = Depends(get_db),
    current_user: User | None = Depends(get_current_user_optional),
):
    blocked_ids: set[int] = set()
    if current_user:
        blocks = db.scalars(select(UserBlock).where(UserBlock.blocker_id == current_user.id)).all()
        blocked_ids = {b.blocked_user_id for b in blocks}

    users = (
        db.scalars(
            select(User)
            .options(joinedload(User.profile), joinedload(User.portfolio_items))
            .where(User.is_active.is_(True), User.is_suspended.is_(False))
            .order_by(User.created_at.desc())
        )
        .unique()
        .all()
    )

    results: list[ProfileSummaryOut] = []
    q_lower = q.lower().strip() if q else None
    role_lower = role.lower().strip() if role else None
    skill_lower = skill.lower().strip() if skill else None
    loc_lower = location.lower().strip() if location else None
    genre_lower = genre.lower().strip() if genre else None
    comp_lower = compensation.lower().strip() if compensation else None

    for user in users:
        if user.id in blocked_ids or not user.profile:
            continue
        p: Profile = user.profile

        if experience_level and p.experience_level.lower() != experience_level.lower():
            continue
        if availability and p.availability.lower() != availability.lower():
            continue
        if loc_lower and loc_lower not in p.location.lower():
            continue
        if role_lower and not any(role_lower in r.lower() for r in p.roles):
            continue
        if skill_lower and not any(skill_lower in s.lower() for s in p.skills):
            continue
        if genre_lower and not any(genre_lower in g.lower() for g in p.genres):
            continue
        if comp_lower and not any(comp_lower == pref.lower() for pref in p.collaboration_prefs):
            continue
        if q_lower:
            haystack = " ".join(
                [p.display_name, p.headline, p.bio, p.location, *p.roles, *p.skills, *p.genres, *p.specializations]
            ).lower()
            if q_lower not in haystack:
                continue

        c_count = db.query(Collaboration).filter(Collaboration.user_id == user.id).count()
        results.append(build_profile_summary(user, collaborations_count=c_count))

    return results


@router.get("/{user_id}", response_model=ProfileDetailOut)
def get_profile(
    user_id: int,
    db: Session = Depends(get_db),
    current_user: User | None = Depends(get_current_user_optional),
):
    user = (
        db.scalars(
            select(User)
            .options(joinedload(User.profile), joinedload(User.portfolio_items))
            .where(User.id == user_id)
        )
        .unique()
        .first()
    )
    if not user or not user.is_active or (user.is_suspended and not (current_user and current_user.is_admin)):
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Profile not found")

    c_count = db.query(Collaboration).filter(Collaboration.user_id == user.id).count()
    include_private = bool(current_user and (current_user.id == user.id or current_user.is_admin))
    return build_profile_detail(user, include_private=include_private, collaborations_count=c_count)


@router.put("/me", response_model=ProfileDetailOut)
def update_my_profile(
    payload: ProfileUpdate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    profile = current_user.profile
    if not profile:
        profile = Profile(user_id=current_user.id, display_name=current_user.email.split("@")[0])
        db.add(profile)
        db.flush()

    update_data = payload.model_dump(exclude_unset=True)
    for key, value in update_data.items():
        setattr(profile, key, value)

    if profile.roles and profile.location:
        profile.onboarding_completed = True

    db.commit()
    db.refresh(current_user)
    c_count = db.query(Collaboration).filter(Collaboration.user_id == current_user.id).count()
    return build_profile_detail(current_user, include_private=True, collaborations_count=c_count)


@router.post("/me/verification-requests", response_model=VerificationRequestOut, status_code=status.HTTP_201_CREATED)
def submit_verification_request(
    payload: VerificationRequestCreate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    if payload.verification_type not in {"phone", "identity", "portfolio"}:
        raise HTTPException(status_code=400, detail="verification_type must be phone, identity, or portfolio")

    req = VerificationRequest(
        user_id=current_user.id,
        verification_type=payload.verification_type,
        evidence_url=payload.evidence_url,
        note=payload.note,
    )
    db.add(req)
    db.commit()
    db.refresh(req)
    return req
