package com.xtrocult.app.data.remote

import com.xtrocult.app.data.local.SessionStore
import com.xtrocult.app.data.model.ApiErrorResponse
import com.xtrocult.app.data.model.ApplicationCreateRequest
import com.xtrocult.app.data.model.ApplicationItem
import com.xtrocult.app.data.model.ChatMessage
import com.xtrocult.app.data.model.Conversation
import com.xtrocult.app.data.model.ConversationCreateRequest
import com.xtrocult.app.data.model.InvitationCreateRequest
import com.xtrocult.app.data.model.InvitationItem
import com.xtrocult.app.data.model.InvitationRespondRequest
import com.xtrocult.app.data.model.InvitationsMeResponse
import com.xtrocult.app.data.model.LoginRequest
import com.xtrocult.app.data.model.MessageCreateRequest
import com.xtrocult.app.data.model.PortfolioItem
import com.xtrocult.app.data.model.PortfolioItemCreate
import com.xtrocult.app.data.model.ProfileDetail
import com.xtrocult.app.data.model.ProfileSummary
import com.xtrocult.app.data.model.ProfileUpdateRequest
import com.xtrocult.app.data.model.Project
import com.xtrocult.app.data.model.ProjectCreateRequest
import com.xtrocult.app.data.model.RegisterRequest
import com.xtrocult.app.data.model.ReportCreateRequest
import com.xtrocult.app.data.model.StatusUpdateRequest
import com.xtrocult.app.data.model.TokenResponse
import io.ktor.client.HttpClient
import io.ktor.client.call.body
import io.ktor.client.engine.okhttp.OkHttp
import io.ktor.client.plugins.contentnegotiation.ContentNegotiation
import io.ktor.client.request.HttpRequestBuilder
import io.ktor.client.request.delete
import io.ktor.client.request.get
import io.ktor.client.request.header
import io.ktor.client.request.parameter
import io.ktor.client.request.patch
import io.ktor.client.request.post
import io.ktor.client.request.put
import io.ktor.client.request.setBody
import io.ktor.client.statement.HttpResponse
import io.ktor.http.ContentType
import io.ktor.http.HttpHeaders
import io.ktor.http.contentType
import io.ktor.http.isSuccess
import io.ktor.serialization.kotlinx.json.json
import kotlinx.serialization.json.Json

class ApiException(message: String) : Exception(message)

class XtrocultApi(private val sessionStore: SessionStore) {
    private val json = Json {
        ignoreUnknownKeys = true
        isLenient = true
        encodeDefaults = true
    }

    private val client = HttpClient(OkHttp) {
        install(ContentNegotiation) {
            json(json)
        }
    }

    private suspend fun HttpRequestBuilder.applyAuth() {
        val token = sessionStore.getToken()
        if (!token.isNullOrBlank()) {
            header(HttpHeaders.Authorization, "Bearer $token")
        }
    }

    private suspend inline fun <reified T> parseOrThrow(response: HttpResponse): T {
        if (!response.status.isSuccess()) {
            val msg = runCatching { response.body<ApiErrorResponse>().detail }
                .getOrDefault("Error ${response.status.value}")
            throw ApiException(msg)
        }
        return response.body()
    }

    suspend fun login(email: String, password: String): TokenResponse {
        val base = sessionStore.getApiUrl()
        val resp = client.post("$base/api/auth/login") {
            contentType(ContentType.Application.Json)
            setBody(LoginRequest(email.trim(), password))
        }
        val token = parseOrThrow<TokenResponse>(resp)
        sessionStore.saveToken(token.accessToken)
        return token
    }

    suspend fun register(req: RegisterRequest): TokenResponse {
        val base = sessionStore.getApiUrl()
        val resp = client.post("$base/api/auth/register") {
            contentType(ContentType.Application.Json)
            setBody(req)
        }
        val token = parseOrThrow<TokenResponse>(resp)
        sessionStore.saveToken(token.accessToken)
        return token
    }

    suspend fun getMe(): ProfileDetail {
        val base = sessionStore.getApiUrl()
        val resp = client.get("$base/api/auth/me") { applyAuth() }
        return parseOrThrow(resp)
    }

    suspend fun logout() {
        sessionStore.saveToken(null)
    }

    suspend fun getProjects(
        q: String? = null,
        category: String? = null,
        genre: String? = null,
        compensation: String? = null,
        stage: String? = null,
        creatorId: Int? = null,
    ): List<Project> {
        val base = sessionStore.getApiUrl()
        val resp = client.get("$base/api/projects") {
            applyAuth()
            q?.takeIf { it.isNotBlank() }?.let { parameter("q", it) }
            category?.takeIf { it.isNotBlank() }?.let { parameter("category", it) }
            genre?.takeIf { it.isNotBlank() }?.let { parameter("genre", it) }
            compensation?.takeIf { it.isNotBlank() }?.let { parameter("compensation", it) }
            stage?.takeIf { it.isNotBlank() }?.let { parameter("stage", it) }
            creatorId?.let { parameter("creator_id", it) }
        }
        return parseOrThrow(resp)
    }

    suspend fun getProject(id: Int): Project {
        val base = sessionStore.getApiUrl()
        val resp = client.get("$base/api/projects/$id") { applyAuth() }
        return parseOrThrow(resp)
    }

    suspend fun createProject(req: ProjectCreateRequest): Project {
        val base = sessionStore.getApiUrl()
        val resp = client.post("$base/api/projects") {
            applyAuth()
            contentType(ContentType.Application.Json)
            setBody(req)
        }
        return parseOrThrow(resp)
    }

    suspend fun getPeople(
        q: String? = null,
        role: String? = null,
        location: String? = null,
        availability: String? = null,
    ): List<ProfileSummary> {
        val base = sessionStore.getApiUrl()
        val resp = client.get("$base/api/profiles") {
            applyAuth()
            q?.takeIf { it.isNotBlank() }?.let { parameter("q", it) }
            role?.takeIf { it.isNotBlank() }?.let { parameter("role", it) }
            location?.takeIf { it.isNotBlank() }?.let { parameter("location", it) }
            availability?.takeIf { it.isNotBlank() }?.let { parameter("availability", it) }
        }
        return parseOrThrow(resp)
    }

    suspend fun getPerson(userId: Int): ProfileDetail {
        val base = sessionStore.getApiUrl()
        val resp = client.get("$base/api/profiles/$userId") { applyAuth() }
        return parseOrThrow(resp)
    }

    suspend fun updateMyProfile(req: ProfileUpdateRequest): ProfileDetail {
        val base = sessionStore.getApiUrl()
        val resp = client.put("$base/api/profiles/me") {
            applyAuth()
            contentType(ContentType.Application.Json)
            setBody(req)
        }
        return parseOrThrow(resp)
    }

    suspend fun addPortfolioItem(req: PortfolioItemCreate): PortfolioItem {
        val base = sessionStore.getApiUrl()
        val resp = client.post("$base/api/portfolios") {
            applyAuth()
            contentType(ContentType.Application.Json)
            setBody(req)
        }
        return parseOrThrow(resp)
    }

    suspend fun deletePortfolioItem(id: Int) {
        val base = sessionStore.getApiUrl()
        val resp = client.delete("$base/api/portfolios/$id") { applyAuth() }
        if (!resp.status.isSuccess()) {
            throw ApiException("Delete failed (${resp.status.value})")
        }
    }

    suspend fun applyToProject(projectId: Int, req: ApplicationCreateRequest): ApplicationItem {
        val base = sessionStore.getApiUrl()
        val resp = client.post("$base/api/projects/$projectId/applications") {
            applyAuth()
            contentType(ContentType.Application.Json)
            setBody(req)
        }
        return parseOrThrow(resp)
    }

    suspend fun getProjectApplications(projectId: Int): List<ApplicationItem> {
        val base = sessionStore.getApiUrl()
        val resp = client.get("$base/api/projects/$projectId/applications") { applyAuth() }
        return parseOrThrow(resp)
    }

    suspend fun getMyApplications(): List<ApplicationItem> {
        val base = sessionStore.getApiUrl()
        val resp = client.get("$base/api/applications/me") { applyAuth() }
        return parseOrThrow(resp)
    }

    suspend fun updateApplicationStatus(applicationId: Int, status: String): ApplicationItem {
        val base = sessionStore.getApiUrl()
        val resp = client.patch("$base/api/applications/$applicationId") {
            applyAuth()
            contentType(ContentType.Application.Json)
            setBody(StatusUpdateRequest(status))
        }
        return parseOrThrow(resp)
    }

    suspend fun sendInvitation(req: InvitationCreateRequest): InvitationItem {
        val base = sessionStore.getApiUrl()
        val resp = client.post("$base/api/invitations") {
            applyAuth()
            contentType(ContentType.Application.Json)
            setBody(req)
        }
        return parseOrThrow(resp)
    }

    suspend fun getMyInvitations(): InvitationsMeResponse {
        val base = sessionStore.getApiUrl()
        val resp = client.get("$base/api/invitations/me") { applyAuth() }
        return parseOrThrow(resp)
    }

    suspend fun respondInvitation(id: Int, status: String, note: String = ""): InvitationItem {
        val base = sessionStore.getApiUrl()
        val resp = client.patch("$base/api/invitations/$id") {
            applyAuth()
            contentType(ContentType.Application.Json)
            setBody(InvitationRespondRequest(status, note))
        }
        return parseOrThrow(resp)
    }

    suspend fun getConversations(): List<Conversation> {
        val base = sessionStore.getApiUrl()
        val resp = client.get("$base/api/conversations") { applyAuth() }
        return parseOrThrow(resp)
    }

    suspend fun createOrGetConversation(req: ConversationCreateRequest): Conversation {
        val base = sessionStore.getApiUrl()
        val resp = client.post("$base/api/conversations") {
            applyAuth()
            contentType(ContentType.Application.Json)
            setBody(req)
        }
        return parseOrThrow(resp)
    }

    suspend fun getMessages(conversationId: Int): List<ChatMessage> {
        val base = sessionStore.getApiUrl()
        val resp = client.get("$base/api/conversations/$conversationId/messages") { applyAuth() }
        return parseOrThrow(resp)
    }

    suspend fun sendMessage(conversationId: Int, content: String): ChatMessage {
        val base = sessionStore.getApiUrl()
        val resp = client.post("$base/api/conversations/$conversationId/messages") {
            applyAuth()
            contentType(ContentType.Application.Json)
            setBody(MessageCreateRequest(content))
        }
        return parseOrThrow(resp)
    }

    suspend fun submitReport(req: ReportCreateRequest) {
        val base = sessionStore.getApiUrl()
        val resp = client.post("$base/api/reports") {
            applyAuth()
            contentType(ContentType.Application.Json)
            setBody(req)
        }
        if (!resp.status.isSuccess()) {
            throw ApiException("Report failed (${resp.status.value})")
        }
    }
}
