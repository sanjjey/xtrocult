package com.xtrocult.app.data.local

import android.content.Context
import androidx.datastore.preferences.core.edit
import androidx.datastore.preferences.core.stringPreferencesKey
import androidx.datastore.preferences.preferencesDataStore
import com.xtrocult.app.BuildConfig
import kotlinx.coroutines.flow.Flow
import kotlinx.coroutines.flow.first
import kotlinx.coroutines.flow.map

private val Context.dataStore by preferencesDataStore(name = "xtrocult_session")

class SessionStore(private val context: Context) {
    private val tokenKey = stringPreferencesKey("jwt_token")
    private val apiUrlKey = stringPreferencesKey("api_base_url")

    val tokenFlow: Flow<String?> = context.dataStore.data.map { it[tokenKey] }
    val apiUrlFlow: Flow<String> = context.dataStore.data.map {
        it[apiUrlKey]?.takeIf { url -> url.isNotBlank() } ?: BuildConfig.DEFAULT_API_URL
    }

    suspend fun getToken(): String? = tokenFlow.first()

    suspend fun getApiUrl(): String = apiUrlFlow.first().trimEnd('/')

    suspend fun saveToken(token: String?) {
        context.dataStore.edit { prefs ->
            if (token.isNullOrBlank()) {
                prefs.remove(tokenKey)
            } else {
                prefs[tokenKey] = token
            }
        }
    }

    suspend fun saveApiUrl(url: String) {
        val cleaned = url.trim().trimEnd('/')
        context.dataStore.edit { prefs ->
            if (cleaned.isBlank()) {
                prefs.remove(apiUrlKey)
            } else {
                prefs[apiUrlKey] = cleaned
            }
        }
    }
}
