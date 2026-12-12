export const ROUTES = {
  home: "/",
  /** Página de login (Administrador / Associado). */
  signIn: "/entrar",
  dashboard: "/dashboard",
  members: {
    list: "/members",
    new: "/members/new",
    detail: (id: string, tab?: string) => (tab ? `/members/${id}?tab=${tab}` : `/members/${id}`),
    edit: (id: string) => `/members/${id}/edit`,
    photo: (id: string) => `/members/${id}/photo`,
    signedForm: (id: string) => `/members/${id}/signed-form`,
    formPdf: (id: string) => `/members/${id}/form.pdf`,
    export: "/members/export",
  },
  payments: {
    list: "/payments",
    pending: "/payments/pending",
    new: "/payments/new",
    newFor: (memberId: string) => `/payments/new?memberId=${memberId}`,
    detail: (id: string) => `/payments/${id}`,
    proof: (id: string) => `/payments/${id}/proof`,
    receipts: "/payments/receipts",
    receiptsExport: "/payments/receipts/export",
  },
  receipts: {
    /** Ver/Imprimir (inline) ou Descarregar (`download`). */
    pdf: (id: string, download = false) => `/receipts/${id}/pdf${download ? "?download=1" : ""}`,
  },
  portal: {
    /** Login do associado (UC-04). */
    signIn: "/entrar",
    /** Modo de demonstração (só fora de produção): escolher o associado. */
    demoSignIn: "/portal/sign-in",
    payments: "/portal/payments",
    pay: "/portal/payments/new",
    resubmit: (paymentId: string) => `/portal/payments/new?resubmit=${paymentId}`,
    receiptPdf: (id: string, download = false) => `/portal/receipts/${id}/pdf${download ? "?download=1" : ""}`,
    activities: "/portal/activities",
    activity: (id: string) => `/portal/activities/${id}`,
    tickets: "/portal/tickets",
    /** UC-05 (ECR-07) — a ficha do associado, só de leitura. */
    profile: "/portal/profile",
    payReservation: (paymentId: string) => `/portal/tickets/${paymentId}/pay`,
    ticketsPdf: (paymentId: string, download = false) =>
      `/portal/tickets/${paymentId}/pdf${download ? "?download=1" : ""}`,
  },
  verifyReceipt: "/verificar-recibo",
  /** UC-04 (ECR-06) — activar o acesso ao portal / definir nova password. */
  activateAccess: "/activar-acesso",
  activities: {
    list: "/activities",
    new: "/activities/new",
    detail: (id: string, tab?: "sales" | "finance") => (tab ? `/activities/${id}?tab=${tab}` : `/activities/${id}`),
    edit: (id: string) => `/activities/${id}/edit`,
    sell: (id: string, doorSale = false) => `/activities/${id}/sell${doorSale ? "?doorSale=1" : ""}`,
    salesExport: (id: string, format: "csv" | "pdf") => `/activities/${id}/sales/export?format=${format}`,
  },
  tickets: {
    /** "Pagamentos → Vender ingressos": escolher a actividade. */
    sell: "/payments/tickets",
    refunds: "/payments/refunds",
    /** PDF dos ingressos de uma compra (admin). */
    pdf: (paymentId: string, download = false) => `/payments/${paymentId}/tickets${download ? "?download=1" : ""}`,
    refundProof: (paymentId: string) => `/payments/${paymentId}/refund-proof`,
  },
  reports: "/reports",
  report: (code: string, query = "") => `/reports/${code}${query ? `?${query}` : ""}`,
  reportExport: (code: string, format: "csv" | "pdf", query = "") =>
    `/reports/${code}/export?format=${format}${query ? `&${query}` : ""}`,
  settings: "/settings",
  /** UC-06 e UC-19 — secções das configurações. */
  settingsSections: {
    billing: "/settings/billing",
    users: "/settings/users",
    organization: "/settings/organization",
    organizationLogo: (version: string) => `/settings/organization/logo?v=${encodeURIComponent(version)}`,
    reference: "/settings/reference",
    system: "/settings/system",
    terms: "/settings/terms",
  },
} as const;

export interface NavItem {
  label: string;
  href: string;
}

/** Navegação principal do Administrador (barra de topo). */
export const ADMIN_NAV: readonly NavItem[] = [
  { label: "Dashboard", href: ROUTES.dashboard },
  { label: "Associados", href: ROUTES.members.list },
  { label: "Pagamentos", href: ROUTES.payments.list },
  { label: "Actividades", href: ROUTES.activities.list },
  { label: "Relatórios", href: ROUTES.reports },
];
