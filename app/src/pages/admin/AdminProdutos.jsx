import { useEffect, useState } from "react";
import { adminFetch as fetch } from "../../services/adminFetch";
import { Link, useNavigate } from "react-router-dom";
import { ArrowRight, Check, Package, Plus, Search } from "lucide-react";
import "../../assets/style/AdminProduto.css";

export default function AdminProdutos() {
  const [produtos, setProdutos] = useState([]);
  const [produtoSelecionado, setProdutoSelecionado] = useState(null);
  const [filtro, setFiltro] = useState("All");
  const [pesquisa, setPesquisa] = useState("");
  const navigate = useNavigate();
  const categorias = ["All", ...new Set(produtos.map((p) => p.category_name).filter(Boolean))];

  useEffect(() => {
    fetch("http://localhost:3005/api/products/pr")
      .then((response) => response.json())
      .then((data) => {
        setProdutos(data);
        if (data.length > 0) setProdutoSelecionado(data[0]);
      })
      .catch((error) => console.error("Erro ao buscar produtos:", error));
  }, []);

  const produtosFiltrados = produtos.filter((p) =>
    (filtro === "All" || p.category_name === filtro) &&
    p.product_name.toLocaleLowerCase("pt").includes(pesquisa.trim().toLocaleLowerCase("pt"))
  );

  //Funcao para ir para detalhes do produto
  const goToDetails = (IdProduct) => {
    navigate(`/admin/produto/detalhe/${IdProduct}`);
  };
  return (
    <div className="admin-product-workspace product-catalog-page">
      <header className="product-page-heading product-heading-with-action">
        <div>
        <p>CATÁLOGO / PRODUTOS</p>
        <h1>Todos os produtos</h1>
        <span>Consulte o catálogo e selecione um produto para ver os detalhes.</span>
        </div>
        <Link className="product-primary-link" to="/admin/produto/adicionar"><Plus size={18} /> Adicionar produto</Link>
      </header>
      <div className="product-catalog-summary">
        <span><Package size={18} /> <strong>{produtos.length}</strong> produtos no catálogo</span>
        <span>Selecione um cartão para consultar o artigo</span>
      </div>
    <div className="admin-produtos-container">
      {/* Lado esquerdo: lista de produtos */}
      <div className="product-list-section">
        <div className="product-catalog-toolbar">
          <label className="catalog-search-field">
          <Search size={18} aria-hidden="true" />
          <input
            type="search"
            placeholder="Pesquisar produto..."
            aria-label="Pesquisar produto"
            className="input-busca"
            value={pesquisa}
            onChange={(event) => setPesquisa(event.target.value)}
          />
          </label>
          <span className="catalog-result-count">{produtosFiltrados.length} resultados</span>
        </div>

        <div className="product-filters">
          {categorias.map((cat) => (
            <button
              key={cat}
              className={`filter-button ${filtro === cat ? "ativo" : ""}`}
              aria-pressed={filtro === cat}
              onClick={() => setFiltro(cat)}
            >
              {cat === "All" ? "Todos" : cat}
            </button>
          ))}
        </div>

        {produtosFiltrados.length === 0 && <p className="empty-message">Nenhum produto corresponde à pesquisa.</p>}
        <div className="product-list">
          {produtosFiltrados.map((prod) => (
            <button
              type="button"
              key={prod.product_id}
              className={`product-card ${produtoSelecionado?.product_id === prod.product_id ? "selected-product" : ""}`}
              aria-pressed={produtoSelecionado?.product_id === prod.product_id}
              onClick={() => setProdutoSelecionado(prod)}
            >
              <span className="catalog-card-image">
                {prod.primary_image_url ? <img src={prod.primary_image_url} alt="" loading="lazy" /> : <Package size={42} />}
                {produtoSelecionado?.product_id === prod.product_id && <span className="catalog-card-check"><Check size={15} /></span>}
              </span>
              <span className="catalog-card-category">{prod.category_name || "Produto"}</span>
              <span className="product-title">{prod.product_name}</span>
              <span className="catalog-card-bottom">
                <span className="catalog-card-price">{prod.price} MZN</span>
                <span className="catalog-card-stock">{prod.stock_quantity ?? 0} em stock</span>
              </span>

              <span className="colors">
                {Array.isArray(prod.colors) &&
                  prod.colors
                    .filter((color) => color.hex_code)
                    .map((color, index) => (
                      <span
                        key={index}
                        className="color-box"
                        style={{ backgroundColor: color.hex_code }}
                        title={color.name}
                      />
                    ))}
              </span>
            </button>
          ))}
        </div>
      </div>

      {/* Lado direito: detalhes do produto */}
      <div className="product-details-section">
        <div className="catalog-detail-heading"><h3>Produto selecionado</h3><Package size={18} /></div>
        <p className="product-panel-note">Resumo do artigo selecionado no catálogo.</p>
        {produtoSelecionado && (
          <>
            <div className="catalog-detail-image">
              {produtoSelecionado.primary_image_url ? <img src={produtoSelecionado.primary_image_url} alt={produtoSelecionado.product_name} /> : <Package size={54} />}
            </div>
            <span className="catalog-card-category">Produto #{produtoSelecionado.product_id}</span>
            <h2 className="catalog-detail-name">{produtoSelecionado.product_name}</h2>
            <p className="catalog-detail-price">{produtoSelecionado.price} MZN</p>
            <dl className="catalog-detail-facts">
              <div><dt>Categoria</dt><dd>{produtoSelecionado.category_name || produtoSelecionado.name || "Sem categoria"}</dd></div>
              <div><dt>Stock</dt><dd>{produtoSelecionado.stock_quantity ?? 0} unidades</dd></div>
            </dl>
            <div className="catalog-detail-description"><h3>Descrição</h3><p>{produtoSelecionado.description || "Sem descrição."}</p></div>
            <div className="cores">
              <div className="colors_2">
                {Array.isArray(produtoSelecionado.colors) &&
                  produtoSelecionado.colors
                    .filter((color) => color.hex_code)
                    .map((color, index) => (
                      <div
                        key={index}
                        className="color-box"
                        style={{ backgroundColor: color.hex_code }}
                        title={color.name}
                      />
                    ))}
              </div>
              <button
                onClick={() => goToDetails(produtoSelecionado.product_id)} id="btn_detail"
              >
                Ver Detalhes do Produto <ArrowRight size={17} />
              </button>
            </div>
          </>
        )}
        {!produtoSelecionado && <p className="empty-message">Selecione um produto no catálogo.</p>}
      </div>
    </div>
    </div>
  );
}
