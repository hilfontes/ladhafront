"use client";

import { MoonIcon, SunIcon } from "lucide-react";
import { useTheme } from "next-themes";
import { useSyncExternalStore } from "react";

import { cn } from "@/lib/utils";

const subscribe = () => () => {};

/** Interruptor claro/escuro (pílula com sol/lua, como no layout de referência). */
export function ThemeToggle() {
  const { resolvedTheme, setTheme } = useTheme();
  // O tema só é conhecido no cliente; até lá mostramos o estado "claro".
  const isClient = useSyncExternalStore(subscribe, () => true, () => false);
  const isDark = isClient && resolvedTheme === "dark";

  return (
    <button
      type="button"
      role="switch"
      aria-checked={isDark}
      aria-label="Tema escuro"
      onClick={() => setTheme(isDark ? "light" : "dark")}
      className="relative flex h-8 w-14 shrink-0 items-center rounded-full border bg-muted p-0.5 transition-colors focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none"
    >
      <span
        className={cn(
          "flex size-6 items-center justify-center rounded-full bg-card shadow-sm transition-transform",
          isDark && "translate-x-6",
        )}
      >
        {isDark ? <MoonIcon className="size-3.5" /> : <SunIcon className="size-3.5" />}
      </span>
    </button>
  );
}
