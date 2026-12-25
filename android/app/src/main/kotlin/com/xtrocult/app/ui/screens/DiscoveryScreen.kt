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
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.Card
import androidx.compose.material3.CardDefaults
import androidx.compose.material3.CircularProgressIndicator
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.unit.dp
import com.xtrocult.app.ui.components.PersonCard
import com.xtrocult.app.ui.components.PillBadge
import com.xtrocult.app.ui.components.ProjectCard
import com.xtrocult.app.ui.state.AppUiState
import com.xtrocult.app.ui.theme.AmberFilm
import com.xtrocult.app.ui.theme.BorderSubtle
import com.xtrocult.app.ui.theme.CanvasDark
import com.xtrocult.app.ui.theme.InkLight
import com.xtrocult.app.ui.theme.SurfaceDark

@Composable
fun DiscoveryScreen(
    state: AppUiState,
    onExploreProjects: () -> Unit,
    onExplorePeople: () -> Unit,
    onCreateProject: () -> Unit,
    onProjectClick: (Int) -> Unit,
    onPersonClick: (Int) -> Unit,
    onRetry: () -> Unit,
) {
    LazyColumn(
        modifier = Modifier.fillMaxSize(),
        contentPadding = PaddingValues(16.dp),
        verticalArrangement = Arrangement.spacedBy(16.dp),
    ) {
        item {
            Card(
                colors = CardDefaults.cardColors(containerColor = SurfaceDark),
                border = BorderStroke(1.dp, BorderSubtle),
                shape = RoundedCornerShape(18.dp),
            ) {
                Column(modifier = Modifier.padding(20.dp)) {
                    PillBadge(
                        text = "Chennai Indie Filmmaking · Release 1",
                        tint = AmberFilm,
                        background = AmberFilm.copy(alpha = 0.12f),
                    )
                    Spacer(modifier = Modifier.height(12.dp))
                    Text(
                        text = "Bring your creative ideas to life with the right team.",
                        style = MaterialTheme.typography.headlineMedium,
                    )
                    Spacer(modifier = Modifier.height(8.dp))
                    Text(
                        text = "Project-first collaboration for directors, actors, cinematographers, editors, and musicians. Transparent terms, zero fake casting clutter.",
                        style = MaterialTheme.typography.bodySmall,
                    )
                    Spacer(modifier = Modifier.height(16.dp))
                    Row(horizontalArrangement = Arrangement.spacedBy(10.dp)) {
                        Button(
                            onClick = onExploreProjects,
                            colors = ButtonDefaults.buttonColors(
                                containerColor = AmberFilm,
                                contentColor = CanvasDark,
                            ),
                        ) {
                            Text("Explore Projects")
                        }
                        OutlinedButton(
                            onClick = onCreateProject,
                            border = BorderStroke(1.dp, BorderSubtle),
                        ) {
                            Text("Publish", color = InkLight)
                        }
                    }
                }
            }
        }

        if (state.errorMessage != null && state.projects.isEmpty()) {
            item {
                Card(
                    colors = CardDefaults.cardColors(containerColor = SurfaceDark),
                    border = BorderStroke(1.dp, BorderSubtle),
                ) {
                    Column(modifier = Modifier.padding(16.dp)) {
                        Text(
                            text = "Unable to reach API (${state.apiBaseUrl}): ${state.errorMessage}",
                            style = MaterialTheme.typography.bodySmall,
                        )
                        Spacer(modifier = Modifier.height(8.dp))
                        TextButton(onClick = onRetry) {
                            Text("Retry Connection", color = AmberFilm)
                        }
                    }
                }
            }
        }

        item {
            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.SpaceBetween,
                verticalAlignment = Alignment.CenterVertically,
            ) {
                Text("Active Projects", style = MaterialTheme.typography.headlineMedium)
                TextButton(onClick = onExploreProjects) {
                    Text("See all", color = AmberFilm)
                }
            }
        }

        if (state.isLoadingProjects && state.projects.isEmpty()) {
            item { CircularProgressIndicator(color = AmberFilm) }
        } else {
            items(state.projects.take(4), key = { "proj_${it.id}" }) { project ->
                ProjectCard(project = project, onClick = { onProjectClick(project.id) })
            }
        }

        item {
            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.SpaceBetween,
                verticalAlignment = Alignment.CenterVertically,
            ) {
                Text("Emerging Talent", style = MaterialTheme.typography.headlineMedium)
                TextButton(onClick = onExplorePeople) {
                    Text("Explore all", color = AmberFilm)
                }
            }
        }

        items(state.people.take(4), key = { "person_${it.userId}" }) { person ->
            PersonCard(person = person, onClick = { onPersonClick(person.userId) })
        }
    }
}
