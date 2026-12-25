package com.xtrocult.app.ui.screens

import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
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
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.unit.dp
import com.xtrocult.app.data.model.ApplicationCreateRequest
import com.xtrocult.app.data.model.ApplicationItem
import com.xtrocult.app.data.model.Project
import com.xtrocult.app.data.model.ProjectRole
import com.xtrocult.app.ui.components.CompensationChip
import com.xtrocult.app.ui.components.PillBadge
import com.xtrocult.app.ui.components.StageChip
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
import kotlinx.coroutines.launch

@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun ProjectDetailScreen(
    projectId: Int,
    state: AppUiState,
    viewModel: AppViewModel,
    onBack: () -> Unit,
    onOpenPerson: (Int) -> Unit,
    onRequireAuth: () -> Unit,
) {
    val scope = rememberCoroutineScope()
    var project by remember { mutableStateOf<Project?>(null) }
    var applications by remember { mutableStateOf<List<ApplicationItem>>(emptyList()) }
    var loading by remember { mutableStateOf(true) }
    var applyRole by remember { mutableStateOf<ProjectRole?>(null) }
    var reportOpen by remember { mutableStateOf(false) }

    fun reload() {
        scope.launch {
            loading = true
            viewModel.loadProjectDetail(projectId).onSuccess { p ->
                project = p
                if (state.currentUser?.userId == p.creatorId || state.currentUser?.isAdmin == true) {
                    viewModel.loadProjectApplications(projectId).onSuccess { applications = it }
                }
            }
            loading = false
        }
    }

    LaunchedEffect(projectId, state.currentUser?.userId) {
        reload()
    }

    Scaffold(
        containerColor = CanvasDark,
        topBar = {
            TopAppBar(
                title = { Text(project?.title ?: "Project") },
                navigationIcon = {
                    IconButton(onClick = onBack) {
                        Icon(Icons.AutoMirrored.Filled.ArrowBack, contentDescription = "Back")
                    }
                },
                actions = {
                    if (state.currentUser != null && project?.creatorId != state.currentUser.userId) {
                        IconButton(onClick = { reportOpen = true }) {
                            Icon(Icons.Outlined.Flag, contentDescription = "Report", tint = Terracotta)
                        }
                    }
                },
                colors = TopAppBarDefaults.topAppBarColors(
                    containerColor = CanvasDark,
                    titleContentColor = InkLight,
                ),
            )
        },
    ) { padding ->
        val p = project
        if (loading && p == null) {
            Column(
                modifier = Modifier
                    .fillMaxSize()
                    .padding(padding),
                verticalArrangement = Arrangement.Center,
            ) {
                CircularProgressIndicator(
                    color = AmberFilm,
                    modifier = Modifier.padding(24.dp),
                )
            }
        } else if (p == null) {
            Text(
                text = "Project not found.",
                modifier = Modifier.padding(padding).padding(16.dp),
                color = Terracotta,
            )
        } else {
            val isCreator = state.currentUser?.userId == p.creatorId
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
                            Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                                PillBadge("${p.category} · ${p.genre}", tint = AmberFilm)
                                StageChip(p.stage)
                                CompensationChip(p.compensationSummary)
                            }
                            Spacer(modifier = Modifier.height(10.dp))
                            Text(p.title, style = MaterialTheme.typography.headlineMedium)
                            if (p.logline.isNotBlank()) {
                                Spacer(modifier = Modifier.height(6.dp))
                                Text(p.logline, style = MaterialTheme.typography.bodyMedium)
                            }
                            Spacer(modifier = Modifier.height(8.dp))
                            Text(
                                text = "${p.location} (${p.workMode.replace("_", " ")}) · ${p.expectedSchedule.ifBlank { "Flexible schedule" }}",
                                style = MaterialTheme.typography.bodySmall,
                            )
                            if (p.description.isNotBlank()) {
                                Spacer(modifier = Modifier.height(10.dp))
                                Text(p.description, style = MaterialTheme.typography.bodySmall, color = InkLight.copy(alpha = 0.85f))
                            }
                            if (p.storyConcept.isNotBlank()) {
                                Spacer(modifier = Modifier.height(8.dp))
                                Text("Vision: ${p.storyConcept}", style = MaterialTheme.typography.bodySmall)
                            }
                            Spacer(modifier = Modifier.height(12.dp))
                            OutlinedButton(
                                onClick = { onOpenPerson(p.creator.userId) },
                                border = BorderStroke(1.dp, BorderSubtle),
                            ) {
                                Text("Creator: ${p.creator.displayName}", color = AmberFilm)
                            }
                            Spacer(modifier = Modifier.height(6.dp))
                            VerificationBadgeRow(p.creator.badges)
                        }
                    }
                }

                item {
                    Text("Required Roles (${p.roles.size})", style = MaterialTheme.typography.titleMedium)
                }

                items(p.roles, key = { it.id }) { role ->
                    Card(
                        colors = CardDefaults.cardColors(containerColor = SurfaceDark),
                        border = BorderStroke(1.dp, BorderSubtle),
                    ) {
                        Column(modifier = Modifier.padding(14.dp)) {
                            Row(
                                modifier = Modifier.fillMaxWidth(),
                                horizontalArrangement = Arrangement.SpaceBetween,
                            ) {
                                Text(
                                    text = "${role.roleName} (${role.countRequired} needed)",
                                    style = MaterialTheme.typography.titleMedium,
                                )
                                CompensationChip(role.compensationType)
                            }
                            if (role.compensationDetails.isNotBlank()) {
                                Spacer(modifier = Modifier.height(4.dp))
                                Text(role.compensationDetails, style = MaterialTheme.typography.bodySmall, color = AmberFilm)
                            }
                            if (role.requirements.isNotBlank()) {
                                Spacer(modifier = Modifier.height(4.dp))
                                Text(role.requirements, style = MaterialTheme.typography.bodySmall)
                            }
                            if (!isCreator && p.applicationsOpen && p.status == "active") {
                                Spacer(modifier = Modifier.height(10.dp))
                                Button(
                                    onClick = {
                                        if (state.currentUser == null) onRequireAuth()
                                        else applyRole = role
                                    },
                                    colors = ButtonDefaults.buttonColors(
                                        containerColor = AmberFilm,
                                        contentColor = CanvasDark,
                                    ),
                                ) {
                                    Text("Apply as ${role.roleName}")
                                }
                            }
                        }
                    }
                }

                if (p.collaborators.isNotEmpty()) {
                    item {
                        Text("Confirmed Team (${p.collaborators.size})", style = MaterialTheme.typography.titleMedium)
                    }
                    items(p.collaborators, key = { "collab_${it.id}" }) { collab ->
                        OutlinedButton(
                            onClick = { onOpenPerson(collab.userId) },
                            modifier = Modifier.fillMaxWidth(),
                            border = BorderStroke(1.dp, BorderSubtle),
                        ) {
                            Text("${collab.displayName} — ${collab.roleName}", color = InkLight)
                        }
                    }
                }

                if (isCreator && applications.isNotEmpty()) {
                    item {
                        Text("Incoming Applications (${applications.size})", style = MaterialTheme.typography.titleMedium)
                    }
                    items(applications, key = { "app_${it.id}" }) { app ->
                        Card(
                            colors = CardDefaults.cardColors(containerColor = SurfaceDark),
                            border = BorderStroke(1.dp, BorderSubtle),
                        ) {
                            Column(modifier = Modifier.padding(14.dp)) {
                                Row(
                                    modifier = Modifier.fillMaxWidth(),
                                    horizontalArrangement = Arrangement.SpaceBetween,
                                ) {
                                    Text(app.applicantName, style = MaterialTheme.typography.titleMedium)
                                    PillBadge(app.status.uppercase(), tint = AmberFilm)
                                }
                                Text(
                                    text = "Role: ${app.roleName} · ${app.applicantLocation}",
                                    style = MaterialTheme.typography.bodySmall,
                                )
                                Spacer(modifier = Modifier.height(6.dp))
                                Text(app.introduction, style = MaterialTheme.typography.bodySmall, color = InkLight)
                                Spacer(modifier = Modifier.height(8.dp))
                                Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                                    OutlinedButton(
                                        onClick = {
                                            viewModel.updateApplicationStatus(app.id, "shortlisted") { reload() }
                                        },
                                    ) { Text("Shortlist") }
                                    Button(
                                        onClick = {
                                            viewModel.updateApplicationStatus(app.id, "accepted") { reload() }
                                        },
                                        colors = ButtonDefaults.buttonColors(containerColor = Sage, contentColor = CanvasDark),
                                    ) { Text("Accept") }
                                    TextButton(
                                        onClick = {
                                            viewModel.updateApplicationStatus(app.id, "rejected") { reload() }
                                        },
                                    ) { Text("Reject", color = Terracotta) }
                                }
                            }
                        }
                    }
                }
            }
        }
    }

    val roleToApply = applyRole
    if (roleToApply != null) {
        var intro by remember { mutableStateOf("") }
        var why by remember { mutableStateOf("") }
        var avail by remember { mutableStateOf("") }
        var compExp by remember { mutableStateOf("") }

        AlertDialog(
            onDismissRequest = { applyRole = null },
            title = { Text("Apply as ${roleToApply.roleName}") },
            text = {
                Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
                    OutlinedTextField(
                        value = intro,
                        onValueChange = { intro = it },
                        label = { Text("Introduction (min 10 chars)") },
                        minLines = 2,
                    )
                    OutlinedTextField(
                        value = why,
                        onValueChange = { why = it },
                        label = { Text("Why interested?") },
                    )
                    OutlinedTextField(
                        value = avail,
                        onValueChange = { avail = it },
                        label = { Text("Availability") },
                    )
                    OutlinedTextField(
                        value = compExp,
                        onValueChange = { compExp = it },
                        label = { Text("Compensation expectation") },
                    )
                }
            },
            confirmButton = {
                Button(
                    enabled = intro.trim().length >= 10,
                    onClick = {
                        viewModel.applyToProject(
                            projectId,
                            ApplicationCreateRequest(
                                projectRoleId = roleToApply.id,
                                introduction = intro.trim(),
                                whyInterested = why.trim(),
                                availabilityNote = avail.trim(),
                                compensationExpectation = compExp.trim(),
                            ),
                        ) {
                            applyRole = null
                            reload()
                        }
                    },
                ) { Text("Submit") }
            },
            dismissButton = {
                TextButton(onClick = { applyRole = null }) { Text("Cancel") }
            },
        )
    }

    if (reportOpen) {
        var details by remember { mutableStateOf("") }
        AlertDialog(
            onDismissRequest = { reportOpen = false },
            title = { Text("Report Project") },
            text = {
                OutlinedTextField(
                    value = details,
                    onValueChange = { details = it },
                    label = { Text("Describe misleading terms or safety concern") },
                    minLines = 2,
                )
            },
            confirmButton = {
                Button(onClick = {
                    viewModel.submitReport(
                        targetType = "project",
                        targetId = projectId,
                        reason = "Misleading terms or safety concern",
                        details = details,
                    )
                    reportOpen = false
                }) { Text("Submit Report") }
            },
            dismissButton = {
                TextButton(onClick = { reportOpen = false }) { Text("Cancel") }
            },
        )
    }
}
