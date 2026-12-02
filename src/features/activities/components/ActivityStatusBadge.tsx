import { cn } from "@/lib/utils";
import { ACTIVITY_STATUS_LABEL } from "../constants";
import type { Activity } from "../schemas/activity.schema";

interface ActivityStatusBadgeProps {
  activity: Pick<Activity, "status" | "soldOut">;
  className?: string;
}

export function ActivityStatusBadge({ activity, className }: ActivityStatusBadgeProps) {
  const isSoldOut = activity.soldOut && activity.status !== "COMPLETED" && activity.status !== "CANCELLED";
  const label = isSoldOut ? "Esgotado" : ACTIVITY_STATUS_LABEL[activity.status];

  const tone = isSoldOut
    ? "bg-brand-red/10 text-brand-red ring-brand-red/20"
    : {
        PUBLISHED: "bg-success/10 text-success ring-success/20",
        SALES_CLOSED: "bg-warning/10 text-warning ring-warning/25",
        COMPLETED: "bg-muted text-muted-foreground ring-border",
        CANCELLED: "bg-brand-red/10 text-brand-red ring-brand-red/20",
        DRAFT: "bg-muted text-muted-foreground ring-border",
      }[activity.status];

  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-semibold ring-1 ring-inset",
        tone,
        className,
      )}
    >
      <span aria-hidden className="size-1.5 rounded-full bg-current" />
      {label}
    </span>
  );
}
