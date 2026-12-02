import type { LucideIcon } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";

import { cn } from "@/lib/utils";

type KpiTone = "blue" | "wine" | "red" | "green";

interface KpiCardProps {
  label: string;
  value: ReactNode;
  hint?: ReactNode;
  icon: LucideIcon;
  tone: KpiTone;
  href?: string;
  className?: string;
}

const TONE_CLASSES: Record<KpiTone, string> = {
  blue: "bg-brand-blue/10 text-brand-blue",
  wine: "bg-brand-wine/10 text-brand-wine",
  red: "bg-brand-red/10 text-brand-red",
  green: "bg-success/10 text-success",
};

export function KpiCard({ label, value, hint, icon: Icon, tone, href, className }: KpiCardProps) {
  const content = (
    <>
      <div className="flex items-start justify-between gap-3">
        <p className="text-sm font-medium text-muted-foreground">{label}</p>
        <span className={cn("flex size-9 items-center justify-center rounded-xl", TONE_CLASSES[tone])}>
          <Icon className="size-4.5" />
        </span>
      </div>
      <p className="mt-2 text-2xl font-bold tracking-tight tabular-nums">{value}</p>
      {hint && <div className="mt-1 text-xs text-muted-foreground">{hint}</div>}
    </>
  );

  const classes = cn(
    "rounded-2xl border bg-card p-4 shadow-xs transition-colors",
    href && "hover:border-primary/40 hover:bg-accent/40",
    className,
  );

  return href ? (
    <Link href={href} className={classes}>
      {content}
    </Link>
  ) : (
    <div className={classes}>{content}</div>
  );
}
