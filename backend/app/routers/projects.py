from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import select
from sqlalchemy.orm import Session, joinedload

from app.database import get_db
from app.models import Application, Collaboration, Project, ProjectRole, User
from app.schemas import (
    CollaborationOut,
    ProjectCreate,
    ProjectOut,
    ProjectRoleOut,
    ProjectUpdate,
)
from app.security import get_current_user, get_current_user_optional
from app.serializers import build_creator_mini

router = APIRouter(prefix="/api/projects", tags=["projects"])


def serialize_project(project: Project, db: Session) -> ProjectOut:
    app_count = db.query(Application).filter(Application.project_id == project.id).count()
    collabs = [
        CollaborationOut(
            id=c.id,
            project_id=c.project_id,
            project_role_id=c.project_role_id,
            user_id=c.user_id,
            display_name=c.user.profile.display_name if c.user and c.user.profile else "Collaborator",
            avatar_url=c.user.profile.avatar_url if c.user and c.user.profile else "",
            role_name=c.role_name,
            status=c.status,
            joined_at=c.joined_at,
        )
        for c in project.collaborations
    ]
    return ProjectOut(
        id=project.id,
        creator_id=project.creator_id,
        creator=build_creator_mini(project.creator),
        title=project.title,
        logline=project.logline,
        description=project.description,
        story_concept=project.story_concept,
        category=project.category,
        genre=project.genre,
        location=project.location,
        work_mode=project.work_mode,
        expected_schedule=project.expected_schedule,
        stage=project.stage,
        reference_media=project.reference_media or [],
        budget_summary=project.budget_summary,
        compensation_summary=project.compensation_summary,
        visibility=project.visibility,
        status=project.status,
        applications_open=project.applications_open,
        terms_checklist=project.terms_checklist or {},
        roles=[ProjectRoleOut.model_validate(r) for r in project.roles],
        collaborators=collabs,
        applications_count=app_count,
        created_at=project.created_at,
        updated_at=project.updated_at,
    )


@router.get("", response_model=list[ProjectOut])
def discover_projects(
    q: str | None = Query(default=None),
    category: str | None = Query(default=None),
    genre: str | None = Query(default=None),
    location: str | None = Query(default=None),
    role: str | None = Query(default=None),
    compensation: str | None = Query(default=None),
    stage: str | None = Query(default=None),
    experience: str | None = Query(default=None),
    creator_id: int | None = Query(default=None),
    include_all_statuses: bool = Query(default=False),
    db: Session = Depends(get_db),
    current_user: User | None = Depends(get_current_user_optional),
):
    projects = (
        db.scalars(
            select(Project)
            .options(
                joinedload(Project.creator).joinedload(User.profile),
                joinedload(Project.roles),
                joinedload(Project.collaborations).joinedload(Collaboration.user).joinedload(User.profile),
            )
            .order_by(Project.created_at.desc())
        )
        .unique()
        .all()
    )

    q_lower = q.lower().strip() if q else None
    cat_lower = category.lower().strip() if category else None
    genre_lower = genre.lower().strip() if genre else None
    loc_lower = location.lower().strip() if location else None
    role_lower = role.lower().strip() if role else None
    comp_lower = compensation.lower().strip() if compensation else None
    stage_lower = stage.lower().strip() if stage else None
    exp_lower = experience.lower().strip() if experience else None

    results: list[ProjectOut] = []
    for proj in projects:
        if proj.status == "removed":
            continue
        if not include_all_statuses and proj.status != "active":
            continue
        is_owner = bool(current_user and current_user.id == proj.creator_id)
        is_admin = bool(current_user and current_user.is_admin)
        if proj.visibility == "private" and not (is_owner or is_admin):
            continue
        if creator_id is not None and proj.creator_id != creator_id:
            continue
        if cat_lower and cat_lower != proj.category.lower():
            continue
        if genre_lower and genre_lower not in proj.genre.lower():
            continue
        if loc_lower and loc_lower not in proj.location.lower():
            continue
        if stage_lower and stage_lower != proj.stage.lower():
            continue
        if comp_lower and comp_lower != proj.compensation_summary.lower() and not any(
            r.compensation_type.lower() == comp_lower for r in proj.roles
        ):
            continue
        if role_lower and not any(role_lower in r.role_name.lower() for r in proj.roles):
            continue
        if exp_lower and not any(
            r.experience_requirement.lower() in {exp_lower, "any"} for r in proj.roles
        ):
            continue
        if q_lower:
            haystack = " ".join(
                [
                    proj.title,
                    proj.logline,
                    proj.description,
                    proj.story_concept,
                    proj.category,
                    proj.genre,
                    proj.location,
                    *[r.role_name for r in proj.roles],
                ]
            ).lower()
            if q_lower not in haystack:
                continue

        results.append(serialize_project(proj, db))

    return results


@router.post("", response_model=ProjectOut, status_code=status.HTTP_201_CREATED)
def create_project(
    payload: ProjectCreate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    project = Project(
        creator_id=current_user.id,
        title=payload.title.strip(),
        logline=payload.logline.strip(),
        description=payload.description.strip(),
        story_concept=payload.story_concept.strip(),
        category=payload.category,
        genre=payload.genre,
        location=payload.location.strip() or "Chennai, Tamil Nadu",
        work_mode=payload.work_mode,
        expected_schedule=payload.expected_schedule.strip(),
        stage=payload.stage,
        reference_media=payload.reference_media,
        budget_summary=payload.budget_summary.strip(),
        compensation_summary=payload.compensation_summary,
        visibility=payload.visibility,
        terms_checklist=payload.terms_checklist
        or {
            "compensation_disclosed": True,
            "credits_guaranteed": True,
            "deliverables_defined": True,
            "non_legal_notice": "Collaboration checklist only — not a legally binding contract.",
        },
    )
    db.add(project)
    db.flush()

    for role_in in payload.roles:
        db.add(
            ProjectRole(
                project_id=project.id,
                role_name=role_in.role_name.strip(),
                count_required=role_in.count_required,
                compensation_type=role_in.compensation_type,
                compensation_details=role_in.compensation_details.strip(),
                experience_requirement=role_in.experience_requirement,
                requirements=role_in.requirements.strip(),
            )
        )

    db.commit()
    db.refresh(project)
    return serialize_project(project, db)


@router.get("/{project_id}", response_model=ProjectOut)
def get_project(
    project_id: int,
    db: Session = Depends(get_db),
    current_user: User | None = Depends(get_current_user_optional),
):
    project = (
        db.scalars(
            select(Project)
            .options(
                joinedload(Project.creator).joinedload(User.profile),
                joinedload(Project.roles),
                joinedload(Project.collaborations).joinedload(Collaboration.user).joinedload(User.profile),
            )
            .where(Project.id == project_id)
        )
        .unique()
        .first()
    )
    if not project or project.status == "removed":
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Project not found")

    is_owner = bool(current_user and current_user.id == project.creator_id)
    is_admin = bool(current_user and current_user.is_admin)
    if project.visibility == "private" and not (is_owner or is_admin):
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Private project")

    return serialize_project(project, db)


@router.put("/{project_id}", response_model=ProjectOut)
def update_project(
    project_id: int,
    payload: ProjectUpdate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    project = db.get(Project, project_id)
    if not project or project.status == "removed":
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Project not found")
    if project.creator_id != current_user.id and not current_user.is_admin:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Only project creator can edit")

    data = payload.model_dump(exclude_unset=True)
    roles_data = data.pop("roles", None)

    for key, value in data.items():
        setattr(project, key, value)

    if roles_data is not None:
        # Replace open roles that have no applications, or add new roles safely
        existing_role_ids_with_apps = {
            r[0]
            for r in db.query(Application.project_role_id)
            .filter(Application.project_id == project.id)
            .all()
        }
        for existing_role in list(project.roles):
            if existing_role.id not in existing_role_ids_with_apps:
                db.delete(existing_role)
        db.flush()
        existing_names = {r.role_name.lower() for r in project.roles if r.id in existing_role_ids_with_apps}
        for role_in in roles_data:
            if role_in["role_name"].strip().lower() in existing_names:
                continue
            db.add(
                ProjectRole(
                    project_id=project.id,
                    role_name=role_in["role_name"].strip(),
                    count_required=role_in.get("count_required", 1),
                    compensation_type=role_in.get("compensation_type", "negotiable"),
                    compensation_details=role_in.get("compensation_details", ""),
                    experience_requirement=role_in.get("experience_requirement", "any"),
                    requirements=role_in.get("requirements", ""),
                )
            )

    db.commit()
    db.refresh(project)
    return serialize_project(project, db)
