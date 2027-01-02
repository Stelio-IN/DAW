import { adminFetch } from "./adminFetch";

const API = "http://localhost:3005/api/admin/jibbitz";

export const JIBBITZ_STATUS = { ativo: "Ativo", esgotado: "Esgotado", descontinuado: "Descontinuado" };
export const FULFILLMENT_LABELS = {
  NOT_RECORDED: "Não registado", PENDING: "Pendente", PREPARING: "Em preparação",
  SHIPPED: "Enviado", DELIVERED: "Entregue", CANCELLED: "Cancelado",
};
export const PAYMENT_LABELS = { PAID: "Pago", PENDING: "Pendente", CANCELLED: "Cancelado", FAILED: "Falhado" };
export const LOW_STOCK = 5;

export const formatMoney = value => Number(value || 0).toLocaleString("pt-PT", {
  minimumFractionDigits: 2, maximumFractionDigits: 2,
});
export const matchesText = (value, search) =>
  String(value ?? "").toLocaleLowerCase("pt").includes(search.trim().toLocaleLowerCase("pt"));

// A loja só mostra jibbitz ativos e com stock.
export const isInStore = item => item.status === "ativo" && Number(item.stock_quantity) > 0;

export async function jibbitzApi(path = "", { method = "GET", body, signal } = {}) {
  const isFile = body instanceof FormData;
  const response = await adminFetch(API + path, {
    method, signal,
    headers: body && !isFile ? { "Content-Type": "application/json" } : undefined,
    body: body && !isFile ? JSON.stringify(body) : body,
  });
  const data = response.status === 204 ? null : await response.json().catch(() => null);
  if (!response.ok) throw new Error(data?.message || "Não foi possível concluir a operação.");
  return data;
}
