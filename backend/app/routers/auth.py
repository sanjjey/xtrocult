import secrets
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.database import get_db
from app.models import Collaboration, Profile, User
from app.schemas import (
    ForgotPasswordRequest,
    GoogleDemoAuthRequest,
    LoginRequest,
    ProfileDetailOut,
    RegisterRequest,
    ResetPasswordRequest,
    TokenResponse,
)
from app.security import create_access_token, get_current_user, hash_password, verify_password
from app.serializers import build_profile_detail

router = APIRouter(prefix="/api/auth", tags=["auth"])


@router.post("/register", response_model=TokenResponse, status_code=status.HTTP_201_CREATED)
def register(payload: RegisterRequest, db: Session = Depends(get_db)):
    existing = db.scalar(select(User).where(User.email == payload.email.lower()))
    if existing:
        raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail="Email already registered")

    verification_token = secrets.token_urlsafe(24)
    user = User(
        email=payload.email.lower(),
        password_hash=hash_password(payload.password),
        auth_provider="email",
        email_verified=False,
        verification_token=verification_token,
    )
    db.add(user)
    db.flush()

    profile = Profile(
        user_id=user.id,
        display_name=payload.display_name.strip(),
        location=payload.location.strip() or "Chennai, Tamil Nadu",
        roles=payload.roles or ["Director"],
        collaboration_prefs=["negotiable", "passion_project", "on_location"],
        onboarding_completed=bool(payload.roles),
    )
    db.add(profile)
    db.commit()
    db.refresh(user)

    token = create_access_token(user.id)
    return TokenResponse(access_token=token, user_id=user.id, is_admin=user.is_admin)


@router.post("/login", response_model=TokenResponse)
def login(payload: LoginRequest, db: Session = Depends(get_db)):
    user = db.scalar(select(User).where(User.email == payload.email.lower()))
    if not user or not verify_password(payload.password, user.password_hash):
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid email or password")
    if user.is_suspended:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Account suspended")

    token = create_access_token(user.id)
    return TokenResponse(access_token=token, user_id=user.id, is_admin=user.is_admin)


@router.post("/google", response_model=TokenResponse)
def google_sign_in(payload: GoogleDemoAuthRequest, db: Session = Depends(get_db)):
    """Google OAuth / Supabase Auth bridge endpoint for local & MVP flows."""
    email = payload.email.lower()
    user = db.scalar(select(User).where(User.email == email))
    if not user:
        user = User(
            email=email,
            password_hash=hash_password(secrets.token_urlsafe(24)),
            auth_provider="google",
            email_verified=True,
        )
        db.add(user)
        db.flush()
        db.add(
            Profile(
                user_id=user.id,
                display_name=payload.display_name.strip(),
                location="Chennai, Tamil Nadu",
                roles=["Other"],
                collaboration_prefs=["negotiable", "passion_project"],
            )
        )
        db.commit()
        db.refresh(user)
    if user.is_suspended:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Account suspended")

    token = create_access_token(user.id)
    return TokenResponse(access_token=token, user_id=user.id, is_admin=user.is_admin)


@router.post("/verify-email")
def verify_email(current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    current_user.email_verified = True
    current_user.verification_token = None
    db.commit()
    return {"status": "verified", "email_verified": True}


@router.post("/forgot-password")
def forgot_password(payload: ForgotPasswordRequest, db: Session = Depends(get_db)):
    user = db.scalar(select(User).where(User.email == payload.email.lower()))
    if not user:
        return {"message": "If the email exists, a recovery token was generated."}
    user.reset_token = secrets.token_urlsafe(16)
    db.commit()
    return {
        "message": "Recovery token generated (dev mode).",
        "reset_token": user.reset_token,
    }


@router.post("/reset-password")
def reset_password(payload: ResetPasswordRequest, db: Session = Depends(get_db)):
    user = db.scalar(select(User).where(User.reset_token == payload.token))
    if not user:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Invalid recovery token")
    user.password_hash = hash_password(payload.new_password)
    user.reset_token = None
    db.commit()
    return {"status": "password_reset"}


@router.get("/me", response_model=ProfileDetailOut)
def get_me(current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    collab_count = db.query(Collaboration).filter(Collaboration.user_id == current_user.id).count()
    return build_profile_detail(current_user, include_private=True, collaborations_count=collab_count)
