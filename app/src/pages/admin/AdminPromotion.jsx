import { confirmAction } from '../../services/alerts';
import { useEffect, useState } from 'react';
import { adminFetch as fetch } from '../../services/adminFetch';
import '../../assets/style/AdminPromotions.css';
import { Check, Plus, Search, Tag, Trash2 } from 'lucide-react';

const API = 'http://localhost:3005/api';

const AdminPromotions = () => {
  const [promotions, setPromotions] = useState([]);
  const [productPromotions, setProductPromotions] = useState([]);
  const [products, setProducts] = useState([]);

  const [selectedPromotion, setSelectedPromotion] = useState(null);
  const [catalog, setCatalog] = useState([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [productId, setProductId] = useState('');
  const [colorId, setColorId] = useState('');
  const [sizeId, setSizeId] = useState('');
  const [level, setLevel] = useState('product');
  const [associationError, setAssociationError] = useState('');
  const [associating, setAssociating] = useState(false);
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
    try {
      const responses = await Promise.all([
        fetch(`${API}/product-promotions`),
        fetch(`${API}/product-product-promotions`),
        fetch(`${API}/product-colors/prod-info`),
        fetch(`${API}/products`),
      ]);
      if (responses.some(response => !response.ok)) throw new Error('Não foi possível carregar as promoções e produtos.');
      const [p1, p2, p3, p4] = await Promise.all(responses.map(response => response.json()));
      setPromotions(p1);
      setProductPromotions(p2);
      setProducts(p3);
      setCatalog(p4);
    } catch (error) {
      console.error(error);
      setAssociationError('Não foi possível carregar as promoções e produtos.');
    }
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
      p.product_color_id === a.product_color_id ||
      p.Sizes?.some(sz => sz.product_color_size_id === a.product_color_size_id)
    );

    return found?.product_name || '—';
  };

  /* ================= CRUD ================= */

  const savePromotion = async () => {
    const method = selectedPromotion ? 'PUT' : 'POST';
    const url = selectedPromotion
      ? `${API}/product-promotions/${selectedPromotion.promotion_id}`
      : `${API}/product-promotions`;

    try {
      const response = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form),
      });
      if (!response.ok) throw new Error('Não foi possível guardar a promoção.');
      resetForm();
      await loadAll();
    } catch (error) {
      console.error(error);
      setAssociationError('Não foi possível guardar a promoção.');
    }
  };

  const deletePromotion = async (id) => {
    if (!await confirmAction('Eliminar promoção?')) return;
    try {
      const response = await fetch(`${API}/product-promotions/${id}`, { method: 'DELETE' });
      if (!response.ok) throw new Error('Não foi possível eliminar a promoção.');
      resetForm();
      await loadAll();
    } catch (error) {
      console.error(error);
      setAssociationError('Não foi possível eliminar a promoção.');
    }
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

  const associatePromotion = async (event) => {
    event.preventDefault();
    const id = level === 'product' ? productId : level === 'color' ? colorId : sizeId;
    if (!selectedPromotion || !id) {
      setAssociationError('Selecione a promoção e o produto, cor ou tamanho que pretende associar.');
      return;
    }
    const key = level === 'product' ? 'product_id' : level === 'color' ? 'product_color_id' : 'product_color_size_id';
    if (currentAssociations.some(association => Number(association[key]) === Number(id))) {
      setAssociationError('Esta associação já existe nesta promoção.');
      return;
    }
    setAssociating(true);
    setAssociationError('');
    try {
      const response = await fetch(`${API}/product-product-promotions`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ promotion_id: selectedPromotion.promotion_id, [key]: Number(id) }),
      });
      if (!response.ok) throw new Error('Não foi possível associar.');
      await loadAll();
    } catch (error) {
      console.error(error);
      setAssociationError('Não foi possível associar. Verifique a ligação e tente novamente.');
    } finally {
      setAssociating(false);
    }
  };

  const removeAssociation = async (id) => {
    try {
      const response = await fetch(`${API}/product-product-promotions/${id}`, { method: 'DELETE' });
      if (!response.ok) throw new Error('Não foi possível remover a associação.');
      await loadAll();
    } catch (error) {
      console.error(error);
      setAssociationError('Não foi possível remover a associação.');
    }
  };

  /* ================= FILTERS ================= */

  const currentAssociations = productPromotions.filter(
    p => p.promotion_id === selectedPromotion?.promotion_id
  );

  /* ================= UI ================= */
  const matchingProducts = catalog.filter(product =>
    product.name.toLocaleLowerCase('pt').includes(searchTerm.trim().toLocaleLowerCase('pt'))
  );
  const availableColors = products.filter(product => String(product.product_id) === productId);
  const chosenColor = availableColors.find(color => String(color.product_color_id) === colorId);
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
          {associationError && <p className="orders-feedback orders-feedback-error" role="alert">{associationError}</p>}
          {selectedPromotion && <form className="promotion-associate-form" onSubmit={associatePromotion}>
            <h4>Associar produto, cor ou tamanho</h4>
            <label>Pesquisar produto<input type="search" value={searchTerm} onChange={event => setSearchTerm(event.target.value)} placeholder="Nome do produto" /></label>
            <label>Produto<select value={productId} onChange={event => { setProductId(event.target.value); setColorId(''); setSizeId(''); }}><option value="">Selecione um produto</option>{matchingProducts.map(product => <option key={product.product_id} value={product.product_id}>{product.name}</option>)}</select></label>
            <label>Aplicar a<select value={level} onChange={event => { setLevel(event.target.value); setColorId(''); setSizeId(''); }}><option value="product">Produto inteiro</option><option value="color">Cor específica</option><option value="size">Tamanho específico</option></select></label>
            {level !== 'product' && <label>Cor<select value={colorId} onChange={event => { setColorId(event.target.value); setSizeId(''); }}><option value="">Selecione uma cor</option>{availableColors.map(color => <option key={color.product_color_id} value={color.product_color_id}>{color.Color.name}</option>)}</select></label>}
            {level === 'size' && <label>Tamanho<select value={sizeId} onChange={event => setSizeId(event.target.value)}><option value="">Selecione um tamanho</option>{(chosenColor?.Sizes || []).map(size => <option key={size.product_color_size_id} value={size.product_color_size_id}>{size.size} {size.sku ? `(${size.sku})` : ''}</option>)}</select></label>}
            <button type="submit" disabled={associating}><Plus size={16} /> {associating ? 'A associar...' : 'Associar à promoção'}</button>
          </form>}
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
