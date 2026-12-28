from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import select
from sqlalchemy.orm import Session, joinedload

from app.database import get_db
from app.models import ForumPost, ForumReply, ForumUpvote, Notification, User
from app.schemas import ForumPostCreate, ForumPostDetailOut, ForumPostOut, ForumReplyCreate, ForumReplyOut
from app.security import get_current_user, get_current_user_optional
from app.serializers import build_creator_mini

router = APIRouter(prefix="/api/forum", tags=["forum"])


def _serialize_reply(reply: ForumReply) -> ForumReplyOut:
    return ForumReplyOut(
        id=reply.id,
        post_id=reply.post_id,
        author=build_creator_mini(reply.author),
        body=reply.body,
        created_at=reply.created_at,
    )


def _serialize_post(post: ForumPost, viewer_id: int | None) -> ForumPostOut:
    active_replies = [r for r in post.replies if not r.is_removed]
    has_upvoted = bool(viewer_id and any(u.user_id == viewer_id for u in post.upvotes))
    return ForumPostOut(
        id=post.id,
        author=build_creator_mini(post.author),
        title=post.title,
        movie_title=post.movie_title,
        category=post.category,
        body=post.body,
        tags=post.tags or [],
        visibility=post.visibility,
        upvotes_count=post.upvotes_count,
        replies_count=len(active_replies),
        viewer_has_upvoted=has_upvoted,
        is_pinned=post.is_pinned,
        created_at=post.created_at,
        updated_at=post.updated_at,
    )


@router.get("/posts", response_model=list[ForumPostOut])
def list_forum_posts(
    q: str | None = Query(default=None),
    category: str | None = Query(default=None),
    movie_title: str | None = Query(default=None),
    scope: str = Query(default="public"),  # public, private, all
    db: Session = Depends(get_db),
    current_user: User | None = Depends(get_current_user_optional),
):
    posts = (
        db.scalars(
            select(ForumPost)
            .options(
                joinedload(ForumPost.author).joinedload(User.profile),
                joinedload(ForumPost.replies),
                joinedload(ForumPost.upvotes),
            )
            .where(ForumPost.is_removed.is_(False))
            .order_by(ForumPost.is_pinned.desc(), ForumPost.created_at.desc())
        )
        .unique()
        .all()
    )

    q_lower = q.lower().strip() if q else None
    cat_lower = category.lower().strip() if category else None
    movie_lower = movie_title.lower().strip() if movie_title else None
    viewer_id = current_user.id if current_user else None

    results: list[ForumPostOut] = []
    for post in posts:
        if scope == "private":
            if not viewer_id or post.author_id != viewer_id or post.visibility != "private":
                continue
        elif scope == "all":
            if post.visibility == "private" and post.author_id != viewer_id:
                continue
        else:
            if post.visibility == "private":
                continue

        if cat_lower and post.category.lower() != cat_lower:
            continue
        if movie_lower and movie_lower not in post.movie_title.lower():
            continue
        if q_lower:
            haystack = " ".join(
                [post.title, post.movie_title, post.category, post.body, *(post.tags or [])]
            ).lower()
            if q_lower not in haystack:
                continue
        results.append(_serialize_post(post, viewer_id))
    return results


@router.post("/posts", response_model=ForumPostOut, status_code=status.HTTP_201_CREATED)
def create_forum_post(
    payload: ForumPostCreate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    if payload.visibility not in {"public", "private"}:
        raise HTTPException(status_code=400, detail="visibility must be public or private")
    post = ForumPost(
        author_id=current_user.id,
        title=payload.title.strip(),
        movie_title=payload.movie_title.strip(),
        category=payload.category.strip() or "General Discussion",
        body=payload.body.strip(),
        tags=[t.strip() for t in payload.tags if t.strip()],
        visibility=payload.visibility,
    )
    db.add(post)
    db.commit()
    db.refresh(post)
    return _serialize_post(post, current_user.id)


@router.get("/posts/{post_id}", response_model=ForumPostDetailOut)
def get_forum_post(
    post_id: int,
    db: Session = Depends(get_db),
    current_user: User | None = Depends(get_current_user_optional),
):
    post = (
        db.scalars(
            select(ForumPost)
            .options(
                joinedload(ForumPost.author).joinedload(User.profile),
                joinedload(ForumPost.replies).joinedload(ForumReply.author).joinedload(User.profile),
                joinedload(ForumPost.upvotes),
            )
            .where(ForumPost.id == post_id, ForumPost.is_removed.is_(False))
        )
        .unique()
        .first()
    )
    if not post:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Discussion post not found")

    viewer_id = current_user.id if current_user else None
    is_admin = bool(current_user and current_user.is_admin)
    if post.visibility == "private" and post.author_id != viewer_id and not is_admin:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Private discussion note")

    base = _serialize_post(post, viewer_id)
    replies = [_serialize_reply(r) for r in post.replies if not r.is_removed]
    return ForumPostDetailOut(**base.model_dump(), replies=replies)


@router.post("/posts/{post_id}/replies", response_model=ForumReplyOut, status_code=status.HTTP_201_CREATED)
def add_forum_reply(
    post_id: int,
    payload: ForumReplyCreate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    post = db.get(ForumPost, post_id)
    if not post or post.is_removed:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Discussion post not found")

    reply = ForumReply(
        post_id=post.id,
        author_id=current_user.id,
        body=payload.body.strip(),
    )
    db.add(reply)

    if post.author_id != current_user.id:
        sender_name = current_user.profile.display_name if current_user.profile else current_user.email
        db.add(
            Notification(
                user_id=post.author_id,
                kind="forum_reply",
                title=f"New reply on {post.title[:60]}",
                body=f"{sender_name}: {payload.body.strip()[:100]}",
                link=f"/forum/{post.id}",
            )
        )

    db.commit()
    db.refresh(reply)
    return _serialize_reply(reply)


@router.post("/posts/{post_id}/upvote")
def toggle_forum_upvote(
    post_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    post = db.get(ForumPost, post_id)
    if not post or post.is_removed:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Discussion post not found")

    existing = db.scalar(
        select(ForumUpvote).where(ForumUpvote.post_id == post.id, ForumUpvote.user_id == current_user.id)
    )
    if existing:
        db.delete(existing)
        post.upvotes_count = max(0, post.upvotes_count - 1)
        upvoted = False
    else:
        db.add(ForumUpvote(post_id=post.id, user_id=current_user.id))
        post.upvotes_count += 1
        upvoted = True

    db.commit()
    return {"post_id": post.id, "upvotes_count": post.upvotes_count, "viewer_has_upvoted": upvoted}


@router.delete("/posts/{post_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_forum_post(
    post_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    post = db.get(ForumPost, post_id)
    if not post or post.is_removed:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Discussion post not found")
    if post.author_id != current_user.id and not current_user.is_admin:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Not authorized to remove post")
    post.is_removed = True
    db.commit()
