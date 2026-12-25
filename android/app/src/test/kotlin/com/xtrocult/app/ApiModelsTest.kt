package com.xtrocult.app

import com.xtrocult.app.data.model.CreativeCatalog
import com.xtrocult.app.data.model.Project
import kotlinx.serialization.json.Json
import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Test

class ApiModelsTest {
    private val json = Json { ignoreUnknownKeys = true }

    @Test
    fun `decodes FastAPI project payload cleanly`() {
        val sample = """
            {
              "id": 1,
              "creator_id": 2,
              "creator": {
                "user_id": 2,
                "display_name": "Karthik Subramanian",
                "headline": "Indie Director",
                "avatar_url": "",
                "location": "Chennai",
                "badges": {
                  "email_verified": true,
                  "phone_verified": true,
                  "identity_verified": true,
                  "portfolio_reviewed": true
                }
              },
              "title": "Midnight Local (MRTS)",
              "logline": "A cassette on Chennai MRTS",
              "category": "Short Film",
              "genre": "Thriller",
              "location": "Chennai, Tamil Nadu",
              "stage": "pre_production",
              "compensation_summary": "negotiable",
              "roles": [
                {
                  "id": 10,
                  "project_id": 1,
                  "role_name": "Lead Actor",
                  "count_required": 1,
                  "compensation_type": "negotiable"
                }
              ],
              "collaborators": [],
              "applications_count": 2
            }
        """.trimIndent()

        val project = json.decodeFromString<Project>(sample)
        assertEquals("Midnight Local (MRTS)", project.title)
        assertEquals("Karthik Subramanian", project.creator.displayName)
        assertEquals(1, project.roles.size)
        assertEquals("Lead Actor", project.roles.first().roleName)
        assertTrue(project.creator.badges.identityVerified)
    }

    @Test
    fun `creative catalog includes core filmmaking roles`() {
        assertTrue(CreativeCatalog.roles.containsAll(listOf("Director", "Actor", "Cinematographer", "Editor", "Music Director")))
    }
}
