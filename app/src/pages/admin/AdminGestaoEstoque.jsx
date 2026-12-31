import React, { useEffect, useState } from "react";
import { adminFetch as fetch } from "../../services/adminFetch";
import {
  FiBox,
  FiTrendingUp,
  FiAlertTriangle,
  FiList
} from "react-icons/fi";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer
} from "recharts";
import "../../assets/style/AdminGestaoProdutos.css";
import { useNavigate } from "react-router-dom";
import { ArrowRight, Search } from "lucide-react";



const AdminGestaoProdutos = () => {
const [totalProdutos, setTotalProdutos] = useState(0);
const [estoqueTotal, setEstoqueTotal] = useState(0);
const [totalCategorias, setTotalCategorias] = useState(0);
const [semEstoque, setSemEstoque] = useState(0);
const [produtosSemEstoque, setProdutosSemEstoque] = useState([]);
const [estoquePorCor, setEstoquePorCor] = useState([]);
const [estoqueCritico, setEstoqueCritico] = useState([]);
const [search, setSearch] = useState("");
const navigate = useNavigate();
// Produtos cadastrados
useEffect(() => {
  const fetchProdutos = async () => {
    try {
      const response = await fetch("http://localhost:3005/api/products");
      const produtos = await response.json();
      setTotalProdutos(produtos.length);
    } catch (error) {
      console.error("Erro ao carregar produtos:", error);
    }
  };

  fetchProdutos();
}, []);

// Estoque Total
useEffect(() => {
  const buscarEstoqueTotal = async () => {
    try {
      const res = await fetch("http://localhost:3005/api/products/estoque/total");
      const data = await res.json();
      setEstoqueTotal(data.totalEstoque || 0);
    } catch (error) {
      console.error("Erro ao buscar estoque total:", error);
    }
  };

  buscarEstoqueTotal();
}, []);

// Produtos Sem Estoque 
useEffect(() => {
  const buscarSemEstoque = async () => {
    try {
      const res = await fetch("http://localhost:3005/api/products/estoque/zero");
      const data = await res.json();
      setSemEstoque(data.semEstoque || 0);
    } catch (error) {
      console.error("Erro ao buscar Sem estoque :", error);
    }
  };

  buscarSemEstoque();
}, []);

// Categorias Cadastradas
 useEffect(() => {
    const fetchCategories = async () => {
      try {
        const response = await fetch("http://localhost:3005/api/categories");
        if (response.ok) {
          const data = await response.json();
          setTotalCategorias(data.length);
        } else {
          console.error("Erro ao buscar categorias");
        }
      } catch (error) {
        console.error("Erro:", error);
      }
    };

    fetchCategories();
  }, []); 

  // Produtos (cor) sem estoque
  useEffect(() => {
  const carregarProdutosSemEstoque = async () => {
    try {
      const res = await fetch("http://localhost:3005/api/products/produto/Semestoque");
      const json = await res.json();
      setProdutosSemEstoque(json);
    } catch (err) {
      console.error("Erro ao buscar produtos sem estoque:", err);
    }
  };

  carregarProdutosSemEstoque();
}, []);

// Estoque do produto por cor  
useEffect(() => {
  const fetchEstoquePorCor = async () => {
    try {
      const res = await fetch("http://localhost:3005/api/products/produto/estoque-por-cor");
      const json = await res.json();
      setEstoquePorCor(json);
    } catch (err) {
      console.error("Erro ao buscar estoque por cor:", err);
    }
  };

  fetchEstoquePorCor();
}, []);

// Produto estoque critico
useEffect(() => {
  const fetchProdutoEstoqueCritico = async () => {
    try {
      const res = await fetch("http://localhost:3005/api/products/produto/estoque-critico");
      const json = await res.json();
      setEstoqueCritico(json);
    } catch (err) {
      console.error("Erro ao buscar estoque por cor:", err);
    }
  };

  fetchProdutoEstoqueCritico();
}, []);


  const query = search.trim().toLocaleLowerCase("pt");
  const filteredStock = estoquePorCor.filter((product) => product.product_name.toLocaleLowerCase("pt").includes(query));
  const criticalRows = estoqueCritico
    .filter((product) => product.name.toLocaleLowerCase("pt").includes(query))
    .flatMap((product) => (product.colors || []).flatMap((color) =>
      (color.sizes || []).map((size) => ({ product, color, size }))));
  const openStock = (id) => navigate(`/admin/produto/estoque-produto/${id}`);

  return (
    <div className="produto-dashboard admin-stock-page">
      <header className="product-page-heading">
        <p>CATÁLOGO / ESTOQUE</p><h1>Visão geral do estoque</h1>
        <span>Acompanhe as quantidades disponíveis e identifique os artigos que precisam de reposição.</span>
      </header>

      <div className="kpi-produtos-grid">
        {[
          { icon: <FiBox />, title: "Produtos Cadastrados", value: totalProdutos },
          { icon: <FiTrendingUp />, title: "Estoque Total", value: estoqueTotal },
          { icon: <FiAlertTriangle />, title: "Produtos Sem Estoque", value: semEstoque },
          { icon: <FiList />, title: "Categorias", value: totalCategorias }
        ].map((kpi, idx) => (
          <div className="kpi-produto-card" key={idx}>
            <div className="kpi-produto-icon">{kpi.icon}</div>
            <div>
              <p className="kpi-produto-title">{kpi.title}</p>
              <p className="kpi-produto-value">{kpi.value}</p>
            </div>
          </div>
        ))}
      </div>

      <div className="stock-workspace">
        <div className="stock-toolbar">
          <div><h2>Inventário de produtos</h2><p>Selecione um artigo para gerir as cores e os tamanhos.</p></div>
          <label className="stock-search"><Search size={17} aria-hidden="true" /><input type="search" aria-label="Pesquisar no estoque" placeholder="Pesquisar produto..." value={search} onChange={(event) => setSearch(event.target.value)} /></label>
        </div>
        <div className="stock-section-heading"><h3>Estoque por produto e cor</h3><span>{filteredStock.length} produtos</span></div>
        <div className="stock-table-scroll">
          <table className="stock-data-table" aria-label="Estoque por produto e cor">
            <thead><tr>{["Produto", "Cores disponíveis", "Preço base", "Ações"].map((title) => <th scope="col" key={title}>{title}</th>)}</tr></thead>
            <tbody>
              {filteredStock.map((item) => <tr key={item.product_id} onClick={() => openStock(item.product_id)}>
                <td><div className="stock-product-cell"><span className="stock-thumb">{item.primary_image_url ? <img src={item.primary_image_url} alt="" loading="lazy" /> : <FiBox />}</span><span><strong>{item.product_name}</strong><small>Produto #{item.product_id}</small></span></div></td>
                <td><span className="stock-count">{item.total_cores ?? 0} cores</span></td><td>{Number(item.price).toFixed(2)} MZN</td>
                <td><button className="stock-detail-button" aria-label={`Gerir estoque de ${item.product_name}`} onClick={(event) => { event.stopPropagation(); openStock(item.product_id); }}>Gerir estoque <ArrowRight size={15} /></button></td>
              </tr>)}
              {filteredStock.length === 0 && <tr><td colSpan={4} className="stock-empty">Nenhum produto encontrado.</td></tr>}
            </tbody>
          </table>
        </div>
        <div className="stock-section-heading stock-critical-heading"><h3><FiAlertTriangle /> Estoque crítico</h3><span>{criticalRows.length} variações</span></div>
        <p className="stock-section-note">Variações que necessitam de atenção para reposição.</p>
        <div className="stock-table-scroll">
          <table className="stock-data-table stock-critical-table" aria-label="Estoque crítico">
            <thead><tr>{["Produto", "Cor", "Tamanho", "Preço base", "Estoque", "Ações"].map((title) => <th scope="col" key={title}>{title}</th>)}</tr></thead>
            <tbody>
              {criticalRows.map(({ product, color, size }) => <tr key={size.product_color_size_id} onClick={() => openStock(product.product_id)}>
                <td><div className="stock-product-cell"><span className="stock-thumb">{color.images?.[0] ? <img src={color.images[0]} alt="" loading="lazy" /> : <FiBox />}</span><strong>{product.name}</strong></div></td>
                <td>{color.color_name}</td><td>{size.size}</td><td>{Number(product.price).toFixed(2)} MZN</td><td><span className="stock-critical-value">{size.stock_quantity} unidades</span></td>
                <td><button className="stock-detail-button" aria-label={`Gerir variação ${size.size} de ${product.name}`} onClick={(event) => { event.stopPropagation(); openStock(product.product_id); }}>Gerir estoque <ArrowRight size={15} /></button></td>
              </tr>)}
              {criticalRows.length === 0 && <tr><td colSpan={6} className="stock-empty">Nenhuma variação com estoque crítico encontrada.</td></tr>}
            </tbody>
          </table>
        </div>
      </div>

    </div>
  );
};

export default AdminGestaoProdutos;
