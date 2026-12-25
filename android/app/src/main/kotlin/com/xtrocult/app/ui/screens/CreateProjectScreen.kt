package com.xtrocult.app.ui.screens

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
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.filled.ArrowBack
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.ExperimentalMaterial3Api
import androidx.compose.material3.FilterChip
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.Scaffold
import androidx.compose.material3.Text
import androidx.compose.material3.TopAppBar
import androidx.compose.material3.TopAppBarDefaults
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateListOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.unit.dp
import com.xtrocult.app.data.model.CreativeCatalog
import com.xtrocult.app.data.model.ProjectCreateRequest
import com.xtrocult.app.data.model.ProjectRoleCreate
import com.xtrocult.app.ui.state.AppUiState
import com.xtrocult.app.ui.state.AppViewModel
import com.xtrocult.app.ui.theme.AmberFilm
import com.xtrocult.app.ui.theme.CanvasDark
import com.xtrocult.app.ui.theme.InkLight

@OptIn(ExperimentalMaterial3Api::class, ExperimentalLayoutApi::class)
@Composable
fun CreateProjectScreen(
    state: AppUiState,
    viewModel: AppViewModel,
    onBack: () -> Unit,
    onCreated: (Int) -> Unit,
    onRequireAuth: () -> Unit,
) {
    if (state.currentUser == null) {
        Scaffold(
            containerColor = CanvasDark,
            topBar = {
                TopAppBar(
                    title = { Text("Publish Project") },
                    navigationIcon = {
                        IconButton(onClick = onBack) {
                            Icon(Icons.AutoMirrored.Filled.ArrowBack, contentDescription = "Back")
                        }
                    },
                    colors = TopAppBarDefaults.topAppBarColors(containerColor = CanvasDark, titleContentColor = InkLight),
                )
            },
        ) { padding ->
            Column(modifier = Modifier.padding(padding).padding(20.dp)) {
                Text("Sign in first to publish a project.", style = MaterialTheme.typography.titleMedium)
                Spacer(modifier = Modifier.height(12.dp))
                Button(onClick = onRequireAuth) { Text("Sign in") }
            }
        }
        return
    }

    var title by remember { mutableStateOf("") }
    var logline by remember { mutableStateOf("") }
    var description by remember { mutableStateOf("") }
    var category by remember { mutableStateOf("Short Film") }
    var genre by remember { mutableStateOf("Thriller") }
    var location by remember { mutableStateOf("Chennai, Tamil Nadu") }
    var schedule by remember { mutableStateOf("") }
    var compSummary by remember { mutableStateOf("negotiable") }
    val roleDrafts = remember {
        mutableStateListOf(
            ProjectRoleCreate(roleName = "Lead Actor", compensationType = "negotiable"),
        )
    }

    Scaffold(
        containerColor = CanvasDark,
        topBar = {
            TopAppBar(
                title = { Text("Publish Project") },
                navigationIcon = {
                    IconButton(onClick = onBack) {
                        Icon(Icons.AutoMirrored.Filled.ArrowBack, contentDescription = "Back")
                    }
                },
                colors = TopAppBarDefaults.topAppBarColors(containerColor = CanvasDark, titleContentColor = InkLight),
            )
        },
    ) { padding ->
        LazyColumn(
            modifier = Modifier
                .fillMaxSize()
                .padding(padding),
            contentPadding = PaddingValues(16.dp),
            verticalArrangement = Arrangement.spacedBy(12.dp),
        ) {
            item {
                OutlinedTextField(
                    value = title,
                    onValueChange = { title = it },
                    label = { Text("Project Title *") },
                    modifier = Modifier.fillMaxWidth(),
                )
            }
            item {
                OutlinedTextField(
                    value = logline,
                    onValueChange = { logline = it },
                    label = { Text("One-line Logline") },
                    modifier = Modifier.fillMaxWidth(),
                )
            }
            item {
                OutlinedTextField(
                    value = description,
                    onValueChange = { description = it },
                    label = { Text("Production & Story Details") },
                    minLines = 3,
                    modifier = Modifier.fillMaxWidth(),
                )
            }
            item {
                Text("Category", style = MaterialTheme.typography.bodySmall)
                FlowRow(horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                    CreativeCatalog.categories.take(5).forEach { c ->
                        FilterChip(
                            selected = category == c,
                            onClick = { category = c },
                            label = { Text(c) },
                        )
                    }
                }
            }
            item {
                Text("Genre", style = MaterialTheme.typography.bodySmall)
                FlowRow(horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                    CreativeCatalog.genres.take(6).forEach { g ->
                        FilterChip(
                            selected = genre == g,
                            onClick = { genre = g },
                            label = { Text(g) },
                        )
                    }
                }
            }
            item {
                OutlinedTextField(
                    value = location,
                    onValueChange = { location = it },
                    label = { Text("Shoot Location") },
                    modifier = Modifier.fillMaxWidth(),
                )
            }
            item {
                OutlinedTextField(
                    value = schedule,
                    onValueChange = { schedule = it },
                    label = { Text("Expected Schedule") },
                    modifier = Modifier.fillMaxWidth(),
                )
            }
            item {
                Text("Compensation", style = MaterialTheme.typography.bodySmall)
                Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                    CreativeCatalog.compensations.forEach { c ->
                        FilterChip(
                            selected = compSummary == c,
                            onClick = { compSummary = c },
                            label = { Text(c.replaceFirstChar { it.uppercase() }) },
                        )
                    }
                }
            }
            item {
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.SpaceBetween,
                ) {
                    Text("Needed Roles (${roleDrafts.size})", style = MaterialTheme.typography.titleMedium)
                    OutlinedButton(onClick = {
                        roleDrafts.add(ProjectRoleCreate(roleName = "Cinematographer", compensationType = compSummary))
                    }) { Text("+ Add Role") }
                }
            }
            items(roleDrafts.size) { index ->
                val item = roleDrafts[index]
                OutlinedTextField(
                    value = item.roleName,
                    onValueChange = { roleDrafts[index] = item.copy(roleName = it) },
                    label = { Text("Role #${index + 1}") },
                    modifier = Modifier.fillMaxWidth(),
                )
            }
            item {
                Spacer(modifier = Modifier.height(6.dp))
                Button(
                    enabled = title.trim().length >= 3,
                    onClick = {
                        viewModel.createProject(
                            ProjectCreateRequest(
                                title = title.trim(),
                                logline = logline.trim(),
                                description = description.trim(),
                                category = category,
                                genre = genre,
                                location = location.trim(),
                                expectedSchedule = schedule.trim(),
                                compensationSummary = compSummary,
                                roles = roleDrafts.toList(),
                            ),
                            onCreated = onCreated,
                        )
                    },
                    colors = ButtonDefaults.buttonColors(containerColor = AmberFilm, contentColor = CanvasDark),
                    modifier = Modifier.fillMaxWidth(),
                ) {
                    Text("Publish Project")
                }
            }
        }
    }
}
