# LADHA — Frontend (Next.js 16)

Interface de administração da LADHA. Segue os padrões de
[`spec-frontend-next`](../spec-frontend-next/SKILL.md) (App Router, feature-first, Server
Components por omissão) e a especificação funcional em [`spec`](../spec/README.md).

## Arrancar

Precisa da API a correr (ver [`../backend`](../backend/README.md)).

```bash
cp .env.example .env.local     # API_URL=http://localhost:4000
npm install
npm run dev                    # http://localhost:3000  →  /dashboard
```

## O que existe

- **`/dashboard`** (UC-17, ECR-27):
  - barra de topo com logótipo, navegação, tema claro/escuro e menu do utilizador;
  - KPIs;
  - carrossel de actividades com cartaz (`/uploads/...` reencaminhado para a API);
  - pagamentos recentes com separadores, pesquisa e filtros guardados no URL
    (`?status=PENDING&type=MONTHLY_DUE&method=CASH&q=ana`), agrupados por dia, com
    linhas expansíveis.
- **Associados (UC-01 a UC-03):**
  - `/members`: pesquisa e filtros no URL, exportação CSV/PDF (dados de saúde só com motivo).
  - `/members/new`: ficha com as secções A–F, cascata província/município, encarregado para menores, consentimento de saúde, aviso de duplicados, fotografia e ficha assinada.
  - `/members/[id]`: separadores Ficha, Quotas, Pagamentos, Ingressos, Acesso e Histórico; acções Editar, Imprimir ficha, Alterar estado e Eliminar.
  - `/members/[id]/edit`: edição da ficha.
- **Pagamentos e recibos (UC-08 a UC-12):**
  - `/payments`: todos os pagamentos, com filtros no URL (estado, tipo, método, origem, datas, pesquisa).
  - `/payments/pending`: fila "Por confirmar", do mais antigo para o mais recente, com confirmação em lote. O nº de pendentes aparece no menu.
  - `/payments/new?memberId=`: registar pagamento. O cálculo dos meses e do valor é sempre feito pela API; há aviso de pagamentos pendentes e "Registar e confirmar".
  - `/payments/[id]`: detalhe com comprovativo (imagem ou PDF), modais Confirmar (com correcções), Rejeitar e Anular, recibo (ver, descarregar, imprimir, reenviar) e histórico.
  - `/payments/receipts`: recibos, com filtros e exportação CSV.
  - `/payments/refunds`: reembolsos (A reembolsar / Reembolsados), com filtro por actividade e as acções "Registar reembolso" e "Converter em donativo" (UC-16).
  - `/payments/tickets`: "Vender ingressos" — escolher uma actividade com vendas abertas.
  - `/verificar-recibo?codigo=`: página pública aberta pelo QR code do recibo.
- **Actividades e ingressos (UC-13 a UC-16):**
  - `/activities`: lista com filtros (estado, categoria, período, pesquisa), vendidos/lotação e receita confirmada;
  - `/activities/new` e `/activities/[id]/edit`: formulário com tipos de ingresso; respeita as regras de edição de cada estado e avisa quando os compradores vão ser notificados; o cartaz carrega-se na edição;
  - `/activities/[id]`: separadores Dados, Ingressos vendidos (exportação CSV/PDF) e Resumo financeiro; acções Publicar, Encerrar/Reabrir vendas, Vender, Duplicar, Eliminar (rascunho) e Cancelar (com o impacto);
  - `/activities/[id]/sell`: venda a associado ou externo (sugestões pelo telefone), disponibilidade e total calculados pela API;
  - no detalhe do pagamento: ingressos emitidos (ver/descarregar PDF), reserva, reembolso e donativo.
- **Relatórios (UC-17, R-01 a R-08):**
  - `/reports`: catálogo;
  - `/reports/[code]`: filtros no URL (formulário GET), pré-visualização (até 300 linhas por tabela) e exportação CSV/PDF (`/reports/[code]/export`).
- **Portal do associado (`/portal`), em modo de demonstração:**
  - `/portal/sign-in`: escolher o associado (não há login: UC-A01/UC-04);
  - `/portal/payments`: situação das quotas e "Os meus pagamentos" (cancelar, submeter de novo, recibos);
  - `/portal/payments/new`: "Pagar quotas" em 3 passos, com instruções, IBAN para copiar e comprovativo (aceita fotografia no telemóvel);
  - `/portal/activities` e `/portal/activities/[id]`: actividades publicadas e compra (reserva com prazo; gratuitos sem pagamento);
  - `/portal/tickets`: "Os meus ingressos" (submeter comprovativo, cancelar reserva, descarregar ingressos e recibo); `/portal/tickets/[paymentId]/pay`: pagamento da reserva;
  - fica ligado fora de produção, ou com `PORTAL_DEMO_MODE=on`. A API recusa sempre a identidade de demonstração em produção.
- Os ficheiros (fotografia, ficha assinada, comprovativos, recibos, exportações) passam por route handlers que reencaminham para a API, que não fica exposta ao browser.
- **Configurações (UC-06, UC-19)** — `/settings/*`, com separadores:
  - `billing`: tabela em vigor, histórico, "Nova tabela de valores" com impacto, parâmetros (vencimento, antecipação, periodicidades e descontos, métodos, Multicaixa, instruções) e contas bancárias (IBAN validado pela API);
  - `users`: contas da administração (convite, editar, perfil, desactivar/reactivar, desbloquear, forçar logout, reenviar convite, histórico);
  - `organization`: dados da organização e logótipo dos documentos;
  - `reference`: províncias e municípios (editáveis) e listas fixas;
  - `system`: parâmetros do sistema (os de segurança marcados);
  - `terms`: Termos e Privacidade versionados.
  - Ainda sem perfis: o RBAC (o Administrador só consulta a Jóia e Quotas) chega com o login (UC-A01).

## Notas técnicas

- O projecto usa `cacheComponents: true`. Cada secção com dados da API está dentro do seu
  `<Suspense>` e chama `connection()`, por isso os dados são sempre lidos no pedido e nunca no
  build.
- As respostas da API são validadas com Zod em `src/features/*/schemas`.
- Cores do tema (`src/app/globals.css`): azul `#0965B2`, vermelho `#B41527` e bordeaux
  `#8E1F54`, tiradas do cartaz das actividades.
- O logótipo (`public/brand`) foi recortado do cartaz e tem resolução baixa. Deve ser
  substituído pelo ficheiro original (SVG ou PNG em alta resolução).
- Ainda não há autenticação: o utilizador mostrado na barra de topo é provisório (`TODO(UC-A01)`).
