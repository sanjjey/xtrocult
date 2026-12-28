import hashlib
import re
import secrets
from datetime import datetime, timezone
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import select
from sqlalchemy.orm import Session, joinedload

from app.database import get_db
from app.models import (
    Notification,
    Project,
    ScriptAccessGrant,
    ScriptAccessLog,
    ScriptVaultEntry,
    User,
)
from app.schemas import (
    ScriptAccessGrantCreate,
    ScriptAccessGrantOut,
    ScriptAccessLogOut,
    ScriptVaultCreate,
    ScriptVaultEntryOut,
    ScriptVerifyRequest,
    ScriptVerifyResponse,
    SharedScriptSummaryOut,
    SimilarityCheckRequest,
    SimilarityMatchOut,
    WatermarkedScriptOut,
)
from app.security import get_current_user

router = APIRouter(prefix="/api/vault", tags=["vault"])

LEGAL_NOTICE = (
    "Cryptographic timestamp receipt and access audit log provide verifiable evidence of creation time "
    "and disclosure history. For formal statutory copyright protection in India, register your full script "
    "with the Screenwriters Association (SWA India) or Copyright Office."
)


def _normalize_words(text: str) -> list[str]:
    return re.findall(r"[a-z0-9]+", text.lower())


def _extract_shingles(text: str, k: int = 3) -> list[str]:
    words = _normalize_words(text)
    if len(words) < k:
        return list(dict.fromkeys(words))
    shingles = [" ".join(words[i : i + k]) for i in range(len(words) - k + 1)]
    return list(dict.fromkeys(shingles))[:400]


def _compute_sha256(owner_id: int, timestamp_iso: str, title: str, content_text: str) -> str:
    canonical = f"{owner_id}|{timestamp_iso}|{title.strip()}|{content_text.strip()}".encode("utf-8")
    return hashlib.sha256(canonical).hexdigest()


def _jaccard_similarity(source_text: str, target_text: str) -> tuple[int, list[str]]:
    src_shingles = set(_extract_shingles(source_text, 3))
    tgt_shingles = set(_extract_shingles(target_text, 3))
    overlap_shingles = sorted(src_shingles & tgt_shingles)

    src_words = {w for w in _normalize_words(source_text) if len(w) > 3}
    tgt_words = {w for w in _normalize_words(target_text) if len(w) > 3}

    shingle_score = (len(overlap_shingles) / max(1, min(len(src_shingles), len(tgt_shingles)))) if src_shingles and tgt_shingles else 0.0
    word_score = (len(src_words & tgt_words) / max(1, len(src_words | tgt_words))) if src_words and tgt_words else 0.0

    combined = min(1.0, (0.7 * shingle_score) + (0.3 * word_score))
    return round(combined * 100), overlap_shingles[:5]


def _serialize_entry(entry: ScriptVaultEntry, include_details: bool = True) -> ScriptVaultEntryOut:
    owner_name = entry.owner.profile.display_name if entry.owner and entry.owner.profile else "Creator"
    grants_out = []
    logs_out = []
    if include_details:
        grants_out = [
            ScriptAccessGrantOut(
                id=g.id,
                vault_entry_id=g.vault_entry_id,
                granted_to_user_id=g.granted_to_user_id,
                recipient_name=g.recipient.profile.display_name if g.recipient and g.recipient.profile else g.recipient.email,
                recipient_email=g.recipient.email if g.recipient else "",
                nda_acknowledged=g.nda_acknowledged,
                acknowledged_at=g.acknowledged_at,
                is_revoked=g.is_revoked,
                created_at=g.created_at,
            )
            for g in entry.grants
        ]
        logs_out = [
            ScriptAccessLogOut(
                id=log.id,
                viewer_id=log.viewer_id,
                viewer_name=log.viewer.profile.display_name if log.viewer and log.viewer.profile else "Viewer",
                action=log.action,
                watermark_tag=log.watermark_tag,
                created_at=log.created_at,
            )
            for log in entry.access_logs[:25]
        ]

    return ScriptVaultEntryOut(
        id=entry.id,
        owner_id=entry.owner_id,
        owner_name=owner_name,
        project_id=entry.project_id,
        title=entry.title,
        logline=entry.logline,
        file_url=entry.file_url,
        sha256_hash=entry.sha256_hash,
        receipt_code=entry.receipt_code,
        timestamp_iso=entry.timestamp_iso,
        grants_count=len([g for g in entry.grants if not g.is_revoked]),
        views_count=len(entry.access_logs),
        grants=grants_out,
        access_logs=logs_out,
        created_at=entry.created_at,
    )


@router.post("", response_model=ScriptVaultEntryOut, status_code=status.HTTP_201_CREATED)
def create_vault_entry(
    payload: ScriptVaultCreate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    now = datetime.now(timezone.utc)
    ts_iso = now.isoformat()
    digest = _compute_sha256(current_user.id, ts_iso, payload.title, payload.content_text)
    receipt = f"XTR-{now.year}-{secrets.token_hex(4).upper()}"
    shingles = _extract_shingles(f"{payload.title} {payload.logline} {payload.content_text}")

    entry = ScriptVaultEntry(
        owner_id=current_user.id,
        project_id=payload.project_id,
        title=payload.title.strip(),
        logline=payload.logline.strip(),
        content_text=payload.content_text.strip(),
        file_url=payload.file_url.strip(),
        sha256_hash=digest,
        receipt_code=receipt,
        timestamp_iso=ts_iso,
        shingle_tokens=shingles,
        created_at=now,
    )
    db.add(entry)
    db.commit()
    db.refresh(entry)
    return _serialize_entry(entry)


@router.get("/me", response_model=list[ScriptVaultEntryOut])
def list_my_vault_entries(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    entries = (
        db.scalars(
            select(ScriptVaultEntry)
            .options(
                joinedload(ScriptVaultEntry.owner).joinedload(User.profile),
                joinedload(ScriptVaultEntry.grants).joinedload(ScriptAccessGrant.recipient).joinedload(User.profile),
                joinedload(ScriptVaultEntry.access_logs).joinedload(ScriptAccessLog.viewer).joinedload(User.profile),
            )
            .where(ScriptVaultEntry.owner_id == current_user.id)
            .order_by(ScriptVaultEntry.created_at.desc())
        )
        .unique()
        .all()
    )
    return [_serialize_entry(e) for e in entries]


@router.get("/shared-with-me", response_model=list[SharedScriptSummaryOut])
def list_shared_scripts(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    grants = (
        db.scalars(
            select(ScriptAccessGrant)
            .options(
                joinedload(ScriptAccessGrant.vault_entry)
                .joinedload(ScriptVaultEntry.owner)
                .joinedload(User.profile)
            )
            .where(
                ScriptAccessGrant.granted_to_user_id == current_user.id,
                ScriptAccessGrant.is_revoked.is_(False),
            )
            .order_by(ScriptAccessGrant.created_at.desc())
        )
        .unique()
        .all()
    )
    return [
        SharedScriptSummaryOut(
            vault_entry_id=g.vault_entry.id,
            title=g.vault_entry.title,
            logline=g.vault_entry.logline,
            owner_name=(
                g.vault_entry.owner.profile.display_name
                if g.vault_entry.owner and g.vault_entry.owner.profile
                else "Creator"
            ),
            receipt_code=g.vault_entry.receipt_code,
            nda_acknowledged=g.nda_acknowledged,
            created_at=g.created_at,
        )
        for g in grants
        if g.vault_entry
    ]


@router.post("/{entry_id}/grants", response_model=ScriptAccessGrantOut, status_code=status.HTTP_201_CREATED)
def grant_script_access(
    entry_id: int,
    payload: ScriptAccessGrantCreate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    entry = db.get(ScriptVaultEntry, entry_id)
    if not entry or entry.owner_id != current_user.id:
        raise HTTPException(status_code=404, detail="Vault entry not found")

    recipient = db.scalar(select(User).where(User.email == payload.recipient_email.lower()))
    if not recipient:
        raise HTTPException(status_code=404, detail="No Xtrocult user found with that email")
    if recipient.id == current_user.id:
        raise HTTPException(status_code=400, detail="You already own this script")

    grant = db.scalar(
        select(ScriptAccessGrant).where(
            ScriptAccessGrant.vault_entry_id == entry.id,
            ScriptAccessGrant.granted_to_user_id == recipient.id,
        )
    )
    if grant:
        grant.is_revoked = False
    else:
        grant = ScriptAccessGrant(
            vault_entry_id=entry.id,
            granted_to_user_id=recipient.id,
            granted_by_user_id=current_user.id,
        )
        db.add(grant)

    sender_name = current_user.profile.display_name if current_user.profile else current_user.email
    db.add(
        Notification(
            user_id=recipient.id,
            kind="vault_share",
            title=f"Private script shared: {entry.title}",
            body=f"{sender_name} granted you watermarked access ({entry.receipt_code}).",
            link="/vault",
        )
    )
    db.commit()
    db.refresh(grant)
    return ScriptAccessGrantOut(
        id=grant.id,
        vault_entry_id=grant.vault_entry_id,
        granted_to_user_id=grant.granted_to_user_id,
        recipient_name=recipient.profile.display_name if recipient.profile else recipient.email,
        recipient_email=recipient.email,
        nda_acknowledged=grant.nda_acknowledged,
        acknowledged_at=grant.acknowledged_at,
        is_revoked=grant.is_revoked,
        created_at=grant.created_at,
    )


@router.delete("/grants/{grant_id}", status_code=status.HTTP_204_NO_CONTENT)
def revoke_script_access(
    grant_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    grant = db.get(ScriptAccessGrant, grant_id)
    if not grant or grant.granted_by_user_id != current_user.id:
        raise HTTPException(status_code=404, detail="Grant not found")
    grant.is_revoked = True
    db.commit()


@router.post("/{entry_id}/acknowledge")
def acknowledge_nda(
    entry_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    grant = db.scalar(
        select(ScriptAccessGrant).where(
            ScriptAccessGrant.vault_entry_id == entry_id,
            ScriptAccessGrant.granted_to_user_id == current_user.id,
            ScriptAccessGrant.is_revoked.is_(False),
        )
    )
    if not grant:
        raise HTTPException(status_code=403, detail="No active access grant for this script")

    now = datetime.now(timezone.utc)
    grant.nda_acknowledged = True
    grant.acknowledged_at = now
    viewer_name = current_user.profile.display_name if current_user.profile else current_user.email
    db.add(
        ScriptAccessLog(
            vault_entry_id=entry_id,
            viewer_id=current_user.id,
            action="acknowledged_nda",
            watermark_tag=f"Accepted confidentiality · {viewer_name} ({current_user.email}) · {now.strftime('%Y-%m-%d %H:%M UTC')}",
        )
    )
    db.commit()
    return {"acknowledged": True}


@router.get("/{entry_id}/read", response_model=WatermarkedScriptOut)
def read_protected_script(
    entry_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    entry = db.get(ScriptVaultEntry, entry_id)
    if not entry:
        raise HTTPException(status_code=404, detail="Script not found")

    is_owner = entry.owner_id == current_user.id
    if not is_owner:
        grant = db.scalar(
            select(ScriptAccessGrant).where(
                ScriptAccessGrant.vault_entry_id == entry_id,
                ScriptAccessGrant.granted_to_user_id == current_user.id,
                ScriptAccessGrant.is_revoked.is_(False),
            )
        )
        if not grant:
            raise HTTPException(status_code=403, detail="Access denied or revoked")
        if not grant.nda_acknowledged:
            raise HTTPException(status_code=403, detail="Confidentiality acknowledgment required first")

    now_str = datetime.now(timezone.utc).strftime("%Y-%m-%d %H:%M UTC")
    viewer_name = current_user.profile.display_name if current_user.profile else current_user.email
    watermark = f"CONFIDENTIAL · {entry.receipt_code} · Viewed by {viewer_name} ({current_user.email}) · {now_str}"

    db.add(
        ScriptAccessLog(
            vault_entry_id=entry.id,
            viewer_id=current_user.id,
            action="viewed",
            watermark_tag=watermark,
        )
    )
    db.commit()

    owner_name = entry.owner.profile.display_name if entry.owner and entry.owner.profile else "Creator"
    return WatermarkedScriptOut(
        vault_entry_id=entry.id,
        title=entry.title,
        logline=entry.logline,
        owner_name=owner_name,
        receipt_code=entry.receipt_code,
        sha256_hash=entry.sha256_hash,
        timestamp_iso=entry.timestamp_iso,
        watermark_banner=watermark,
        content_text=entry.content_text,
        file_url=entry.file_url,
    )


@router.post("/verify", response_model=ScriptVerifyResponse)
def verify_receipt_or_hash(payload: ScriptVerifyRequest, db: Session = Depends(get_db)):
    entry: ScriptVaultEntry | None = None
    if payload.receipt_code.strip():
        entry = db.scalar(
            select(ScriptVaultEntry)
            .options(joinedload(ScriptVaultEntry.owner).joinedload(User.profile))
            .where(ScriptVaultEntry.receipt_code == payload.receipt_code.strip().upper())
        )
    elif payload.sha256_hash.strip():
        entry = db.scalar(
            select(ScriptVaultEntry)
            .options(joinedload(ScriptVaultEntry.owner).joinedload(User.profile))
            .where(ScriptVaultEntry.sha256_hash == payload.sha256_hash.strip().lower())
        )

    if not entry:
        return ScriptVerifyResponse(verified=False, legal_notice=LEGAL_NOTICE)

    owner_name = entry.owner.profile.display_name if entry.owner and entry.owner.profile else "Creator"
    return ScriptVerifyResponse(
        verified=True,
        receipt_code=entry.receipt_code,
        sha256_hash=entry.sha256_hash,
        timestamp_iso=entry.timestamp_iso,
        title=entry.title,
        owner_name=owner_name,
        legal_notice=LEGAL_NOTICE,
    )


@router.get("/{entry_id}/matches", response_model=list[SimilarityMatchOut])
def check_vault_entry_similarity(
    entry_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    entry = db.get(ScriptVaultEntry, entry_id)
    if not entry or (entry.owner_id != current_user.id and not current_user.is_admin):
        raise HTTPException(status_code=404, detail="Vault entry not found")

    source_text = f"{entry.title} {entry.logline} {entry.content_text}"
    return _scan_public_projects(db, source_text, exclude_creator_id=entry.owner_id)


@router.post("/similarity-check", response_model=list[SimilarityMatchOut])
def check_draft_similarity(
    payload: SimilarityCheckRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    return _scan_public_projects(db, payload.text, exclude_creator_id=current_user.id)


def _scan_public_projects(
    db: Session,
    source_text: str,
    exclude_creator_id: int | None = None,
) -> list[SimilarityMatchOut]:
    projects = (
        db.scalars(
            select(Project)
            .options(joinedload(Project.creator).joinedload(User.profile))
            .where(Project.visibility == "public", Project.status != "removed")
        )
        .unique()
        .all()
    )
    matches: list[SimilarityMatchOut] = []
    for proj in projects:
        if exclude_creator_id and proj.creator_id == exclude_creator_id:
            continue
        target_text = f"{proj.title} {proj.logline} {proj.description} {proj.story_concept}"
        pct, phrases = _jaccard_similarity(source_text, target_text)
        if pct >= 8:
            creator_name = proj.creator.profile.display_name if proj.creator and proj.creator.profile else "Creator"
            matches.append(
                SimilarityMatchOut(
                    target_type="project",
                    target_id=proj.id,
                    title=proj.title,
                    creator_name=creator_name,
                    similarity_percent=pct,
                    overlap_phrases=phrases,
                )
            )
    matches.sort(key=lambda m: m.similarity_percent, reverse=True)
    return matches[:8]
