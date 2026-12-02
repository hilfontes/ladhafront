import { DropletIcon } from "lucide-react";
import Image from "next/image";

import { cn } from "@/lib/utils";
import { ACTIVITY_CATEGORY_LABEL } from "../constants";
import type { Activity } from "../schemas/activity.schema";

interface ActivityVisualProps {
  activity: Pick<Activity, "title" | "posterUrl" | "category">;
  priority?: boolean;
  className?: string;
}

/** Gradientes com as cores do cartaz LADHA, por categoria. */
const CATEGORY_GRADIENT: Record<Activity["category"], string> = {
  FUNDRAISING: "from-[#63123b] via-[#8e1f54] to-[#b41527]",
  TRAINING: "from-[#063f73] via-[#0965b2] to-[#3b8ad6]",
  SOCIAL: "from-[#8e1f54] via-[#b8457a] to-[#0965b2]",
  AWARENESS: "from-[#7a0d1c] via-[#b41527] to-[#e90622]",
  SPORTS: "from-[#0965b2] via-[#5a3fa3] to-[#8e1f54]",
  OTHER: "from-[#14213d] via-[#0965b2] to-[#8e1f54]",
};

/**
 * Cartaz da actividade. Os cartazes são verticais: mostramos o cartaz inteiro
 * (object-contain) sobre uma versão desfocada que preenche o espaço.
 * Sem cartaz, mostramos uma composição com as cores da marca.
 */
export function ActivityVisual({ activity, priority = false, className }: ActivityVisualProps) {
  if (activity.posterUrl) {
    return (
      <div className={cn("relative overflow-hidden bg-muted", className)}>
        <Image
          src={activity.posterUrl}
          alt=""
          aria-hidden
          fill
          sizes="(min-width: 768px) 40vw, 100vw"
          className="scale-110 object-cover opacity-60 blur-2xl"
        />
        <Image
          src={activity.posterUrl}
          alt={`Cartaz: ${activity.title}`}
          fill
          sizes="(min-width: 768px) 40vw, 100vw"
          preload={priority}
          className="object-contain p-3 drop-shadow-xl"
        />
      </div>
    );
  }

  return (
    <div
      className={cn(
        "relative flex flex-col justify-between overflow-hidden bg-linear-to-br p-6 text-white",
        CATEGORY_GRADIENT[activity.category],
        className,
      )}
    >
      {/* Gotas decorativas (motivo do cartaz oficial). */}
      <DropletIcon aria-hidden className="absolute -right-6 -bottom-8 size-48 fill-white/10 stroke-white/0" />
      <DropletIcon aria-hidden className="absolute top-6 right-16 size-10 fill-white/15 stroke-white/0" />
      <span className="relative w-fit rounded-full bg-white/15 px-3 py-1 text-xs font-semibold tracking-wide uppercase backdrop-blur">
        {ACTIVITY_CATEGORY_LABEL[activity.category]}
      </span>
      <p className="relative max-w-[16ch] text-2xl leading-tight font-extrabold text-balance drop-shadow-sm">
        {activity.title}
      </p>
    </div>
  );
}
