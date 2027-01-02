import { Fragment, useState } from "react";
import { Link } from "react-router-dom";
import { AlertTriangle, Boxes, ChevronDown, Package, Search, Wallet } from "lucide-react";
import JibbitzFeedback from "../../component/JibbitzFeedback";
import JibbitzStockForm from "../../component/JibbitzStockForm";
import { useJibbitzData } from "../../component/useJibbitzData";
import { JIBBITZ_STATUS, LOW_STOCK, formatMoney, matchesText } from "../../services/jibbitzAdmin";
import "../../assets/style/AdminGestaoProdutos.css";
import "../../assets/style/AdminJibbitz.css";

const FILTERS = [
  ["all", "Todos", () => true],
  ["low", `Críticos (1 a ${LOW_STOCK})`, item => item.stock_quantity > 0 && item.stock_quantity <= LOW_STOCK],
  ["empty", "Sem stock", item => item.stock_quantity <= 0],
];

export default function AdminJibbitzStock() {
  const { data, error, reload } = useJibbitzData("");
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("all");
  const [openId, setOpenId] = useState(null);
  const items = data || [];
  const count = key => items.filter(FILTERS.find(([name]) => name === key)[2]).length;
  const visible = items
    .filter(item => FILTERS.find(([name]) => name === filter)[2](item) && (matchesText(item.name, search) || matchesText(item.sku, search)))
    .sort((a, b) => a.stock_quantity - b.stock_quantity || a.name.localeCompare(b.name, "pt"));

  return <div className="produto-dashboard admin-stock-page">
    <header className="product-page-heading">
      <p>CATÁLOGO / JIBBITZ</p><h1>Stock de jibbitz</h1><span>Registe entradas e saídas e veja o que precisa de reposição.</span>
    </header>
    <JibbitzFeedback loading={!data} error={error} onRetry={reload} />
    {data && <>
      <div className="kpi-produtos-grid">
        {[
          [Boxes, "Unidades em stock", items.reduce((sum, item) => sum + item.stock_quantity, 0)],
          [Wallet, "Valor do stock ao custo", `${formatMoney(items.reduce((sum, item) => sum + item.stock_quantity * Number(item.cost_price), 0))} MZN`],
          [AlertTriangle, "Stock crítico", count("low")],
          [Package, "Sem stock", count("empty")],
        ].map(([Icon, title, value]) => <div className="kpi-produto-card" key={title}>
          <div className="kpi-produto-icon"><Icon size={20} /></div>
          <div><p className="kpi-produto-title">{title}</p><p className="kpi-produto-value">{value}</p></div>
        </div>)}
      </div>
      <div className="stock-workspace">
        <div className="stock-toolbar">
          <div><h2>Inventário de jibbitz</h2><p>Os artigos com menos stock aparecem primeiro.</p></div>
          <label className="stock-search"><Search size={17} aria-hidden="true" /><input type="search" aria-label="Pesquisar no stock" placeholder="Nome ou SKU..." value={search} onChange={event => setSearch(event.target.value)} /></label>
        </div>
        <div className="tab-items jibbitz-tabs" aria-label="Filtrar por nível de stock">
          {FILTERS.map(([key, label]) => <button type="button" key={key} className={filter === key ? "active" : ""} aria-pressed={filter === key} onClick={() => setFilter(key)}>{label}</button>)}
        </div>
        <div className="stock-table-scroll">
          <table className="stock-data-table" aria-label="Stock de jibbitz">
            <thead><tr>{["Jibbitz", "SKU", "Estado", "Custo", "Preço", "Stock", "Ações"].map(title => <th scope="col" key={title}>{title}</th>)}</tr></thead>
            <tbody>
              {visible.map(item => {
                const open = openId === item.jibbitz_id;
                return <Fragment key={item.jibbitz_id}>
                  <tr>
                    <td><div className="stock-product-cell"><span className="stock-thumb">{item.primary_image_url ? <img src={item.primary_image_url} alt="" loading="lazy" /> : <Package size={20} />}</span>
                      <span><strong><Link className="jibbitz-name-link" to={`/admin/jibbitz/detalhe/${item.jibbitz_id}`}>{item.name}</Link></strong><small>{item.category_name || "Sem categoria"}</small></span></div></td>
                    <td>{item.sku || "—"}</td><td>{JIBBITZ_STATUS[item.status]}</td>
                    <td>{formatMoney(item.cost_price)} MZN</td><td>{formatMoney(item.price)} MZN</td>
                    <td><span className={item.stock_quantity <= LOW_STOCK ? "stock-critical-value" : "stock-count"}>{item.stock_quantity} unidades</span></td>
                    <td><button type="button" className="stock-detail-button" aria-expanded={open} aria-label={`Atualizar stock de ${item.name}`}
                      onClick={() => setOpenId(open ? null : item.jibbitz_id)}>Atualizar <ChevronDown size={15} /></button></td>
                  </tr>
                  {open && <tr className="jibbitz-stock-row"><td colSpan={7}>
                    <JibbitzStockForm key={`${item.sku}-${item.cost_price}`} item={item} onSaved={reload} />
                  </td></tr>}
                </Fragment>;
              })}
              {visible.length === 0 && <tr><td colSpan={7} className="stock-empty">Nenhum jibbitz encontrado.</td></tr>}
            </tbody>
          </table>
        </div>
      </div>
    </>}
  </div>;
}
