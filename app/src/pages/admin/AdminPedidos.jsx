import { useState, useEffect, useMemo, useRef } from "react";
import { adminFetch as fetch } from "../../services/adminFetch";
import "../../assets/style/AdminPedidos.css";
import { useNavigate } from "react-router-dom";
import { ArrowRight, ChevronLeft, ChevronRight, Package, RefreshCw, Search, ShoppingBag } from "lucide-react";

const PAGE_SIZE = 20;
const INITIAL_FILTERS = { search: "", dateFrom: "", dateTo: "", minPrice: "", maxPrice: "", sort: "date-desc" };
const STATUS_LABELS = { PAID: "Pago", PENDING: "Pendente", CANCELLED: "Cancelado" };
const formatPrice = (value) => value.toLocaleString("pt-PT", {
  minimumFractionDigits: 2, maximumFractionDigits: 2,
});

const OrdersScreen = () => {
  const [activeTab, setActiveTab] = useState("ALL");
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [filters, setFilters] = useState(INITIAL_FILTERS);
  const [page, setPage] = useState(1);
  const tableRef = useRef(null);

  const navigate = useNavigate();

  const fetchOrders = async () => {
    setLoading(true);
    setError(null);

    try {
      const response = await fetch(
        "http://localhost:3005/api/products/compras"
      );

      if (!response.ok) throw new Error("Erro ao buscar pedidos");

      const data = await response.json();
      if (!Array.isArray(data)) throw new Error("Resposta inválida ao buscar pedidos");

      const mappedOrders = data.map((item, index) => {
        const date = item.order_date ? new Date(item.order_date) : null;
        const amount = Number(item.total_amount || 0);
        if ((date && !Number.isFinite(date.getTime())) || !Number.isFinite(amount)) {
          throw new Error("Um pedido contém uma data ou um valor inválido");
        }
        return {
        id: index + 1,
        product: item.nome_produto || "Produto",
        orderId: item.order_id,
        customer: item.customer_name || "N/A",
        date: date ? date.toLocaleDateString("pt-PT") : "—",
        dateKey: date ? `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}` : null,
        timestamp: date?.getTime() ?? null,
        qty: Number(item.quantidade || 0),

        amount,
        price: formatPrice(amount),

        rawStatus: item.payment_status,
        imageUrl: item.primary_image_url || null,
        };
      });

      setOrders(mappedOrders);
    } catch (err) {
      console.error("Erro ao buscar pedidos:", err);
      setError(err.message);
    }

    setLoading(false);
  };

  useEffect(() => {
    fetchOrders();
  }, []);

  const minPrice = filters.minPrice === "" ? null : Number(filters.minPrice);
  const maxPrice = filters.maxPrice === "" ? null : Number(filters.maxPrice);
  const filterError = filters.dateFrom && filters.dateTo && filters.dateFrom > filters.dateTo
    ? "A data inicial não pode ser posterior à data final."
    : [minPrice, maxPrice].some((value) => value !== null && (!Number.isFinite(value) || value < 0))
    ? "Os valores devem ser números iguais ou superiores a zero."
    : minPrice !== null && maxPrice !== null && minPrice > maxPrice
    ? "O valor mínimo não pode ser superior ao valor máximo."
    : "";

  const filteredOrders = useMemo(() => {
    if (filterError) return [];
    const search = filters.search.trim().replace(/^#/, "").toLocaleLowerCase("pt");
    const result = orders.filter((order) =>
      (activeTab === "ALL" || order.rawStatus === activeTab) &&
      (!search || [order.product, order.customer, order.orderId].some((value) =>
        String(value).toLocaleLowerCase("pt").includes(search))) &&
      (!filters.dateFrom || (order.dateKey && order.dateKey >= filters.dateFrom)) &&
      (!filters.dateTo || (order.dateKey && order.dateKey <= filters.dateTo)) &&
      (minPrice === null || order.amount >= minPrice) &&
      (maxPrice === null || order.amount <= maxPrice)
    );
    return result.sort((a, b) => {
      if (filters.sort.startsWith("price")) {
        return (a.amount - b.amount) * (filters.sort === "price-desc" ? -1 : 1);
      }
      if (a.timestamp === null) return b.timestamp === null ? 0 : 1;
      if (b.timestamp === null) return -1;
      return (a.timestamp - b.timestamp) * (filters.sort === "date-desc" ? -1 : 1);
    });
  }, [orders, activeTab, filters, filterError, minPrice, maxPrice]);

  const uniqueOrders = [...new Map(filteredOrders.map((order) => [order.orderId, order])).values()];
  const totalOrders = new Set(orders.map((order) => order.orderId)).size;
  const pageCount = Math.max(1, Math.ceil(filteredOrders.length / PAGE_SIZE));
  const currentPage = Math.min(page, pageCount);
  const start = (currentPage - 1) * PAGE_SIZE;
  const visibleOrders = filteredOrders.slice(start, start + PAGE_SIZE);

  useEffect(() => {
    tableRef.current?.scrollTo({ top: 0, left: 0 });
  }, [currentPage, filters, activeTab]);

  const updateFilter = (event) => {
    setFilters((previous) => ({ ...previous, [event.target.name]: event.target.value }));
    setPage(1);
  };

  const goToDetails = (orderId) => {
    navigate(`/admin/pedido/detalhe/${orderId}`);
  };

  return (
    <div className="orders-screen admin-orders-page">
      <header className="product-page-heading product-heading-with-action">
        <div><p>VENDAS / PEDIDOS</p><h1>Todos os pedidos</h1><span>Acompanhe as compras e encontre pedidos por cliente, data ou valor.</span></div>
        <button className="orders-secondary-button" onClick={fetchOrders} disabled={loading}><RefreshCw size={17} /> Atualizar pedidos</button>
      </header>

      <div className="orders-filter-panel">
        <div className="orders-filter-heading"><h2>Filtrar pedidos</h2><button className="orders-secondary-button" onClick={() => { setFilters(INITIAL_FILTERS); setActiveTab("ALL"); setPage(1); }}>Limpar filtros</button></div>
        <div className="orders-filter-grid">
          <label className="orders-search-field">Pesquisa
            <span><Search size={17} aria-hidden="true" /><input type="search" name="search" value={filters.search} onChange={updateFilter} placeholder="Cliente, produto ou ID do pedido" /></span>
          </label>
          <label>Data inicial<input type="date" name="dateFrom" value={filters.dateFrom} onChange={updateFilter} /></label>
          <label>Data final<input type="date" name="dateTo" value={filters.dateTo} onChange={updateFilter} /></label>
          <label>Valor mínimo (MZN)<input type="number" min="0" step="0.01" name="minPrice" value={filters.minPrice} onChange={updateFilter} placeholder="0,00" /></label>
          <label>Valor máximo (MZN)<input type="number" min="0" step="0.01" name="maxPrice" value={filters.maxPrice} onChange={updateFilter} placeholder="Sem limite" /></label>
          <label>Ordenar pedidos<select name="sort" value={filters.sort} onChange={updateFilter}><option value="date-desc">Mais recentes</option><option value="date-asc">Mais antigos</option><option value="price-desc">Maior valor</option><option value="price-asc">Menor valor</option></select></label>
        </div>
        <p className="orders-filter-note">O intervalo de datas inclui o dia inicial e o final. Os valores referem-se ao total do pedido.</p>
        <div className="tab-items" aria-label="Estado do pagamento">
          {[["ALL", "Todas"], ["PAID", "Pagas"], ["PENDING", "Pendentes"], ["CANCELLED", "Canceladas"]].map(([status, label]) => (
            <button key={status} className={activeTab === status ? "active" : ""} aria-pressed={activeTab === status} onClick={() => { setActiveTab(status); setPage(1); }}>{label}</button>
          ))}
        </div>
        {filterError && <p className="orders-feedback orders-feedback-error" role="alert">{filterError}</p>}
      </div>

      {loading && <p className="loading" role="status">Carregando pedidos...</p>}
      {error && <p className="orders-feedback orders-feedback-error" role="alert">{error}. Utilize “Atualizar pedidos” para tentar novamente.</p>}
      {!loading && !error && !filterError && (
        <>
          <div className="orders-metrics">
            <div><ShoppingBag size={20} /><span>Pedidos encontrados<strong>{uniqueOrders.length} <small>de {totalOrders}</small></strong></span></div>
            <div><Package size={20} /><span>Itens apresentados<strong>{filteredOrders.length}</strong></span></div>
            <div><span>Valor dos pedidos filtrados<strong>{formatPrice(uniqueOrders.reduce((sum, order) => sum + order.amount, 0))} MZN</strong></span></div>
          </div>

          <div className="orders-results-panel">
            <div className="orders-results-heading"><h2>Lista de pedidos</h2><span role="status">{filteredOrders.length === 0 ? "0 itens" : `${start + 1}–${Math.min(start + PAGE_SIZE, filteredOrders.length)} de ${filteredOrders.length} itens`}</span></div>
            <div ref={tableRef} className="orders-table-scroll">
              <table className="orders-data-table" aria-label="Pedidos e itens">
                <thead><tr>{["Produto", "ID do pedido", "Cliente", "Data", "Qtd.", "Total do pedido (MZN)", "Pagamento", "Ações"].map((title) => <th scope="col" key={title}>{title}</th>)}</tr></thead>
                <tbody>
                  {visibleOrders.map((order) => (
                    <tr key={order.id}>
                      <td><div className="orders-product-cell"><span className="orders-product-image">{order.imageUrl ? <img src={order.imageUrl} alt="" loading="lazy" /> : <Package size={20} />}</span><span>{order.product}</span></div></td>
                      <td className="orders-id-cell">#{order.orderId}</td><td>{order.customer}</td><td className="orders-date-cell">{order.date}</td><td>{order.qty}</td><td className="orders-amount-cell">{order.price}</td>
                      <td><span className="orders-status-badge" data-status={order.rawStatus}>{STATUS_LABELS[order.rawStatus] || order.rawStatus || "Não informado"}</span></td>
                      <td><button className="orders-detail-button" aria-label={`Ver detalhes do pedido ${order.orderId}`} onClick={() => goToDetails(order.orderId)}>Detalhes <ArrowRight size={15} /></button></td>
                    </tr>
                  ))}
                  {visibleOrders.length === 0 && <tr><td colSpan={8} className="orders-empty">Nenhum pedido corresponde aos filtros selecionados.</td></tr>}
                </tbody>
              </table>
            </div>
            <nav className="orders-pagination" aria-label="Paginação de pedidos">
              <span>20 itens por página · Página {currentPage} de {pageCount}</span>
              <div><button aria-label="Página anterior de pedidos" disabled={currentPage === 1} onClick={() => setPage(currentPage - 1)}><ChevronLeft size={17} /></button><button aria-label="Página seguinte de pedidos" disabled={currentPage === pageCount} onClick={() => setPage(currentPage + 1)}><ChevronRight size={17} /></button></div>
            </nav>
          </div>
        </>
      )}
    </div>
  );
};

export default OrdersScreen;