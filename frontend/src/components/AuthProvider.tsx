"use client";

import React, { createContext, useCallback, useContext, useEffect, useState } from "react";
import { apiFetch, getToken, setToken } from "@/lib/api";
import type { NotificationItem, ProfileDetail } from "@/lib/types";

interface AuthContextValue {
  user: ProfileDetail | null;
  loading: boolean;
  notifications: NotificationItem[];
  unreadCount: number;
  refreshUser: () => Promise<void>;
  refreshNotifications: () => Promise<void>;
  loginWithToken: (token: string) => Promise<void>;
  logout: () => void;
}

const AuthContext = createContext<AuthContextValue>({
  user: null,
  loading: true,
  notifications: [],
  unreadCount: 0,
  refreshUser: async () => {},
  refreshNotifications: async () => {},
  loginWithToken: async () => {},
  logout: () => {},
});

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<ProfileDetail | null>(null);
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [loading, setLoading] = useState(true);

  const refreshNotifications = useCallback(async () => {
    if (!getToken()) {
      setNotifications([]);
      return;
    }
    try {
      const notes = await apiFetch<NotificationItem[]>("/api/notifications");
      setNotifications(notes);
    } catch {
      // ignore transient error
    }
  }, []);

  const refreshUser = useCallback(async () => {
    const token = getToken();
    if (!token) {
      setUser(null);
      setNotifications([]);
      setLoading(false);
      return;
    }
    try {
      const me = await apiFetch<ProfileDetail>("/api/auth/me");
      setUser(me);
      await refreshNotifications();
    } catch {
      setToken(null);
      setUser(null);
      setNotifications([]);
    } finally {
      setLoading(false);
    }
  }, [refreshNotifications]);

  useEffect(() => {
    refreshUser();
  }, [refreshUser]);

  const loginWithToken = async (token: string) => {
    setToken(token);
    setLoading(true);
    await refreshUser();
  };

  const logout = () => {
    setToken(null);
    setUser(null);
    setNotifications([]);
  };

  const unreadCount = notifications.filter((n) => !n.is_read).length;

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        notifications,
        unreadCount,
        refreshUser,
        refreshNotifications,
        loginWithToken,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
