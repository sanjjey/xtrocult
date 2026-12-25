package com.xtrocult.app.ui.screens

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.LazyRow
import androidx.compose.foundation.lazy.items
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.outlined.Search
import androidx.compose.material3.FilterChip
import androidx.compose.material3.FilterChipDefaults
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.unit.dp
import com.xtrocult.app.data.model.CreativeCatalog
import com.xtrocult.app.ui.components.PersonCard
import com.xtrocult.app.ui.state.AppUiState
import com.xtrocult.app.ui.theme.AmberFilm

@Composable
fun PeopleScreen(
    state: AppUiState,
    onFilter: (q: String?, role: String?) -> Unit,
    onPersonClick: (Int) -> Unit,
) {
    var query by remember { mutableStateOf("") }
    var selectedRole by remember { mutableStateOf<String?>(null) }

    LazyColumn(
        modifier = Modifier.fillMaxSize(),
        contentPadding = PaddingValues(16.dp),
        verticalArrangement = Arrangement.spacedBy(12.dp),
    ) {
        item {
            Column {
                Text("Explore Talent", style = MaterialTheme.typography.headlineMedium)
                Spacer(modifier = Modifier.height(8.dp))
                OutlinedTextField(
                    value = query,
                    onValueChange = {
                        query = it
                        onFilter(it, selectedRole)
                    },
                    placeholder = { Text("Search name, skill, Chennai...") },
                    leadingIcon = { Icon(Icons.Outlined.Search, contentDescription = null) },
                    singleLine = true,
                    modifier = Modifier.fillMaxWidth(),
                )
                Spacer(modifier = Modifier.height(8.dp))
                LazyRow(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                    items(CreativeCatalog.roles) { role ->
                        val selected = selectedRole == role
                        FilterChip(
                            selected = selected,
                            onClick = {
                                selectedRole = if (selected) null else role
                                onFilter(query, selectedRole)
                            },
                            label = { Text(role) },
                            colors = FilterChipDefaults.filterChipColors(
                                selectedContainerColor = AmberFilm.copy(alpha = 0.2f),
                                selectedLabelColor = AmberFilm,
                            ),
                        )
                    }
                }
            }
        }

        if (state.people.isEmpty() && !state.isLoadingPeople) {
            item {
                Text("No matching creators found.", style = MaterialTheme.typography.bodySmall)
            }
        }

        items(state.people, key = { it.userId }) { person ->
            PersonCard(person = person, onClick = { onPersonClick(person.userId) })
        }
    }
}
