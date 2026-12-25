package com.xtrocult.app.ui.state

import android.app.Application
import androidx.lifecycle.AndroidViewModel
import androidx.lifecycle.viewModelScope
import com.xtrocult.app.BuildConfig
import com.xtrocult.app.XtrocultApplication
import com.xtrocult.app.data.model.ApplicationCreateRequest
import com.xtrocult.app.data.model.ApplicationItem
import com.xtrocult.app.data.model.ChatMessage
import com.xtrocult.app.data.model.Conversation
import com.xtrocult.app.data.model.ConversationCreateRequest
import com.xtrocult.app.data.model.InvitationCreateRequest
import com.xtrocult.app.data.model.InvitationsMeResponse
import com.xtrocult.app.data.model.PortfolioItemCreate
import com.xtrocult.app.data.model.ProfileDetail
import com.xtrocult.app.data.model.ProfileSummary
import com.xtrocult.app.data.model.ProfileUpdateRequest
import com.xtrocult.app.data.model.Project
import com.xtrocult.app.data.model.ProjectCreateRequest
import com.xtrocult.app.data.model.RegisterRequest
import com.xtrocult.app.data.model.ReportCreateRequest
import kotlinx.coroutines.flow.MutableSharedFlow
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.SharedFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asSharedFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.flow.update
import kotlinx.coroutines.launch

data class AppUiState(
    val currentUser: ProfileDetail? = null,
    val apiBaseUrl: String = BuildConfig.DEFAULT_API_URL,
    val isLoadingAuth: Boolean = false,
    val projects: List<Project> = emptyList(),
    val isLoadingProjects: Boolean = false,
    val people: List<ProfileSummary> = emptyList(),
    val isLoadingPeople: Boolean = false,
    val invitations: InvitationsMeResponse = InvitationsMeResponse(),
    val myApplications: List<ApplicationItem> = emptyList(),
    val conversations: List<Conversation> = emptyList(),
    val activeMessages: List<ChatMessage> = emptyList(),
    val activeConversationId: Int? = null,
    val errorMessage: String? = null,
)

class AppViewModel(application: Application) : AndroidViewModel(application) {
    private val app = application as XtrocultApplication
    private val api = app.api
    private val session = app.sessionStore

    private val _uiState = MutableStateFlow(AppUiState())
    val uiState: StateFlow<AppUiState> = _uiState.asStateFlow()

    private val _toastEvents = MutableSharedFlow<String>()
    val toastEvents: SharedFlow<String> = _toastEvents.asSharedFlow()

    init {
        viewModelScope.launch {
            val savedUrl = session.getApiUrl()
            _uiState.update { it.copy(apiBaseUrl = savedUrl) }
            refreshSession()
            refreshProjects()
            refreshPeople()
        }
    }

    private fun emitMessage(msg: String) {
        viewModelScope.launch { _toastEvents.emit(msg) }
    }

    fun updateApiUrl(url: String) {
        viewModelScope.launch {
            session.saveApiUrl(url)
            val resolved = session.getApiUrl()
            _uiState.update { it.copy(apiBaseUrl = resolved) }
            emitMessage("Server URL updated to $resolved")
            refreshSession()
            refreshProjects()
            refreshPeople()
        }
    }

    fun refreshSession() {
        viewModelScope.launch {
            val token = session.getToken()
            if (token.isNullOrBlank()) {
                _uiState.update { it.copy(currentUser = null) }
                return@launch
            }
            _uiState.update { it.copy(isLoadingAuth = true) }
            runCatching { api.getMe() }
                .onSuccess { me ->
                    _uiState.update { it.copy(currentUser = me, isLoadingAuth = false, errorMessage = null) }
                    refreshInbox()
                }
                .onFailure {
                    session.saveToken(null)
                    _uiState.update { it.copy(currentUser = null, isLoadingAuth = false) }
                }
        }
    }

    fun login(email: String, password: String, onSuccess: () -> Unit = {}) {
        viewModelScope.launch {
            _uiState.update { it.copy(isLoadingAuth = true, errorMessage = null) }
            runCatching {
                api.login(email, password)
                api.getMe()
            }.onSuccess { me ->
                _uiState.update { it.copy(currentUser = me, isLoadingAuth = false) }
                refreshInbox()
                emitMessage("Signed in as ${me.displayName}")
                onSuccess()
            }.onFailure { err ->
                _uiState.update { it.copy(isLoadingAuth = false, errorMessage = err.message) }
                emitMessage(err.message ?: "Login failed")
            }
        }
    }

    fun register(
        displayName: String,
        email: String,
        password: String,
        location: String,
        roles: List<String>,
        onSuccess: () -> Unit = {},
    ) {
        viewModelScope.launch {
            _uiState.update { it.copy(isLoadingAuth = true, errorMessage = null) }
            runCatching {
                api.register(RegisterRequest(email, password, displayName, location, roles))
                api.getMe()
            }.onSuccess { me ->
                _uiState.update { it.copy(currentUser = me, isLoadingAuth = false) }
                refreshPeople()
                emitMessage("Welcome to Xtrocult, ${me.displayName}")
                onSuccess()
            }.onFailure { err ->
                _uiState.update { it.copy(isLoadingAuth = false, errorMessage = err.message) }
                emitMessage(err.message ?: "Registration failed")
            }
        }
    }

    fun logout() {
        viewModelScope.launch {
            api.logout()
            _uiState.update {
                it.copy(
                    currentUser = null,
                    invitations = InvitationsMeResponse(),
                    myApplications = emptyList(),
                    conversations = emptyList(),
                    activeMessages = emptyList(),
                )
            }
            emitMessage("Signed out")
        }
    }

    fun refreshProjects(
        q: String? = null,
        category: String? = null,
        genre: String? = null,
        compensation: String? = null,
        stage: String? = null,
    ) {
        viewModelScope.launch {
            _uiState.update { it.copy(isLoadingProjects = true) }
            runCatching { api.getProjects(q = q, category = category, genre = genre, compensation = compensation, stage = stage) }
                .onSuccess { list ->
                    _uiState.update { it.copy(projects = list, isLoadingProjects = false, errorMessage = null) }
                }
                .onFailure { err ->
                    _uiState.update { it.copy(isLoadingProjects = false, errorMessage = err.message) }
                }
        }
    }

    fun refreshPeople(
        q: String? = null,
        role: String? = null,
        location: String? = null,
        availability: String? = null,
    ) {
        viewModelScope.launch {
            _uiState.update { it.copy(isLoadingPeople = true) }
            runCatching { api.getPeople(q = q, role = role, location = location, availability = availability) }
                .onSuccess { list ->
                    _uiState.update { it.copy(people = list, isLoadingPeople = false) }
                }
                .onFailure { err ->
                    _uiState.update { it.copy(isLoadingPeople = false, errorMessage = err.message) }
                }
        }
    }

    fun createProject(req: ProjectCreateRequest, onCreated: (Int) -> Unit) {
        viewModelScope.launch {
            runCatching { api.createProject(req) }
                .onSuccess { proj ->
                    refreshProjects()
                    emitMessage("Published ${proj.title}")
                    onCreated(proj.id)
                }
                .onFailure { err -> emitMessage(err.message ?: "Failed to publish project") }
        }
    }

    suspend fun loadProjectDetail(id: Int): Result<Project> = runCatching { api.getProject(id) }

    suspend fun loadProjectApplications(id: Int): Result<List<ApplicationItem>> =
        runCatching { api.getProjectApplications(id) }

    fun applyToProject(projectId: Int, req: ApplicationCreateRequest, onDone: () -> Unit) {
        viewModelScope.launch {
            runCatching { api.applyToProject(projectId, req) }
                .onSuccess {
                    refreshInbox()
                    emitMessage("Application submitted")
                    onDone()
                }
                .onFailure { err -> emitMessage(err.message ?: "Application failed") }
        }
    }

    fun updateApplicationStatus(applicationId: Int, status: String, onDone: () -> Unit) {
        viewModelScope.launch {
            runCatching { api.updateApplicationStatus(applicationId, status) }
                .onSuccess {
                    emitMessage("Application marked $status")
                    onDone()
                }
                .onFailure { err -> emitMessage(err.message ?: "Update failed") }
        }
    }

    suspend fun loadPersonDetail(userId: Int): Result<ProfileDetail> =
        runCatching { api.getPerson(userId) }

    fun sendInvitation(req: InvitationCreateRequest, onDone: () -> Unit) {
        viewModelScope.launch {
            runCatching { api.sendInvitation(req) }
                .onSuccess {
                    refreshInbox()
                    emitMessage("Invitation sent")
                    onDone()
                }
                .onFailure { err -> emitMessage(err.message ?: "Failed to send invite") }
        }
    }

    fun respondInvitation(id: Int, status: String, note: String = "") {
        viewModelScope.launch {
            runCatching { api.respondInvitation(id, status, note) }
                .onSuccess {
                    refreshInbox()
                    emitMessage("Invitation updated: $status")
                }
                .onFailure { err -> emitMessage(err.message ?: "Failed to respond") }
        }
    }

    fun refreshInbox() {
        viewModelScope.launch {
            if (_uiState.value.currentUser == null) return@launch
            runCatching {
                val inv = api.getMyInvitations()
                val apps = api.getMyApplications()
                val convs = api.getConversations()
                Triple(inv, apps, convs)
            }.onSuccess { (inv, apps, convs) ->
                _uiState.update {
                    it.copy(invitations = inv, myApplications = apps, conversations = convs)
                }
            }
        }
    }

    fun selectConversation(conversationId: Int) {
        viewModelScope.launch {
            _uiState.update { it.copy(activeConversationId = conversationId) }
            runCatching { api.getMessages(conversationId) }
                .onSuccess { msgs ->
                    _uiState.update { it.copy(activeMessages = msgs) }
                }
                .onFailure { err -> emitMessage(err.message ?: "Failed to load messages") }
        }
    }

    fun startDirectConversation(recipientId: Int, onReady: (Int) -> Unit) {
        viewModelScope.launch {
            runCatching {
                api.createOrGetConversation(
                    ConversationCreateRequest(participantIds = listOf(recipientId)),
                )
            }.onSuccess { conv ->
                refreshInbox()
                selectConversation(conv.id)
                onReady(conv.id)
            }.onFailure { err -> emitMessage(err.message ?: "Could not open chat") }
        }
    }

    fun sendMessage(conversationId: Int, content: String) {
        if (content.isBlank()) return
        viewModelScope.launch {
            runCatching { api.sendMessage(conversationId, content.trim()) }
                .onSuccess { msg ->
                    _uiState.update { state ->
                        if (state.activeConversationId == conversationId) {
                            state.copy(activeMessages = state.activeMessages + msg)
                        } else {
                            state
                        }
                    }
                    refreshInbox()
                }
                .onFailure { err -> emitMessage(err.message ?: "Send failed") }
        }
    }

    fun updateProfile(req: ProfileUpdateRequest) {
        viewModelScope.launch {
            runCatching { api.updateMyProfile(req) }
                .onSuccess { updated ->
                    _uiState.update { it.copy(currentUser = updated) }
                    refreshPeople()
                    emitMessage("Profile saved")
                }
                .onFailure { err -> emitMessage(err.message ?: "Save failed") }
        }
    }

    fun addPortfolioItem(req: PortfolioItemCreate, onDone: () -> Unit = {}) {
        viewModelScope.launch {
            runCatching { api.addPortfolioItem(req) }
                .onSuccess {
                    refreshSession()
                    emitMessage("Portfolio item added")
                    onDone()
                }
                .onFailure { err -> emitMessage(err.message ?: "Failed to add portfolio item") }
        }
    }

    fun deletePortfolioItem(id: Int) {
        viewModelScope.launch {
            runCatching { api.deletePortfolioItem(id) }
                .onSuccess {
                    refreshSession()
                    emitMessage("Portfolio item removed")
                }
                .onFailure { err -> emitMessage(err.message ?: "Remove failed") }
        }
    }

    fun submitReport(targetType: String, targetId: Int, reason: String, details: String = "") {
        viewModelScope.launch {
            runCatching { api.submitReport(ReportCreateRequest(targetType, targetId, reason, details)) }
                .onSuccess { emitMessage("Report submitted to moderators") }
                .onFailure { err -> emitMessage(err.message ?: "Report failed") }
        }
    }
}
