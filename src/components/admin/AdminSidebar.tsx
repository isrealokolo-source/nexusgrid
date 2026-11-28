"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  LayoutDashboard,
  LogOut,
  MapPin,
  Menu,
  Router,
  Users,
  X,
} from "lucide-react";
import type { AdminProfile } from "@/types/api";

export type AdminTab = "overview" | "subscribers" | "locations" | "routers";

interface AdminSidebarProps {
  admin: AdminProfile;
  activeTab: AdminTab;
  pendingInstallCount: number;
  onSelectTab: (tab: AdminTab) => void;
  onLogout: () => void;
}

const ROLE_STYLES: Record<AdminProfile["role"], string> = {
  super_admin: "border-emerald-500/30 bg-emerald-500/10 text-emerald-400",
  support: "border-amber-500/30 bg-amber-500/10 text-amber-400",
  field_tech: "border-zinc-700 bg-zinc-800 text-zinc-300",
};

function SidebarContent({
  admin,
  activeTab,
  pendingInstallCount,
  onSelectTab,
  onLogout,
  closeButton,
}: AdminSidebarProps & { closeButton?: React.ReactNode }) {
  const navItems: Array<{
    id: AdminTab;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
    badge?: number;
  }> = [
    { id: "overview", label: "Overview", icon: LayoutDashboard },
    {
      id: "subscribers",
      label: "Subscribers",
      icon: Users,
      badge: pendingInstallCount > 0 ? pendingInstallCount : undefined,
    },
    { id: "locations", label: "Locations", icon: MapPin },
    { id: "routers", label: "Routers", icon: Router },
  ];

  return (
    <div className="flex h-full flex-col justify-between">
      <div>
        <div className="flex h-16 items-center justify-between border-b border-zinc-800 px-5">
          <Link
            href="/"
            className="inline-flex items-center gap-2.5 rounded-md py-1 focus-visible:outline focus-visible:outline-2 focus-visible:outline-emerald-500"
          >
            <span className="h-2.5 w-2.5 rounded-full bg-emerald-500" aria-hidden="true" />
            <span className="text-sm font-semibold tracking-tight text-zinc-50">
              Nexusgrid <span className="font-mono text-zinc-400">NOC</span>
            </span>
          </Link>
          {closeButton}
        </div>

        <nav aria-label="NOC operations navigation" className="space-y-1 p-3">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                aria-current={active ? "page" : undefined}
                onClick={() => onSelectTab(item.id)}
                className={`flex w-full items-center justify-between rounded-lg px-3 py-2.5 text-sm font-medium transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-emerald-500 ${
                  active
                    ? "bg-zinc-800 text-zinc-50"
                    : "text-zinc-400 hover:bg-zinc-800/60 hover:text-zinc-200"
                }`}
              >
                <span className="flex items-center gap-3">
                  <Icon
                    className={`h-4 w-4 ${active ? "text-emerald-400" : "text-zinc-400"}`}
                    aria-hidden="true"
                  />
                  <span>{item.label}</span>
                </span>
                {item.badge !== undefined ? (
                  <span className="rounded-full border border-amber-500/30 bg-amber-500/10 px-2 py-0.5 font-mono text-[11px] font-medium text-amber-400">
                    {item.badge}
                  </span>
                ) : null}
              </button>
            );
          })}
        </nav>
      </div>

      {/* Sidebar Footer */}
      <div className="border-t border-zinc-800 p-4">
        <div className="mb-3 flex items-start justify-between gap-2">
          <div className="min-w-0">
            <p className="truncate text-sm font-medium text-zinc-100">{admin.full_name}</p>
            <p className="truncate text-xs text-zinc-400">{admin.email}</p>
          </div>
          <span
            className={`shrink-0 rounded border px-2 py-0.5 font-mono text-[11px] font-medium ${
              ROLE_STYLES[admin.role] ?? ROLE_STYLES.field_tech
            }`}
          >
            {admin.role}
          </span>
        </div>

        <button
          type="button"
          onClick={onLogout}
          className="inline-flex min-h-[38px] w-full items-center justify-center gap-2 rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-2 text-xs font-medium text-zinc-300 transition-colors hover:bg-zinc-800 hover:text-zinc-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-emerald-500"
        >
          <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Logout</span>
        </button>
      </div>
    </div>
  );
}

export function AdminSidebar(props: AdminSidebarProps) {
  const drawerRef = useRef<HTMLDialogElement | null>(null);
  const scrollerRef = useRef<HTMLDivElement | null>(null);
  const sheetRef = useRef<HTMLDivElement | null>(null);
  const [drawerExpanded, setDrawerExpanded] = useState(false);

  const openDrawer = useCallback(async () => {
    const drawer = drawerRef.current;
    const scroller = scrollerRef.current;
    if (!drawer || !scroller) return;

    if (!drawer.open) {
      drawer.showModal();
    }

    if (typeof CSS !== "undefined" && !CSS.supports("scroll-initial-target", "nearest")) {
      scroller.scrollTo({ left: scroller.offsetWidth, behavior: "instant" as ScrollBehavior });
      await new Promise<void>((resolve) =>
        window.requestAnimationFrame(() => window.requestAnimationFrame(() => resolve()))
      );
    }

    scroller.scrollTo({ left: 0, behavior: "auto" });
  }, []);

  const closeDrawer = useCallback(() => {
    const drawer = drawerRef.current;
    const scroller = scrollerRef.current;
    if (!drawer || !drawer.open || !scroller) return;
    scroller.scrollTo({ left: scroller.offsetWidth, behavior: "auto" });
  }, []);

  useEffect(() => {
    const drawer = drawerRef.current;
    const scroller = scrollerRef.current;
    const sheet = sheetRef.current;
    if (!drawer || !scroller || !sheet || typeof window === "undefined") return;

    const visibleThreshold = 1 / Math.max(window.innerWidth, 320);

    const observer = new IntersectionObserver(
      (entries) => {
        const entry = entries[entries.length - 1];
        if (!entry) return;
        if (entry.intersectionRatio < visibleThreshold && drawer.open) {
          drawer.close();
          setDrawerExpanded(false);
        } else if (entry.intersectionRatio >= 0.98 && drawer.open) {
          setDrawerExpanded(true);
        }
      },
      { root: drawer, threshold: [visibleThreshold, 0.98, 1] }
    );
    observer.observe(sheet);

    let cleanupScrollFallback: (() => void) | undefined;
    if (typeof CSS !== "undefined" && !CSS.supports("animation-timeline: scroll()")) {
      const onScroll = () => {
        const width = sheet.offsetWidth || 1;
        const ratio = Math.max(0, Math.min(1, 1 - scroller.scrollLeft / width));
        drawer.style.setProperty("--drawer-backdrop", String(ratio));
      };
      scroller.addEventListener("scroll", onScroll, { passive: true });
      cleanupScrollFallback = () => scroller.removeEventListener("scroll", onScroll);
    }

    const onCancel = (e: Event) => {
      if (e.cancelable) {
        e.preventDefault();
        closeDrawer();
      }
    };

    const onClose = () => {
      setDrawerExpanded(false);
    };

    drawer.addEventListener("cancel", onCancel);
    drawer.addEventListener("close", onClose);

    return () => {
      observer.disconnect();
      cleanupScrollFallback?.();
      drawer.removeEventListener("cancel", onCancel);
      drawer.removeEventListener("close", onClose);
    };
  }, [closeDrawer]);

  const handleMobileSelectTab = (tab: AdminTab) => {
    props.onSelectTab(tab);
    closeDrawer();
  };

  return (
    <>
      {/* Mobile Header Bar */}
      <header className="sticky top-0 z-30 flex h-14 items-center justify-between border-b border-zinc-800 bg-zinc-900 px-4 lg:hidden">
        <div className="flex items-center gap-3">
          <button
            type="button"
            id="noc-drawer-open"
            aria-label="Open navigation menu"
            aria-expanded={drawerExpanded}
            aria-controls="noc-mobile-drawer"
            onClick={() => void openDrawer()}
            className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-zinc-800 bg-zinc-950 text-zinc-200 hover:bg-zinc-800 focus-visible:outline focus-visible:outline-2 focus-visible:outline-emerald-500"
          >
            <Menu className="h-4 w-4" aria-hidden="true" />
          </button>
          <div className="flex items-center gap-2">
            <span className="h-2 w-2 rounded-full bg-emerald-500" aria-hidden="true" />
            <span className="text-sm font-semibold text-zinc-50">
              Nexusgrid <span className="font-mono text-zinc-400">NOC</span>
            </span>
          </div>
        </div>

        <span
          className={`rounded border px-2 py-0.5 font-mono text-[11px] font-medium ${
            ROLE_STYLES[props.admin.role] ?? ROLE_STYLES.field_tech
          }`}
        >
          {props.admin.role}
        </span>
      </header>

      {/* Mobile Scroll-Snap Top-Layer Drawer */}
      <dialog
        ref={drawerRef}
        id="noc-mobile-drawer"
        aria-label="NOC navigation drawer"
        onClick={(e) => {
          if (sheetRef.current && !sheetRef.current.contains(e.target as Node)) {
            closeDrawer();
          }
        }}
        className="Drawer lg:hidden"
      >
        <div ref={scrollerRef} className="Drawer-scroller">
          <div ref={sheetRef} className="Drawer-sheet">
            <SidebarContent
              {...props}
              onSelectTab={handleMobileSelectTab}
              closeButton={
                <button
                  type="button"
                  autoFocus
                  aria-label="Close navigation menu"
                  onClick={closeDrawer}
                  className="rounded-lg p-1.5 text-zinc-400 hover:bg-zinc-800 hover:text-zinc-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-emerald-500"
                >
                  <X className="h-4 w-4" aria-hidden="true" />
                </button>
              }
            />
          </div>
        </div>
      </dialog>

      {/* Desktop Persistent Sidebar */}
      <aside className="hidden lg:fixed lg:inset-y-0 lg:left-0 lg:z-20 lg:flex lg:w-64 lg:flex-col lg:border-r lg:border-zinc-800 lg:bg-zinc-900">
        <SidebarContent {...props} />
      </aside>
    </>
  );
}
