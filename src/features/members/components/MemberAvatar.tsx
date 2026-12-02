import Image from "next/image";

import { ROUTES } from "@/constants/routes";
import { initials } from "@/lib/format";
import { cn } from "@/lib/utils";

interface MemberAvatarProps {
  memberId: string;
  name: string;
  hasPhoto: boolean;
  size?: number;
  className?: string;
}

/**
 * Fotografia do associado (servida pela API através de um route handler) ou
 * as iniciais. Sem optimização de imagem: fotografias são dados pessoais e não
 * devem ficar na cache partilhada do optimizador.
 */
export function MemberAvatar({ memberId, name, hasPhoto, size = 40, className }: MemberAvatarProps) {
  const style = { width: size, height: size };
  if (hasPhoto) {
    return (
      <Image
        src={ROUTES.members.photo(memberId)}
        alt={`Fotografia de ${name}`}
        width={size}
        height={size}
        unoptimized
        className={cn("shrink-0 rounded-full object-cover ring-1 ring-border", className)}
        style={style}
      />
    );
  }
  return (
    <span
      aria-hidden
      className={cn(
        "flex shrink-0 items-center justify-center rounded-full bg-primary/10 font-bold text-primary",
        className,
      )}
      style={{ ...style, fontSize: Math.max(11, size * 0.32) }}
    >
      {initials(name)}
    </span>
  );
}
