"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useMemo, useState, type ReactNode } from "react";
import { signOut } from "next-auth/react";
import { Icons, NAV_ICONS } from "@/components/icons";
import { NAV_MAIN, NAV_SECONDARY, PAGE_META } from "@/lib/nav";

export type ShellUser = {
  name: string;
  email: string;
  initials: string;
  roleName: string;
  workspaceName: string;
  workspaceInitials: string;
};

export type ShellNotif = {
  id: string;
  title: string;
  text: string;
  kind: string;
  href?: string | null;
  read: boolean;
  createdAt: string;
};

function navActive(pathname: string, href: string) {
  if (href === "/") return pathname === "/";
  const onPageBuilder = /\/events\/[^/]+\/page-builder/.test(pathname);
  if (href === "/pages") return pathname === "/pages" || pathname.startsWith("/pages/") || onPageBuilder;
  if (href === "/events" && onPageBuilder) return false;
  return pathname === href || pathname.startsWith(href + "/");
}

function crumb(pathname: string) {
  if (pathname.startsWith("/events/new")) return PAGE_META.createEvent;
  if (pathname.match(/^\/events\/[^/]+\/page-builder/)) return PAGE_META.pageBuilder;
  if (pathname.match(/^\/events\/[^/]+/)) return PAGE_META.eventOverview;
  if (pathname.startsWith("/attendees/")) return PAGE_META.contact;
  if (pathname.startsWith("/forms/") && pathname !== "/forms") return PAGE_META.formBuilder;
  if (pathname.startsWith("/audience/segments")) return PAGE_META.segment;
  if (pathname.startsWith("/marketing/campaigns")) return PAGE_META.campaignBuilder;
  if (pathname.startsWith("/marketing/automations")) return PAGE_META.automationBuilder;
  if (pathname.startsWith("/check-in")) return PAGE_META.checkin;
  if (pathname.startsWith("/templates")) return PAGE_META.hpages;
  if (pathname === "/pages" || pathname.startsWith("/pages/")) return PAGE_META.pages;
  const key = pathname === "/" ? "dashboard" : pathname.replace(/^\//, "").split("/")[0];
  return PAGE_META[key] ?? PAGE_META.dashboard;
}

function notifTone(kind: string) {
  const m: Record<string, { bg: string; fg: string }> = {
    registration: { bg: "#eef7f0", fg: "var(--success)" },
    payment: { bg: "#eef7f0", fg: "var(--success)" },
    event: { bg: "var(--info-soft)", fg: "var(--info)" },
    campaign: { bg: "#f6ecf9", fg: "#a24bc4" },
    automation: { bg: "var(--warning-soft)", fg: "var(--warning)" },
    checkin: { bg: "var(--primary-soft)", fg: "var(--primary)" },
  };
  return m[kind] ?? { bg: "var(--surface-3)", fg: "var(--text-2)" };
}

export function AppShell({
  user,
  notifications,
  children,
  badges,
}: {
  user: ShellUser;
  notifications: ShellNotif[];
  children: ReactNode;
  badges?: { registrations?: number; marketing?: number };
}) {
  const pathname = usePathname();
  const router = useRouter();
  const [collapsed, setCollapsed] = useState(false);
  const [cmdOpen, setCmdOpen] = useState(false);
  const [cmdQ, setCmdQ] = useState("");
  const [liveResults, setLiveResults] = useState<{ title: string; sub: string; type: string; href: string }[]>([]);
  const [notifOpen, setNotifOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [localRead, setLocalRead] = useState(false);
  const meta = crumb(pathname);
  const unread = !localRead && notifications.some((n) => !n.read);

  useEffect(() => {
    // Persist sidebar collapse from a previous visit; localStorage is not available during SSR.
    const stored = localStorage.getItem("eai-collapsed");
    if (stored === "1") {
      // eslint-disable-next-line react-hooks/set-state-in-effect -- hydrate from localStorage once
      setCollapsed(true);
    }
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setCmdOpen(true);
      }
      if (e.key === "Escape") {
        setCmdOpen(false);
        setNotifOpen(false);
        setProfileOpen(false);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  function showToast(msg: string) {
    setToast(msg);
    setTimeout(() => setToast(null), 2600);
  }

  useEffect(() => {
    if (!cmdOpen) return;
    const t = setTimeout(async () => {
      const res = await fetch(`/api/search?q=${encodeURIComponent(cmdQ)}`);
      if (!res.ok) return;
      const data = await res.json();
      setLiveResults(data.results ?? []);
    }, 160);
    return () => clearTimeout(t);
  }, [cmdQ, cmdOpen]);

  const cmdItems = useMemo(() => {
    const q = cmdQ.toLowerCase();
    const go = [
      { title: "Dashboard", sub: "Home overview", type: "Page", href: "/" },
      { title: "Create new event", sub: "Launch the 10-step wizard", type: "Action", href: "/events/new" },
      { title: "Analytics overview", sub: "Cross-event intelligence", type: "Page", href: "/analytics" },
      { title: "Payments", sub: "Transactions & reconciliation", type: "Page", href: "/payments" },
      { title: "Check-in", sub: "Live attendance", type: "Page", href: "/check-in" },
      { title: "Page builder", sub: "Public event pages", type: "Page", href: "/pages" },
      { title: "Page templates", sub: "Industry booking pages", type: "Page", href: "/templates" },
    ].filter((i) => !q || i.title.toLowerCase().includes(q) || i.sub.toLowerCase().includes(q));
    const seen = new Set(go.map((i) => i.href));
    return [...go, ...liveResults.filter((i) => !seen.has(i.href))];
  }, [cmdQ, liveResults]);

  const width = collapsed ? 68 : 232;
  const navItem = (active: boolean) =>
    ({
      display: "flex",
      alignItems: "center",
      gap: 11,
      width: "100%",
      height: 36,
      padding: "0 11px",
      borderRadius: 8,
      border: "none",
      cursor: "pointer",
      fontFamily: "inherit",
      fontSize: 13,
      fontWeight: active ? 600 : 500,
      background: active
        ? "linear-gradient(90deg,rgba(255,102,0,.24),rgba(255,102,0,.08))"
        : "transparent",
      color: active ? "#fff" : "var(--nav-text)",
      boxShadow: active ? "inset 2px 0 0 var(--primary)" : "none",
      textDecoration: "none",
    }) as const;

  const badgeStyle = (active: boolean) =>
    ({
      fontSize: 10,
      fontWeight: 600,
      padding: "1px 7px",
      borderRadius: 20,
      background: active ? "rgba(255,255,255,.16)" : "var(--nav-2)",
      color: active ? "#fff" : "#c7cdd9",
    }) as const;

  return (
    <div style={{ display: "flex", minHeight: "100vh", width: "100%", background: "var(--bg)", color: "var(--text)" }}>
      <aside
        style={{
          width,
          flexShrink: 0,
          background: "var(--nav-bg)",
          borderRight: "1px solid var(--nav-border)",
          display: "flex",
          flexDirection: "column",
          height: "100vh",
          position: "sticky",
          top: 0,
          transition: "width .16s ease",
        }}
      >
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: 10,
            height: 56,
            padding: "0 16px",
            borderBottom: "1px solid var(--nav-border)",
            flexShrink: 0,
          }}
        >
          <div
            style={{
              width: 28,
              height: 28,
              borderRadius: 8,
              background: "linear-gradient(135deg,#ff8534,#e65c00)",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              flexShrink: 0,
              boxShadow: "0 2px 8px rgba(91,87,214,.5)",
            }}
          >
            {Icons.lightning({ size: 16 })}
          </div>
          {!collapsed && (
            <div style={{ display: "flex", flexDirection: "column", lineHeight: 1.05, overflow: "hidden" }}>
              <span style={{ fontWeight: 700, fontSize: 14, color: "#fff", letterSpacing: "-.2px", whiteSpace: "nowrap" }}>
                Events<span style={{ color: "#ff9d5c" }}> AI</span>
              </span>
              <span style={{ fontSize: 10, color: "var(--nav-text)", whiteSpace: "nowrap" }}>Event Intelligence</span>
            </div>
          )}
        </div>

        <div style={{ padding: "10px 12px 6px", flexShrink: 0 }}>
          <button
            type="button"
            onClick={() => setCmdOpen(true)}
            style={{
              display: "flex",
              alignItems: "center",
              gap: 9,
              width: "100%",
              height: 42,
              padding: "0 10px",
              borderRadius: 9,
              border: "1px solid var(--nav-border)",
              background: "var(--nav-2)",
              cursor: "pointer",
              fontFamily: "inherit",
            }}
          >
            <div
              style={{
                width: 22,
                height: 22,
                borderRadius: 6,
                background: "#2b3240",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                fontWeight: 700,
                fontSize: 11,
                color: "#c7cdd9",
                flexShrink: 0,
              }}
            >
              {user.workspaceInitials}
            </div>
            {!collapsed && (
              <>
                <div style={{ display: "flex", flexDirection: "column", lineHeight: 1.1, overflow: "hidden", textAlign: "left", flex: 1 }}>
                  <span style={{ fontSize: 12, fontWeight: 600, color: "#e7eaef", whiteSpace: "nowrap" }}>{user.workspaceName}</span>
                  <span style={{ fontSize: 10, color: "var(--nav-text)", whiteSpace: "nowrap" }}>Enterprise workspace</span>
                </div>
                <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="var(--nav-text)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="m7 15 5 5 5-5M7 9l5-5 5 5" />
                </svg>
              </>
            )}
          </button>
        </div>

        <nav style={{ flex: 1, overflowY: "auto", padding: "6px 12px 14px", display: "flex", flexDirection: "column", gap: 1 }}>
          {NAV_MAIN.map((item) => {
            const active = navActive(pathname, item.href);
            const Icon = NAV_ICONS[item.key];
            const badge =
              item.key === "registrations"
                ? String(badges?.registrations ?? item.badge ?? "")
                : item.key === "marketing"
                  ? String(badges?.marketing ?? item.badge ?? "")
                  : item.badge;
            return (
              <Link key={item.href} href={item.href} title={item.label} style={navItem(active)}>
                <span style={{ width: 18, height: 18, flexShrink: 0, display: "flex", alignItems: "center", justifyContent: "center" }}>
                  {Icon?.({ size: 18 })}
                </span>
                {!collapsed && <span style={{ flex: 1, textAlign: "left", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{item.label}</span>}
                {!collapsed && badge ? <span style={badgeStyle(active)}>{badge}</span> : null}
              </Link>
            );
          })}
          {!collapsed && (
            <div style={{ fontSize: 10, fontWeight: 600, letterSpacing: ".09em", textTransform: "uppercase", color: "#5b6472", padding: "16px 10px 6px" }}>
              Workspace
            </div>
          )}
          {NAV_SECONDARY.map((item) => {
            const active = navActive(pathname, item.href);
            const Icon = NAV_ICONS[item.key];
            return (
              <Link key={item.href} href={item.href} title={item.label} style={navItem(active)}>
                <span style={{ width: 18, height: 18, flexShrink: 0, display: "flex", alignItems: "center", justifyContent: "center" }}>
                  {Icon?.({ size: 18 })}
                </span>
                {!collapsed && <span style={{ flex: 1, textAlign: "left", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{item.label}</span>}
              </Link>
            );
          })}
        </nav>

        <div style={{ borderTop: "1px solid var(--nav-border)", padding: "10px 12px", flexShrink: 0, display: "flex", alignItems: "center", gap: 10 }}>
          <button
            type="button"
            title="Collapse"
            onClick={() => {
              const next = !collapsed;
              setCollapsed(next);
              localStorage.setItem("eai-collapsed", next ? "1" : "0");
            }}
            style={{
              width: 30,
              height: 30,
              borderRadius: 7,
              border: "1px solid var(--nav-border)",
              background: "var(--nav-2)",
              color: "var(--nav-text)",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              cursor: "pointer",
              flexShrink: 0,
            }}
          >
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{ transform: collapsed ? "rotate(180deg)" : "none", transition: "transform .16s" }}>
              <path d="m15 18-6-6 6-6" />
            </svg>
          </button>
          {!collapsed && <span style={{ fontSize: 11, color: "#5b6472" }}>v3.2 · Production</span>}
        </div>
      </aside>

      <div style={{ flex: 1, minWidth: 0, display: "flex", flexDirection: "column", height: "100vh", overflow: "hidden" }}>
        <header
          style={{
            height: 56,
            flexShrink: 0,
            background: "var(--surface)",
            borderBottom: "1px solid var(--border)",
            display: "flex",
            alignItems: "center",
            gap: 16,
            padding: "0 20px",
            zIndex: 20,
          }}
        >
          <div style={{ display: "flex", flexDirection: "column", minWidth: 0 }}>
            <div style={{ display: "flex", alignItems: "center", gap: 7, fontSize: 11, color: "var(--text-3)" }}>
              <span>{meta.root}</span>
              {meta.leaf ? (
                <>
                  <span style={{ color: "var(--border-strong)" }}>/</span>
                  <span style={{ color: "var(--text-2)", fontWeight: 500 }}>{meta.leaf}</span>
                </>
              ) : null}
            </div>
            <h1 style={{ fontSize: 16, fontWeight: 600, letterSpacing: "-.2px", margin: 0, lineHeight: 1.1 }}>{meta.title}</h1>
          </div>

          <button
            type="button"
            onClick={() => setCmdOpen(true)}
            style={{
              marginLeft: "auto",
              display: "flex",
              alignItems: "center",
              gap: 9,
              width: 300,
              height: 36,
              padding: "0 12px",
              borderRadius: 9,
              border: "1px solid var(--border)",
              background: "var(--surface-2)",
              color: "var(--text-3)",
              cursor: "pointer",
              fontFamily: "inherit",
              fontSize: 13,
            }}
          >
            {Icons.search({ size: 15 })}
            <span style={{ flex: 1, textAlign: "left" }}>Search or jump to…</span>
            <span className="mono" style={{ fontSize: 10, padding: "2px 6px", borderRadius: 5, background: "var(--surface-3)", border: "1px solid var(--border)", color: "var(--text-3)" }}>
              ⌘K
            </span>
          </button>

          <button
            type="button"
            title="Notifications"
            onClick={() => setNotifOpen((v) => !v)}
            style={{
              position: "relative",
              width: 36,
              height: 36,
              borderRadius: 9,
              border: "1px solid var(--border)",
              background: "var(--surface-2)",
              color: "var(--text-2)",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              cursor: "pointer",
            }}
          >
            {Icons.bell({ size: 17 })}
            {unread && (
              <span style={{ position: "absolute", top: 6, right: 7, width: 8, height: 8, borderRadius: "50%", background: "var(--error)", border: "2px solid var(--surface)" }} />
            )}
          </button>

          <div style={{ width: 1, height: 24, background: "var(--border)" }} />

          <div style={{ position: "relative" }}>
            <button
              type="button"
              onClick={() => setProfileOpen((v) => !v)}
              style={{
                display: "flex",
                alignItems: "center",
                gap: 9,
                padding: "3px 6px 3px 3px",
                borderRadius: 9,
                border: "1px solid transparent",
                background: "none",
                cursor: "pointer",
                fontFamily: "inherit",
              }}
            >
              <div
                style={{
                  width: 30,
                  height: 30,
                  borderRadius: "50%",
                  background: "linear-gradient(135deg,#f0a366,#d4693d)",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  color: "#fff",
                  fontWeight: 600,
                  fontSize: 12,
                }}
              >
                {user.initials}
              </div>
              <div style={{ display: "flex", flexDirection: "column", lineHeight: 1.15, textAlign: "left" }}>
                <span style={{ fontSize: 12, fontWeight: 600 }}>{user.name}</span>
                <span style={{ fontSize: 10, color: "var(--text-3)" }}>{user.roleName}</span>
              </div>
              {Icons.chevronDown({ size: 14, style: { marginLeft: 2, color: "var(--text-3)" } })}
            </button>
            {profileOpen && (
              <>
                <div onClick={() => setProfileOpen(false)} style={{ position: "fixed", inset: 0, zIndex: 95 }} />
                <div
                  style={{
                    position: "absolute",
                    top: 46,
                    right: 0,
                    width: 250,
                    background: "var(--surface)",
                    border: "1px solid var(--border)",
                    borderRadius: 12,
                    boxShadow: "var(--sh-lg)",
                    zIndex: 96,
                    overflow: "hidden",
                  }}
                >
                  <div style={{ display: "flex", alignItems: "center", gap: 11, padding: "14px 15px", borderBottom: "1px solid var(--border)" }}>
                    <div
                      style={{
                        width: 38,
                        height: 38,
                        borderRadius: "50%",
                        background: "linear-gradient(135deg,#f0a366,#d4693d)",
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        color: "#fff",
                        fontWeight: 600,
                        fontSize: 14,
                      }}
                    >
                      {user.initials}
                    </div>
                    <div style={{ minWidth: 0 }}>
                      <div style={{ fontSize: 13, fontWeight: 600 }}>{user.name}</div>
                      <div style={{ fontSize: 11, color: "var(--text-3)", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{user.email}</div>
                    </div>
                  </div>
                  <div style={{ padding: 5 }}>
                    {[
                      { label: "Your profile", href: "/attendees", icon: Icons.user({ size: 16 }) },
                      { label: "Account settings", href: "/settings", icon: Icons.settings({ size: 16 }) },
                      { label: "Workspace & billing", href: "/settings?tab=billing", icon: Icons.payments({ size: 16 }) },
                      { label: "Notifications", href: "/settings?tab=notifications", icon: Icons.bell({ size: 16 }) },
                    ].map((m) => (
                      <Link
                        key={m.label}
                        href={m.href}
                        onClick={() => setProfileOpen(false)}
                        style={{
                          display: "flex",
                          alignItems: "center",
                          gap: 10,
                          width: "100%",
                          padding: "9px 10px",
                          borderRadius: 8,
                          color: "var(--text)",
                          fontSize: 12.5,
                          fontWeight: 500,
                        }}
                      >
                        <span style={{ width: 16, height: 16, color: "var(--text-3)", display: "inline-flex" }}>{m.icon}</span>
                        {m.label}
                      </Link>
                    ))}
                  </div>
                  <div style={{ padding: 5, borderTop: "1px solid var(--border)" }}>
                    <button
                      type="button"
                      onClick={async () => {
                        setProfileOpen(false);
                        showToast(`Signed out — see you soon, ${user.name.split(" ")[0]}`);
                        await signOut({ callbackUrl: "/login" });
                      }}
                      style={{
                        display: "flex",
                        alignItems: "center",
                        gap: 10,
                        width: "100%",
                        padding: "9px 10px",
                        borderRadius: 8,
                        border: "none",
                        background: "none",
                        color: "var(--error)",
                        fontSize: 12.5,
                        fontWeight: 600,
                        fontFamily: "inherit",
                        cursor: "pointer",
                        textAlign: "left",
                      }}
                    >
                      {Icons.logout({ size: 16 })}
                      Sign out
                    </button>
                  </div>
                </div>
              </>
            )}
          </div>
        </header>

        <main style={{ flex: 1, overflowY: "auto", position: "relative" }}>{children}</main>
      </div>

      {cmdOpen && (
        <div onClick={() => setCmdOpen(false)} style={{ position: "fixed", inset: 0, background: "rgba(15,19,25,.4)", backdropFilter: "blur(3px)", zIndex: 140, display: "flex", justifyContent: "center", paddingTop: 120 }}>
          <div onClick={(e) => e.stopPropagation()} className="card" style={{ width: 560, maxWidth: "92%", borderRadius: 14, boxShadow: "var(--sh-lg)", overflow: "hidden" }}>
            <div style={{ display: "flex", alignItems: "center", gap: 10, padding: "12px 14px", borderBottom: "1px solid var(--border)" }}>
              {Icons.search({ size: 16, style: { color: "var(--text-3)" } })}
              <input
                autoFocus
                value={cmdQ}
                onChange={(e) => setCmdQ(e.target.value)}
                placeholder="Search events, contacts, pages…"
                style={{ flex: 1, border: "none", outline: "none", background: "none", fontFamily: "inherit", fontSize: 14 }}
              />
              <span className="mono" style={{ fontSize: 10, color: "var(--text-3)" }}>ESC</span>
            </div>
            <div style={{ padding: 8, maxHeight: 360, overflowY: "auto" }}>
              <div style={{ fontSize: 10, fontWeight: 700, letterSpacing: ".06em", textTransform: "uppercase", color: "var(--text-3)", padding: "6px 8px" }}>Go to</div>
              {cmdItems.map((i) => (
                <button
                  key={i.href}
                  type="button"
                  onClick={() => {
                    setCmdOpen(false);
                    router.push(i.href);
                  }}
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: 10,
                    width: "100%",
                    padding: "9px 10px",
                    border: "none",
                    background: "none",
                    borderRadius: 8,
                    cursor: "pointer",
                    fontFamily: "inherit",
                    textAlign: "left",
                  }}
                >
                  <span style={{ width: 28, height: 28, borderRadius: 8, background: "var(--primary-soft)", color: "var(--primary)", display: "flex", alignItems: "center", justifyContent: "center" }}>
                    {Icons.search({ size: 14 })}
                  </span>
                  <span style={{ flex: 1 }}>
                    <div style={{ fontSize: 13, fontWeight: 600 }}>{i.title}</div>
                    <div style={{ fontSize: 11, color: "var(--text-3)" }}>{i.sub}</div>
                  </span>
                  <span style={{ fontSize: 10, color: "var(--text-3)" }}>{i.type}</span>
                </button>
              ))}
              {cmdItems.length === 0 && <div style={{ padding: 24, textAlign: "center", color: "var(--text-3)", fontSize: 12.5 }}>No matching pages</div>}
            </div>
          </div>
        </div>
      )}

      {notifOpen && (
        <>
          <div onClick={() => setNotifOpen(false)} style={{ position: "fixed", inset: 0, zIndex: 90 }} />
          <div
            className="card"
            style={{
              position: "fixed",
              top: 62,
              right: 84,
              width: 360,
              zIndex: 91,
              boxShadow: "var(--sh-lg)",
              overflow: "hidden",
            }}
          >
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "12px 14px", borderBottom: "1px solid var(--border)" }}>
              <div style={{ fontWeight: 700, fontSize: 13 }}>Notifications</div>
              <button
                type="button"
                onClick={() => {
                  setLocalRead(true);
                  fetch("/api/notifications/read", { method: "POST" });
                }}
                style={{ border: "none", background: "none", color: "var(--primary)", fontWeight: 600, fontSize: 12, cursor: "pointer", fontFamily: "inherit" }}
              >
                Mark all read
              </button>
            </div>
            <div style={{ maxHeight: 380, overflowY: "auto" }}>
              {notifications.length === 0 && <div style={{ padding: 28, textAlign: "center", color: "var(--text-3)" }}>You&apos;re all caught up.</div>}
              {notifications.map((n) => {
                const t = notifTone(n.kind);
                const unreadRow = !n.read && !localRead;
                return (
                  <Link
                    key={n.id}
                    href={n.href || "/"}
                    onClick={() => setNotifOpen(false)}
                    style={{
                      display: "flex",
                      gap: 10,
                      padding: "12px 14px",
                      borderBottom: "1px solid var(--border)",
                      background: unreadRow ? "var(--primary-soft)" : "transparent",
                    }}
                  >
                    <span style={{ width: 28, height: 28, borderRadius: 8, background: t.bg, color: t.fg, display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
                      {Icons.bell({ size: 14 })}
                    </span>
                    <div style={{ minWidth: 0 }}>
                      <div style={{ fontSize: 12.5, fontWeight: 600 }}>
                        {n.title} <span style={{ fontWeight: 500, color: "var(--text-2)" }}>{n.text}</span>
                      </div>
                      <div style={{ fontSize: 11, color: "var(--text-3)", marginTop: 2 }}>{new Date(n.createdAt).toLocaleString()}</div>
                    </div>
                  </Link>
                );
              })}
            </div>
          </div>
        </>
      )}

      {toast && (
        <div
          style={{
            position: "fixed",
            bottom: 24,
            right: 24,
            zIndex: 200,
            background: "var(--nav-bg)",
            color: "#fff",
            padding: "12px 16px",
            borderRadius: 10,
            boxShadow: "var(--sh-lg)",
            fontSize: 13,
            fontWeight: 600,
          }}
        >
          {toast}
        </div>
      )}
    </div>
  );
}
