import type { Metadata } from "next";
import { connection } from "next/server";
import { Suspense } from "react";

import { SectionError } from "@/components/feedback/SectionError";
import { PublishTermsDialog } from "@/features/settings/components/TermsAndReference";
import { Card, SectionSkeleton } from "@/features/settings/components/settings-ui";
import { getTerms } from "@/features/settings/queries/settings.queries";
import type { Terms } from "@/features/settings/schemas/settings.schema";
import { formatDateTime } from "@/lib/format";
import { logger } from "@/lib/logger";

export const metadata: Metadata = { title: "Termos e Privacidade — Configurações" };

/** UC-19 — ECR-36 Configurações → Termos e Privacidade. */
export default function TermsPage() {
  return (
    <Suspense fallback={<SectionSkeleton />}>
      <TermsContent />
    </Suspense>
  );
}

async function TermsContent() {
  await connection();
  let terms: Terms;
  try {
    terms = await getTerms();
  } catch (err) {
    logger.error({ err: String(err) }, "Failed to load terms");
    return <SectionError title="Não foi possível carregar os termos." />;
  }
  const { current } = terms;
  return (
    <div className="space-y-6">
      <Card
        title={current ? `${current.title} — versão ${current.version}` : "Termos e Política de Privacidade"}
        actions={<PublishTermsDialog current={current} />}
      >
        {current ? (
          <>
            <p className="mb-3 text-xs text-muted-foreground">
              Publicada por {current.publishedBy} em {formatDateTime(current.publishedAt)}
            </p>
            <div className="max-h-[28rem] overflow-y-auto rounded-xl bg-muted/40 p-4 text-sm leading-relaxed whitespace-pre-wrap">
              {current.content}
            </div>
          </>
        ) : (
          <p className="text-sm text-muted-foreground">Ainda não há nenhuma versão publicada.</p>
        )}
      </Card>
      {terms.versions.length > 1 && (
        <Card title="Versões anteriores">
          <ul className="divide-y">
            {terms.versions.slice(1).map((v) => (
              <li key={v.id} className="py-2">
                <details>
                  <summary className="cursor-pointer text-sm">
                    <span className="font-medium">Versão {v.version}</span> — {v.title}{" "}
                    <span className="text-xs text-muted-foreground">
                      · {v.publishedBy}, {formatDateTime(v.publishedAt)}
                    </span>
                  </summary>
                  <div className="mt-2 max-h-72 overflow-y-auto rounded-xl bg-muted/40 p-3 text-sm whitespace-pre-wrap">
                    {v.content}
                  </div>
                </details>
              </li>
            ))}
          </ul>
        </Card>
      )}
    </div>
  );
}
