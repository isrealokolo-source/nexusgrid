"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from "react";
import { AlertCircle, CheckCircle2, Info, X } from "lucide-react";

export type ToastVariant = "success" | "error" | "info";

export interface ToastItem {
  id: string;
  title: string;
  description?: string;
  variant: ToastVariant;
}

interface ToastContextValue {
  toast: (options: Omit<ToastItem, "id">) => void;
  success: (title: string, description?: string) => void;
  error: (title: string, description?: string) => void;
  info: (title: string, description?: string) => void;
}

const ToastContext = createContext<ToastContextValue | null>(null);

export function useToast(): ToastContextValue {
  const ctx = useContext(ToastContext);
  if (!ctx) {
    throw new Error("useToast must be used within a ToastProvider");
  }
  return ctx;
}

const AUTO_DISMISS_MS = 5500;

interface ToastCardProps {
  item: ToastItem;
  onDismiss: (id: string, wasKeyboardFocused: boolean) => void;
  registerRef: (id: string, el: HTMLDivElement | null) => void;
}

function ToastCard({ item, onDismiss, registerRef }: ToastCardProps) {
  const elRef = useRef<HTMLDivElement | null>(null);
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    const node = elRef.current as (HTMLDivElement & { showPopover?: () => void; hidePopover?: () => void }) | null;
    if (!node) return;
    registerRef(item.id, node);

    try {
      if (typeof node.showPopover === "function") {
        node.showPopover();
      }
    } catch {
      // Fallback if already open or polyfill still initializing
    }

    return () => {
      registerRef(item.id, null);
    };
  }, [item.id, registerRef]);

  useEffect(() => {
    if (paused) return;
    const timer = window.setTimeout(() => {
      const node = elRef.current;
      if (node && node.matches(":focus-within")) {
        setPaused(true);
        return;
      }
      onDismiss(item.id, false);
    }, AUTO_DISMISS_MS);
    return () => window.clearTimeout(timer);
  }, [item.id, onDismiss, paused]);

  const Icon =
    item.variant === "success"
      ? CheckCircle2
      : item.variant === "error"
      ? AlertCircle
      : Info;

  const iconColor =
    item.variant === "success"
      ? "text-emerald-400"
      : item.variant === "error"
      ? "text-rose-400"
      : "text-zinc-300";

  const borderAccent =
    item.variant === "success"
      ? "border-emerald-500/30"
      : item.variant === "error"
      ? "border-rose-500/40"
      : "border-zinc-800";

  const popoverAttrs = { popover: "manual" } as Record<string, string>;

  return (
    <div
      ref={elRef}
      id={`toast-${item.id}`}
      {...popoverAttrs}
      className="ng-toast pointer-events-auto w-full max-w-sm"
      onFocus={() => setPaused(true)}
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget as Node | null)) {
          setPaused(false);
        }
      }}
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => {
        if (!elRef.current?.matches(":focus-within")) {
          setPaused(false);
        }
      }}
    >
      <div
        className={`flex items-start gap-3 rounded-lg border ${borderAccent} bg-zinc-900 p-3.5 text-zinc-50 shadow-lg`}
      >
        <Icon className={`mt-0.5 h-4 w-4 shrink-0 ${iconColor}`} aria-hidden="true" />
        <div className="min-w-0 flex-1 text-sm">
          <p className="font-medium leading-snug text-zinc-50">{item.title}</p>
          {item.description ? (
            <p className="mt-1 text-xs leading-relaxed text-zinc-400">{item.description}</p>
          ) : null}
        </div>
        <button
          type="button"
          {...({
            popovertarget: `toast-${item.id}`,
            popovertargetaction: "hide",
          } as Record<string, string>)}
          onClick={(e) => {
            const wasFocused = document.activeElement === e.currentTarget;
            onDismiss(item.id, wasFocused);
          }}
          aria-label={`Dismiss notification: ${item.title}`}
          className="rounded p-1 text-zinc-400 transition-colors hover:bg-zinc-800 hover:text-zinc-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-500"
        >
          <X className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const [liveMessage, setLiveMessage] = useState<string>("");
  const queuedRef = useRef<ToastItem[]>([]);
  const cardRefs = useRef<Map<string, HTMLDivElement>>(new Map());
  const priorFocusRef = useRef<HTMLElement | null>(null);
  const regionRef = useRef<HTMLDivElement | null>(null);

  // Conditionally load @oddbird/popover-polyfill only when native support is missing
  useEffect(() => {
    if (typeof window !== "undefined" && typeof HTMLElement !== "undefined") {
      if (!Object.hasOwn(HTMLElement.prototype, "popover")) {
        void import("@oddbird/popover-polyfill");
      }
    }
  }, []);

  const announce = useCallback((item: ToastItem) => {
    const text = item.description ? `${item.title}. ${item.description}` : item.title;
    const region = regionRef.current as (HTMLDivElement & {
      ariaNotify?: (msg: string) => void;
    }) | null;

    if (region && typeof region.ariaNotify === "function") {
      region.ariaNotify(text);
    } else {
      setLiveMessage("");
      window.setTimeout(() => {
        setLiveMessage(text);
      }, 30);
    }
  }, []);

  const flushQueueIfNoModal = useCallback(() => {
    if (typeof document === "undefined") return;
    if (document.querySelector("dialog:modal")) return;
    if (queuedRef.current.length === 0) return;

    const pending = [...queuedRef.current];
    queuedRef.current = [];
    setToasts((prev) => [...prev, ...pending].slice(-5));
    const latest = pending[pending.length - 1];
    if (latest) {
      announce(latest);
    }
  }, [announce]);

  useEffect(() => {
    const handleClose = () => {
      window.setTimeout(flushQueueIfNoModal, 20);
    };
    document.addEventListener("close", handleClose, true);
    return () => document.removeEventListener("close", handleClose, true);
  }, [flushQueueIfNoModal]);

  const registerRef = useCallback((id: string, el: HTMLDivElement | null) => {
    if (el) {
      cardRefs.current.set(id, el);
    } else {
      cardRefs.current.delete(id);
    }
  }, []);

  const dismiss = useCallback((id: string, wasKeyboardFocused: boolean) => {
    setToasts((prev) => {
      const idx = prev.findIndex((t) => t.id === id);
      const next = prev.filter((t) => t.id !== id);

      if (wasKeyboardFocused) {
        window.requestAnimationFrame(() => {
          const fallbackToast = next[idx] || next[idx - 1];
          if (fallbackToast) {
            const nextEl = cardRefs.current.get(fallbackToast.id);
            const btn = nextEl?.querySelector("button");
            btn?.focus();
          } else if (priorFocusRef.current && document.contains(priorFocusRef.current)) {
            priorFocusRef.current.focus();
          }
        });
      }

      return next;
    });
  }, []);

  const toast = useCallback(
    (options: Omit<ToastItem, "id">) => {
      if (typeof document !== "undefined" && document.activeElement instanceof HTMLElement) {
        priorFocusRef.current = document.activeElement;
      }
      const item: ToastItem = {
        ...options,
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
      };

      // Suppress surfacing background toast while a modal dialog is open; queue until modal closes
      if (typeof document !== "undefined" && document.querySelector("dialog:modal")) {
        queuedRef.current.push(item);
        return;
      }

      setToasts((prev) => [...prev.slice(-4), item]);
      announce(item);
    },
    [announce]
  );

  const success = useCallback(
    (title: string, description?: string) => toast({ title, description, variant: "success" }),
    [toast]
  );

  const error = useCallback(
    (title: string, description?: string) => toast({ title, description, variant: "error" }),
    [toast]
  );

  const info = useCallback(
    (title: string, description?: string) => toast({ title, description, variant: "info" }),
    [toast]
  );

  return (
    <ToastContext.Provider value={{ toast, success, error, info }}>
      {children}

      {/* Fallback screen-reader live region when ariaNotify() is unavailable */}
      <div className="visually-hidden">
        {liveMessage ? <p>Screen reader notifications</p> : null}
        <div aria-live="polite" aria-atomic="true">
          {liveMessage}
        </div>
      </div>

      {/* Consistent accessible region for stacked persistent toasts */}
      <div
        ref={regionRef}
        role="region"
        aria-label="Notifications"
        className="pointer-events-none fixed bottom-4 right-4 z-50 flex w-[calc(100vw-2rem)] max-w-sm flex-col gap-2.5"
      >
        {toasts.map((item) => (
          <ToastCard
            key={item.id}
            item={item}
            onDismiss={dismiss}
            registerRef={registerRef}
          />
        ))}
      </div>
    </ToastContext.Provider>
  );
}
