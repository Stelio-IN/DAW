import React, { useEffect, useState } from 'react';
import '../../assets/style/AdminPromotions.css';
import { Check, Plus, Search, Tag, Trash2 } from 'lucide-react';

const API = 'http://localhost:3005/api';

const AdminPromotions = () => {
  const [promotions, setPromotions] = useState([]);
  const [productPromotions, setProductPromotions] = useState([]);
  const [products, setProducts] = useState([]);

  const [selectedPromotion, setSelectedPromotion] = useState(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [filteredProduct, setFilteredProduct] = useState(null);
  const [promotionSearch, setPromotionSearch] = useState('');

  const [form, setForm] = useState({
    name: '',
    description: '',
    discount_percentage: '',
    start_date: '',
    end_date: '',
    promo_stock_limit: '',
  });

  useEffect(() => {
    loadAll();
  }, []);

  const loadAll = async () => {
    const [p1, p2, p3] = await Promise.all([
      fetch(`${API}/product-promotions`).then(r => r.json()),
      fetch(`${API}/product-product-promotions`).then(r => r.json()),
      fetch(`${API}/product-colors/prod-info`).then(r => r.json()),
    ]);

    setPromotions(p1);
    setProductPromotions(p2);
    setProducts(p3);
  };

  /* ================= HELPERS ================= */

  const getPromotionLevel = (a) => {
    if (a.product_color_size_id) return 'Tamanho';
    if (a.product_color_id) return 'Cor';
    return 'Produto';
  };

  const getProductName = (a) => {
    if (a.product_name) return a.product_name;

    const found = products.find(p =>
      p.product_colors?.some(pc =>
        pc.product_color_id === a.product_color_id ||
        pc.Sizes?.some(sz => sz.product_color_size_id === a.product_color_size_id)
      )
    );

    return found?.product_name || '—';
  };

  /* ================= CRUD ================= */

  const savePromotion = async () => {
    const method = selectedPromotion ? 'PUT' : 'POST';
    const url = selectedPromotion
      ? `${API}/product-promotions/${selectedPromotion.promotion_id}`
      : `${API}/product-promotions`;

    await fetch(url, {
      method,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(form),
    });

    resetForm();
    loadAll();
  };

  const deletePromotion = async (id) => {
    if (!window.confirm('Eliminar promoção?')) return;
    await fetch(`${API}/product-promotions/${id}`, { method: 'DELETE' });
    resetForm();
    loadAll();
  };

  const resetForm = () => {
    setSelectedPromotion(null);
    setForm({
      name: '',
      description: '',
      discount_percentage: '',
      start_date: '',
      end_date: '',
      promo_stock_limit: '',
    });
  };

  const associatePromotion = async (item, level) => {
    if (!selectedPromotion) return alert('Selecione uma promoção');

    await fetch(`${API}/product-product-promotions`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        promotion_id: selectedPromotion.promotion_id,
        product_id: item.product_id,
        product_color_id: level !== 'product' ? item.product_color_id : null,
        product_color_size_id: level === 'size' ? item.product_color_size_id : null,
      }),
    });

    loadAll();
  };

  const removeAssociation = async (id) => {
    await fetch(`${API}/product-product-promotions/${id}`, { method: 'DELETE' });
    loadAll();
  };

  /* ================= FILTERS ================= */

  const currentAssociations = productPromotions.filter(
    p => p.promotion_id === selectedPromotion?.promotion_id
  );

  const handleSearch = (term) => {
    setSearchTerm(term);
    if (!term) return setFilteredProduct(null);

    const found = products.find(p =>
      p.product_name.toLowerCase().includes(term.toLowerCase())
    );

    setFilteredProduct(found || null);
  };

  /* ================= UI ================= */
  const visiblePromotions = promotions.filter(p => p.name.toLocaleLowerCase('pt').includes(promotionSearch.trim().toLocaleLowerCase('pt')));
  const dateInputValue = (value) => {
    if (!value) return '';
    const date = new Date(value);
    return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}T${String(date.getHours()).padStart(2, '0')}:${String(date.getMinutes()).padStart(2, '0')}`;
  };

  return (
    <div className="admin-promotions-container admin-promotion-page">
      <header className="product-page-heading product-heading-with-action">
        <div><p>CATÁLOGO / PROMOÇÕES</p><h1>Gestão de promoções</h1><span>Organize as campanhas, os descontos e os produtos associados num só lugar.</span></div>
        <button className="promotion-new-button" onClick={resetForm}><Plus size={17} /> Nova promoção</button>
      </header>
      <div className="promotion-workspace">
        <div className="promotion-picker">
          <div className="promotion-section-heading"><h2>Campanhas</h2><span>{promotions.length}</span></div>
          <label className="promotion-search"><Search size={17} aria-hidden="true" /><input type="search" aria-label="Pesquisar promoções" placeholder="Pesquisar campanha..." value={promotionSearch} onChange={event => setPromotionSearch(event.target.value)} /></label>
          <ul className="promotion-list">
            {visiblePromotions.map(p => <li key={p.promotion_id}>
              <button className="promotion-option" aria-pressed={selectedPromotion?.promotion_id === p.promotion_id} onClick={() => { setSelectedPromotion(p); setForm(p); }}>
                <span className="promotion-discount"><Tag size={17} />{p.discount_percentage}%</span>
                <span className="promotion-option-copy"><strong>{p.name}</strong><small>{new Date(p.start_date).toLocaleDateString('pt-PT')} — {new Date(p.end_date).toLocaleDateString('pt-PT')}</small></span>
                {selectedPromotion?.promotion_id === p.promotion_id && <Check size={17} />}
              </button>
              <button className="promotion-remove" aria-label={`Eliminar promoção ${p.name}`} onClick={() => deletePromotion(p.promotion_id)}><Trash2 size={16} /></button>
            </li>)}
          </ul>
          {visiblePromotions.length === 0 && <p className="empty-message">Nenhuma promoção encontrada.</p>}
        </div>
        <div className="promotion-editor">
          <div className="promotion-section-heading"><div><h2>{selectedPromotion ? 'Editar promoção' : 'Nova promoção'}</h2><p>{selectedPromotion ? selectedPromotion.name : 'Defina os dados da nova campanha.'}</p></div></div>
          <div className="promotion-fields">
            <label className="promotion-full-field">Nome<input value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} placeholder="Ex.: Campanha de verão" /></label>
            <label className="promotion-full-field">Descrição<textarea value={form.description} onChange={e => setForm({ ...form, description: e.target.value })} placeholder="Descreva a campanha..." rows={3} /></label>
            <label>Desconto (%)<input type="number" value={form.discount_percentage} onChange={e => setForm({ ...form, discount_percentage: e.target.value })} /></label>
            <label>Limite de stock<input type="number" value={form.promo_stock_limit ?? ''} onChange={e => setForm({ ...form, promo_stock_limit: e.target.value })} /></label>
            <label>Início<input type="datetime-local" value={dateInputValue(form.start_date)} onChange={e => setForm({ ...form, start_date: e.target.value })} /></label>
            <label>Fim<input type="datetime-local" value={dateInputValue(form.end_date)} onChange={e => setForm({ ...form, end_date: e.target.value })} /></label>
          </div>
          <div className="promotion-save-row"><button onClick={savePromotion}><Check size={17} /> Salvar promoção</button></div>
          <div className="promotion-associations">
          <div className="promotion-section-heading"><h3>Produtos associados</h3><span>{currentAssociations.length} associações</span></div>
          {!selectedPromotion ? (
            <p className="hint">Selecione uma promoção</p>
          ) : currentAssociations.length === 0 ? (
            <p className="hint">Nenhum produto associado</p>
          ) : (
            <ul className="promotion-associated-list">
              {currentAssociations.map(a => <li key={a.id}>
                <span className="promotion-associated-copy"><strong>{getProductName(a)}</strong><small>Cor: {a.color_name || '—'} · Tamanho: {a.size || '—'}</small></span>
                <span className="level-badge">{getPromotionLevel(a)}</span>
                <button className="promotion-remove" aria-label={`Remover associação de ${getProductName(a)}`} onClick={() => removeAssociation(a.id)}><Trash2 size={16} /></button>
              </li>)}
            </ul>
          )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default AdminPromotions;
