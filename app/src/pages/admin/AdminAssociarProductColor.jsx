import { notify } from '../../services/alerts';
import React, { useEffect, useState } from 'react';
import { adminFetch as fetch } from '../../services/adminFetch';
import AssociationProductPicker from '../../component/AssociationProductPicker';
import '../../assets/style/AdminCoresProduto.css';

const AdminCoresProduto = () => {
  const [produtos, setProdutos] = useState([]);
  const [cores, setCores] = useState([]);
  const [produtoSelecionado, setProdutoSelecionado] = useState('');
  const [corSelecionada, setCorSelecionada] = useState('');
  const [stock, setStock] = useState('');
  const [coresProduto, setCoresProduto] = useState([]);

  /* ================= FETCH INICIAL ================= */
  useEffect(() => {
    fetchProdutos();
    fetchCores();
  }, []);

  const fetchProdutos = async () => {
    try {
      console.log('[LOG] Buscando produtos...');
      const res = await fetch('http://localhost:3005/api/products');
      const data = await res.json();
      console.log('[LOG] Produtos recebidos:', data);
      setProdutos(data);
    } catch (err) {
      console.error('[ERROR] Erro ao buscar produtos:', err);
    }
  };

  const fetchCores = async () => {
    try {
      console.log('[LOG] Buscando cores...');
      const res = await fetch('http://localhost:3005/api/colors');
      const data = await res.json();
      console.log('[LOG] Cores recebidas:', data);
      setCores(data);
    } catch (err) {
      console.error('[ERROR] Erro ao buscar cores:', err);
    }
  };

  /* ================= FETCH CORES DO PRODUTO ================= */
  const fetchCoresProduto = async (product_id) => {
    if (!product_id) return;
    try {
      console.log(`[LOG] Buscando cores do produto ${product_id}...`);
      const res = await fetch(
        `http://localhost:3005/api/product-colors/prod/${product_id}`
      );
      const data = await res.json();
      console.log('[LOG] Dados recebidos do produto:', data);

      const arrayData = Array.isArray(data) ? data : [data];

      if (arrayData.length === 0) {
        notify('Este produto ainda não possui cores associadas!');
      }

      console.log('[LOG] coresProduto setadas:', arrayData);
      setCoresProduto(arrayData);
    } catch (err) {
      console.error('[ERROR] Erro ao buscar cores do produto:', err);
      setCoresProduto([]);
    }
  };

  /* ================= ASSOCIAR COR AO PRODUTO ================= */
  const associarCor = async () => {
    if (!produtoSelecionado || !corSelecionada) {
      notify('Selecione produto e cor');
      return;
    }

    try {
      console.log('[LOG] Associando cor...');
      console.log('Produto selecionado:', produtoSelecionado);
      console.log('Cor selecionada:', corSelecionada);
      console.log('Stock:', stock);

      const res = await fetch('http://localhost:3005/api/product-colors/', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          product_id: produtoSelecionado,
          color_id: corSelecionada,
         
        }),
      });

      const data = await res.json();
      console.log('[LOG] Resposta do POST:', data);

      if (!res.ok) throw new Error(data.error || 'Erro ao associar cor');

      setCorSelecionada('');
      setStock('');
      fetchCoresProduto(produtoSelecionado);
      notify('Cor associada com sucesso!', "success");
    } catch (err) {
      console.error('[ERROR] Erro ao associar cor:', err);
      notify('Erro ao associar cor: ' + err.message, "error");
    }
  };

  /* ================= HANDLE CLIQUE NA TABELA ================= */
  const handleProdutoClick = (produto) => {
    console.log('[LOG] Produto clicado:', produto);
    setProdutoSelecionado(produto.product_id);
    fetchCoresProduto(produto.product_id);
  };

  /* ================= RENDER ================= */
  return (
  <div className="cores-produto-container admin-product-workspace">
    <header className="product-page-heading">
      <p>CATÁLOGO / PRODUTOS</p>
      <h1>Associar cores</h1>
      <span>Selecione um produto e organize as cores disponíveis na loja.</span>
    </header>

    <div className="association-panel">
      {/* Coluna esquerda - Produtos */}
      <div className="produtos-col association-section association-picker">
        <h3><span className="product-step">1</span> Selecionar produto</h3>
        <p className="product-panel-note">Clique num artigo para gerir as suas cores.</p>
        <AssociationProductPicker
          products={produtos.map((p) => ({
            id: p.product_id, name: p.name, image: p.primary_image_url, status: p.status, source: p,
          }))}
          selectedId={produtoSelecionado}
          onSelect={handleProdutoClick}
        />
      </div>

      {/* Coluna direita - Detalhes e ações */}
      <div className="detalhes-col association-section">
        <h3><span className="product-step">2</span> Associar cor</h3>
        <div className="produto-selecionado">
          <span>
            {produtos.find((p) => p.product_id === produtoSelecionado)?.name || 'Nenhum produto selecionado'}
          </span>
        </div>

        <p className="product-panel-note">Escolha uma cor e indique o stock, se necessário.</p>
        <div className="form-associar">
          <div>
            <label htmlFor="associate-product-color">Cor</label>
            <select
              id="associate-product-color"
              value={corSelecionada}
              onChange={(e) => setCorSelecionada(e.target.value)}
            >
              <option value="">Selecione</option>
              {cores.map((c) => (
                <option key={c.color_id} value={c.color_id}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="associate-color-stock">Stock (opcional)</label>
            <input
              id="associate-color-stock"
              type="number"
              value={stock}
              onChange={(e) => setStock(e.target.value)}
              placeholder="Quantidade em stock"
            />
          </div>

          <button onClick={associarCor}>Associar Cor</button>
        </div>

        <h3>Cores Associadas</h3>
        {coresProduto.length === 0 ? (
          <div className="empty-message">
            Este produto ainda não possui cores associadas.
          </div>
        ) : (
          <ul className="association-color-list" aria-label="Cores associadas">
            {coresProduto.map((cp) => (
              <li key={cp.product_color_id}>
                <span className="association-color-swatch" style={{ backgroundColor: cp.Color?.hex_code || '#ccc' }} />
                <span className="association-product-copy">
                  <span className="association-product-name">{cp.Color?.name || 'Não definido'}</span>
                  <span className="association-product-meta">{cp.Color?.hex_code || '-'}</span>
                </span>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  </div>
);
};

export default AdminCoresProduto;
