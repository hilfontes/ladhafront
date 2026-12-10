"use client";

import { ChevronDownIcon, LogOutIcon, ShieldCheckIcon, UserIcon } from "lucide-react";
import { startTransition } from "react";

import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { signOut } from "@/features/auth/actions/session-actions";
import { initials } from "@/lib/format";

interface UserMenuProps {
  name: string;
  roleLabel: string;
}

export function UserMenu({ name, roleLabel }: UserMenuProps) {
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
        {/* Acções ligadas quando existir o módulo de autenticação (UC-A01 a UC-A03). */}
        <DropdownMenuItem disabled>
          <UserIcon /> O meu perfil
        </DropdownMenuItem>
        <DropdownMenuItem disabled>
          <ShieldCheckIcon /> Segurança e sessões
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuItem variant="destructive" onClick={() => startTransition(() => signOut())}>
          <LogOutIcon /> Terminar sessão
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
