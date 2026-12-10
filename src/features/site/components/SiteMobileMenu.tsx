"use client";

import { MenuIcon, XIcon } from "lucide-react";
import { useEffect, useState } from "react";

import { cn } from "@/lib/utils";

/** Menu do site em ecrãs pequenos (abre por baixo da barra do topo). */
export function SiteMobileMenu({ items }: { items: Array<{ href: string; label: string }> }) {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  if (items.length === 0) return null;
  return (
    <div className="lg:hidden">
      <button
        type="button"
        aria-expanded={open}
        aria-controls="site-mobile-menu"
        aria-label={open ? "Fechar o menu" : "Abrir o menu"}
        onClick={() => setOpen((v) => !v)}
        className="flex size-10 items-center justify-center rounded-full text-foreground transition-colors hover:bg-foreground/5 focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none"
      >
        {open ? <XIcon className="size-5" /> : <MenuIcon className="size-5" />}
      </button>
      <nav
        id="site-mobile-menu"
        aria-label="Secções"
        className={cn(
          "absolute inset-x-0 top-full mt-2 rounded-2xl border bg-background p-2 shadow-xl",
          open ? "block" : "hidden",
        )}
      >
        {items.map((item) => (
          <a
            key={item.href}
            href={item.href}
            onClick={() => setOpen(false)}
            className="block rounded-xl px-4 py-3 text-sm font-medium transition-colors hover:bg-muted"
          >
            {item.label}
          </a>
        ))}
      </nav>
    </div>
  );
}
