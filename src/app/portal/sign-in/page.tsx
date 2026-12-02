import type { Metadata } from "next";
import { connection } from "next/server";
import { Suspense } from "react";
import { z } from "zod";

import { SectionError } from "@/components/feedback/SectionError";
import { CONTROL_CLASS } from "@/components/forms/FormField";
import { Skeleton } from "@/components/ui/skeleton";
import { enterPortalAsMember } from "@/features/payments/actions/portal-actions";
import { apiGet } from "@/lib/api/client";
import { formatMemberNumber } from "@/lib/format";
import { isPortalDemoEnabled } from "@/lib/portal-session";

export const metadata: Metadata = { title: "Entrar no portal" };

const membersSchema = z.object({
  items: z.array(z.object({ id: z.string(), memberNumber: z.number().int(), fullName: z.string() })),
});

/** Modo de demonstração: escolher o associado. TODO(UC-A01/UC-04): login com email e password. */
export default function PortalSignInPage() {
  return (
    <div className="mx-auto max-w-md space-y-4">
      <h1 className="text-2xl font-bold tracking-tight">Portal do associado</h1>
      <Suspense fallback={<Skeleton className="h-40 rounded-2xl" />}>
        <SignInForm />
      </Suspense>
    </div>
  );
}

async function SignInForm() {
  await connection();
  if (!isPortalDemoEnabled()) {
    return (
      <SectionError
        title="O portal precisa de login."
        description="O acesso dos associados chega com a autenticação (UC-A01/UC-04)."
      />
    );
  }
  let members: z.infer<typeof membersSchema>["items"];
  try {
    members = (await apiGet("/members", membersSchema, { status: "ACTIVE", limit: 100 })).items;
  } catch {
    return <SectionError title="Não foi possível carregar os associados." />;
  }
  return (
    <form action={enterPortalAsMember} className="space-y-4 rounded-2xl border bg-card p-5 shadow-xs">
      <p className="text-sm text-muted-foreground">
        Enquanto não existe login, escolha o associado para ver o portal tal como ele o verá.
      </p>
      <label className="block space-y-1.5">
        <span className="text-sm font-medium">Associado</span>
        <select name="memberId" required className={CONTROL_CLASS} defaultValue="">
          <option value="" disabled>
            Escolha…
          </option>
          {members.map((member) => (
            <option key={member.id} value={member.id}>
              {formatMemberNumber(member.memberNumber)} — {member.fullName}
            </option>
          ))}
        </select>
      </label>
      <button
        type="submit"
        className="h-10 w-full rounded-full bg-primary text-sm font-semibold text-primary-foreground hover:bg-primary/85"
      >
        Entrar
      </button>
    </form>
  );
}
