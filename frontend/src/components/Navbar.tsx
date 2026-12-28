"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import {
  Bell,
  ChevronDown,
  Clapperboard,
  Compass,
  FileLock2,
  FolderPlus,
  Inbox,
  LogOut,
  Menu,
  MessageCircle,
  MessageSquare,
  ShieldCheck,
  UserCircle,
  Users,
  X,
} from "lucide-react";
import { useAuth } from "./AuthProvider";
import { apiFetch } from "@/lib/api";

export function Navbar() {
  const pathname = usePathname();
  const router = useRouter();
  const { user, unreadCount, notifications, refreshNotifications, logout } = useAuth();
  const [menuOpen, setMenuOpen] = useState(false);
  const [notesOpen, setNotesOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  const primaryItems = [
    { href: "/", label: "Discovery", icon: Compass },
    { href: "/projects", label: "Explore Projects", icon: Clapperboard },
    { href: "/people", label: "Explore People", icon: Users },
  ];

  const allMenuItems = [
    ...primaryItems,
    { href: "/forum", label: "Movie Forum", icon: MessageCircle },
    { href: "/vault", label: "Script Vault", icon: FileLock2 },
    { href: "/projects/new", label: "Create Project", icon: FolderPlus },
    { href: "/invitations", label: "Invitations", icon: Inbox },
    { href: "/messages", label: "Messages", icon: MessageSquare },
  ];

  useEffect(() => {
    setMenuOpen(false);
    setNotesOpen(false);
  }, [pathname]);

  useEffect(() => {
    const onPointerDown = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setMenuOpen(false);
      }
    };
    document.addEventListener("mousedown", onPointerDown);
    return () => document.removeEventListener("mousedown", onPointerDown);
  }, []);

  const isActive = (href: string) =>
    href === "/" ? pathname === "/" : pathname.startsWith(href);

  const handleMarkRead = async () => {
    try {
      await apiFetch("/api/notifications/read-all", { method: "POST" });
      await refreshNotifications();
    } catch {
      // ignore
    }
  };

  return (
    <header className="sticky top-0 z-40 border-b border-white/10 bg-canvas/90 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6">
        <div className="flex items-center gap-6">
          <Link href="/" className="flex items-center gap-2.5">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-amberfilm font-serif text-lg font-bold text-canvas">
              X
            </span>
            <div className="leading-tight">
              <span className="block text-sm font-bold tracking-wide text-ink">XTROCULT</span>
              <span className="block text-[10px] uppercase tracking-widest text-amberfilm">
                Chennai Indie
              </span>
            </div>
          </Link>

          {/* Main 3 options */}
          <nav className="hidden items-center gap-1 md:flex">
            {primaryItems.map((item) => {
              const Icon = item.icon;
              const active = isActive(item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition ${
                    active
                      ? "bg-amberfilm/15 text-amberfilm"
                      : "text-muted hover:bg-white/5 hover:text-ink"
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" />
                  {item.label}
                </Link>
              );
            })}
          </nav>
        </div>

        <div className="flex items-center gap-2">
          {user ? (
            <>
              <div className="relative">
                <button
                  type="button"
                  suppressHydrationWarning
                  onClick={() => setNotesOpen((v) => !v)}
                  className="relative rounded-lg border border-white/10 bg-surface p-2 text-muted hover:text-ink"
                  aria-label="Notifications"
                >
                  <Bell className="h-4 w-4" />
                  {unreadCount > 0 && (
                    <span className="absolute -right-1 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-terracotta px-1 text-[10px] font-bold text-white">
                      {unreadCount}
                    </span>
                  )}
                </button>
                {notesOpen && (
                  <div className="absolute right-0 mt-2 w-80 rounded-xl border border-white/15 bg-surface p-3 shadow-2xl">
                    <div className="mb-2 flex items-center justify-between">
                      <span className="text-xs font-semibold uppercase tracking-wider text-muted">
                        Notifications
                      </span>
                      {unreadCount > 0 && (
                        <button
                          type="button"
                          onClick={handleMarkRead}
                          className="text-xs text-amberfilm hover:underline"
                        >
                          Mark all read
                        </button>
                      )}
                    </div>
                    <div className="max-h-72 space-y-2 overflow-y-auto">
                      {notifications.length === 0 ? (
                        <p className="py-4 text-center text-xs text-muted">No notifications yet.</p>
                      ) : (
                        notifications.slice(0, 8).map((n) => (
                          <Link
                            key={n.id}
                            href={n.link || "/"}
                            onClick={() => setNotesOpen(false)}
                            className={`block rounded-lg border p-2.5 text-xs transition ${
                              n.is_read
                                ? "border-white/5 bg-canvas/40 text-muted"
                                : "border-amberfilm/30 bg-amberfilm/10 text-ink"
                            }`}
                          >
                            <p className="font-semibold">{n.title}</p>
                            <p className="mt-0.5 text-[11px] opacity-80">{n.body}</p>
                          </Link>
                        ))
                      )}
                    </div>
                  </div>
                )}
              </div>

              <Link
                href="/profile"
                className="hidden items-center gap-2 rounded-lg border border-white/10 bg-surface px-3 py-1.5 text-xs font-medium text-ink hover:border-amberfilm/40 sm:flex"
              >
                <UserCircle className="h-4 w-4 text-amberfilm" />
                <span className="max-w-28 truncate">{user.display_name}</span>
              </Link>
            </>
          ) : (
            <div className="flex items-center gap-2">
              <Link href="/login" className="btn-secondary py-1.5 text-xs">
                Sign in
              </Link>
              <Link href="/register" className="btn-primary hidden py-1.5 text-xs sm:inline-flex">
                Join
              </Link>
            </div>
          )}

          {/* Unified Menu Dropdown (contains main 3 + all other pages) */}
          <div className="relative" ref={menuRef}>
            <button
              type="button"
              suppressHydrationWarning
              onClick={() => setMenuOpen((v) => !v)}
              className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-2 text-xs font-medium transition ${
                menuOpen
                  ? "border-amberfilm/50 bg-amberfilm/15 text-amberfilm"
                  : "border-white/10 bg-surface text-ink hover:border-white/25"
              }`}
              aria-expanded={menuOpen}
              aria-label="Open Navigation Menu"
            >
              {menuOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
              <span>Menu</span>
              <ChevronDown className="h-3.5 w-3.5 opacity-70" />
            </button>

            {menuOpen && (
              <div className="absolute right-0 mt-2 w-64 rounded-xl border border-white/15 bg-surface p-2 shadow-2xl">
                <p className="px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wider text-muted">
                  Navigate
                </p>
                <div className="space-y-0.5">
                  {allMenuItems.map((item) => {
                    const Icon = item.icon;
                    const active = isActive(item.href);
                    return (
                      <Link
                        key={item.href}
                        href={item.href}
                        onClick={() => setMenuOpen(false)}
                        className={`flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-xs font-medium transition ${
                          active
                            ? "bg-amberfilm/15 text-amberfilm"
                            : "text-ink/90 hover:bg-white/5 hover:text-ink"
                        }`}
                      >
                        <Icon className="h-4 w-4 text-amberfilm" />
                        {item.label}
                      </Link>
                    );
                  })}
                </div>

                {user && (
                  <>
                    <div className="my-1.5 border-t border-white/10" />
                    <Link
                      href="/profile"
                      onClick={() => setMenuOpen(false)}
                      className={`flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-xs font-medium transition ${
                        isActive("/profile")
                          ? "bg-amberfilm/15 text-amberfilm"
                          : "text-ink/90 hover:bg-white/5"
                      }`}
                    >
                      <UserCircle className="h-4 w-4 text-amberfilm" />
                      My Profile & Portfolio
                    </Link>
                    {user.is_admin && (
                      <Link
                        href="/admin"
                        onClick={() => setMenuOpen(false)}
                        className="flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-xs font-medium text-terracotta hover:bg-terracotta/10"
                      >
                        <ShieldCheck className="h-4 w-4" />
                        Trust & Moderation
                      </Link>
                    )}
                    <button
                      type="button"
                      onClick={() => {
                        setMenuOpen(false);
                        logout();
                        router.push("/");
                      }}
                      className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-left text-xs font-medium text-muted hover:bg-white/5 hover:text-terracotta"
                    >
                      <LogOut className="h-4 w-4" />
                      Sign out
                    </button>
                  </>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </header>
  );
}
