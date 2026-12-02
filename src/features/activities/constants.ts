import type {
  ActivityCategory,
  ActivityEditMode,
  ActivityStatus,
  TicketPurchaseState,
} from "./schemas/activity.schema";

export const ACTIVITY_STATUS_LABEL: Record<ActivityStatus, string> = {
  DRAFT: "Rascunho",
  PUBLISHED: "Vendas abertas",
  SALES_CLOSED: "Vendas encerradas",
  COMPLETED: "Realizada",
  CANCELLED: "Cancelada",
};

export const ACTIVITY_CATEGORY_LABEL: Record<ActivityCategory, string> = {
  FUNDRAISING: "Angariação de fundos",
  TRAINING: "Palestra/Formação",
  SOCIAL: "Convívio",
  AWARENESS: "Campanha de sensibilização",
  SPORTS: "Desportiva",
  OTHER: "Outra",
};


/** Estado de uma compra de ingressos (UC-15 "Os Meus Ingressos"), com a cor. */
export const TICKET_PURCHASE_STATE_TONE: Record<TicketPurchaseState, "success" | "warning" | "muted" | "danger" | "info"> = {
  AWAITING_PROOF: "warning",
  AWAITING_CONFIRMATION: "info",
  ISSUED: "success",
  EXPIRED: "muted",
  CANCELLED: "muted",
  VOIDED: "danger",
  TO_REFUND: "warning",
  REFUNDED: "muted",
  DONATED: "info",
};

export const ACTIVITY_EDIT_MODE_HINT: Record<ActivityEditMode, string | null> = {
  FULL: null,
  WITH_SALES:
    "Já há vendas: pode alterar a descrição, o cartaz, o local, as datas, o fim das vendas, a lotação e acrescentar tipos. O preço e as condições dos tipos vendidos ficam fixos.",
  SALES_CLOSED: "Vendas encerradas: só a descrição, o cartaz e o local se alteram. Reabra as vendas para mudar o resto.",
  READ_ONLY: "Actividade realizada ou cancelada: só leitura.",
};

/** Acções da auditoria da actividade (histórico). */
export const ACTIVITY_AUDIT_LABEL: Record<string, string> = {
  ACTIVITY_CREATED: "Actividade criada",
  ACTIVITY_UPDATED: "Actividade alterada",
  ACTIVITY_PUBLISHED: "Actividade publicada",
  ACTIVITY_SALES_CLOSED: "Vendas encerradas",
  ACTIVITY_SALES_REOPENED: "Vendas reabertas",
  ACTIVITY_DUPLICATED: "Criada por duplicação",
  ACTIVITY_DELETED: "Actividade eliminada",
  ACTIVITY_CANCELLED: "Actividade cancelada",
  ACTIVITY_POSTER_CHANGED: "Cartaz alterado",
  ACTIVITY_POSTER_REMOVED: "Cartaz removido",
  ACTIVITY_SALES_EXPORTED: "Lista de compradores exportada",
};
