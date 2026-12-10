"use client";

import { ChevronDownIcon, LogOutIcon, ShieldCheckIcon } from "lucide-react";
import { useRouter } from "next/navigation";

import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { initials } from "@/lib/format";

interface UserMenuProps {
  name: string;
  roleLabel: string;
}

export function UserMenu({ name, roleLabel }: UserMenuProps) {
  const router = useRouter();
  return (
    <DropdownMenu>
      <DropdownMenuTrigger className="flex items-center gap-2 rounded-full border bg-card py-1 pr-3 pl-1 text-sm font-medium transition-colors hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none">
        <span
          aria-hidden
          className="flex size-7 items-center justify-center rounded-full bg-brand-wine text-xs font-semibold text-white"
        >
          {initials(name)}
        </span>
        <span className="hidden max-w-32 truncate lg:inline">{name}</span>
        <ChevronDownIcon className="size-4 text-muted-foreground" />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-56">
        <DropdownMenuGroup>
          <DropdownMenuLabel>
            <span className="block text-sm font-medium text-foreground">{name}</span>
            <span className="block text-xs">{roleLabel}</span>
          </DropdownMenuLabel>
        </DropdownMenuGroup>
        <DropdownMenuSeparator />
        <DropdownMenuItem onClick={() => router.push("/conta/seguranca")}>
          <ShieldCheckIcon /> Segurança e sessões
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuItem
          variant="destructive"
          onClick={() => {
            // /sair é um route handler (apaga o cookie): navegação completa.
            // eslint-disable-next-line @next/next/no-location-assign-relative-destination
            window.location.assign("/sair?motivo=saida");
          }}
        >
          <LogOutIcon /> Terminar sessão
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
