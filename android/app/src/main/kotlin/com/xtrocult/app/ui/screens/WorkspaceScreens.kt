package com.xtrocult.app.ui.screens

import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.ExperimentalLayoutApi
import androidx.compose.foundation.layout.FlowRow
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.filled.Send
import androidx.compose.material.icons.outlined.Delete
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.Card
import androidx.compose.material3.CardDefaults
import androidx.compose.material3.FilterChip
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.Tab
import androidx.compose.material3.TabRow
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.mutableStateListOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.unit.dp
import com.xtrocult.app.data.model.CreativeCatalog
import com.xtrocult.app.data.model.PortfolioItemCreate
import com.xtrocult.app.data.model.ProfileUpdateRequest
import com.xtrocult.app.ui.components.PillBadge
import com.xtrocult.app.ui.components.VerificationBadgeRow
import com.xtrocult.app.ui.state.AppUiState
import com.xtrocult.app.ui.state.AppViewModel
import com.xtrocult.app.ui.theme.AmberFilm
import com.xtrocult.app.ui.theme.BorderSubtle
import com.xtrocult.app.ui.theme.CanvasDark
import com.xtrocult.app.ui.theme.InkLight
import com.xtrocult.app.ui.theme.Sage
import com.xtrocult.app.ui.theme.SurfaceDark
import com.xtrocult.app.ui.theme.Terracotta

@Composable
fun InboxScreen(
    state: AppUiState,
    viewModel: AppViewModel,
    onOpenProject: (Int) -> Unit,
    onRequireAuth: () -> Unit,
) {
    if (state.currentUser == null) {
        Column(
            modifier = Modifier.fillMaxSize().padding(24.dp),
            verticalArrangement = Arrangement.Center,
            horizontalAlignment = Alignment.CenterHorizontally,
        ) {
            Text("Sign in to manage invitations, applications, and messages.", style = MaterialTheme.typography.titleMedium)
            Spacer(modifier = Modifier.height(12.dp))
            Button(
                onClick = onRequireAuth,
                colors = ButtonDefaults.buttonColors(containerColor = AmberFilm, contentColor = CanvasDark),
            ) { Text("Sign in") }
        }
        return
    }

    var selectedTab by remember { mutableIntStateOf(0) }
    LaunchedEffect(state.currentUser.userId) {
        viewModel.refreshInbox()
    }

    Column(modifier = Modifier.fillMaxSize()) {
        TabRow(
            selectedTabIndex = selectedTab,
            containerColor = SurfaceDark,
            contentColor = AmberFilm,
        ) {
            Tab(selected = selectedTab == 0, onClick = { selectedTab = 0 }, text = {
                Text("Invites (${state.invitations.received.size})")
            })
            Tab(selected = selectedTab == 1, onClick = { selectedTab = 1 }, text = {
                Text("Applied (${state.myApplications.size})")
            })
            Tab(selected = selectedTab == 2, onClick = { selectedTab = 2 }, text = {
                Text("Messages (${state.conversations.size})")
            })
        }

        when (selectedTab) {
            0 -> LazyColumn(
                contentPadding = PaddingValues(16.dp),
                verticalArrangement = Arrangement.spacedBy(12.dp),
            ) {
                items(state.invitations.received, key = { it.id }) { inv ->
                    Card(
                        colors = CardDefaults.cardColors(containerColor = SurfaceDark),
                        border = BorderStroke(1.dp, BorderSubtle),
                    ) {
                        Column(modifier = Modifier.padding(14.dp)) {
                            Row(
                                modifier = Modifier.fillMaxWidth(),
                                horizontalArrangement = Arrangement.SpaceBetween,
                            ) {
                                Text(inv.projectTitle, style = MaterialTheme.typography.titleMedium)
                                PillBadge(inv.status.replace("_", " ").uppercase(), tint = AmberFilm)
                            }
                            Text("From ${inv.senderName} · Role: ${inv.roleName}", style = MaterialTheme.typography.bodySmall)
                            Spacer(modifier = Modifier.height(6.dp))
                            Text(inv.message, style = MaterialTheme.typography.bodySmall, color = InkLight)
                            if (inv.status == "pending") {
                                Spacer(modifier = Modifier.height(10.dp))
                                Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                                    Button(
                                        onClick = { viewModel.respondInvitation(inv.id, "accepted") },
                                        colors = ButtonDefaults.buttonColors(containerColor = Sage, contentColor = CanvasDark),
                                    ) { Text("Accept") }
                                    OutlinedButton(onClick = { viewModel.respondInvitation(inv.id, "info_requested") }) {
                                        Text("Ask Info")
                                    }
                                    TextButton(onClick = { viewModel.respondInvitation(inv.id, "declined") }) {
                                        Text("Decline", color = Terracotta)
                                    }
                                }
                            }
                        }
                    }
                }
            }

            1 -> LazyColumn(
                contentPadding = PaddingValues(16.dp),
                verticalArrangement = Arrangement.spacedBy(12.dp),
            ) {
                items(state.myApplications, key = { it.id }) { app ->
                    Card(
                        modifier = Modifier.fillMaxWidth().clickable { onOpenProject(app.projectId) },
                        colors = CardDefaults.cardColors(containerColor = SurfaceDark),
                        border = BorderStroke(1.dp, BorderSubtle),
                    ) {
                        Column(modifier = Modifier.padding(14.dp)) {
                            Row(
                                modifier = Modifier.fillMaxWidth(),
                                horizontalArrangement = Arrangement.SpaceBetween,
                            ) {
                                Text(app.projectTitle, style = MaterialTheme.typography.titleMedium)
                                PillBadge(app.status.uppercase(), tint = AmberFilm)
                            }
                            Text("Role: ${app.roleName}", style = MaterialTheme.typography.bodySmall)
                            Spacer(modifier = Modifier.height(4.dp))
                            Text(app.introduction, style = MaterialTheme.typography.bodySmall)
                        }
                    }
                }
            }

            2 -> {
                val activeId = state.activeConversationId ?: state.conversations.firstOrNull()?.id
                LaunchedEffect(activeId) {
                    if (activeId != null && state.activeConversationId != activeId) {
                        viewModel.selectConversation(activeId)
                    }
                }
                Column(modifier = Modifier.fillMaxSize().padding(12.dp)) {
                    LazyColumn(
                        modifier = Modifier.weight(0.35f),
                        verticalArrangement = Arrangement.spacedBy(8.dp),
                    ) {
                        items(state.conversations, key = { it.id }) { conv ->
                            Card(
                                modifier = Modifier.fillMaxWidth().clickable { viewModel.selectConversation(conv.id) },
                                colors = CardDefaults.cardColors(
                                    containerColor = if (conv.id == activeId) AmberFilm.copy(alpha = 0.14f) else SurfaceDark,
                                ),
                                border = BorderStroke(1.dp, BorderSubtle),
                            ) {
                                Column(modifier = Modifier.padding(12.dp)) {
                                    Text(conv.title, style = MaterialTheme.typography.titleMedium)
                                    conv.lastMessage?.let {
                                        Text(it.content, style = MaterialTheme.typography.bodySmall, maxLines = 1)
                                    }
                                }
                            }
                        }
                    }
                    Spacer(modifier = Modifier.height(8.dp))
                    LazyColumn(
                        modifier = Modifier.weight(0.55f),
                        verticalArrangement = Arrangement.spacedBy(6.dp),
                    ) {
                        items(state.activeMessages, key = { it.id }) { msg ->
                            val mine = msg.senderId == state.currentUser.userId
                            Column(
                                modifier = Modifier.fillMaxWidth(),
                                horizontalAlignment = if (mine) Alignment.End else Alignment.Start,
                            ) {
                                Text(msg.senderName, style = MaterialTheme.typography.labelSmall)
                                Card(
                                    colors = CardDefaults.cardColors(
                                        containerColor = if (mine) AmberFilm else SurfaceDark,
                                    ),
                                ) {
                                    Text(
                                        text = msg.content,
                                        color = if (mine) CanvasDark else InkLight,
                                        modifier = Modifier.padding(horizontal = 12.dp, vertical = 8.dp),
                                        style = MaterialTheme.typography.bodySmall,
                                    )
                                }
                            }
                        }
                    }
                    if (activeId != null) {
                        var draft by remember { mutableStateOf("") }
                        Row(
                            modifier = Modifier.fillMaxWidth().padding(top = 6.dp),
                            verticalAlignment = Alignment.CenterVertically,
                        ) {
                            OutlinedTextField(
                                value = draft,
                                onValueChange = { draft = it },
                                placeholder = { Text("Write a message...") },
                                modifier = Modifier.weight(1f),
                                singleLine = true,
                            )
                            IconButton(onClick = {
                                viewModel.sendMessage(activeId, draft)
                                draft = ""
                            }) {
                                Icon(Icons.AutoMirrored.Filled.Send, contentDescription = "Send", tint = AmberFilm)
                            }
                        }
                    }
                }
            }
        }
    }
}

@OptIn(ExperimentalLayoutApi::class)
@Composable
fun ProfileAndAuthScreen(
    state: AppUiState,
    viewModel: AppViewModel,
) {
    var serverUrlInput by remember(state.apiBaseUrl) { mutableStateOf(state.apiBaseUrl) }
    val user = state.currentUser

    LazyColumn(
        modifier = Modifier.fillMaxSize(),
        contentPadding = PaddingValues(16.dp),
        verticalArrangement = Arrangement.spacedBy(14.dp),
    ) {
        if (user == null) {
            item {
                var isRegister by remember { mutableStateOf(false) }
                var email by remember { mutableStateOf("") }
                var password by remember { mutableStateOf("") }
                var displayName by remember { mutableStateOf("") }
                var location by remember { mutableStateOf("Chennai, Tamil Nadu") }
                val selectedRoles = remember { mutableStateListOf("Actor") }

                Card(
                    colors = CardDefaults.cardColors(containerColor = SurfaceDark),
                    border = BorderStroke(1.dp, BorderSubtle),
                ) {
                    Column(modifier = Modifier.padding(16.dp), verticalArrangement = Arrangement.spacedBy(10.dp)) {
                        Text(
                            text = if (isRegister) "Join Xtrocult" else "Sign in to Xtrocult",
                            style = MaterialTheme.typography.headlineMedium,
                        )
                        if (isRegister) {
                            OutlinedTextField(
                                value = displayName,
                                onValueChange = { displayName = it },
                                label = { Text("Artist / Full Name") },
                                modifier = Modifier.fillMaxWidth(),
                            )
                            OutlinedTextField(
                                value = location,
                                onValueChange = { location = it },
                                label = { Text("Location") },
                                modifier = Modifier.fillMaxWidth(),
                            )
                            FlowRow(horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                                CreativeCatalog.roles.take(8).forEach { r ->
                                    val active = selectedRoles.contains(r)
                                    FilterChip(
                                        selected = active,
                                        onClick = {
                                            if (active) selectedRoles.remove(r) else selectedRoles.add(r)
                                        },
                                        label = { Text(r) },
                                    )
                                }
                            }
                        }
                        OutlinedTextField(
                            value = email,
                            onValueChange = { email = it },
                            label = { Text("Email") },
                            modifier = Modifier.fillMaxWidth(),
                        )
                        OutlinedTextField(
                            value = password,
                            onValueChange = { password = it },
                            label = { Text("Password") },
                            modifier = Modifier.fillMaxWidth(),
                        )
                        Button(
                            enabled = !state.isLoadingAuth,
                            onClick = {
                                if (isRegister) {
                                    viewModel.register(displayName, email, password, location, selectedRoles.toList())
                                } else {
                                    viewModel.login(email, password)
                                }
                            },
                            colors = ButtonDefaults.buttonColors(containerColor = AmberFilm, contentColor = CanvasDark),
                            modifier = Modifier.fillMaxWidth(),
                        ) {
                            Text(if (isRegister) "Create Free Profile" else "Sign in")
                        }
                        TextButton(onClick = { isRegister = !isRegister }) {
                            Text(
                                text = if (isRegister) "Already registered? Sign in" else "New creator? Register free",
                                color = AmberFilm,
                            )
                        }
                    }
                }
            }

            item {
                Card(
                    colors = CardDefaults.cardColors(containerColor = SurfaceDark),
                    border = BorderStroke(1.dp, BorderSubtle),
                ) {
                    Column(modifier = Modifier.padding(16.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
                        Text("Quick Demo Sign-In (Password: xtrocult123)", style = MaterialTheme.typography.titleMedium)
                        listOf(
                            "Karthik (Director · Chennai)" to "karthik@xtrocult.in",
                            "Ananya (Beginner Actor)" to "ananya@xtrocult.in",
                            "Vignesh (Cinematographer)" to "vignesh@xtrocult.in",
                            "Meera (Music Director)" to "meera@xtrocult.in",
                        ).forEach { (label, demoEmail) ->
                            OutlinedButton(
                                onClick = { viewModel.login(demoEmail, "xtrocult123") },
                                modifier = Modifier.fillMaxWidth(),
                            ) {
                                Text(label, color = InkLight)
                            }
                        }
                    }
                }
            }
        } else {
            item {
                var headline by remember(user.userId) { mutableStateOf(user.headline) }
                var bio by remember(user.userId) { mutableStateOf(user.bio) }
                var location by remember(user.userId) { mutableStateOf(user.location) }

                Card(
                    colors = CardDefaults.cardColors(containerColor = SurfaceDark),
                    border = BorderStroke(1.dp, BorderSubtle),
                ) {
                    Column(modifier = Modifier.padding(16.dp), verticalArrangement = Arrangement.spacedBy(10.dp)) {
                        Row(
                            modifier = Modifier.fillMaxWidth(),
                            horizontalArrangement = Arrangement.SpaceBetween,
                            verticalAlignment = Alignment.CenterVertically,
                        ) {
                            Text(user.displayName, style = MaterialTheme.typography.headlineMedium)
                            TextButton(onClick = { viewModel.logout() }) {
                                Text("Sign out", color = Terracotta)
                            }
                        }
                        VerificationBadgeRow(user.badges)
                        OutlinedTextField(
                            value = headline,
                            onValueChange = { headline = it },
                            label = { Text("Headline") },
                            modifier = Modifier.fillMaxWidth(),
                        )
                        OutlinedTextField(
                            value = location,
                            onValueChange = { location = it },
                            label = { Text("Location") },
                            modifier = Modifier.fillMaxWidth(),
                        )
                        OutlinedTextField(
                            value = bio,
                            onValueChange = { bio = it },
                            label = { Text("Bio") },
                            minLines = 2,
                            modifier = Modifier.fillMaxWidth(),
                        )
                        Button(
                            onClick = {
                                viewModel.updateProfile(
                                    ProfileUpdateRequest(
                                        headline = headline,
                                        location = location,
                                        bio = bio,
                                    ),
                                )
                            },
                            colors = ButtonDefaults.buttonColors(containerColor = AmberFilm, contentColor = CanvasDark),
                        ) { Text("Save Profile") }
                    }
                }
            }

            item {
                var sampleTitle by remember { mutableStateOf("") }
                var sampleUrl by remember { mutableStateOf("") }
                var sampleRole by remember { mutableStateOf(user.roles.firstOrNull() ?: "Actor") }

                Card(
                    colors = CardDefaults.cardColors(containerColor = SurfaceDark),
                    border = BorderStroke(1.dp, BorderSubtle),
                ) {
                    Column(modifier = Modifier.padding(16.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
                        Text("Portfolio (${user.portfolioItems.size})", style = MaterialTheme.typography.titleMedium)
                        OutlinedTextField(
                            value = sampleTitle,
                            onValueChange = { sampleTitle = it },
                            label = { Text("Sample Title") },
                            modifier = Modifier.fillMaxWidth(),
                        )
                        OutlinedTextField(
                            value = sampleUrl,
                            onValueChange = { sampleUrl = it },
                            label = { Text("Showreel / YouTube / Vimeo URL") },
                            modifier = Modifier.fillMaxWidth(),
                        )
                        Button(
                            enabled = sampleTitle.trim().length >= 2,
                            onClick = {
                                viewModel.addPortfolioItem(
                                    PortfolioItemCreate(
                                        title = sampleTitle.trim(),
                                        externalUrl = sampleUrl.trim(),
                                        roleTag = sampleRole,
                                    ),
                                ) {
                                    sampleTitle = ""
                                    sampleUrl = ""
                                }
                            },
                        ) { Text("Add Work Sample") }

                        user.portfolioItems.forEach { item ->
                            Row(
                                modifier = Modifier.fillMaxWidth(),
                                horizontalArrangement = Arrangement.SpaceBetween,
                                verticalAlignment = Alignment.CenterVertically,
                            ) {
                                Column(modifier = Modifier.weight(1f)) {
                                    Text(item.title, style = MaterialTheme.typography.bodyMedium)
                                    Text(item.roleTag, style = MaterialTheme.typography.bodySmall, color = AmberFilm)
                                }
                                IconButton(onClick = { viewModel.deletePortfolioItem(item.id) }) {
                                    Icon(Icons.Outlined.Delete, contentDescription = "Delete", tint = Terracotta)
                                }
                            }
                        }
                    }
                }
            }
        }

        item {
            Card(
                colors = CardDefaults.cardColors(containerColor = SurfaceDark),
                border = BorderStroke(1.dp, BorderSubtle),
            ) {
                Column(modifier = Modifier.padding(16.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
                    Text("Backend API Server", style = MaterialTheme.typography.titleMedium)
                    Text(
                        text = "Use http://10.0.2.2:8000 for Android Emulator local FastAPI, or paste your deployed Render/Koyeb HTTPS URL.",
                        style = MaterialTheme.typography.bodySmall,
                    )
                    OutlinedTextField(
                        value = serverUrlInput,
                        onValueChange = { serverUrlInput = it },
                        label = { Text("API Base URL") },
                        singleLine = true,
                        modifier = Modifier.fillMaxWidth(),
                    )
                    OutlinedButton(onClick = { viewModel.updateApiUrl(serverUrlInput) }) {
                        Text("Save Server URL", color = AmberFilm)
                    }
                }
            }
        }
    }
}
