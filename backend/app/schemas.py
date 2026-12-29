from datetime import datetime
from pydantic import BaseModel, ConfigDict, EmailStr, Field


CREATIVE_ROLES = [
    "Director",
    "Actor",
    "Producer",
    "Cinematographer",
    "Photographer",
    "Videographer",
    "Music Director",
    "Editor",
    "Scriptwriter",
    "Sound Designer",
    "Art Director",
    "Other",
]

COLLABORATION_PREFS = [
    "paid",
    "unpaid",
    "negotiable",
    "passion_project",
    "freelance",
    "long_term",
    "remote",
    "on_location",
]


# --- Auth ---
class RegisterRequest(BaseModel):
    email: EmailStr
    password: str = Field(min_length=6, max_length=128)
    display_name: str = Field(min_length=2, max_length=120)
    location: str = "Chennai, Tamil Nadu"
    roles: list[str] = Field(default_factory=list)


class LoginRequest(BaseModel):
    email: EmailStr
    password: str


class GoogleDemoAuthRequest(BaseModel):
    email: EmailStr
    display_name: str = Field(min_length=2, max_length=120)


class ForgotPasswordRequest(BaseModel):
    email: EmailStr


class ResetPasswordRequest(BaseModel):
    token: str
    new_password: str = Field(min_length=6, max_length=128)


class TokenResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    user_id: int
    is_admin: bool


# --- Profiles & Portfolios ---
class VerificationBadges(BaseModel):
    email_verified: bool
    phone_verified: bool
    identity_verified: bool
    portfolio_reviewed: bool


class PortfolioItemCreate(BaseModel):
    title: str = Field(min_length=2, max_length=160)
    description: str = ""
    media_type: str = "video_link"  # image, video_upload, video_link, script, concept
    media_url: str = ""
    external_url: str = ""
    role_tag: str = ""
    is_self_produced: bool = True
    visibility: str = "public"  # public, private


class PortfolioItemOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    user_id: int
    title: str
    description: str
    media_type: str
    media_url: str
    external_url: str
    role_tag: str
    is_self_produced: bool
    visibility: str = "public"
    created_at: datetime


class ProfileUpdate(BaseModel):
    display_name: str | None = None
    headline: str | None = None
    avatar_url: str | None = None
    location: str | None = None
    bio: str | None = None
    experience_level: str | None = None
    roles: list[str] | None = None
    specializations: list[str] | None = None
    skills: list[str] | None = None
    genres: list[str] | None = None
    collaboration_prefs: list[str] | None = None
    availability: str | None = None
    social_links: dict | None = None
    credits: list[dict] | None = None
    onboarding_completed: bool | None = None


class ProfileSummaryOut(BaseModel):
    user_id: int
    display_name: str
    headline: str
    avatar_url: str
    location: str
    bio: str
    experience_level: str
    roles: list[str]
    specializations: list[str]
    skills: list[str]
    genres: list[str]
    collaboration_prefs: list[str]
    availability: str
    social_links: dict
    credits: list[dict]
    onboarding_completed: bool
    badges: VerificationBadges
    portfolio_count: int = 0
    collaborations_count: int = 0


class ProfileDetailOut(ProfileSummaryOut):
    email: str | None = None
    is_admin: bool = False
    is_suspended: bool = False
    portfolio_items: list[PortfolioItemOut] = Field(default_factory=list)


# --- Projects ---
class ProjectRoleCreate(BaseModel):
    role_name: str = Field(min_length=2, max_length=100)
    count_required: int = Field(default=1, ge=1, le=50)
    compensation_type: str = "negotiable"  # paid, unpaid, negotiable
    compensation_details: str = ""
    experience_requirement: str = "any"
    requirements: str = ""


class ProjectRoleOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    project_id: int
    role_name: str
    count_required: int
    compensation_type: str
    compensation_details: str
    experience_requirement: str
    requirements: str
    is_filled: bool


class ProjectCreate(BaseModel):
    title: str = Field(min_length=3, max_length=180)
    logline: str = ""
    description: str = ""
    story_concept: str = ""
    category: str = "Short Film"
    genre: str = "Drama"
    location: str = "Chennai, Tamil Nadu"
    work_mode: str = "on_location"
    expected_schedule: str = ""
    stage: str = "idea"
    reference_media: list[str] = Field(default_factory=list)
    budget_summary: str = ""
    compensation_summary: str = "negotiable"
    visibility: str = "public"
    terms_checklist: dict = Field(default_factory=dict)
    roles: list[ProjectRoleCreate] = Field(default_factory=list)


class ProjectUpdate(BaseModel):
    title: str | None = None
    logline: str | None = None
    description: str | None = None
    story_concept: str | None = None
    category: str | None = None
    genre: str | None = None
    location: str | None = None
    work_mode: str | None = None
    expected_schedule: str | None = None
    stage: str | None = None
    reference_media: list[str] | None = None
    budget_summary: str | None = None
    compensation_summary: str | None = None
    visibility: str | None = None
    status: str | None = None
    applications_open: bool | None = None
    terms_checklist: dict | None = None
    roles: list[ProjectRoleCreate] | None = None


class CreatorMini(BaseModel):
    user_id: int
    display_name: str
    headline: str
    avatar_url: str
    location: str
    badges: VerificationBadges


class CollaborationOut(BaseModel):
    id: int
    project_id: int
    project_role_id: int | None
    user_id: int
    display_name: str
    avatar_url: str
    role_name: str
    status: str
    joined_at: datetime


class ProjectOut(BaseModel):
    id: int
    creator_id: int
    creator: CreatorMini
    title: str
    logline: str
    description: str
    story_concept: str
    category: str
    genre: str
    location: str
    work_mode: str
    expected_schedule: str
    stage: str
    reference_media: list[str]
    budget_summary: str
    compensation_summary: str
    visibility: str
    status: str
    applications_open: bool
    terms_checklist: dict
    roles: list[ProjectRoleOut]
    collaborators: list[CollaborationOut] = Field(default_factory=list)
    applications_count: int = 0
    created_at: datetime
    updated_at: datetime


# --- Applications & Invitations ---
class ApplicationCreate(BaseModel):
    project_role_id: int
    introduction: str = Field(min_length=10, max_length=2000)
    why_interested: str = ""
    portfolio_item_ids: list[int] = Field(default_factory=list)
    availability_note: str = ""
    compensation_expectation: str = ""


class ApplicationStatusUpdate(BaseModel):
    status: str  # pending, shortlisted, accepted, rejected


class ApplicationOut(BaseModel):
    id: int
    project_id: int
    project_title: str
    project_role_id: int
    role_name: str
    applicant_id: int
    applicant_name: str
    applicant_avatar: str
    applicant_location: str
    applicant_roles: list[str]
    introduction: str
    why_interested: str
    portfolio_item_ids: list[int]
    availability_note: str
    compensation_expectation: str
    status: str
    created_at: datetime


class InvitationCreate(BaseModel):
    project_id: int
    project_role_id: int | None = None
    recipient_id: int
    role_name: str = ""
    message: str = Field(min_length=5, max_length=2000)


class InvitationRespond(BaseModel):
    status: str  # accepted, declined, info_requested
    response_note: str = ""


class InvitationOut(BaseModel):
    id: int
    project_id: int
    project_title: str
    project_role_id: int | None
    role_name: str
    sender_id: int
    sender_name: str
    recipient_id: int
    recipient_name: str
    message: str
    status: str
    response_note: str
    created_at: datetime


# --- Messaging & Notifications ---
class ConversationCreate(BaseModel):
    participant_ids: list[int] = Field(default_factory=list)
    project_id: int | None = None
    title: str = ""
    is_group: bool = False


class MessageCreate(BaseModel):
    content: str = ""
    media_url: str = ""


class MessageOut(BaseModel):
    id: int
    conversation_id: int
    sender_id: int
    sender_name: str
    sender_avatar: str
    content: str
    media_url: str
    created_at: datetime


class ParticipantMini(BaseModel):
    user_id: int
    display_name: str
    avatar_url: str


class ConversationOut(BaseModel):
    id: int
    project_id: int | None
    project_title: str | None = None
    title: str
    is_group: bool
    participants: list[ParticipantMini]
    last_message: MessageOut | None = None
    created_at: datetime


class NotificationOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    kind: str
    title: str
    body: str
    link: str
    is_read: bool
    created_at: datetime


# --- Trust, Safety & Admin ---
class ReportCreate(BaseModel):
    target_type: str  # project, user
    target_id: int
    reason: str = Field(min_length=3, max_length=120)
    details: str = ""


class ReportOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    reporter_id: int
    target_type: str
    target_id: int
    reason: str
    details: str
    status: str
    admin_notes: str
    created_at: datetime
    resolved_at: datetime | None


class ReportResolveRequest(BaseModel):
    status: str  # resolved, dismissed
    admin_notes: str = ""
    action: str = "none"  # none, suspend_user, remove_project


class VerificationRequestCreate(BaseModel):
    verification_type: str  # phone, identity, portfolio
    evidence_url: str = ""
    note: str = ""


class VerificationRequestOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    user_id: int
    verification_type: str
    evidence_url: str
    note: str
    status: str
    created_at: datetime


class VerificationReview(BaseModel):
    status: str  # approved, rejected


# --- Movie Discussion Forum ---
class ForumPostCreate(BaseModel):
    title: str = Field(min_length=4, max_length=200)
    movie_title: str = ""
    category: str = "General Discussion"
    body: str = Field(min_length=8, max_length=8000)
    tags: list[str] = Field(default_factory=list)
    visibility: str = "public"  # public, private


class ForumReplyCreate(BaseModel):
    body: str = Field(min_length=2, max_length=4000)


class ForumReplyOut(BaseModel):
    id: int
    post_id: int
    author: CreatorMini
    body: str
    created_at: datetime


class ForumPostOut(BaseModel):
    id: int
    author: CreatorMini
    title: str
    movie_title: str
    category: str
    body: str
    tags: list[str]
    visibility: str = "public"
    upvotes_count: int
    replies_count: int
    viewer_has_upvoted: bool = False
    is_pinned: bool = False
    created_at: datetime
    updated_at: datetime


class ForumPostDetailOut(ForumPostOut):
    replies: list[ForumReplyOut] = Field(default_factory=list)


# --- AI Navigation & Guidance Assistant ---
class AssistantHistoryMessage(BaseModel):
    role: str  # user, assistant
    content: str


class AssistantChatRequest(BaseModel):
    message: str = Field(min_length=1, max_length=2000)
    current_path: str = "/"
    history: list[AssistantHistoryMessage] = Field(default_factory=list)


class AssistantAction(BaseModel):
    label: str
    href: str
    description: str = ""


class AssistantChatResponse(BaseModel):
    reply: str
    actions: list[AssistantAction] = Field(default_factory=list)
    suggested_prompts: list[str] = Field(default_factory=list)
    mode: str = "guided"


# --- Script IP Vault & Anti-Plagiarism ---
class ScriptVaultCreate(BaseModel):
    title: str = Field(min_length=2, max_length=200)
    logline: str = Field(default="", max_length=400)
    content_text: str = Field(min_length=20, max_length=100000)
    project_id: int | None = None
    file_url: str = ""


class ScriptAccessGrantCreate(BaseModel):
    recipient_email: EmailStr


class ScriptAccessGrantOut(BaseModel):
    id: int
    vault_entry_id: int
    granted_to_user_id: int
    recipient_name: str
    recipient_email: str
    nda_acknowledged: bool
    acknowledged_at: datetime | None
    is_revoked: bool
    created_at: datetime


class ScriptAccessLogOut(BaseModel):
    id: int
    viewer_id: int
    viewer_name: str
    action: str
    watermark_tag: str
    created_at: datetime


class ScriptVaultEntryOut(BaseModel):
    id: int
    owner_id: int
    owner_name: str
    project_id: int | None
    title: str
    logline: str
    file_url: str
    sha256_hash: str
    receipt_code: str
    timestamp_iso: str
    grants_count: int = 0
    views_count: int = 0
    grants: list[ScriptAccessGrantOut] = Field(default_factory=list)
    access_logs: list[ScriptAccessLogOut] = Field(default_factory=list)
    created_at: datetime


class SharedScriptSummaryOut(BaseModel):
    vault_entry_id: int
    title: str
    logline: str
    owner_name: str
    receipt_code: str
    nda_acknowledged: bool
    created_at: datetime


class WatermarkedScriptOut(BaseModel):
    vault_entry_id: int
    title: str
    logline: str
    owner_name: str
    receipt_code: str
    sha256_hash: str
    timestamp_iso: str
    watermark_banner: str
    content_text: str
    file_url: str


class ScriptVerifyRequest(BaseModel):
    receipt_code: str = ""
    sha256_hash: str = ""


class ScriptVerifyResponse(BaseModel):
    verified: bool
    receipt_code: str = ""
    sha256_hash: str = ""
    timestamp_iso: str = ""
    title: str = ""
    owner_name: str = ""
    legal_notice: str


class SimilarityMatchOut(BaseModel):
    target_type: str  # project, vault
    target_id: int
    title: str
    creator_name: str
    similarity_percent: int
    overlap_phrases: list[str] = Field(default_factory=list)


class SimilarityCheckRequest(BaseModel):
    text: str = Field(min_length=20, max_length=100000)


class ProjectPrefillRequest(BaseModel):
    idea: str = Field(min_length=8, max_length=3000)


class ProjectPrefillResponse(BaseModel):
    title: str
    logline: str
    description: str
    story_concept: str
    category: str
    genre: str
    location: str
    work_mode: str
    expected_schedule: str
    stage: str
    budget_summary: str
    compensation_summary: str
    roles: list[ProjectRoleCreate]
    mode: str = "guided"
