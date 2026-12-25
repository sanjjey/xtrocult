package com.xtrocult.app.ui.screens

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
import androidx.compose.foundation.lazy.LazyRow
import androidx.compose.foundation.lazy.items
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.Add
import androidx.compose.material.icons.outlined.Search
import androidx.compose.material3.FilterChip
import androidx.compose.material3.FilterChipDefaults
import androidx.compose.material3.FloatingActionButton
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.Scaffold
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.unit.dp
import com.xtrocult.app.data.model.CreativeCatalog
import com.xtrocult.app.ui.components.ProjectCard
import com.xtrocult.app.ui.state.AppUiState
import com.xtrocult.app.ui.theme.AmberFilm
import com.xtrocult.app.ui.theme.CanvasDark

@Composable
fun ProjectsScreen(
    state: AppUiState,
    onFilter: (q: String?, genre: String?, compensation: String?) -> Unit,
    onProjectClick: (Int) -> Unit,
    onCreateProject: () -> Unit,
) {
    var query by remember { mutableStateOf("") }
    var selectedGenre by remember { mutableStateOf<String?>(null) }
    var selectedComp by remember { mutableStateOf<String?>(null) }

    Scaffold(
        containerColor = CanvasDark,
        floatingActionButton = {
            FloatingActionButton(
                onClick = onCreateProject,
                containerColor = AmberFilm,
                contentColor = CanvasDark,
            ) {
                Icon(Icons.Default.Add, contentDescription = "Publish Project")
            }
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
                Column {
                    Text("Explore Projects", style = MaterialTheme.typography.headlineMedium)
                    Spacer(modifier = Modifier.height(8.dp))
                    OutlinedTextField(
                        value = query,
                        onValueChange = {
                            query = it
                            onFilter(it, selectedGenre, selectedComp)
                        },
                        placeholder = { Text("Search title, logline, Chennai...") },
                        leadingIcon = { Icon(Icons.Outlined.Search, contentDescription = null) },
                        singleLine = true,
                        modifier = Modifier.fillMaxWidth(),
                    )
                    Spacer(modifier = Modifier.height(8.dp))
                    LazyRow(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                        items(CreativeCatalog.genres) { genre ->
                            val selected = selectedGenre == genre
                            FilterChip(
                                selected = selected,
                                onClick = {
                                    selectedGenre = if (selected) null else genre
                                    onFilter(query, selectedGenre, selectedComp)
                                },
                                label = { Text(genre) },
                                colors = FilterChipDefaults.filterChipColors(
                                    selectedContainerColor = AmberFilm.copy(alpha = 0.2f),
                                    selectedLabelColor = AmberFilm,
                                ),
                            )
                        }
                    }
                    Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                        CreativeCatalog.compensations.forEach { comp ->
                            val selected = selectedComp == comp
                            FilterChip(
                                selected = selected,
                                onClick = {
                                    selectedComp = if (selected) null else comp
                                    onFilter(query, selectedGenre, selectedComp)
                                },
                                label = { Text(comp.replaceFirstChar { it.uppercase() }) },
                            )
                        }
                    }
                }
            }

            if (state.projects.isEmpty() && !state.isLoadingProjects) {
                item {
                    Text(
                        text = "No projects match your current filters.",
                        style = MaterialTheme.typography.bodySmall,
                    )
                }
            }

            items(state.projects, key = { it.id }) { project ->
                ProjectCard(project = project, onClick = { onProjectClick(project.id) })
            }
        }
    }
}
