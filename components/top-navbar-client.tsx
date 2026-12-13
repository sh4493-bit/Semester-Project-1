"use client";

import { useState, useEffect, useRef, useSyncExternalStore } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Search, Bell, LogOut } from "lucide-react";
import { ThemeToggle } from "@/components/theme-toggle";
import { AppSwitcher } from "@/components/app-switcher";
import { signOutAction } from "@/app/actions/auth";
import type { User } from "@supabase/supabase-js";
import type { AppNotification } from "@/utils/notifications";

const READ_KEY = "lol-read-notifications";
const READ_EVENT = "lol-read-notifications-change";

function subscribeToRead(callback: () => void) {
  window.addEventListener(READ_EVENT, callback);
  window.addEventListener("storage", callback);
  return () => {
    window.removeEventListener(READ_EVENT, callback);
    window.removeEventListener("storage", callback);
  };
}

function readSnapshot() {
  try {
    return window.localStorage.getItem(READ_KEY) ?? "[]";
  } catch {
    return "[]";
  }
}

function saveRead(ids: string[]) {
  try {
    window.localStorage.setItem(READ_KEY, JSON.stringify(ids));
  } catch {
    // storage unavailable: messages simply stay unread
  }
  window.dispatchEvent(new Event(READ_EVENT));
}

interface TopNavbarClientProps {
  user: User | null;
  siteTitle: string;
  notifications: AppNotification[];
}

export function TopNavbarClient({ user, siteTitle, notifications }: TopNavbarClientProps) {
  const router = useRouter();
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedSearchIndex, setSelectedSearchIndex] = useState(0);
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [openMessageId, setOpenMessageId] = useState<string | null>(null);
  const readSnapshotValue = useSyncExternalStore(subscribeToRead, readSnapshot, () => "[]");
  const readIds: string[] = (() => {
    try {
      const parsed = JSON.parse(readSnapshotValue);
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  })();
  const unreadCount = notifications.filter((item) => !readIds.includes(item.id)).length;
  const openMessage = notifications.find((item) => item.id === openMessageId) ?? null;

  const openNotification = (id: string) => {
    if (!readIds.includes(id)) saveRead([...readIds, id]);
    setOpenMessageId(id);
    setNotificationsOpen(false);
  };
  const markAllRead = () => saveRead([...new Set([...readIds, ...notifications.map((item) => item.id)])]);
  const formatTime = (iso: string) =>
    new Date(iso).toLocaleString("en-US", { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" });

  const searchContainerRef = useRef<HTMLDivElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);
  const notificationsRef = useRef<HTMLDivElement>(null);

  const SEARCH_PAGES = [
    { label: "Dashboard Overview", value: "/", category: "Pages" },
    { label: "Study-to-Study Comparison", value: "/reports/study-comparison", category: "Reports" },
    { label: "Weekly Humor Study Summary", value: "/reports/weekly-study-summary", category: "Reports" },
  ];

  const filteredSearchPages = SEARCH_PAGES.filter(p =>
    p.label.toLowerCase().includes(searchQuery.toLowerCase()) ||
    p.category.toLowerCase().includes(searchQuery.toLowerCase())
  );

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === "k") {
        e.preventDefault();
        setSearchOpen((open) => !open);
      }
    };
    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, []);

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (searchContainerRef.current && !searchContainerRef.current.contains(event.target as Node)) {
        setSearchOpen(false);
      }
      if (notificationsRef.current && !notificationsRef.current.contains(event.target as Node)) {
        setNotificationsOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const handleSearchKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setSelectedSearchIndex((prev) =>
        prev < filteredSearchPages.length - 1 ? prev + 1 : 0
      );
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setSelectedSearchIndex((prev) =>
        prev > 0 ? prev - 1 : filteredSearchPages.length - 1
      );
    } else if (e.key === "Enter") {
      e.preventDefault();
      if (filteredSearchPages[selectedSearchIndex]) {
        handleSelectPage(filteredSearchPages[selectedSearchIndex].value);
      }
    } else if (e.key === "Escape") {
      setSearchOpen(false);
    }
  };

  const handleSelectPage = (path: string) => {
    router.push(path);
    setSearchOpen(false);
    setSearchQuery("");
  };

  return (
    <div className="relative">
      <header className="sticky top-0 z-40 w-full border-b border-border bg-background/80 backdrop-blur px-6 py-3 select-none">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-4">
          {/* Left Side: Branding */}
          <div className="flex items-center gap-3">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br from-amber-500 to-orange-600 text-sm font-bold text-white shadow">
              LR
            </div>
            <span className="text-xs font-semibold uppercase tracking-[0.24em] text-foreground sm:text-sm">
              {siteTitle}
            </span>
          </div>

          {/* Middle Corner - Search Bar */}
          <div 
            onClick={() => setSearchOpen(true)}
            className="hidden max-w-xs flex-1 md:block relative mx-4 cursor-pointer hover:opacity-80 transition-opacity"
          >
            <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3">
              <Search className="h-4 w-4 text-muted-foreground" />
            </div>
            <input
              type="text"
              placeholder="Search reports (Press ⌘K)"
              className="h-9 w-full rounded-lg border border-border bg-muted/40 pl-9 pr-3 text-xs focus:outline-none cursor-pointer text-foreground"
              readOnly
            />
          </div>

          {/* Right Side: Actions */}
          <div className="flex items-center gap-3">
            <ThemeToggle />
            
            <span
              aria-hidden="true"
              className="hidden h-6 w-px bg-border/50 sm:block"
            />

            {/* Notifications */}
            <div className="relative" ref={notificationsRef}>
              <button
                onClick={() => setNotificationsOpen(!notificationsOpen)}
                aria-label={`Notifications${unreadCount ? `, ${unreadCount} unread` : ""}`}
                className="flex h-9 w-9 items-center justify-center rounded-lg border border-border hover:bg-muted/80 transition-colors relative focus:outline-none text-foreground"
              >
                <Bell className="h-4 w-4" />
                {unreadCount > 0 ? (
                  <span className="absolute right-1.5 top-1.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-indigo-500 px-1 text-[9px] font-bold text-white">
                    {unreadCount}
                  </span>
                ) : null}
              </button>
              {notificationsOpen && (
                <div className="absolute right-0 top-full mt-2 w-80 origin-top-right overflow-hidden rounded-xl border border-border bg-background shadow-2xl focus:outline-none z-50">
                  <div className="flex items-center justify-between border-b px-4 py-3">
                    <span className="font-semibold text-xs text-foreground">Notifications</span>
                    <button
                      type="button"
                      onClick={markAllRead}
                      disabled={unreadCount === 0}
                      className="text-[10px] text-indigo-500 font-medium hover:underline disabled:opacity-40 disabled:no-underline"
                    >
                      Mark all read
                    </button>
                  </div>
                  {notifications.length === 0 ? (
                    <p className="px-4 py-6 text-center text-xs text-muted-foreground">
                      You&apos;re all caught up.
                    </p>
                  ) : (
                    <ul className="max-h-80 divide-y divide-border overflow-y-auto">
                      {notifications.map((item) => {
                        const unread = !readIds.includes(item.id);
                        return (
                          <li key={item.id}>
                            <button
                              type="button"
                              onClick={() => openNotification(item.id)}
                              className="flex w-full items-start gap-2 px-4 py-3 text-left transition-colors hover:bg-muted/60"
                            >
                              <span
                                aria-hidden="true"
                                className={`mt-1.5 h-2 w-2 shrink-0 rounded-full ${unread ? "bg-indigo-500" : "bg-transparent"}`}
                              />
                              <span className="min-w-0 flex-1 text-[11px] leading-tight">
                                <span className={`block text-foreground ${unread ? "font-bold" : "font-medium"}`}>
                                  {item.title}
                                </span>
                                <span className="mt-0.5 block truncate text-muted-foreground">{item.preview}</span>
                                <span className="mt-1 block text-[9px] text-muted-foreground">
                                  {formatTime(item.time)}
                                </span>
                              </span>
                            </button>
                          </li>
                        );
                      })}
                    </ul>
                  )}
                </div>
              )}
            </div>

            <AppSwitcher />
            {user ? (
              <>
                <span
                  aria-hidden="true"
                  className="hidden h-6 w-px bg-border/50 sm:block"
                />
                <Link
                  href="/profile"
                  className="inline-flex min-h-9 items-center rounded-lg border border-border/80 bg-secondary px-2 py-1.5 text-xs font-semibold text-secondary-foreground shadow transition hover:bg-secondary/80 sm:px-3"
                >
                  <span className="sm:hidden">My page</span>
                  <span className="hidden sm:inline">My humor page</span>
                </Link>
                <form action={signOutAction}>
                  <button
                    type="submit"
                    className="inline-flex items-center justify-center rounded-lg border border-border/80 bg-secondary px-3 py-1.5 text-xs font-semibold uppercase tracking-[0.12em] text-secondary-foreground shadow hover:bg-secondary/80 transition"
                    title="Sign out"
                  >
                    <LogOut className="h-4 w-4 mr-2" />
                    <span className="hidden sm:inline">Sign out</span>
                  </button>
                </form>
              </>
            ) : null}
          </div>
        </div>
      </header>

      {openMessage ? (
        <div className="fixed inset-0 z-50 flex items-start justify-center px-4 pt-[12vh]">
          <div className="fixed inset-0 bg-background/80 backdrop-blur-sm" onClick={() => setOpenMessageId(null)} />
          <article
            role="dialog"
            aria-modal="true"
            aria-label={openMessage.title}
            className="relative z-50 w-full max-w-lg overflow-hidden rounded-xl border border-border bg-background shadow-2xl"
          >
            <header className="border-b bg-muted/20 px-5 py-4">
              <p className="text-[11px] text-muted-foreground">
                From <span className="font-semibold text-foreground">The LOL Report</span> · {formatTime(openMessage.time)}
              </p>
              <h2 className="mt-1 text-lg font-semibold text-foreground">{openMessage.title}</h2>
            </header>
            <div className="space-y-3 px-5 py-4 text-sm leading-relaxed text-foreground">
              {openMessage.body.map((paragraph) => (
                <p key={paragraph}>{paragraph}</p>
              ))}
            </div>
            <footer className="flex items-center justify-end gap-3 border-t px-5 py-3">
              <button
                type="button"
                onClick={() => setOpenMessageId(null)}
                className="rounded-lg border border-border px-3 py-1.5 text-xs font-semibold text-foreground hover:bg-muted/60"
              >
                Close
              </button>
              {openMessage.href && openMessage.cta ? (
                <Link
                  href={openMessage.href}
                  onClick={() => setOpenMessageId(null)}
                  className="rounded-lg bg-indigo-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-indigo-500"
                >
                  {openMessage.cta}
                </Link>
              ) : null}
            </footer>
          </article>
        </div>
      ) : null}

      {/* Command Search Overlay Modal */}
      {searchOpen && (
        <div className="fixed inset-0 z-50 flex items-start justify-center pt-[15vh] px-4">
          <div className="fixed inset-0 bg-background/80 backdrop-blur-sm" onClick={() => setSearchOpen(false)} />
          <div
            ref={searchContainerRef}
            className="relative w-full max-w-lg rounded-xl border border-border bg-background p-0 shadow-2xl overflow-hidden flex flex-col max-h-[60vh] z-50"
          >
            <div className="flex items-center border-b px-3 py-1 bg-muted/20">
              <Search className="h-4 w-4 mr-2 text-muted-foreground" />
              <input
                ref={searchInputRef}
                type="text"
                value={searchQuery}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  setSelectedSearchIndex(0);
                }}
                onKeyDown={handleSearchKeyDown}
                placeholder="Type a report name or category to search..."
                className="h-11 w-full bg-transparent text-xs focus:outline-none text-foreground"
                autoFocus
              />
              <button
                onClick={() => setSearchOpen(false)}
                className="text-[10px] bg-muted px-1.5 py-0.5 rounded text-muted-foreground hover:bg-muted/80"
              >
                ESC
              </button>
            </div>
            
            <div className="flex-1 overflow-y-auto p-2 space-y-1">
              {filteredSearchPages.length === 0 ? (
                <div className="text-center py-6 text-xs text-muted-foreground">
                  No matching reports found.
                </div>
              ) : (
                filteredSearchPages.map((page, index) => {
                  const isSelected = index === selectedSearchIndex;
                  return (
                    <button
                      key={page.value}
                      onClick={() => handleSelectPage(page.value)}
                      className={`w-full text-left px-3 py-2 rounded-lg text-xs font-medium flex items-center justify-between transition-colors ${
                        isSelected 
                          ? "bg-primary text-primary-foreground shadow"
                          : "text-foreground hover:bg-muted"
                      }`}
                    >
                      <span>{page.label}</span>
                      <span className={`text-[9px] uppercase tracking-wider px-1.5 py-0.5 rounded ${
                        isSelected ? "bg-primary-foreground/20 text-primary-foreground" : "bg-muted text-muted-foreground"
                      }`}>
                        {page.category}
                      </span>
                    </button>
                  );
                })
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
