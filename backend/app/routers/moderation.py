from datetime import datetime, timezone
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.database import get_db
from app.models import (
    Application,
    Collaboration,
    Project,
    Report,
    User,
    UserBlock,
    VerificationRequest,
)
from app.schemas import (
    ReportCreate,
    ReportOut,
    ReportResolveRequest,
    VerificationRequestOut,
    VerificationReview,
)
from app.security import get_admin_user, get_current_user

router = APIRouter(prefix="/api", tags=["moderation"])


@router.post("/reports", response_model=ReportOut, status_code=status.HTTP_201_CREATED)
def create_report(
    payload: ReportCreate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    if payload.target_type not in {"project", "user"}:
        raise HTTPException(status_code=400, detail="target_type must be 'project' or 'user'")
    report = Report(
        reporter_id=current_user.id,
        target_type=payload.target_type,
        target_id=payload.target_id,
        reason=payload.reason.strip(),
        details=payload.details.strip(),
    )
    db.add(report)
    db.commit()
    db.refresh(report)
    return report


@router.post("/blocks/{target_user_id}", status_code=status.HTTP_201_CREATED)
def block_user(
    target_user_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    if target_user_id == current_user.id:
        raise HTTPException(status_code=400, detail="Cannot block yourself")
    existing = db.scalar(
        select(UserBlock).where(
            UserBlock.blocker_id == current_user.id,
            UserBlock.blocked_user_id == target_user_id,
        )
    )
    if not existing:
        db.add(UserBlock(blocker_id=current_user.id, blocked_user_id=target_user_id))
        db.commit()
    return {"blocked_user_id": target_user_id}


# --- Admin Moderation Dashboard ---
@router.get("/admin/overview")
def admin_overview(
    admin_user: User = Depends(get_admin_user),
    db: Session = Depends(get_db),
):
    return {
        "total_users": db.query(User).count(),
        "suspended_users": db.query(User).filter(User.is_suspended.is_(True)).count(),
        "total_projects": db.query(Project).count(),
        "active_projects": db.query(Project).filter(Project.status == "active").count(),
        "total_applications": db.query(Application).count(),
        "formed_collaborations": db.query(Collaboration).count(),
        "open_reports": db.query(Report).filter(Report.status == "open").count(),
        "pending_verifications": db.query(VerificationRequest)
        .filter(VerificationRequest.status == "pending")
        .count(),
    }


@router.get("/admin/reports", response_model=list[ReportOut])
def admin_list_reports(
    admin_user: User = Depends(get_admin_user),
    db: Session = Depends(get_db),
):
    return db.scalars(select(Report).order_by(Report.created_at.desc())).all()


@router.patch("/admin/reports/{report_id}", response_model=ReportOut)
def admin_resolve_report(
    report_id: int,
    payload: ReportResolveRequest,
    admin_user: User = Depends(get_admin_user),
    db: Session = Depends(get_db),
):
    if payload.status not in {"resolved", "dismissed"}:
        raise HTTPException(status_code=400, detail="Status must be resolved or dismissed")
    report = db.get(Report, report_id)
    if not report:
        raise HTTPException(status_code=404, detail="Report not found")

    if payload.action == "suspend_user" and report.target_type == "user":
        target_user = db.get(User, report.target_id)
        if target_user and not target_user.is_admin:
            target_user.is_suspended = True
    elif payload.action == "remove_project" and report.target_type == "project":
        target_project = db.get(Project, report.target_id)
        if target_project:
            target_project.status = "removed"

    report.status = payload.status
    report.admin_notes = payload.admin_notes.strip()
    report.resolved_at = datetime.now(timezone.utc)
    db.commit()
    db.refresh(report)
    return report


@router.get("/admin/verifications", response_model=list[VerificationRequestOut])
def admin_list_verifications(
    admin_user: User = Depends(get_admin_user),
    db: Session = Depends(get_db),
):
    return db.scalars(select(VerificationRequest).order_by(VerificationRequest.created_at.desc())).all()


@router.patch("/admin/verifications/{request_id}", response_model=VerificationRequestOut)
def admin_review_verification(
    request_id: int,
    payload: VerificationReview,
    admin_user: User = Depends(get_admin_user),
    db: Session = Depends(get_db),
):
    if payload.status not in {"approved", "rejected"}:
        raise HTTPException(status_code=400, detail="Status must be approved or rejected")
    req = db.get(VerificationRequest, request_id)
    if not req:
        raise HTTPException(status_code=404, detail="Verification request not found")

    req.status = payload.status
    if payload.status == "approved":
        user = db.get(User, req.user_id)
        if user:
            if req.verification_type == "phone":
                user.phone_verified = True
            elif req.verification_type == "identity":
                user.identity_verified = True
            elif req.verification_type == "portfolio":
                user.portfolio_reviewed = True
    db.commit()
    db.refresh(req)
    return req


@router.post("/admin/users/{user_id}/suspend")
def admin_toggle_suspend_user(
    user_id: int,
    suspended: bool = True,
    admin_user: User = Depends(get_admin_user),
    db: Session = Depends(get_db),
):
    user = db.get(User, user_id)
    if not user or user.is_admin:
        raise HTTPException(status_code=404, detail="User not found or cannot suspend admin")
    user.is_suspended = suspended
    db.commit()
    return {"user_id": user_id, "is_suspended": user.is_suspended}


@router.post("/admin/projects/{project_id}/remove")
def admin_remove_project(
    project_id: int,
    admin_user: User = Depends(get_admin_user),
    db: Session = Depends(get_db),
):
    project = db.get(Project, project_id)
    if not project:
        raise HTTPException(status_code=404, detail="Project not found")
    project.status = "removed"
    db.commit()
    return {"project_id": project_id, "status": project.status}
