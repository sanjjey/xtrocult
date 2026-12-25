from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import select
from sqlalchemy.orm import Session, joinedload

from app.database import get_db
from app.models import (
    Application,
    Collaboration,
    Invitation,
    Notification,
    Project,
    ProjectRole,
    User,
    UserBlock,
)
from app.schemas import (
    ApplicationCreate,
    ApplicationOut,
    ApplicationStatusUpdate,
    InvitationCreate,
    InvitationOut,
    InvitationRespond,
)
from app.security import get_current_user

router = APIRouter(prefix="/api", tags=["collaborations"])


def _serialize_application(app: Application) -> ApplicationOut:
    applicant_profile = app.applicant.profile if app.applicant else None
    return ApplicationOut(
        id=app.id,
        project_id=app.project_id,
        project_title=app.project.title if app.project else "",
        project_role_id=app.project_role_id,
        role_name=app.role.role_name if app.role else "",
        applicant_id=app.applicant_id,
        applicant_name=applicant_profile.display_name if applicant_profile else "Creator",
        applicant_avatar=applicant_profile.avatar_url if applicant_profile else "",
        applicant_location=applicant_profile.location if applicant_profile else "",
        applicant_roles=applicant_profile.roles if applicant_profile else [],
        introduction=app.introduction,
        why_interested=app.why_interested,
        portfolio_item_ids=app.portfolio_item_ids or [],
        availability_note=app.availability_note,
        compensation_expectation=app.compensation_expectation,
        status=app.status,
        created_at=app.created_at,
    )


def _serialize_invitation(inv: Invitation) -> InvitationOut:
    sender_name = inv.sender.profile.display_name if inv.sender and inv.sender.profile else "Creator"
    recipient_name = inv.recipient.profile.display_name if inv.recipient and inv.recipient.profile else "Talent"
    return InvitationOut(
        id=inv.id,
        project_id=inv.project_id,
        project_title=inv.project.title if inv.project else "",
        project_role_id=inv.project_role_id,
        role_name=inv.role_name,
        sender_id=inv.sender_id,
        sender_name=sender_name,
        recipient_id=inv.recipient_id,
        recipient_name=recipient_name,
        message=inv.message,
        status=inv.status,
        response_note=inv.response_note,
        created_at=inv.created_at,
    )


def _ensure_collaboration(
    db: Session,
    project_id: int,
    user_id: int,
    role_name: str,
    project_role_id: int | None = None,
):
    existing = db.scalar(
        select(Collaboration).where(
            Collaboration.project_id == project_id,
            Collaboration.user_id == user_id,
            Collaboration.role_name == role_name,
        )
    )
    if not existing:
        db.add(
            Collaboration(
                project_id=project_id,
                project_role_id=project_role_id,
                user_id=user_id,
                role_name=role_name,
            )
        )


def _notify(db: Session, user_id: int, kind: str, title: str, body: str, link: str):
    db.add(Notification(user_id=user_id, kind=kind, title=title, body=body, link=link))


# --- Applications ---
@router.post("/projects/{project_id}/applications", response_model=ApplicationOut, status_code=status.HTTP_201_CREATED)
def apply_to_project(
    project_id: int,
    payload: ApplicationCreate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    project = db.get(Project, project_id)
    if not project or project.status != "active":
        raise HTTPException(status_code=404, detail="Active project not found")
    if not project.applications_open or project.visibility == "invitation_only":
        raise HTTPException(status_code=400, detail="Project is not accepting public applications")
    if project.creator_id == current_user.id:
        raise HTTPException(status_code=400, detail="Cannot apply to your own project")

    role = db.get(ProjectRole, payload.project_role_id)
    if not role or role.project_id != project_id:
        raise HTTPException(status_code=404, detail="Project role not found")

    dup = db.scalar(
        select(Application).where(
            Application.project_role_id == payload.project_role_id,
            Application.applicant_id == current_user.id,
        )
    )
    if dup:
        raise HTTPException(status_code=409, detail="Already applied to this role")

    application = Application(
        project_id=project_id,
        project_role_id=payload.project_role_id,
        applicant_id=current_user.id,
        introduction=payload.introduction.strip(),
        why_interested=payload.why_interested.strip(),
        portfolio_item_ids=payload.portfolio_item_ids,
        availability_note=payload.availability_note.strip(),
        compensation_expectation=payload.compensation_expectation.strip(),
    )
    db.add(application)
    sender_name = current_user.profile.display_name if current_user.profile else current_user.email
    _notify(
        db,
        user_id=project.creator_id,
        kind="application_received",
        title=f"New application for {project.title}",
        body=f"{sender_name} applied as {role.role_name}.",
        link=f"/projects/{project.id}",
    )
    db.commit()
    db.refresh(application)
    return _serialize_application(application)


@router.get("/projects/{project_id}/applications", response_model=list[ApplicationOut])
def list_project_applications(
    project_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    project = db.get(Project, project_id)
    if not project:
        raise HTTPException(status_code=404, detail="Project not found")
    if project.creator_id != current_user.id and not current_user.is_admin:
        raise HTTPException(status_code=403, detail="Only project creator can review applications")

    apps = (
        db.scalars(
            select(Application)
            .options(
                joinedload(Application.project),
                joinedload(Application.role),
                joinedload(Application.applicant).joinedload(User.profile),
            )
            .where(Application.project_id == project_id)
            .order_by(Application.created_at.desc())
        )
        .unique()
        .all()
    )
    return [_serialize_application(a) for a in apps]


@router.get("/applications/me", response_model=list[ApplicationOut])
def my_applications(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    apps = (
        db.scalars(
            select(Application)
            .options(
                joinedload(Application.project),
                joinedload(Application.role),
                joinedload(Application.applicant).joinedload(User.profile),
            )
            .where(Application.applicant_id == current_user.id)
            .order_by(Application.created_at.desc())
        )
        .unique()
        .all()
    )
    return [_serialize_application(a) for a in apps]


@router.patch("/applications/{application_id}", response_model=ApplicationOut)
def update_application_status(
    application_id: int,
    payload: ApplicationStatusUpdate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    if payload.status not in {"pending", "shortlisted", "accepted", "rejected"}:
        raise HTTPException(status_code=400, detail="Invalid application status")

    app = db.get(Application, application_id)
    if not app:
        raise HTTPException(status_code=404, detail="Application not found")
    if app.project.creator_id != current_user.id and not current_user.is_admin:
        raise HTTPException(status_code=403, detail="Only project creator can update status")

    app.status = payload.status
    if payload.status == "accepted":
        _ensure_collaboration(
            db,
            project_id=app.project_id,
            user_id=app.applicant_id,
            role_name=app.role.role_name,
            project_role_id=app.project_role_id,
        )

    _notify(
        db,
        user_id=app.applicant_id,
        kind="application_status",
        title=f"Application {payload.status}: {app.project.title}",
        body=f"Your application for {app.role.role_name} was marked {payload.status}.",
        link=f"/projects/{app.project_id}",
    )
    db.commit()
    db.refresh(app)
    return _serialize_application(app)


# --- Invitations ---
@router.post("/invitations", response_model=InvitationOut, status_code=status.HTTP_201_CREATED)
def send_invitation(
    payload: InvitationCreate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    project = db.get(Project, payload.project_id)
    if not project or project.status != "active":
        raise HTTPException(status_code=404, detail="Active project not found")
    if project.creator_id != current_user.id:
        raise HTTPException(status_code=403, detail="Only project creator can invite collaborators")
    if payload.recipient_id == current_user.id:
        raise HTTPException(status_code=400, detail="Cannot invite yourself")

    recipient = db.get(User, payload.recipient_id)
    if not recipient or not recipient.is_active or recipient.is_suspended:
        raise HTTPException(status_code=404, detail="Recipient not found")

    blocked = db.scalar(
        select(UserBlock).where(
            UserBlock.blocker_id == payload.recipient_id,
            UserBlock.blocked_user_id == current_user.id,
        )
    )
    if blocked:
        raise HTTPException(status_code=403, detail="Unable to send invitation to this user")

    role_name = payload.role_name.strip()
    if payload.project_role_id:
        role = db.get(ProjectRole, payload.project_role_id)
        if not role or role.project_id != project.id:
            raise HTTPException(status_code=404, detail="Project role not found")
        if not role_name:
            role_name = role.role_name
    if not role_name:
        role_name = "Collaborator"

    invitation = Invitation(
        project_id=project.id,
        project_role_id=payload.project_role_id,
        sender_id=current_user.id,
        recipient_id=payload.recipient_id,
        role_name=role_name,
        message=payload.message.strip(),
    )
    db.add(invitation)
    sender_name = current_user.profile.display_name if current_user.profile else current_user.email
    _notify(
        db,
        user_id=payload.recipient_id,
        kind="invitation_received",
        title=f"Invitation to {project.title}",
        body=f"{sender_name} invited you to collaborate as {role_name}.",
        link="/invitations",
    )
    db.commit()
    db.refresh(invitation)
    return _serialize_invitation(invitation)


@router.get("/invitations/me", response_model=dict[str, list[InvitationOut]])
def list_my_invitations(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    received = (
        db.scalars(
            select(Invitation)
            .options(
                joinedload(Invitation.project),
                joinedload(Invitation.sender).joinedload(User.profile),
                joinedload(Invitation.recipient).joinedload(User.profile),
            )
            .where(Invitation.recipient_id == current_user.id)
            .order_by(Invitation.created_at.desc())
        )
        .unique()
        .all()
    )
    sent = (
        db.scalars(
            select(Invitation)
            .options(
                joinedload(Invitation.project),
                joinedload(Invitation.sender).joinedload(User.profile),
                joinedload(Invitation.recipient).joinedload(User.profile),
            )
            .where(Invitation.sender_id == current_user.id)
            .order_by(Invitation.created_at.desc())
        )
        .unique()
        .all()
    )
    return {
        "received": [_serialize_invitation(i) for i in received],
        "sent": [_serialize_invitation(i) for i in sent],
    }


@router.patch("/invitations/{invitation_id}", response_model=InvitationOut)
def respond_invitation(
    invitation_id: int,
    payload: InvitationRespond,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    if payload.status not in {"accepted", "declined", "info_requested"}:
        raise HTTPException(status_code=400, detail="Invalid invitation response")

    inv = db.get(Invitation, invitation_id)
    if not inv:
        raise HTTPException(status_code=404, detail="Invitation not found")
    if inv.recipient_id != current_user.id:
        raise HTTPException(status_code=403, detail="Only recipient can respond")

    inv.status = payload.status
    inv.response_note = payload.response_note.strip()
    if payload.status == "accepted":
        _ensure_collaboration(
            db,
            project_id=inv.project_id,
            user_id=current_user.id,
            role_name=inv.role_name,
            project_role_id=inv.project_role_id,
        )

    recipient_name = current_user.profile.display_name if current_user.profile else current_user.email
    _notify(
        db,
        user_id=inv.sender_id,
        kind="invitation_response",
        title=f"Invitation {payload.status.replace('_', ' ')}: {inv.project.title}",
        body=f"{recipient_name} responded ({payload.status}) for {inv.role_name}.",
        link="/invitations",
    )
    db.commit()
    db.refresh(inv)
    return _serialize_invitation(inv)
