import Image from "next/image";
import Link from "next/link";

import { ROUTES } from "@/constants/routes";
import { cn } from "@/lib/utils";

interface BrandLogoProps {
  /** Destino do clique (por omissão, o dashboard). */
  href?: string;
  className?: string;
}

/**
 * Logótipo da LADHA (recortado do cartaz oficial). Fica sobre uma "pastilha"
 * clara para manter o contraste também no tema escuro.
 */
export function BrandLogo({ href = ROUTES.dashboard, className }: BrandLogoProps) {
  return (
    <Link
      href={href}
      aria-label="LADHA — Liga dos Amigos de Doentes Hematológicos de Angola"
      className={cn(
        "flex shrink-0 items-center rounded-xl px-1.5 py-1 dark:bg-white/95",
        className,
      )}
    >
      <Image
        src="/brand/ladha-logo-transparent.png"
        alt="LADHA — Liga dos Amigos de Doentes Hematológicos de Angola"
        width={200}
        height={62}
        preload
        className="h-10 w-auto"
      />
    </Link>
  );
}
