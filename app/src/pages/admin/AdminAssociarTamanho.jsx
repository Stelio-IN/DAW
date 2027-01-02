import { notify } from '../../services/alerts';
import React, { useEffect, useMemo, useState } from 'react';
import { adminFetch as fetch } from '../../services/adminFetch';
import AssociationProductPicker from '../../component/AssociationProductPicker';
import { getAssociationProductImages } from '../../services/associationProductImages';
import '../../assets/style/AdminTamanhos.css';

const AdminCoresTamanhos = () => {
  const [produtos, setProdutos] = useState([]);
  const [produtoSelecionado, setProdutoSelecionado] = useState(null);
  const [coresProduto, setCoresProduto] = useState([]);
  const [coresSelecionada, setCorSelecionada] = useState('');
  const [sizes, setSizes] = useState([]);
  const [genders, setGenders] = useState([]);
  const [formData, setFormData] = useState({
    size_id: '',
    gender_id: '',
    stock_quantity: '',
    sku: '',
    price_override: '',
    cost_price: '',
  });

  /* ================== FETCH INICIAL ================== */
  useEffect(() => {
    fetchProdutos();
    fetchSizes();
    fetchGenders();
  }, []);

  const fetchProdutos = async () => {
    try {
      const res = await fetch('http://localhost:3005/api/product-colors/prod-info/');
      if (!res.ok) throw new Error('Não foi possível carregar os produtos e as imagens.');
      const data = await res.json();
      setProdutos(data);
    } catch (err) {
      console.error('Erro ao buscar produtos:', err);
    }
  };

  const fetchSizes = async () => {
    try {
      const res = await fetch('http://localhost:3005/api/sizes');
      const data = await res.json();
      setSizes(data);
    } catch (err) {
      console.error('Erro ao buscar tamanhos:', err);
    }
  };

  const fetchGenders = async () => {
    try {
      const res = await fetch('http://localhost:3005/api/gender');
      const data = await res.json();
      setGenders(data);
    } catch (err) {
      console.error('Erro ao buscar gêneros:', err);
    }
  };

  /* ================== SELECIONAR PRODUTO ================== */
  const handleProdutoClick = (produto) => {
    setProdutoSelecionado(produto);

    // Filtra todas as cores desse produto
    const coresDoProduto = produtos.filter((p) => p.product_id === produto.product_id);
    setCoresProduto(coresDoProduto);

    setCorSelecionada('');
  };

  /* ================== HANDLE INPUT ================== */
  const handleInputChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  /* ================== ENVIAR DADOS ================== */
  const handleSubmit = async () => {
    if (!produtoSelecionado || !coresSelecionada) {
      notify('Selecione um produto e uma cor.');
      return;
    }

    const payload = {
      product_color_id: coresSelecionada,
      size_id: formData.size_id,
      gender_id: formData.gender_id,
      stock_quantity: Number(formData.stock_quantity),
      sku: formData.sku,
      price_override: Number(formData.price_override) || null,
      cost_price: Number(formData.cost_price),
    };

    try {
      const res = await fetch('http://localhost:3005/api/product-color-size', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Erro ao criar SKU');

      notify('SKU criado com sucesso!', "success");
      setFormData({
        size_id: '',
        gender_id: '',
        stock_quantity: '',
        sku: '',
        price_override: '',
        cost_price: '',
      });

      fetchProdutos(); // atualizar lista de produtos
    } catch (err) {
      console.error('Erro ao criar SKU:', err);
      notify('Erro: ' + err.message, "error");
    }
  };

  const pickerProducts = useMemo(() => {
    const images = getAssociationProductImages(produtos);
    const grouped = new Map();
    for (const product of produtos) {
      if (!grouped.has(product.product_id)) {
        grouped.set(product.product_id, { source: product, stock: 0 });
      }
      grouped.get(product.product_id).stock += product.stock_quantity_total ?? 0;
    }
    return [...grouped.values()].map(({ source: p, stock }) => ({
      id: p.product_id,
      name: p.product_name,
      image: images.get(p.product_id),
      description: p.description,
      status: p.status,
      meta: `${p.price} MZN · ${stock} em stock`,
      source: p,
    }));
  }, [produtos]);

  /* ================== RENDER ================== */
  return (
    <div className="cores-tamanhos-container admin-product-workspace">
      <header className="product-page-heading">
        <p>CATÁLOGO / PRODUTOS</p>
        <h1>Associar tamanhos</h1>
        <span>Organize as variações, os códigos SKU e o stock de cada produto.</span>
      </header>

      <div className="association-panel">
        {/* ================== PRODUTOS ================== */}
        <div className="produtos-table-wrapper association-section association-picker">
          <h3><span className="product-step">1</span> Selecionar produto</h3>
          <p className="product-panel-note">Escolha um produto com cores para adicionar uma variação.</p>
          <AssociationProductPicker
            products={pickerProducts}
            selectedId={produtoSelecionado?.product_id}
            onSelect={handleProdutoClick}
          />
        </div>

        {/* ================== FORM + DIV CORES ================== */}
        {/* ================== FORM + DIV CORES ================== */}
<div className="form-div-section association-section">
  <div className="form-wrapper">
    <h3><span className="product-step">2</span> Adicionar variação</h3>
    <p className="product-panel-note">
      {produtoSelecionado?.product_name || 'Selecione primeiro um produto na lista.'}
    </p>

    <div className="form-grid">
      <div className="form-group">
        <label htmlFor="variation-color">Cor</label>
        <select id="variation-color" value={coresSelecionada} onChange={(e) => setCorSelecionada(e.target.value)}>
          <option value="">Selecione</option>
          {coresProduto.map((c) => (
            <option key={c.product_color_id} value={c.product_color_id}>
              {c.Color?.name} ({c.stock_quantity_total ?? 0} em stock)
            </option>
          ))}
        </select>
      </div>

      <div className="form-group">
        <label htmlFor="variation-size">Tamanho</label>
        <select id="variation-size" name="size_id" value={formData.size_id} onChange={handleInputChange}>
          <option value="">Selecione</option>
          {sizes.map((s) => (
            <option key={s.size_id} value={s.size_id}>{s.size}</option>
          ))}
        </select>
      </div>

      <div className="form-group">
        <label htmlFor="variation-gender">Gênero</label>
        <select id="variation-gender" name="gender_id" value={formData.gender_id} onChange={handleInputChange}>
          <option value="">Selecione</option>
          {genders.map((g) => (
            <option key={g.gender_id} value={g.gender_id}>{g.name}</option>
          ))}
        </select>
      </div>

      <div className="form-group">
        <label htmlFor="variation-stock">Stock</label>
        <input id="variation-stock" type="number" name="stock_quantity" value={formData.stock_quantity} onChange={handleInputChange} />
      </div>

      <div className="form-group">
        <label htmlFor="variation-sku">SKU</label>
        <input id="variation-sku" type="text" name="sku" value={formData.sku} onChange={handleInputChange} />
      </div>

      <div className="form-group">
        <label htmlFor="variation-price">Preço (override)</label>
        <input id="variation-price" type="number" min="0" step="0.01" placeholder="Preço base" name="price_override" value={formData.price_override} onChange={handleInputChange} />
      </div>

      <div className="form-group">
        <label htmlFor="variation-cost">Custo</label>
        <input id="variation-cost" type="number" name="cost_price" value={formData.cost_price} onChange={handleInputChange} />
      </div>
    </div>

    <button onClick={handleSubmit}>Salvar Variação</button>
  </div>

  {/* ================== DIV DE CORES ================== */}
  <div className="cores-stock-div">
    <h3>Cores do Produto e Stock</h3>
    {coresProduto.length === 0 ? (
      <p>Selecione um produto para ver as cores disponíveis.</p>
    ) : (
      <ul className="association-stock-list">
        {coresProduto.map((c) => (
          <li key={c.product_color_id}>
            <span className="color-dot" style={{ backgroundColor: c.Color?.hex_code || '#ccc' }} />
            <span className="association-product-name">{c.Color?.name}</span>
            <span className="association-stock-quantity">{c.stock_quantity_total ?? 0} em stock</span>
          </li>
        ))}
      </ul>
    )}
  </div>
</div>
      </div>
    </div>
  );
};

export default AdminCoresTamanhos;
