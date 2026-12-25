package com.xtrocult.app.data.model

import kotlinx.serialization.SerialName
import kotlinx.serialization.Serializable

object CreativeCatalog {
    val roles = listOf(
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
    )

    val categories = listOf(
        "Short Film",
        "Feature Indie",
        "Music Video",
        "Ad Film",
        "Documentary",
        "Web Series",
        "Photography",
        "Theatre",
    )

    val genres = listOf(
        "Thriller",
        "Drama",
        "Sci-Fi",
        "Experimental",
        "Comedy",
        "Action",
        "Romance",
        "Documentary",
        "Neo-Noir",
    )

    val stages = listOf(
        "idea" to "Idea / Concept",
        "pre_production" to "Pre-Production",
        "production" to "Production",
        "post_production" to "Post-Production",
    )

    val compensations = listOf("paid", "negotiable", "unpaid")
}

@Serializable
data class VerificationBadges(
    @SerialName("email_verified") val emailVerified: Boolean = false,
    @SerialName("phone_verified") val phoneVerified: Boolean = false,
    @SerialName("identity_verified") val identityVerified: Boolean = false,
    @SerialName("portfolio_reviewed") val portfolioReviewed: Boolean = false,
)

@Serializable
data class TokenResponse(
    @SerialName("access_token") val accessToken: String,
    @SerialName("token_type") val tokenType: String = "bearer",
    @SerialName("user_id") val userId: Int,
    @SerialName("is_admin") val isAdmin: Boolean = false,
)

@Serializable
data class LoginRequest(
    val email: String,
    val password: String,
)

@Serializable
data class RegisterRequest(
    val email: String,
    val password: String,
    @SerialName("display_name") val displayName: String,
    val location: String = "Chennai, Tamil Nadu",
    val roles: List<String> = emptyList(),
)

@Serializable
data class PortfolioItem(
    val id: Int,
    @SerialName("user_id") val userId: Int,
    val title: String,
    val description: String = "",
    @SerialName("media_type") val mediaType: String = "video_link",
    @SerialName("media_url") val mediaUrl: String = "",
    @SerialName("external_url") val externalUrl: String = "",
    @SerialName("role_tag") val roleTag: String = "",
    @SerialName("is_self_produced") val isSelfProduced: Boolean = true,
)

@Serializable
data class PortfolioItemCreate(
    val title: String,
    val description: String = "",
    @SerialName("media_type") val mediaType: String = "video_link",
    @SerialName("external_url") val externalUrl: String = "",
    @SerialName("role_tag") val roleTag: String = "",
    @SerialName("is_self_produced") val isSelfProduced: Boolean = true,
)

@Serializable
data class CreditEntry(
    val title: String = "",
    val role: String = "",
    val year: String = "",
)

@Serializable
data class ProfileSummary(
    @SerialName("user_id") val userId: Int,
    @SerialName("display_name") val displayName: String,
    val headline: String = "",
    @SerialName("avatar_url") val avatarUrl: String = "",
    val location: String = "Chennai, Tamil Nadu",
    val bio: String = "",
    @SerialName("experience_level") val experienceLevel: String = "beginner",
    val roles: List<String> = emptyList(),
    val specializations: List<String> = emptyList(),
    val skills: List<String> = emptyList(),
    val genres: List<String> = emptyList(),
    @SerialName("collaboration_prefs") val collaborationPrefs: List<String> = emptyList(),
    val availability: String = "available",
    @SerialName("social_links") val socialLinks: Map<String, String> = emptyMap(),
    val credits: List<CreditEntry> = emptyList(),
    @SerialName("onboarding_completed") val onboardingCompleted: Boolean = false,
    val badges: VerificationBadges = VerificationBadges(),
    @SerialName("portfolio_count") val portfolioCount: Int = 0,
    @SerialName("collaborations_count") val collaborationsCount: Int = 0,
)

@Serializable
data class ProfileDetail(
    @SerialName("user_id") val userId: Int,
    @SerialName("display_name") val displayName: String,
    val headline: String = "",
    @SerialName("avatar_url") val avatarUrl: String = "",
    val location: String = "Chennai, Tamil Nadu",
    val bio: String = "",
    @SerialName("experience_level") val experienceLevel: String = "beginner",
    val roles: List<String> = emptyList(),
    val specializations: List<String> = emptyList(),
    val skills: List<String> = emptyList(),
    val genres: List<String> = emptyList(),
    @SerialName("collaboration_prefs") val collaborationPrefs: List<String> = emptyList(),
    val availability: String = "available",
    @SerialName("social_links") val socialLinks: Map<String, String> = emptyMap(),
    val credits: List<CreditEntry> = emptyList(),
    @SerialName("onboarding_completed") val onboardingCompleted: Boolean = false,
    val badges: VerificationBadges = VerificationBadges(),
    @SerialName("portfolio_count") val portfolioCount: Int = 0,
    @SerialName("collaborations_count") val collaborationsCount: Int = 0,
    val email: String? = null,
    @SerialName("is_admin") val isAdmin: Boolean = false,
    @SerialName("portfolio_items") val portfolioItems: List<PortfolioItem> = emptyList(),
)

@Serializable
data class ProfileUpdateRequest(
    @SerialName("display_name") val displayName: String? = null,
    val headline: String? = null,
    val location: String? = null,
    val bio: String? = null,
    @SerialName("experience_level") val experienceLevel: String? = null,
    val roles: List<String>? = null,
    val skills: List<String>? = null,
    val genres: List<String>? = null,
    @SerialName("collaboration_prefs") val collaborationPrefs: List<String>? = null,
    val availability: String? = null,
)

@Serializable
data class CreatorMini(
    @SerialName("user_id") val userId: Int,
    @SerialName("display_name") val displayName: String,
    val headline: String = "",
    @SerialName("avatar_url") val avatarUrl: String = "",
    val location: String = "",
    val badges: VerificationBadges = VerificationBadges(),
)

@Serializable
data class ProjectRole(
    val id: Int,
    @SerialName("project_id") val projectId: Int,
    @SerialName("role_name") val roleName: String,
    @SerialName("count_required") val countRequired: Int = 1,
    @SerialName("compensation_type") val compensationType: String = "negotiable",
    @SerialName("compensation_details") val compensationDetails: String = "",
    @SerialName("experience_requirement") val experienceRequirement: String = "any",
    val requirements: String = "",
    @SerialName("is_filled") val isFilled: Boolean = false,
)

@Serializable
data class ProjectRoleCreate(
    @SerialName("role_name") val roleName: String,
    @SerialName("count_required") val countRequired: Int = 1,
    @SerialName("compensation_type") val compensationType: String = "negotiable",
    @SerialName("compensation_details") val compensationDetails: String = "",
    @SerialName("experience_requirement") val experienceRequirement: String = "any",
    val requirements: String = "",
)

@Serializable
data class Collaboration(
    val id: Int,
    @SerialName("project_id") val projectId: Int,
    @SerialName("project_role_id") val projectRoleId: Int? = null,
    @SerialName("user_id") val userId: Int,
    @SerialName("display_name") val displayName: String,
    @SerialName("avatar_url") val avatarUrl: String = "",
    @SerialName("role_name") val roleName: String,
    val status: String,
)

@Serializable
data class Project(
    val id: Int,
    @SerialName("creator_id") val creatorId: Int,
    val creator: CreatorMini,
    val title: String,
    val logline: String = "",
    val description: String = "",
    @SerialName("story_concept") val storyConcept: String = "",
    val category: String,
    val genre: String,
    val location: String,
    @SerialName("work_mode") val workMode: String = "on_location",
    @SerialName("expected_schedule") val expectedSchedule: String = "",
    val stage: String,
    @SerialName("budget_summary") val budgetSummary: String = "",
    @SerialName("compensation_summary") val compensationSummary: String = "negotiable",
    val visibility: String = "public",
    val status: String = "active",
    @SerialName("applications_open") val applicationsOpen: Boolean = true,
    val roles: List<ProjectRole> = emptyList(),
    val collaborators: List<Collaboration> = emptyList(),
    @SerialName("applications_count") val applicationsCount: Int = 0,
)

@Serializable
data class ProjectCreateRequest(
    val title: String,
    val logline: String = "",
    val description: String = "",
    @SerialName("story_concept") val storyConcept: String = "",
    val category: String = "Short Film",
    val genre: String = "Thriller",
    val location: String = "Chennai, Tamil Nadu",
    @SerialName("work_mode") val workMode: String = "on_location",
    @SerialName("expected_schedule") val expectedSchedule: String = "",
    val stage: String = "idea",
    @SerialName("budget_summary") val budgetSummary: String = "",
    @SerialName("compensation_summary") val compensationSummary: String = "negotiable",
    val visibility: String = "public",
    val roles: List<ProjectRoleCreate> = emptyList(),
)

@Serializable
data class ApplicationCreateRequest(
    @SerialName("project_role_id") val projectRoleId: Int,
    val introduction: String,
    @SerialName("why_interested") val whyInterested: String = "",
    @SerialName("portfolio_item_ids") val portfolioItemIds: List<Int> = emptyList(),
    @SerialName("availability_note") val availabilityNote: String = "",
    @SerialName("compensation_expectation") val compensationExpectation: String = "",
)

@Serializable
data class ApplicationItem(
    val id: Int,
    @SerialName("project_id") val projectId: Int,
    @SerialName("project_title") val projectTitle: String,
    @SerialName("project_role_id") val projectRoleId: Int,
    @SerialName("role_name") val roleName: String,
    @SerialName("applicant_id") val applicantId: Int,
    @SerialName("applicant_name") val applicantName: String,
    @SerialName("applicant_location") val applicantLocation: String = "",
    val introduction: String,
    @SerialName("why_interested") val whyInterested: String = "",
    @SerialName("availability_note") val availabilityNote: String = "",
    @SerialName("compensation_expectation") val compensationExpectation: String = "",
    val status: String,
)

@Serializable
data class StatusUpdateRequest(val status: String)

@Serializable
data class InvitationCreateRequest(
    @SerialName("project_id") val projectId: Int,
    @SerialName("recipient_id") val recipientId: Int,
    @SerialName("role_name") val roleName: String,
    val message: String,
)

@Serializable
data class InvitationRespondRequest(
    val status: String,
    @SerialName("response_note") val responseNote: String = "",
)

@Serializable
data class InvitationItem(
    val id: Int,
    @SerialName("project_id") val projectId: Int,
    @SerialName("project_title") val projectTitle: String,
    @SerialName("role_name") val roleName: String,
    @SerialName("sender_id") val senderId: Int,
    @SerialName("sender_name") val senderName: String,
    @SerialName("recipient_id") val recipientId: Int,
    @SerialName("recipient_name") val recipientName: String,
    val message: String,
    val status: String,
    @SerialName("response_note") val responseNote: String = "",
)

@Serializable
data class InvitationsMeResponse(
    val received: List<InvitationItem> = emptyList(),
    val sent: List<InvitationItem> = emptyList(),
)

@Serializable
data class ParticipantMini(
    @SerialName("user_id") val userId: Int,
    @SerialName("display_name") val displayName: String,
    @SerialName("avatar_url") val avatarUrl: String = "",
)

@Serializable
data class ChatMessage(
    val id: Int,
    @SerialName("conversation_id") val conversationId: Int,
    @SerialName("sender_id") val senderId: Int,
    @SerialName("sender_name") val senderName: String,
    val content: String,
    @SerialName("media_url") val mediaUrl: String = "",
    @SerialName("created_at") val createdAt: String = "",
)

@Serializable
data class Conversation(
    val id: Int,
    @SerialName("project_id") val projectId: Int? = null,
    @SerialName("project_title") val projectTitle: String? = null,
    val title: String,
    @SerialName("is_group") val isGroup: Boolean = false,
    val participants: List<ParticipantMini> = emptyList(),
    @SerialName("last_message") val lastMessage: ChatMessage? = null,
)

@Serializable
data class ConversationCreateRequest(
    @SerialName("participant_ids") val participantIds: List<Int>,
    @SerialName("project_id") val projectId: Int? = null,
    val title: String = "",
    @SerialName("is_group") val isGroup: Boolean = false,
)

@Serializable
data class MessageCreateRequest(
    val content: String,
    @SerialName("media_url") val mediaUrl: String = "",
)

@Serializable
data class ReportCreateRequest(
    @SerialName("target_type") val targetType: String,
    @SerialName("target_id") val targetId: Int,
    val reason: String,
    val details: String = "",
)

@Serializable
data class ApiErrorResponse(val detail: String = "Request failed")
