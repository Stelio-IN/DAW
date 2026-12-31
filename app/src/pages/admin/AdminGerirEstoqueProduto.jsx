import { useEffect, useState } from "react";
import { adminFetch as fetch } from "../../services/adminFetch";
import { Link, useParams } from "react-router-dom";
import { ArrowLeft, Check, Package, Search } from "lucide-react";
import "../../assets/style/AdminGerirEstoqueProduto.css";

const totalStock = (color) => (color.sizes || []).reduce(
  (total, size) => total + Number(size.stock_quantity), 0
);

export default function AdminProdutoDetalhe() {
  const { id } = useParams();
  const [produto, setProduto] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [updates, setUpdates] = useState({});
  const [selectedColorId, setSelectedColorId] = useState(null);
  const [colorSearch, setColorSearch] = useState("");
  const [savingId, setSavingId] = useState(null);
  const [feedback, setFeedback] = useState(null);
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    setUpdates({});
    setSelectedColorId(null);
    setColorSearch("");
    setFeedback(null);
  }, [id]);

  useEffect(() => {
    const controller = new AbortController();
    const fetchProduto = async () => {
      setLoading(true);
      setError("");
      try {
        const res = await fetch(
          `http://localhost:3005/api/products/Produto/buscar-nome/${id}`,
          { signal: controller.signal }
        );
        if (!res.ok) throw new Error("Produto não encontrado");
        const data = await res.json();
        setProduto(data);
      } catch (err) {
        if (controller.signal.aborted) return;
        console.error("Erro ao buscar produto:", err);
        setError(err.message);
        setProduto(null);
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    };
    fetchProduto();
    return () => controller.abort();
  }, [id, reloadKey]);

  const colors = produto?.colors || [];
  const selectedColor = colors.find(color => color.product_color_id === selectedColorId) || colors[0];
  const visibleColors = colors.filter(color =>
    color.color_name.toLocaleLowerCase("pt").includes(colorSearch.trim().toLocaleLowerCase("pt"))
  );
  const pendingCount = Object.keys(updates).length;

  const changeSize = (sizeId, field, value) => {
    setUpdates(prev => ({ ...prev, [sizeId]: { ...prev[sizeId], [field]: value } }));
    setFeedback(null);
  };

  const atualizarTamanho = async (size) => {
    const sizeId = size.product_color_size_id;
    const draft = updates[sizeId];
    if (!draft || savingId !== null) return;
    const payload = {};
    if (draft.add_stock !== undefined) {
      payload.add_stock = Number(draft.add_stock);
      if (!Number.isInteger(payload.add_stock) || payload.add_stock < 0) {
        setFeedback({ type: "error", message: "Introduza uma quantidade inteira igual ou superior a zero." });
        return;
      }
    }
    if (draft.price_override !== undefined) {
      payload.price_override = Number(draft.price_override) === 0 ? null : Number(draft.price_override);
      if (payload.price_override !== null && (!Number.isFinite(payload.price_override) || payload.price_override < 0)) {
        setFeedback({ type: "error", message: "Introduza um preço válido igual ou superior a zero." });
        return;
      }
    }

    setSavingId(sizeId);
    setFeedback(null);
    try {
      const response = await fetch(`http://localhost:3005/api/product-color-size/${sizeId}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      if (!response.ok) throw new Error("Erro ao atualizar");
      setFeedback({ type: "success", message: `Tamanho ${size.size} da cor ${selectedColor.color_name} atualizado com sucesso.` });
      setUpdates(prev => {
        const next = { ...prev };
        delete next[sizeId];
        return next;
      });
      setReloadKey(prev => prev + 1);
    } catch (err) {
      console.error(err);
      setFeedback({ type: "error", message: "Erro ao atualizar. As alterações foram mantidas para tentar novamente." });
    } finally {
      setSavingId(null);
    }
  };

  return (
    <div className="admin-product-stock">
      <header className="product-page-heading product-heading-with-action">
        <div><p>CATÁLOGO / ESTOQUE DO PRODUTO</p><h1>{!loading && produto ? produto.name : "Estoque do produto"}</h1><span>Selecione uma cor para gerir os tamanhos, as quantidades e os preços.</span></div>
        <Link className="product-secondary-link" to="/admin/produto/estoque-visao-geral"><ArrowLeft size={17} /> Estoque geral</Link>
      </header>
      {feedback && <p className={`orders-feedback ${feedback.type === "error" ? "orders-feedback-error" : "product-stock-success"}`} role={feedback.type === "error" ? "alert" : "status"}>{feedback.message}</p>}
      {loading ? <p role="status" className="empty-message">Carregando detalhes do produto...</p> :
        error || !produto ? <div><p role="alert" className="orders-feedback orders-feedback-error">{error || "Produto não encontrado"}</p><button onClick={() => setReloadKey(prev => prev + 1)}>Tentar novamente</button></div> :
        <div className="product-stock-workspace">
          <div className="product-stock-summary">
            <dl>
              <div><dt>Estado</dt><dd><span className="product-stock-status" data-status={produto.status}>{produto.status}</span></dd></div>
              <div><dt>Categoria / Gênero</dt><dd>{produto.category_name} · {produto.gender_name}</dd></div>
              <div><dt>Preço base</dt><dd>{produto.price} MZN</dd></div>
              <div><dt>Estoque total</dt><dd>{colors.reduce((total, color) => total + totalStock(color), 0)} unidades</dd></div>
            </dl>
            {produto.description && <p>{produto.description}</p>}
          </div>
          {colors.length === 0 ? <p className="empty-message">Este produto ainda não possui cores associadas.</p> :
            <div className="product-stock-body">
              <aside className="product-stock-picker" aria-label="Cores do produto">
                <div className="product-stock-section-heading"><h2>Cores do produto</h2><span>{colors.length}</span></div>
                <label className="product-stock-search"><Search size={17} aria-hidden="true" /><input type="search" aria-label="Pesquisar cores" placeholder="Pesquisar cor..." value={colorSearch} onChange={event => setColorSearch(event.target.value)} /></label>
                <div className="product-stock-color-list">
                  {visibleColors.map(color => <button key={color.product_color_id} className="product-stock-color-option" aria-label={`Selecionar cor ${color.color_name}`} aria-pressed={selectedColor.product_color_id === color.product_color_id} onClick={() => setSelectedColorId(color.product_color_id)}>
                    <i className="product-stock-swatch" style={{ backgroundColor: color.hex_code }} />
                    <span><strong>{color.color_name}</strong><small>{(color.sizes || []).length} tamanhos · {totalStock(color)} unidades</small></span>
                    {selectedColor.product_color_id === color.product_color_id && <Check size={17} />}
                  </button>)}
                  {visibleColors.length === 0 && <p className="empty-message">Nenhuma cor encontrada.</p>}
                </div>
                {pendingCount > 0 && <p className="product-stock-pending">{pendingCount} variações com alterações por guardar. Pode alternar entre as cores sem perder os valores.</p>}
              </aside>
              <div className="product-stock-editor" aria-label={`Estoque da cor ${selectedColor.color_name}`}>
                <div className="product-stock-section-heading">
                  <h2><i className="product-stock-swatch" style={{ backgroundColor: selectedColor.hex_code }} />{selectedColor.color_name}</h2>
                  <span>{totalStock(selectedColor)} unidades disponíveis</span>
                </div>
                <div className="product-stock-images">
                  {(selectedColor.images || []).length > 0 ? selectedColor.images.map((image, index) => <img key={`${selectedColor.product_color_id}-${index}`} src={image} alt={`${produto.name} — ${selectedColor.color_name}, imagem ${index + 1}`} />) :
                    <span className="product-stock-no-image"><Package size={22} /> Sem imagens desta cor</span>}
                </div>
                <p className="product-stock-note">A quantidade adicionada soma ao estoque atual. Deixe o preço específico vazio para usar o preço base.</p>
                {(selectedColor.sizes || []).length === 0 ? <p className="empty-message">Esta cor ainda não possui tamanhos.</p> :
                  <div className="stock-table-scroll">
                    <table className="stock-data-table product-stock-table" aria-label={`Tamanhos e estoque de ${selectedColor.color_name}`}>
                      <thead><tr><th>Tamanho / Tipo</th><th>SKU</th><th>Disponível</th><th>Adicionar</th><th>Custo</th><th>Preço específico</th><th>Ação</th></tr></thead>
                      <tbody>{selectedColor.sizes.map(size => {
                        const sizeId = size.product_color_size_id;
                        const draft = updates[sizeId];
                        return <tr key={sizeId}>
                          <td><strong>{size.size}</strong><small className="product-stock-size-type">{size.size_type}</small></td>
                          <td>{size.sku || "—"}</td>
                          <td><span className={Number(size.stock_quantity) === 0 ? "stock-critical-value" : "stock-count"}>{size.stock_quantity}</span></td>
                          <td><input type="number" min="0" step="1" aria-label={`Adicionar estoque ao tamanho ${size.size} da cor ${selectedColor.color_name}`} placeholder="0" disabled={savingId !== null} value={draft?.add_stock ?? ""} onChange={event => changeSize(sizeId, "add_stock", event.target.value)} /></td>
                          <td>{size.cost_price} MZN</td>
                          <td><input type="number" min="0" step="any" aria-label={`Preço específico do tamanho ${size.size} da cor ${selectedColor.color_name}`} placeholder="Preço base" disabled={savingId !== null} value={draft?.price_override !== undefined ? draft.price_override : size.price_override ?? ""} onChange={event => changeSize(sizeId, "price_override", event.target.value)} /></td>
                          <td><button className="product-stock-save" disabled={!draft || savingId !== null} aria-label={`Atualizar tamanho ${size.size} da cor ${selectedColor.color_name}`} onClick={() => atualizarTamanho(size)}><Check size={16} />{savingId === sizeId ? "A guardar..." : "Atualizar"}</button></td>
                        </tr>;
                      })}</tbody>
                    </table>
                  </div>}
              </div>
            </div>}
        </div>}
    </div>
  );
}
