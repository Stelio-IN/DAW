import { useState } from "react";
import { ChevronLeft, ChevronRight, Package, RefreshCw, Search, ShoppingBag } from "lucide-react";
import JibbitzFeedback from "../../component/JibbitzFeedback";
import JibbitzSalesTable from "../../component/JibbitzSalesTable";
import { useJibbitzData } from "../../component/useJibbitzData";
import { FULFILLMENT_LABELS, PAYMENT_LABELS, formatMoney, matchesText } from "../../services/jibbitzAdmin";
import "../../assets/style/AdminPedidos.css";
import "../../assets/style/AdminJibbitz.css";

const PAGE_SIZE = 20;
const INITIAL = { search: "", from: "", to: "", payment: "", delivery: "" };
const dayKey = value => {
  const date = new Date(value);
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
};

export default function AdminJibbitzVendas() {
  const { data, error, reload } = useJibbitzData("/vendas");
  const [filters, setFilters] = useState(INITIAL);
  const [page, setPage] = useState(1);
  const set = event => { setFilters({ ...filters, [event.target.name]: event.target.value }); setPage(1); };
  const search = filters.search.trim().replace(/^#/, "");
  const invalidDates = filters.from && filters.to && filters.from > filters.to;

  const sales = invalidDates ? [] : (data || []).filter(sale =>
    [sale.jibbitz_name, sale.customer_name, sale.order_id, sale.phone].some(value => matchesText(value, search)) &&
    (!filters.payment || sale.payment_status === filters.payment) &&
    (!filters.delivery || sale.fulfillment_status === filters.delivery) &&
    (!filters.from || (sale.order_date && dayKey(sale.order_date) >= filters.from)) &&
    (!filters.to || (sale.order_date && dayKey(sale.order_date) <= filters.to)));
  const paid = sales.filter(sale => sale.payment_status === "PAID");
  const sum = (rows, key) => rows.reduce((total, sale) => total + Number(sale[key] || 0), 0);
  const pages = Math.max(1, Math.ceil(sales.length / PAGE_SIZE));
  const current = Math.min(page, pages);

  return <div className="orders-screen admin-orders-page">
    <header className="product-page-heading product-heading-with-action">
      <div><p>VENDAS / JIBBITZ</p><h1>Compras de jibbitz</h1><span>Siga cada compra desde o pagamento até à entrega.</span></div>
      <button type="button" className="orders-secondary-button" onClick={reload}><RefreshCw size={17} /> Atualizar</button>
    </header>
    <JibbitzFeedback loading={!data} error={error} onRetry={reload} />
    {data && <>
      <div className="orders-filter-panel">
        <div className="orders-filter-heading"><h2>Filtrar compras</h2><button type="button" className="orders-secondary-button" onClick={() => { setFilters(INITIAL); setPage(1); }}>Limpar filtros</button></div>
        <div className="orders-filter-grid">
          <label className="orders-search-field">Pesquisa<span><Search size={17} aria-hidden="true" /><input type="search" name="search" value={filters.search} onChange={set} placeholder="Jibbitz, cliente, telefone ou pedido" /></span></label>
          <label>Data inicial<input type="date" name="from" value={filters.from} onChange={set} /></label>
          <label>Data final<input type="date" name="to" value={filters.to} onChange={set} /></label>
          <label>Pagamento<select name="payment" value={filters.payment} onChange={set}><option value="">Todos</option>{Object.entries(PAYMENT_LABELS).map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select></label>
          <label>Entrega<select name="delivery" value={filters.delivery} onChange={set}><option value="">Todas</option>{Object.entries(FULFILLMENT_LABELS).map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select></label>
        </div>
        {invalidDates && <p className="orders-feedback orders-feedback-error" role="alert">A data inicial não pode ser posterior à data final.</p>}
      </div>
      <div className="orders-metrics jibbitz-metrics">
        <div><ShoppingBag size={20} /><span>Pedidos com jibbitz<strong>{new Set(sales.map(sale => sale.order_id)).size}</strong></span></div>
        <div><Package size={20} /><span>Unidades compradas<strong>{sum(sales, "quantity")}</strong></span></div>
        <div><span>Receita paga<strong>{formatMoney(sum(paid, "total"))} MZN</strong></span></div>
        <div><span>Lucro registado<strong>{formatMoney(sum(paid, "profit"))} MZN</strong></span></div>
      </div>
      <div className="orders-results-panel">
        <div className="orders-results-heading"><h2>Lista de compras</h2><span role="status">{sales.length} {sales.length === 1 ? "registo" : "registos"}</span></div>
        <JibbitzSalesTable sales={sales.slice((current - 1) * PAGE_SIZE, current * PAGE_SIZE)}
          emptyMessage={data.length ? "Nenhuma compra corresponde aos filtros." : "Ainda não há compras de jibbitz."} />
        <nav className="orders-pagination" aria-label="Paginação de compras">
          <span>Página {current} de {pages}</span>
          <div><button type="button" aria-label="Página anterior" disabled={current === 1} onClick={() => setPage(current - 1)}><ChevronLeft size={17} /></button>
            <button type="button" aria-label="Página seguinte" disabled={current === pages} onClick={() => setPage(current + 1)}><ChevronRight size={17} /></button></div>
        </nav>
      </div>
    </>}
  </div>;
}
