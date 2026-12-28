import uuid
from pathlib import Path
from fastapi import APIRouter, Depends, File, HTTPException, UploadFile, status
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.config import settings
from app.database import get_db
from app.models import PortfolioItem, User
from app.schemas import PortfolioItemCreate, PortfolioItemOut
from app.security import get_current_user, get_current_user_optional

router = APIRouter(prefix="/api/portfolios", tags=["portfolios"])

ALLOWED_EXTENSIONS = {".jpg", ".jpeg", ".png", ".webp", ".gif", ".mp4", ".mov", ".webm", ".pdf"}


@router.post("/upload")
async def upload_media(
    file: UploadFile = File(...),
    current_user: User = Depends(get_current_user),
):
    ext = Path(file.filename or "").suffix.lower()
    if ext not in ALLOWED_EXTENSIONS:
        raise HTTPException(status_code=400, detail=f"Unsupported file type: {ext}")

    content = await file.read()
    if len(content) > 25 * 1024 * 1024:
        raise HTTPException(status_code=400, detail="File exceeds 25MB limit")

    filename = f"{current_user.id}_{uuid.uuid4().hex}{ext}"
    dest = settings.upload_path / filename
    dest.write_bytes(content)
    return {"url": f"/uploads/{filename}", "filename": file.filename}


@router.get("/user/{user_id}", response_model=list[PortfolioItemOut])
def list_user_portfolio(
    user_id: int,
    db: Session = Depends(get_db),
    current_user: User | None = Depends(get_current_user_optional),
):
    stmt = select(PortfolioItem).where(PortfolioItem.user_id == user_id)
    if not current_user or (current_user.id != user_id and not current_user.is_admin):
        stmt = stmt.where(PortfolioItem.visibility != "private")
    items = db.scalars(stmt.order_by(PortfolioItem.created_at.desc())).all()
    return items


@router.post("", response_model=PortfolioItemOut, status_code=status.HTTP_201_CREATED)
def add_portfolio_item(
    payload: PortfolioItemCreate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    if payload.visibility not in {"public", "private"}:
        raise HTTPException(status_code=400, detail="visibility must be public or private")
    item = PortfolioItem(user_id=current_user.id, **payload.model_dump())
    db.add(item)
    db.commit()
    db.refresh(item)
    return item


@router.delete("/{item_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_portfolio_item(
    item_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    item = db.get(PortfolioItem, item_id)
    if not item or item.user_id != current_user.id:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Portfolio item not found")
    db.delete(item)
    db.commit()
