"use client";

import { useEffect, useState } from "react";
import { useAdminLocale } from "./admin-locale";

const THEME_KEY = "nds_admin_theme";
const COLLAPSE_KEY = "nds_admin_collapsed";
const EVENT = "nds-admin-prefs";
const TIP_SELECTOR = ".admin-sidebar .nav-item, .admin-sidebar .sidebar-search, .admin-sidebar .admin-profile, .admin-sidebar .sidebar-handle";

function stored(key: string): string | null {
  try { return localStorage.getItem(key); } catch { return null; }
}

function store(key: string, value: string) {
  try { localStorage.setItem(key, value); } catch {}
}

function setFlag(attr: string, on: boolean, value: string) {
  const root = document.documentElement;
  if (on) root.setAttribute(attr, value);
  else root.removeAttribute(attr);
}

function setTheme(dark: boolean) {
  setFlag("data-admin-theme", dark, "dark");
  store(THEME_KEY, dark ? "dark" : "light");
  window.dispatchEvent(new Event(EVENT));
}

function setCollapsed(on: boolean) {
  setFlag("data-admin-collapsed", on, "1");
  store(COLLAPSE_KEY, on ? "1" : "0");
  window.dispatchEvent(new Event(EVENT));
}

function useFlag(attr: string, expected: string) {
  const [on, setOn] = useState(false);
  useEffect(() => {
    const sync = () => setOn(document.documentElement.getAttribute(attr) === expected);
    sync();
    window.addEventListener(EVENT, sync);
    return () => window.removeEventListener(EVENT, sync);
  }, [attr, expected]);
  return on;
}

export function AdminThemeToggle() {
  const locale = useAdminLocale();
  const dark = useFlag("data-admin-theme", "dark");
  const label = dark
    ? (locale === "ar" ? "الوضع النهاري" : "Light mode")
    : (locale === "ar" ? "الوضع الليلي" : "Dark mode");

  return (
    <button type="button" className="icon-button theme-toggle" onClick={() => setTheme(!dark)} aria-label={label} title={label} aria-pressed={dark}>
      <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        {dark
          ? <><circle cx="12" cy="12" r="4" /><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" /></>
          : <path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5z" />}
      </svg>
    </button>
  );
}

export function AdminCollapseToggle() {
  const locale = useAdminLocale();
  const collapsed = useFlag("data-admin-collapsed", "1");
  const label = collapsed
    ? (locale === "ar" ? "توسيع القائمة" : "Expand sidebar")
    : (locale === "ar" ? "طي القائمة" : "Collapse sidebar");

  return (
    <button type="button" className="sidebar-handle" onClick={() => setCollapsed(!collapsed)} aria-label={label} aria-expanded={!collapsed}>
      <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 6l-6 6 6 6" /></svg>
    </button>
  );
}

function labelOf(element: HTMLElement): string {
  if (element.classList.contains("sidebar-handle")) return element.getAttribute("aria-label") ?? "";
  if (element.classList.contains("sidebar-search")) return element.querySelector("input")?.getAttribute("placeholder") ?? "";
  if (element.classList.contains("admin-profile")) return element.querySelector("strong")?.textContent?.trim() ?? "";
  return element.querySelector<HTMLElement>(":scope > span:last-child")?.textContent?.trim() ?? "";
}

/** Global behaviour: stored preferences, collapsed-sidebar tooltips, Ctrl/Cmd+B. */
export default function AdminChrome() {
  useEffect(() => {
    const root = document.documentElement;
    setFlag("data-admin-theme", stored(THEME_KEY) === "dark", "dark");
    setFlag("data-admin-collapsed", stored(COLLAPSE_KEY) === "1", "1");
    root.classList.add("nds-admin");
    window.dispatchEvent(new Event(EVENT));

    const tip = document.createElement("div");
    tip.className = "admin-tip";
    tip.setAttribute("role", "tooltip");
    document.body.appendChild(tip);

    let current: HTMLElement | null = null;
    const isCollapsed = () => root.getAttribute("data-admin-collapsed") === "1" && window.innerWidth > 900;

    const hide = () => {
      current = null;
      tip.classList.remove("is-on");
    };

    const show = (element: HTMLElement) => {
      const isHandle = element.classList.contains("sidebar-handle");
      if (!isHandle && !isCollapsed()) { hide(); return; }
      const text = labelOf(element);
      if (!text) { hide(); return; }
      current = element;
      tip.textContent = text;
      const rtl = element.closest(".admin-shell")?.getAttribute("dir") === "rtl";
      const box = element.getBoundingClientRect();
      tip.classList.toggle("is-rtl", rtl);
      tip.classList.toggle("is-ltr", !rtl);
      tip.style.top = `${box.top + box.height / 2}px`;
      if (rtl) {
        tip.style.left = "auto";
        tip.style.right = `${root.clientWidth - box.left + 12}px`;
      } else {
        tip.style.right = "auto";
        tip.style.left = `${box.right + 12}px`;
      }
      tip.classList.add("is-on");
    };

    const over = (event: PointerEvent) => {
      const element = event.target instanceof Element ? event.target.closest<HTMLElement>(TIP_SELECTOR) : null;
      if (element === current) return;
      if (element) show(element); else hide();
    };

    const focusIn = (event: FocusEvent) => {
      const target = event.target;
      if (!(target instanceof HTMLElement) || !target.matches(":focus-visible")) return;
      const element = target.closest<HTMLElement>(TIP_SELECTOR);
      if (element) show(element);
    };

    const click = (event: MouseEvent) => {
      const target = event.target instanceof Element ? event.target : null;
      if (!target) return;
      hide();
      if (isCollapsed() && target.closest(".admin-sidebar .sidebar-search")) {
        setCollapsed(false);
        window.setTimeout(() => document.querySelector<HTMLInputElement>(".admin-sidebar .sidebar-search input")?.focus(), 260);
      }
    };

    const key = (event: KeyboardEvent) => {
      if (!(event.ctrlKey || event.metaKey) || event.altKey || event.shiftKey || event.key.toLowerCase() !== "b") return;
      const target = event.target as HTMLElement | null;
      if (target && (target.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(target.tagName))) return;
      event.preventDefault();
      setCollapsed(root.getAttribute("data-admin-collapsed") !== "1");
    };

    document.addEventListener("pointerover", over);
    document.addEventListener("focusin", focusIn);
    document.addEventListener("focusout", hide);
    document.addEventListener("click", click);
    document.addEventListener("keydown", key);
    window.addEventListener("scroll", hide, true);

    return () => {
      document.removeEventListener("pointerover", over);
      document.removeEventListener("focusin", focusIn);
      document.removeEventListener("focusout", hide);
      document.removeEventListener("click", click);
      document.removeEventListener("keydown", key);
      window.removeEventListener("scroll", hide, true);
      tip.remove();
      root.classList.remove("nds-admin");
      root.removeAttribute("data-admin-theme");
      root.removeAttribute("data-admin-collapsed");
    };
  }, []);

  return null;
}
