import { useState } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, Check, Package, Pencil, Plus, Search } from "lucide-react";
import JibbitzFeedback from "../../component/JibbitzFeedback";
import { useJibbitzData } from "../../component/useJibbitzData";
import { JIBBITZ_STATUS, formatMoney, isInStore, matchesText } from "../../services/jibbitzAdmin";
import "../../assets/style/AdminProduto.css";
import "../../assets/style/AdminJibbitz.css";

export default function AdminJibbitz() {
  const { data, error, reload } = useJibbitzData("");
  const [selectedId, setSelectedId] = useState(null);
  const [category, setCategory] = useState("");
  const [status, setStatus] = useState("");
  const [search, setSearch] = useState("");
  const items = data || [];
  const categories = [...new Set(items.map(item => item.category_name).filter(Boolean))].sort();
  const visible = items.filter(item => (!category || item.category_name === category) &&
    (!status || item.status === status) && (matchesText(item.name, search) || matchesText(item.sku, search)));
  const selected = visible.find(item => item.jibbitz_id === selectedId) || visible[0];

  return <div className="admin-product-workspace product-catalog-page">
    <header className="product-page-heading product-heading-with-action">
      <div><p>CATÁLOGO / JIBBITZ</p><h1>Todos os jibbitz</h1><span>Consulte o catálogo e selecione um jibbitz para ver o resumo.</span></div>
      <Link className="product-primary-link" to="/admin/jibbitz/adicionar"><Plus size={18} /> Adicionar jibbitz</Link>
    </header>
    <JibbitzFeedback loading={!data} error={error} onRetry={reload} />
    {data && <>
      <div className="product-catalog-summary">
        <span><Package size={18} /> <strong>{items.length}</strong> jibbitz no catálogo</span>
        <span><strong>{items.filter(isInStore).length}</strong> visíveis na loja</span>
      </div>
      <div className="admin-produtos-container">
        <div className="product-list-section">
          <div className="product-catalog-toolbar">
            <label className="catalog-search-field"><Search size={18} aria-hidden="true" />
              <input type="search" className="input-busca" placeholder="Pesquisar por nome ou SKU..." aria-label="Pesquisar jibbitz"
                value={search} onChange={event => setSearch(event.target.value)} /></label>
            <select className="jibbitz-status-filter" aria-label="Filtrar por estado" value={status} onChange={event => setStatus(event.target.value)}>
              <option value="">Todos os estados</option>
              {Object.entries(JIBBITZ_STATUS).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
            </select>
            <span className="catalog-result-count" role="status">{visible.length} resultados</span>
          </div>
          <div className="product-filters">
            {["", ...categories].map(value => <button type="button" key={value} className={`filter-button ${category === value ? "ativo" : ""}`}
              aria-pressed={category === value} onClick={() => setCategory(value)}>{value || "Todas"}</button>)}
          </div>
          {visible.length === 0 && <p className="empty-message">{items.length ? "Nenhum jibbitz corresponde à pesquisa." : "Ainda não há jibbitz cadastrados."}</p>}
          <div className="product-list">
            {visible.map(item => {
              const active = selected.jibbitz_id === item.jibbitz_id;
              return <button type="button" key={item.jibbitz_id} className={`product-card ${active ? "selected-product" : ""}`}
                aria-pressed={active} onClick={() => setSelectedId(item.jibbitz_id)}>
                <span className="catalog-card-image">
                  {item.primary_image_url ? <img src={item.primary_image_url} alt="" loading="lazy" /> : <Package size={42} />}
                  {active && <span className="catalog-card-check"><Check size={15} /></span>}
                </span>
                <span className="catalog-card-category">{item.category_name || "Sem categoria"}</span>
                <span className="product-title">{item.name}</span>
                <span className="catalog-card-bottom">
                  <span className="catalog-card-price">{formatMoney(item.price)} MZN</span>
                  <span className="catalog-card-stock">{item.stock_quantity} em stock</span>
                </span>
              </button>;
            })}
          </div>
        </div>
        <div className="product-details-section">
          <div className="catalog-detail-heading"><h3>Jibbitz selecionado</h3><Package size={18} /></div>
          {!selected ? <p className="empty-message">Selecione um jibbitz no catálogo.</p> : <>
            <div className="catalog-detail-image">
              {selected.primary_image_url ? <img src={selected.primary_image_url} alt={selected.name} /> : <Package size={54} />}
            </div>
            <span className="catalog-card-category">Jibbitz #{selected.jibbitz_id}</span>
            <h2 className="catalog-detail-name">{selected.name}</h2>
            <p className="catalog-detail-price">{formatMoney(selected.price)} MZN</p>
            <dl className="catalog-detail-facts">
              <div><dt>Categoria</dt><dd>{selected.category_name || "Sem categoria"}</dd></div>
              <div><dt>Estado</dt><dd>{JIBBITZ_STATUS[selected.status]}</dd></div>
              <div><dt>Stock</dt><dd>{selected.stock_quantity} unidades</dd></div>
              <div><dt>Vendidos</dt><dd>{selected.units_sold} unidades</dd></div>
              <div><dt>Na loja</dt><dd>{isInStore(selected) ? "Visível" : "Oculto"}</dd></div>
            </dl>
            <div className="jibbitz-actions jibbitz-actions-stacked">
              <Link className="product-primary-link" to={`/admin/jibbitz/detalhe/${selected.jibbitz_id}`}>Ver detalhes <ArrowRight size={17} /></Link>
              <Link className="product-secondary-link" to={`/admin/jibbitz/editar/${selected.jibbitz_id}`}><Pencil size={16} /> Editar</Link>
            </div>
          </>}
        </div>
      </div>
    </>}
  </div>;
}
