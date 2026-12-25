from collections import defaultdict
from fastapi import APIRouter, Depends, HTTPException, WebSocket, WebSocketDisconnect, status
from sqlalchemy import select
from sqlalchemy.orm import Session, joinedload

from app.database import get_db
from app.models import (
    Conversation,
    ConversationParticipant,
    Message,
    Notification,
    Project,
    User,
)
from app.schemas import (
    ConversationCreate,
    ConversationOut,
    MessageCreate,
    MessageOut,
    NotificationOut,
    ParticipantMini,
)
from app.security import decode_token, get_current_user

router = APIRouter(prefix="/api", tags=["messaging"])


class ConnectionManager:
    def __init__(self):
        self.rooms: dict[int, list[WebSocket]] = defaultdict(list)

    async def connect(self, conversation_id: int, websocket: WebSocket):
        await websocket.accept()
        self.rooms[conversation_id].append(websocket)

    def disconnect(self, conversation_id: int, websocket: WebSocket):
        if websocket in self.rooms[conversation_id]:
            self.rooms[conversation_id].remove(websocket)

    async def broadcast(self, conversation_id: int, payload: dict):
        dead: list[WebSocket] = []
        for ws in self.rooms[conversation_id]:
            try:
                await ws.send_json(payload)
            except Exception:
                dead.append(ws)
        for ws in dead:
            self.disconnect(conversation_id, ws)


ws_manager = ConnectionManager()


def _serialize_message(msg: Message) -> MessageOut:
    p = msg.sender.profile if msg.sender else None
    return MessageOut(
        id=msg.id,
        conversation_id=msg.conversation_id,
        sender_id=msg.sender_id,
        sender_name=p.display_name if p else "Member",
        sender_avatar=p.avatar_url if p else "",
        content=msg.content,
        media_url=msg.media_url,
        created_at=msg.created_at,
    )


def _serialize_conversation(conv: Conversation, db: Session) -> ConversationOut:
    participants = []
    for cp in conv.participants:
        u = cp.user
        p = u.profile if u else None
        participants.append(
            ParticipantMini(
                user_id=cp.user_id,
                display_name=p.display_name if p else (u.email if u else "Member"),
                avatar_url=p.avatar_url if p else "",
            )
        )
    last_msg = conv.messages[-1] if conv.messages else None
    project_title = None
    if conv.project_id:
        proj = db.get(Project, conv.project_id)
        project_title = proj.title if proj else None
    return ConversationOut(
        id=conv.id,
        project_id=conv.project_id,
        project_title=project_title,
        title=conv.title or (project_title or "Direct Conversation"),
        is_group=conv.is_group,
        participants=participants,
        last_message=_serialize_message(last_msg) if last_msg else None,
        created_at=conv.created_at,
    )


@router.get("/conversations", response_model=list[ConversationOut])
def list_my_conversations(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    conv_ids = [
        cp.conversation_id
        for cp in db.scalars(
            select(ConversationParticipant).where(ConversationParticipant.user_id == current_user.id)
        ).all()
    ]
    if not conv_ids:
        return []
    convs = (
        db.scalars(
            select(Conversation)
            .options(
                joinedload(Conversation.participants).joinedload(ConversationParticipant.user).joinedload(User.profile),
                joinedload(Conversation.messages).joinedload(Message.sender).joinedload(User.profile),
            )
            .where(Conversation.id.in_(conv_ids))
            .order_by(Conversation.created_at.desc())
        )
        .unique()
        .all()
    )
    return [_serialize_conversation(c, db) for c in convs]


@router.post("/conversations", response_model=ConversationOut, status_code=status.HTTP_201_CREATED)
def create_or_get_conversation(
    payload: ConversationCreate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    all_ids = sorted(set(payload.participant_ids + [current_user.id]))
    if len(all_ids) < 2 and not payload.project_id:
        raise HTTPException(status_code=400, detail="At least 2 participants required")

    # Deduplicate 1-on-1 direct threads
    if not payload.is_group and not payload.project_id and len(all_ids) == 2:
        my_convs = (
            db.scalars(
                select(Conversation)
                .options(
                    joinedload(Conversation.participants).joinedload(ConversationParticipant.user).joinedload(User.profile),
                    joinedload(Conversation.messages).joinedload(Message.sender).joinedload(User.profile),
                )
                .join(ConversationParticipant)
                .where(
                    ConversationParticipant.user_id == current_user.id,
                    Conversation.is_group.is_(False),
                    Conversation.project_id.is_(None),
                )
            )
            .unique()
            .all()
        )
        for existing in my_convs:
            existing_ids = sorted(cp.user_id for cp in existing.participants)
            if existing_ids == all_ids:
                return _serialize_conversation(existing, db)

    conv = Conversation(
        project_id=payload.project_id,
        title=payload.title.strip(),
        is_group=payload.is_group or len(all_ids) > 2 or bool(payload.project_id),
    )
    db.add(conv)
    db.flush()

    for uid in all_ids:
        if db.get(User, uid):
            db.add(ConversationParticipant(conversation_id=conv.id, user_id=uid))

    db.commit()
    db.refresh(conv)
    return _serialize_conversation(conv, db)


@router.get("/conversations/{conversation_id}/messages", response_model=list[MessageOut])
def get_messages(
    conversation_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    is_member = db.scalar(
        select(ConversationParticipant).where(
            ConversationParticipant.conversation_id == conversation_id,
            ConversationParticipant.user_id == current_user.id,
        )
    )
    if not is_member and not current_user.is_admin:
        raise HTTPException(status_code=403, detail="Not a participant in this conversation")

    msgs = (
        db.scalars(
            select(Message)
            .options(joinedload(Message.sender).joinedload(User.profile))
            .where(Message.conversation_id == conversation_id)
            .order_by(Message.created_at.asc())
        )
        .unique()
        .all()
    )
    return [_serialize_message(m) for m in msgs]


@router.post("/conversations/{conversation_id}/messages", response_model=MessageOut, status_code=status.HTTP_201_CREATED)
async def send_message(
    conversation_id: int,
    payload: MessageCreate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    if not payload.content.strip() and not payload.media_url.strip():
        raise HTTPException(status_code=400, detail="Message content or media_url required")

    is_member = db.scalar(
        select(ConversationParticipant).where(
            ConversationParticipant.conversation_id == conversation_id,
            ConversationParticipant.user_id == current_user.id,
        )
    )
    if not is_member:
        raise HTTPException(status_code=403, detail="Not a participant in this conversation")

    msg = Message(
        conversation_id=conversation_id,
        sender_id=current_user.id,
        content=payload.content.strip(),
        media_url=payload.media_url.strip(),
    )
    db.add(msg)

    # Notify other participants
    other_participants = db.scalars(
        select(ConversationParticipant).where(
            ConversationParticipant.conversation_id == conversation_id,
            ConversationParticipant.user_id != current_user.id,
        )
    ).all()
    sender_name = current_user.profile.display_name if current_user.profile else current_user.email
    for other in other_participants:
        db.add(
            Notification(
                user_id=other.user_id,
                kind="message",
                title=f"New message from {sender_name}",
                body=payload.content.strip()[:120] or "Shared media",
                link="/messages",
            )
        )

    db.commit()
    db.refresh(msg)
    out = _serialize_message(msg)
    await ws_manager.broadcast(conversation_id, out.model_dump(mode="json"))
    return out


@router.websocket("/ws/conversations/{conversation_id}")
async def websocket_conversation(
    websocket: WebSocket,
    conversation_id: int,
    token: str,
    db: Session = Depends(get_db),
):
    user_id = decode_token(token)
    if not user_id:
        await websocket.close(code=4001)
        return
    is_member = db.scalar(
        select(ConversationParticipant).where(
            ConversationParticipant.conversation_id == conversation_id,
            ConversationParticipant.user_id == user_id,
        )
    )
    if not is_member:
        await websocket.close(code=4003)
        return

    await ws_manager.connect(conversation_id, websocket)
    try:
        while True:
            await websocket.receive_text()
    except WebSocketDisconnect:
        ws_manager.disconnect(conversation_id, websocket)


# --- Notifications ---
@router.get("/notifications", response_model=list[NotificationOut])
def list_notifications(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    return db.scalars(
        select(Notification)
        .where(Notification.user_id == current_user.id)
        .order_by(Notification.created_at.desc())
        .limit(50)
    ).all()


@router.post("/notifications/read-all")
def mark_all_notifications_read(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    notes = db.scalars(
        select(Notification).where(Notification.user_id == current_user.id, Notification.is_read.is_(False))
    ).all()
    for n in notes:
        n.is_read = True
    db.commit()
    return {"marked_read": len(notes)}
