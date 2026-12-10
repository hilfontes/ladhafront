"use client";

import { ClockIcon } from "lucide-react";
import { usePathname } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";

import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { pingAdminSession } from "../actions/session-actions";

/** Com actividade, renova a sessão no servidor no máximo de 5 em 5 minutos. */
const KEEPALIVE_MS = 5 * 60_000;
/** UC-A03 1.2–1.3 — o aviso aparece 5 minutos antes do fim. */
const WARNING_MS = 5 * 60_000;
const TICK_MS = 15_000;
const ACTIVITY_EVENTS = ["mousemove", "mousedown", "keydown", "scroll", "touchstart"] as const;

function leave(reason: string) {
  // /sair é um route handler (apaga o cookie): precisa de navegação completa.
  // eslint-disable-next-line @next/next/no-location-assign-relative-destination
  window.location.assign(`/sair?motivo=${reason}`);
}

/**
 * UC-A03 — gestão da sessão no browser:
 * - confirma a sessão no servidor a cada navegação (terminada noutro
 *   dispositivo, forçada por um Super Admin, conta bloqueada…);
 * - aviso de inactividade com "Manter sessão activa" e saída automática.
 */
export function SessionWatcher({ idleTimeoutMinutes }: { idleTimeoutMinutes: number }) {
  const pathname = usePathname();
  const timeoutMs = idleTimeoutMinutes * 60_000;
  const warnAtMs = Math.max(timeoutMs - WARNING_MS, timeoutMs / 2);
  const lastActivity = useRef(0);
  const lastPing = useRef(0);
  const [secondsLeft, setSecondsLeft] = useState<number | null>(null);

  const ping = useCallback(async () => {
    lastPing.current = Date.now();
    const result = await pingAdminSession();
    if (!result.ok) leave(result.reason);
  }, []);

  // Cada navegação conta como actividade e confirma a sessão no servidor.
  useEffect(() => {
    lastActivity.current = Date.now();
    void ping();
  }, [pathname, ping]);

  useEffect(() => {
    const onActivity = () => {
      lastActivity.current = Date.now();
      if (Date.now() - lastPing.current > KEEPALIVE_MS) void ping();
    };
    for (const event of ACTIVITY_EVENTS) window.addEventListener(event, onActivity, { passive: true });

    const timer = window.setInterval(() => {
      const idle = Date.now() - lastActivity.current;
      if (idle >= timeoutMs) return leave("inactividade");
      setSecondsLeft(idle >= warnAtMs ? Math.ceil((timeoutMs - idle) / 1000) : null);
    }, TICK_MS);

    return () => {
      for (const event of ACTIVITY_EVENTS) window.removeEventListener(event, onActivity);
      window.clearInterval(timer);
    };
  }, [ping, timeoutMs, warnAtMs]);

  // Contagem decrescente de segundo a segundo enquanto o aviso está visível.
  useEffect(() => {
    if (secondsLeft === null) return;
    const timer = window.setTimeout(() => {
      if (secondsLeft <= 1) leave("inactividade");
      else setSecondsLeft(secondsLeft - 1);
    }, 1000);
    return () => window.clearTimeout(timer);
  }, [secondsLeft]);

  const stay = () => {
    lastActivity.current = Date.now();
    setSecondsLeft(null);
    void ping();
  };

  const minutes = secondsLeft === null ? 0 : Math.floor(secondsLeft / 60);
  const seconds = secondsLeft === null ? 0 : secondsLeft % 60;

  return (
    <Dialog open={secondsLeft !== null} onOpenChange={(open) => !open && stay()}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <ClockIcon className="size-5 text-warning" /> A sua sessão vai terminar
          </DialogTitle>
          <DialogDescription>
            Por inactividade, a sessão termina dentro de{" "}
            <strong className="text-foreground tabular-nums">
              {minutes}:{String(seconds).padStart(2, "0")}
            </strong>
            .
          </DialogDescription>
        </DialogHeader>
        <DialogFooter className="gap-2">
          <Button variant="outline" className="rounded-full" onClick={() => leave("saida")}>
            Sair agora
          </Button>
          <Button className="rounded-full" onClick={stay}>
            Manter sessão activa
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
