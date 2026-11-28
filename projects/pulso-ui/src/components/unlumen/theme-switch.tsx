// Unlumen UI (leovvx/unlumen-ui-docs@a1f0c10) · MIT · ver LICENSE.md
"use client";

import { useState, type MouseEvent } from "react";
import { motion, AnimatePresence } from "motion/react";
import { cn } from "@/lib/utils";
import { currentTheme, toggleTheme, type Theme } from "@/app/theme";

function SunIcon({ size = 16 }: { size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <circle cx="12" cy="12" r="4" />
      <line x1="12" y1="2" x2="12" y2="6" />
      <line x1="12" y1="18" x2="12" y2="22" />
      <line x1="4.93" y1="4.93" x2="7.76" y2="7.76" />
      <line x1="16.24" y1="16.24" x2="19.07" y2="19.07" />
      <line x1="2" y1="12" x2="6" y2="12" />
      <line x1="18" y1="12" x2="22" y2="12" />
      <line x1="4.93" y1="19.07" x2="7.76" y2="16.24" />
      <line x1="16.24" y1="7.76" x2="19.07" y2="4.93" />
    </svg>
  );
}

function MoonIcon({ size = 16 }: { size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z" />
    </svg>
  );
}

type ViewTransitionDocument = Document & {
  startViewTransition?: (callback: () => void) => { ready: Promise<void> };
};

// no-op fallback for browsers that don't support startViewTransition
function applyWithTransition(origin: { x: number; y: number }, apply: () => void) {
  const doc = document as ViewTransitionDocument;
  if (!doc.startViewTransition || window.innerWidth > 1800) {
    apply();
    return;
  }
  const { x, y } = origin;
  const endRadius = Math.hypot(
    Math.max(x, window.innerWidth - x),
    Math.max(y, window.innerHeight - y),
  );
  document.documentElement.style.setProperty("--vt-x", `${x}px`);
  document.documentElement.style.setProperty("--vt-y", `${y}px`);
  document.documentElement.style.setProperty("--vt-r", `${endRadius}px`);
  doc.startViewTransition(apply).ready.catch(() => {});
}

/** Tema de la app (@/app/theme): fuente de verdad en <html data-theme> y localStorage. */
function useAppTheme(): [Theme, (origin: { x: number; y: number }) => void] {
  const [theme, setTheme] = useState<Theme>(() => currentTheme());
  const toggle = (origin: { x: number; y: number }) => {
    applyWithTransition(origin, () => setTheme(toggleTheme()));
  };
  return [theme, toggle];
}

interface ThemeSwitchProps {
  /** @default "theme-toggle" */
  id?: string;
  /** @default 16 */
  iconSize?: number;
  className?: string;
}

function ThemeSwitch({ id = "theme-toggle", iconSize = 16, className }: ThemeSwitchProps) {
  const [theme, toggle] = useAppTheme();
  const isDark = theme === "dark";

  const onClick = (e: MouseEvent<HTMLButtonElement>) => {
    toggle({ x: e.clientX, y: e.clientY });
  };

  return (
    <motion.button
      id={id}
      type="button"
      onClick={onClick}
      className={cn(
        "relative flex items-center justify-center size-9 rounded-full",
        "bg-surface-2 border border-hairline-strong cursor-pointer text-ink-2 hover:text-ink",
        "outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-surface-1",
        className,
      )}
      whileHover={{ scale: 1.08 }}
      whileTap={{ scale: 0.88 }}
      transition={{ type: "spring", duration: 0.2, bounce: 0 }}
      aria-label={isDark ? "Activar modo claro" : "Activar modo oscuro"}
    >
      <AnimatePresence mode="wait" initial={false}>
        {isDark ? (
          <motion.span
            key="moon"
            initial={{ rotate: -45, scale: 0.5, opacity: 0 }}
            animate={{ rotate: 0, scale: 1, opacity: 1 }}
            exit={{ rotate: 45, scale: 0.5, opacity: 0 }}
            transition={{ type: "spring", duration: 0.28, bounce: 0.3 }}
            className="flex items-center justify-center"
          >
            <MoonIcon size={iconSize} />
          </motion.span>
        ) : (
          <motion.span
            key="sun"
            initial={{ rotate: 45, scale: 0.5, opacity: 0 }}
            animate={{ rotate: 0, scale: 1, opacity: 1 }}
            exit={{ rotate: -45, scale: 0.5, opacity: 0 }}
            transition={{ type: "spring", duration: 0.28, bounce: 0.3 }}
            className="flex items-center justify-center"
          >
            <SunIcon size={iconSize} />
          </motion.span>
        )}
      </AnimatePresence>
    </motion.button>
  );
}

export { ThemeSwitch, type ThemeSwitchProps };
