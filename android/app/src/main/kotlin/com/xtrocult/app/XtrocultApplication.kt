package com.xtrocult.app

import android.app.Application
import com.xtrocult.app.data.local.SessionStore
import com.xtrocult.app.data.remote.XtrocultApi

class XtrocultApplication : Application() {
    lateinit var sessionStore: SessionStore
        private set
    lateinit var api: XtrocultApi
        private set

    override fun onCreate() {
        super.onCreate()
        sessionStore = SessionStore(this)
        api = XtrocultApi(sessionStore)
    }
}
