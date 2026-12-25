package com.xtrocult.app.ui.screens

import android.content.Intent
import android.net.Uri
import androidx.compose.foundation.BorderStroke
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
import androidx.compose.material.icons.automirrored.filled.ArrowBack
import androidx.compose.material.icons.outlined.Flag
import androidx.compose.material3.AlertDialog
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.Card
import androidx.compose.material3.CardDefaults
import androidx.compose.material3.CircularProgressIndicator
import androidx.compose.material3.ExperimentalMaterial3Api
import androidx.compose.material3.FilterChip
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.Scaffold
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.material3.TopAppBar
import androidx.compose.material3.TopAppBarDefaults
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.unit.dp
import com.xtrocult.app.data.model.InvitationCreateRequest
import com.xtrocult.app.data.model.ProfileDetail
import com.xtrocult.app.ui.components.PillBadge
import com.xtrocult.app.ui.components.VerificationBadgeRow
import com.xtrocult.app.ui.state.AppUiState
import com.xtrocult.app.ui.state.AppViewModel
import com.xtrocult.app.ui.theme.AmberFilm
import com.xtrocult.app.ui.theme.BorderSubtle
import com.xtrocult.app.ui.theme.CanvasDark
import com.xtrocult.app.ui.theme.InkLight
import com.xtrocult.app.ui.theme.SurfaceDark
import com.xtrocult.app.ui.theme.Terracotta

@OptIn(ExperimentalMaterial3Api::class, ExperimentalLayoutApi::class)
@Composable
fun PersonDetailScreen(
    userId: Int,
    state: AppUiState,
    viewModel: AppViewModel,
    onBack: () -> Unit,
    onOpenChat: (Int) -> Unit,
    onRequireAuth: () -> Unit,
) {
    val context = LocalContext.current
    var profile by remember { mutableStateOf<ProfileDetail?>(null) }
    var loading by remember { mutableStateOf(true) }
    var inviteOpen by remember { mutableStateOf(false) }

    LaunchedEffect(userId) {
        loading = true
        viewModel.loadPersonDetail(userId).onSuccess { profile = it }
        loading = false
    }

    Scaffold(
        containerColor = CanvasDark,
        topBar = {
            TopAppBar(
                title = { Text(profile?.displayName ?: "Talent Profile") },
                navigationIcon = {
                    IconButton(onClick = onBack) {
                        Icon(Icons.AutoMirrored.Filled.ArrowBack, contentDescription = "Back")
                    }
                },
                actions = {
                    if (state.currentUser != null && state.currentUser.userId != userId) {
                        IconButton(onClick = {
                            viewModel.submitReport("user", userId, "Suspicious profile or spam")
                        }) {
                            Icon(Icons.Outlined.Flag, contentDescription = "Report", tint = Terracotta)
                        }
                    }
                },
                colors = TopAppBarDefaults.topAppBarColors(containerColor = CanvasDark, titleContentColor = InkLight),
            )
        },
    ) { padding ->
        val p = profile
        if (loading && p == null) {
            CircularProgressIndicator(color = AmberFilm, modifier = Modifier.padding(padding).padding(24.dp))
        } else if (p == null) {
            Text("Profile not found.", modifier = Modifier.padding(padding).padding(16.dp), color = Terracotta)
        } else {
            val isOwn = state.currentUser?.userId == p.userId
            LazyColumn(
                modifier = Modifier
                    .fillMaxSize()
                    .padding(padding),
                contentPadding = PaddingValues(16.dp),
                verticalArrangement = Arrangement.spacedBy(14.dp),
            ) {
                item {
                    Card(
                        colors = CardDefaults.cardColors(containerColor = SurfaceDark),
                        border = BorderStroke(1.dp, BorderSubtle),
                    ) {
                        Column(modifier = Modifier.padding(16.dp)) {
                            FlowRow(
                                horizontalArrangement = Arrangement.spacedBy(6.dp),
                                verticalArrangement = Arrangement.spacedBy(6.dp),
                            ) {
                                p.roles.forEach { r ->
                                    PillBadge(r, tint = AmberFilm, background = AmberFilm.copy(alpha = 0.14f))
                                }
                                PillBadge("${p.experienceLevel} · ${p.availability.replace("_", " ")}")
                            }
                            Spacer(modifier = Modifier.height(10.dp))
                            Text(p.displayName, style = MaterialTheme.typography.headlineMedium)
                            if (p.headline.isNotBlank()) {
                                Spacer(modifier = Modifier.height(4.dp))
                                Text(p.headline, style = MaterialTheme.typography.bodyMedium)
                            }
                            Spacer(modifier = Modifier.height(4.dp))
                            Text(p.location, style = MaterialTheme.typography.bodySmall)
                            Spacer(modifier = Modifier.height(8.dp))
                            VerificationBadgeRow(p.badges)

                            if (!isOwn) {
                                Spacer(modifier = Modifier.height(14.dp))
                                Row(horizontalArrangement = Arrangement.spacedBy(10.dp)) {
                                    Button(
                                        onClick = {
                                            if (state.currentUser == null) onRequireAuth()
                                            else inviteOpen = true
                                        },
                                        colors = ButtonDefaults.buttonColors(
                                            containerColor = AmberFilm,
                                            contentColor = CanvasDark,
                                        ),
                                    ) { Text("Invite to Project") }
                                    OutlinedButton(onClick = {
                                        if (state.currentUser == null) onRequireAuth()
                                        else viewModel.startDirectConversation(p.userId, onOpenChat)
                                    }) { Text("Message", color = InkLight) }
                                }
                            }
                        }
                    }
                }

                if (p.bio.isNotBlank()) {
                    item {
                        Card(
                            colors = CardDefaults.cardColors(containerColor = SurfaceDark),
                            border = BorderStroke(1.dp, BorderSubtle),
                        ) {
                            Column(modifier = Modifier.padding(16.dp)) {
                                Text("About", style = MaterialTheme.typography.titleMedium)
                                Spacer(modifier = Modifier.height(6.dp))
                                Text(p.bio, style = MaterialTheme.typography.bodySmall, color = InkLight.copy(alpha = 0.9f))
                                if (p.skills.isNotEmpty()) {
                                    Spacer(modifier = Modifier.height(10.dp))
                                    Text("Skills: ${p.skills.joinToString(" · ")}", style = MaterialTheme.typography.bodySmall)
                                }
                            }
                        }
                    }
                }

                item {
                    Text("Portfolio & Work Samples (${p.portfolioItems.size})", style = MaterialTheme.typography.titleMedium)
                }

                if (p.portfolioItems.isEmpty()) {
                    item {
                        Text("No portfolio samples uploaded yet.", style = MaterialTheme.typography.bodySmall)
                    }
                } else {
                    items(p.portfolioItems, key = { it.id }) { item ->
                        Card(
                            colors = CardDefaults.cardColors(containerColor = SurfaceDark),
                            border = BorderStroke(1.dp, BorderSubtle),
                        ) {
                            Column(modifier = Modifier.padding(14.dp)) {
                                Row(
                                    modifier = Modifier.fillMaxWidth(),
                                    horizontalArrangement = Arrangement.SpaceBetween,
                                ) {
                                    PillBadge(item.roleTag.ifBlank { item.mediaType }, tint = AmberFilm)
                                    if (item.isSelfProduced) PillBadge("Self-produced")
                                }
                                Spacer(modifier = Modifier.height(6.dp))
                                Text(item.title, style = MaterialTheme.typography.titleMedium)
                                if (item.description.isNotBlank()) {
                                    Spacer(modifier = Modifier.height(4.dp))
                                    Text(item.description, style = MaterialTheme.typography.bodySmall)
                                }
                                if (item.externalUrl.isNotBlank()) {
                                    TextButton(onClick = {
                                        runCatching {
                                            context.startActivity(Intent(Intent.ACTION_VIEW, Uri.parse(item.externalUrl)))
                                        }
                                    }) {
                                        Text("Open Sample Link", color = AmberFilm)
                                    }
                                }
                            }
                        }
                    }
                }
            }
        }
    }

    if (inviteOpen) {
        val myProjects = state.projects.filter { it.creatorId == state.currentUser?.userId }
        var selectedProjectId by remember(myProjects) { mutableStateOf(myProjects.firstOrNull()?.id) }
        var roleName by remember { mutableStateOf("Cinematographer") }
        var message by remember { mutableStateOf("") }

        AlertDialog(
            onDismissRequest = { inviteOpen = false },
            title = { Text("Invite ${profile?.displayName ?: "Creator"}") },
            text = {
                if (myProjects.isEmpty()) {
                    Text("Publish a project first before sending invitations.")
                } else {
                    Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
                        Text("Select Project", style = MaterialTheme.typography.bodySmall)
                        FlowRow(horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                            myProjects.forEach { proj ->
                                FilterChip(
                                    selected = selectedProjectId == proj.id,
                                    onClick = { selectedProjectId = proj.id },
                                    label = { Text(proj.title) },
                                )
                            }
                        }
                        OutlinedTextField(
                            value = roleName,
                            onValueChange = { roleName = it },
                            label = { Text("Role") },
                        )
                        OutlinedTextField(
                            value = message,
                            onValueChange = { message = it },
                            label = { Text("Invitation Message") },
                            minLines = 2,
                        )
                    }
                }
            },
            confirmButton = {
                val pid = selectedProjectId
                if (pid != null) {
                    Button(
                        enabled = message.trim().length >= 5,
                        onClick = {
                            viewModel.sendInvitation(
                                InvitationCreateRequest(
                                    projectId = pid,
                                    recipientId = userId,
                                    roleName = roleName.trim().ifBlank { "Collaborator" },
                                    message = message.trim(),
                                ),
                            ) { inviteOpen = false }
                        },
                    ) { Text("Send Invite") }
                }
            },
            dismissButton = {
                TextButton(onClick = { inviteOpen = false }) { Text("Cancel") }
            },
        )
    }
}
