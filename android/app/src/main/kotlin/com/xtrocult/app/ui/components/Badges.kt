package com.xtrocult.app.ui.components

import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.ExperimentalLayoutApi
import androidx.compose.foundation.layout.FlowRow
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.outlined.LocationOn
import androidx.compose.material.icons.outlined.Movie
import androidx.compose.material.icons.outlined.VerifiedUser
import androidx.compose.material3.Card
import androidx.compose.material3.CardDefaults
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import com.xtrocult.app.data.model.ProfileSummary
import com.xtrocult.app.data.model.Project
import com.xtrocult.app.data.model.VerificationBadges
import com.xtrocult.app.ui.theme.AmberFilm
import com.xtrocult.app.ui.theme.BorderSubtle
import com.xtrocult.app.ui.theme.CanvasDark
import com.xtrocult.app.ui.theme.InkLight
import com.xtrocult.app.ui.theme.MutedGray
import com.xtrocult.app.ui.theme.Sage
import com.xtrocult.app.ui.theme.SurfaceDark
import com.xtrocult.app.ui.theme.Terracotta

@Composable
fun PillBadge(
    text: String,
    tint: Color = MutedGray,
    background: Color = CanvasDark,
) {
    Surface(
        shape = RoundedCornerShape(50),
        color = background,
        border = BorderStroke(1.dp, tint.copy(alpha = 0.35f)),
    ) {
        Text(
            text = text,
            color = tint,
            style = MaterialTheme.typography.labelSmall,
            modifier = Modifier.padding(horizontal = 9.dp, vertical = 3.dp),
        )
    }
}

@Composable
fun CompensationChip(type: String) {
    val norm = type.lowercase()
    val tint = when (norm) {
        "paid" -> Sage
        "unpaid" -> Terracotta
        else -> AmberFilm
    }
    PillBadge(
        text = norm.replace("_", " ").replaceFirstChar { it.uppercase() },
        tint = tint,
        background = tint.copy(alpha = 0.12f),
    )
}

@Composable
fun StageChip(stage: String) {
    PillBadge(
        text = stage.replace("_", " ").replaceFirstChar { it.uppercase() },
        tint = InkLight.copy(alpha = 0.85f),
        background = Color.White.copy(alpha = 0.06f),
    )
}

@OptIn(ExperimentalLayoutApi::class)
@Composable
fun VerificationBadgeRow(badges: VerificationBadges) {
    FlowRow(
        horizontalArrangement = Arrangement.spacedBy(6.dp),
        verticalArrangement = Arrangement.spacedBy(6.dp),
    ) {
        if (badges.identityVerified) {
            PillBadge("ID Verified", tint = Sage, background = Sage.copy(alpha = 0.12f))
        }
        if (badges.portfolioReviewed) {
            PillBadge("Work Reviewed", tint = AmberFilm, background = AmberFilm.copy(alpha = 0.12f))
        }
        if (badges.phoneVerified) {
            PillBadge("Phone")
        }
        if (badges.emailVerified) {
            PillBadge("Email")
        }
        if (!badges.identityVerified && !badges.portfolioReviewed && !badges.phoneVerified && !badges.emailVerified) {
            Row(verticalAlignment = Alignment.CenterVertically) {
                Icon(
                    imageVector = Icons.Outlined.VerifiedUser,
                    contentDescription = null,
                    tint = MutedGray,
                    modifier = Modifier.size(13.dp),
                )
                Text(
                    text = " New Member",
                    style = MaterialTheme.typography.labelSmall,
                    color = MutedGray,
                )
            }
        }
    }
}

@OptIn(ExperimentalLayoutApi::class)
@Composable
fun ProjectCard(
    project: Project,
    onClick: () -> Unit,
    modifier: Modifier = Modifier,
) {
    Card(
        modifier = modifier
            .fillMaxWidth()
            .clickable(onClick = onClick),
        colors = CardDefaults.cardColors(containerColor = SurfaceDark),
        border = BorderStroke(1.dp, BorderSubtle),
        shape = RoundedCornerShape(14.dp),
    ) {
        Column(modifier = Modifier.padding(16.dp)) {
            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.SpaceBetween,
                verticalAlignment = Alignment.CenterVertically,
            ) {
                Text(
                    text = "${project.category.uppercase()} · ${project.genre.uppercase()}",
                    style = MaterialTheme.typography.labelSmall,
                    color = AmberFilm,
                    fontWeight = FontWeight.SemiBold,
                )
                StageChip(project.stage)
            }
            Spacer(modifier = Modifier.height(8.dp))
            Text(
                text = project.title,
                style = MaterialTheme.typography.titleMedium,
                color = InkLight,
            )
            if (project.logline.isNotBlank() || project.description.isNotBlank()) {
                Spacer(modifier = Modifier.height(4.dp))
                Text(
                    text = project.logline.ifBlank { project.description },
                    style = MaterialTheme.typography.bodySmall,
                    maxLines = 2,
                    overflow = TextOverflow.Ellipsis,
                )
            }
            if (project.roles.isNotEmpty()) {
                Spacer(modifier = Modifier.height(10.dp))
                FlowRow(
                    horizontalArrangement = Arrangement.spacedBy(6.dp),
                    verticalArrangement = Arrangement.spacedBy(6.dp),
                ) {
                    project.roles.take(3).forEach { role ->
                        PillBadge(
                            text = "${role.roleName} (${role.countRequired})",
                            tint = InkLight.copy(alpha = 0.9f),
                        )
                    }
                }
            }
            Spacer(modifier = Modifier.height(12.dp))
            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.SpaceBetween,
                verticalAlignment = Alignment.CenterVertically,
            ) {
                Row(verticalAlignment = Alignment.CenterVertically) {
                    Icon(
                        imageVector = Icons.Outlined.LocationOn,
                        contentDescription = null,
                        tint = AmberFilm,
                        modifier = Modifier.size(14.dp),
                    )
                    Text(
                        text = " ${project.location}",
                        style = MaterialTheme.typography.labelSmall,
                        color = MutedGray,
                        maxLines = 1,
                        overflow = TextOverflow.Ellipsis,
                    )
                }
                CompensationChip(project.compensationSummary)
            }
        }
    }
}

@OptIn(ExperimentalLayoutApi::class)
@Composable
fun PersonCard(
    person: ProfileSummary,
    onClick: () -> Unit,
    modifier: Modifier = Modifier,
) {
    Card(
        modifier = modifier
            .fillMaxWidth()
            .clickable(onClick = onClick),
        colors = CardDefaults.cardColors(containerColor = SurfaceDark),
        border = BorderStroke(1.dp, BorderSubtle),
        shape = RoundedCornerShape(14.dp),
    ) {
        Column(modifier = Modifier.padding(16.dp)) {
            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.SpaceBetween,
                verticalAlignment = Alignment.Top,
            ) {
                Column(modifier = Modifier.weight(1f)) {
                    Text(
                        text = person.displayName,
                        style = MaterialTheme.typography.titleMedium,
                    )
                    Text(
                        text = person.location,
                        style = MaterialTheme.typography.bodySmall,
                    )
                }
                PillBadge(
                    text = person.experienceLevel.replaceFirstChar { it.uppercase() },
                )
            }
            if (person.headline.isNotBlank() || person.bio.isNotBlank()) {
                Spacer(modifier = Modifier.height(6.dp))
                Text(
                    text = person.headline.ifBlank { person.bio },
                    style = MaterialTheme.typography.bodySmall,
                    color = InkLight.copy(alpha = 0.85f),
                    maxLines = 2,
                    overflow = TextOverflow.Ellipsis,
                )
            }
            Spacer(modifier = Modifier.height(8.dp))
            FlowRow(
                horizontalArrangement = Arrangement.spacedBy(6.dp),
                verticalArrangement = Arrangement.spacedBy(6.dp),
            ) {
                person.roles.forEach { role ->
                    PillBadge(role, tint = AmberFilm, background = AmberFilm.copy(alpha = 0.12f))
                }
            }
            Spacer(modifier = Modifier.height(10.dp))
            VerificationBadgeRow(person.badges)
            Spacer(modifier = Modifier.height(8.dp))
            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.SpaceBetween,
            ) {
                Row(verticalAlignment = Alignment.CenterVertically) {
                    Icon(
                        imageVector = Icons.Outlined.Movie,
                        contentDescription = null,
                        tint = MutedGray,
                        modifier = Modifier.size(14.dp),
                    )
                    Text(
                        text = " ${person.portfolioCount} portfolio items",
                        style = MaterialTheme.typography.labelSmall,
                        color = MutedGray,
                    )
                }
                Text(
                    text = person.availability.replace("_", " "),
                    style = MaterialTheme.typography.labelSmall,
                    color = MutedGray,
                )
            }
        }
    }
}
