export const CREATIVE_ROLES = [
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
] as const;

export const PROJECT_CATEGORIES = [
  "Short Film",
  "Feature Indie",
  "Music Video",
  "Ad Film",
  "Documentary",
  "Web Series",
  "Photography",
  "Theatre",
] as const;

export const PROJECT_GENRES = [
  "Thriller",
  "Drama",
  "Sci-Fi",
  "Experimental",
  "Comedy",
  "Action",
  "Romance",
  "Documentary",
  "Neo-Noir",
] as const;

export const PROJECT_STAGES = [
  { value: "idea", label: "Idea / Concept" },
  { value: "pre_production", label: "Pre-Production" },
  { value: "production", label: "Production" },
  { value: "post_production", label: "Post-Production" },
] as const;

export const COLLAB_PREFS = [
  { value: "paid", label: "Paid" },
  { value: "unpaid", label: "Unpaid" },
  { value: "negotiable", label: "Negotiable" },
  { value: "passion_project", label: "Passion Project" },
  { value: "freelance", label: "Freelance" },
  { value: "long_term", label: "Long-term" },
  { value: "remote", label: "Remote" },
  { value: "on_location", label: "On-location" },
] as const;

export interface VerificationBadges {
  email_verified: boolean;
  phone_verified: boolean;
  identity_verified: boolean;
  portfolio_reviewed: boolean;
}

export interface PortfolioItem {
  id: number;
  user_id: number;
  title: string;
  description: string;
  media_type: string;
  media_url: string;
  external_url: string;
  role_tag: string;
  is_self_produced: boolean;
  visibility?: "public" | "private";
  created_at: string;
}

export interface CreditEntry {
  title: string;
  role: string;
  year: string;
}

export interface ProfileSummary {
  user_id: number;
  display_name: string;
  headline: string;
  avatar_url: string;
  location: string;
  bio: string;
  experience_level: string;
  roles: string[];
  specializations: string[];
  skills: string[];
  genres: string[];
  collaboration_prefs: string[];
  availability: string;
  social_links: Record<string, string>;
  credits: CreditEntry[];
  onboarding_completed: boolean;
  badges: VerificationBadges;
  portfolio_count: number;
  collaborations_count: number;
}

export interface ProfileDetail extends ProfileSummary {
  email?: string | null;
  is_admin: boolean;
  is_suspended: boolean;
  portfolio_items: PortfolioItem[];
}

export interface ProjectRole {
  id: number;
  project_id: number;
  role_name: string;
  count_required: number;
  compensation_type: string;
  compensation_details: string;
  experience_requirement: string;
  requirements: string;
  is_filled: boolean;
}

export interface Collaboration {
  id: number;
  project_id: number;
  project_role_id: number | null;
  user_id: number;
  display_name: string;
  avatar_url: string;
  role_name: string;
  status: string;
  joined_at: string;
}

export interface Project {
  id: number;
  creator_id: number;
  creator: {
    user_id: number;
    display_name: string;
    headline: string;
    avatar_url: string;
    location: string;
    badges: VerificationBadges;
  };
  title: string;
  logline: string;
  description: string;
  story_concept: string;
  category: string;
  genre: string;
  location: string;
  work_mode: string;
  expected_schedule: string;
  stage: string;
  reference_media: string[];
  budget_summary: string;
  compensation_summary: string;
  visibility: string;
  status: string;
  applications_open: boolean;
  terms_checklist: Record<string, string | boolean>;
  roles: ProjectRole[];
  collaborators: Collaboration[];
  applications_count: number;
  created_at: string;
  updated_at: string;
}

export interface Application {
  id: number;
  project_id: number;
  project_title: string;
  project_role_id: number;
  role_name: string;
  applicant_id: number;
  applicant_name: string;
  applicant_avatar: string;
  applicant_location: string;
  applicant_roles: string[];
  introduction: string;
  why_interested: string;
  portfolio_item_ids: number[];
  availability_note: string;
  compensation_expectation: string;
  status: "pending" | "shortlisted" | "accepted" | "rejected";
  created_at: string;
}

export interface Invitation {
  id: number;
  project_id: number;
  project_title: string;
  project_role_id: number | null;
  role_name: string;
  sender_id: number;
  sender_name: string;
  recipient_id: number;
  recipient_name: string;
  message: string;
  status: "pending" | "accepted" | "declined" | "info_requested";
  response_note: string;
  created_at: string;
}

export interface Message {
  id: number;
  conversation_id: number;
  sender_id: number;
  sender_name: string;
  sender_avatar: string;
  content: string;
  media_url: string;
  created_at: string;
}

export interface Conversation {
  id: number;
  project_id: number | null;
  project_title: string | null;
  title: string;
  is_group: boolean;
  participants: { user_id: number; display_name: string; avatar_url: string }[];
  last_message: Message | null;
  created_at: string;
}

export interface NotificationItem {
  id: number;
  kind: string;
  title: string;
  body: string;
  link: string;
  is_read: boolean;
  created_at: string;
}

export interface ReportItem {
  id: number;
  reporter_id: number;
  target_type: string;
  target_id: number;
  reason: string;
  details: string;
  status: string;
  admin_notes: string;
  created_at: string;
  resolved_at: string | null;
}

export interface VerificationRequestItem {
  id: number;
  user_id: number;
  verification_type: string;
  evidence_url: string;
  note: string;
  status: string;
  created_at: string;
}

export const FORUM_CATEGORIES = [
  "Film Breakdown",
  "Cinematography & Lighting",
  "Screenplay & Story",
  "Sound & Music",
  "Chennai Indie Circuit",
  "General Discussion",
] as const;

export interface ForumAuthorMini {
  user_id: number;
  display_name: string;
  headline: string;
  avatar_url: string;
  location: string;
  badges: VerificationBadges;
}

export interface ForumReply {
  id: number;
  post_id: number;
  author: ForumAuthorMini;
  body: string;
  created_at: string;
}

export interface ForumPost {
  id: number;
  author: ForumAuthorMini;
  title: string;
  movie_title: string;
  category: string;
  body: string;
  tags: string[];
  visibility?: "public" | "private";
  upvotes_count: number;
  replies_count: number;
  viewer_has_upvoted: boolean;
  is_pinned: boolean;
  created_at: string;
  updated_at: string;
}

export interface ForumPostDetail extends ForumPost {
  replies: ForumReply[];
}

export interface AssistantAction {
  label: string;
  href: string;
  description: string;
}

export interface AssistantChatResponse {
  reply: string;
  actions: AssistantAction[];
  suggested_prompts: string[];
  mode: string;
}

export interface ScriptAccessGrant {
  id: number;
  vault_entry_id: number;
  granted_to_user_id: number;
  recipient_name: string;
  recipient_email: string;
  nda_acknowledged: boolean;
  acknowledged_at: string | null;
  is_revoked: boolean;
  created_at: string;
}

export interface ScriptAccessLog {
  id: number;
  viewer_id: number;
  viewer_name: string;
  action: string;
  watermark_tag: string;
  created_at: string;
}

export interface ScriptVaultEntry {
  id: number;
  owner_id: number;
  owner_name: string;
  project_id: number | null;
  title: string;
  logline: string;
  file_url: string;
  sha256_hash: string;
  receipt_code: string;
  timestamp_iso: string;
  grants_count: number;
  views_count: number;
  grants: ScriptAccessGrant[];
  access_logs: ScriptAccessLog[];
  created_at: string;
}

export interface SharedScriptSummary {
  vault_entry_id: number;
  title: string;
  logline: string;
  owner_name: string;
  receipt_code: string;
  nda_acknowledged: boolean;
  created_at: string;
}

export interface WatermarkedScript {
  vault_entry_id: number;
  title: string;
  logline: string;
  owner_name: string;
  receipt_code: string;
  sha256_hash: string;
  timestamp_iso: string;
  watermark_banner: string;
  content_text: string;
  file_url: string;
}

export interface ScriptVerifyResponse {
  verified: boolean;
  receipt_code: string;
  sha256_hash: string;
  timestamp_iso: string;
  title: string;
  owner_name: string;
  legal_notice: string;
}

export interface SimilarityMatch {
  target_type: string;
  target_id: number;
  title: string;
  creator_name: string;
  similarity_percent: number;
  overlap_phrases: string[];
}
