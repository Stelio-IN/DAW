import { useEffect, useMemo, useRef, useState } from 'react';
import PropTypes from 'prop-types';
import { Check, ChevronLeft, ChevronRight, Package, Search } from 'lucide-react';

const PAGE_SIZE = 10;
const normalizeSearch = (value) =>
  String(value).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLocaleLowerCase('pt');

export default function AssociationProductPicker({ products, selectedId, onSelect, noun = "produto" }) {
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('');
  const [sort, setSort] = useState('name-asc');
  const [page, setPage] = useState(1);
  const listRef = useRef(null);

  const statuses = useMemo(
    () => [...new Set(products.map((product) => product.status).filter(Boolean))].sort(),
    [products]
  );

  const filteredProducts = useMemo(() => {
    const query = normalizeSearch(search.trim());
    const idQuery = query.replace(/^#/, '');
    const filtered = products.filter((product) =>
      (!status || product.status === status) &&
      (!query || normalizeSearch(product.name).includes(query) ||
        (idQuery && String(product.id).includes(idQuery)))
    );

    return filtered.sort((a, b) => sort === 'id-desc'
      ? b.id - a.id
      : a.name.localeCompare(b.name, 'pt', { numeric: true }) * (sort === 'name-desc' ? -1 : 1));
  }, [products, search, status, sort]);

  const pageCount = Math.max(1, Math.ceil(filteredProducts.length / PAGE_SIZE));
  const currentPage = Math.min(page, pageCount);
  const start = (currentPage - 1) * PAGE_SIZE;
  const visibleProducts = filteredProducts.slice(start, start + PAGE_SIZE);

  useEffect(() => {
    listRef.current?.scrollTo({ top: 0 });
  }, [currentPage, search, status, sort]);

  return (
    <div className="association-product-picker">
      <label className="association-search">
        <Search size={17} aria-hidden="true" />
        <input
          type="search"
          aria-label="Pesquisar produtos por nome ou ID"
          placeholder="Pesquisar por nome ou ID..."
          value={search}
          onChange={(event) => { setSearch(event.target.value); setPage(1); }}
        />
      </label>

      <div className="association-filters">
        <label>
          Estado
          <select
            aria-label="Filtrar produtos por estado"
            value={status}
            onChange={(event) => { setStatus(event.target.value); setPage(1); }}
          >
            <option value="">Todos os estados</option>
            {statuses.map((value) => <option key={value} value={value}>{value}</option>)}
          </select>
        </label>
        <label>
          Ordenação
          <select
            aria-label="Ordenar produtos"
            value={sort}
            onChange={(event) => { setSort(event.target.value); setPage(1); }}
          >
            <option value="name-asc">Nome: A–Z</option>
            <option value="name-desc">Nome: Z–A</option>
            <option value="id-desc">ID decrescente</option>
          </select>
        </label>
      </div>

      <div className="association-result-summary">
        <span role="status" aria-live="polite">
          {filteredProducts.length === 0 ? '0 resultados' :
            `${start + 1}–${Math.min(start + PAGE_SIZE, filteredProducts.length)} de ${filteredProducts.length}`}
          {' '}({products.length} {noun === "produto" ? "produtos" : noun})
        </span>
        {(search || status) && (
          <button
            type="button"
            className="association-clear"
            onClick={() => { setSearch(''); setStatus(''); setPage(1); }}
          >
            Limpar filtros
          </button>
        )}
      </div>

      {visibleProducts.length === 0 ? (
        <p className="empty-message">
          {products.length === 0 ? `Nenhum ${noun} disponível.` :
            `Nenhum ${noun} corresponde à pesquisa e aos filtros.`}
        </p>
      ) : (
        <ul ref={listRef} className="association-product-list" aria-label="Produtos disponíveis">
          {visibleProducts.map((product) => (
            <li key={product.id}>
              <button
                type="button"
                className="association-product-option"
                aria-pressed={selectedId === product.id}
                onClick={() => onSelect(product.source)}
              >
                <span className="association-product-thumb">
                  {product.image ? <img src={product.image} alt="" loading="lazy" /> : <Package size={22} />}
                </span>
                <span className="association-product-copy">
                  <span className="association-product-name">{product.name}</span>
                  {product.description && <span className="association-product-description">{product.description}</span>}
                  <span className="association-product-meta">{noun === 'produto' ? 'Produto' : 'Jibbitz'} #{product.id}</span>
                  {product.meta && <span className="association-product-meta">{product.meta}</span>}
                  {product.status && <span className={`status-badge ${product.status}`}>{product.status}</span>}
                </span>
                {selectedId === product.id && <Check className="association-check" size={18} />}
              </button>
            </li>
          ))}
        </ul>
      )}

      <nav className="association-pagination" aria-label="Paginação de produtos">
        <button
          type="button"
          aria-label="Página anterior de produtos"
          disabled={currentPage === 1}
          onClick={() => setPage(currentPage - 1)}
        >
          <ChevronLeft size={16} />
        </button>
        <span>Página {currentPage} de {pageCount}</span>
        <button
          type="button"
          aria-label="Página seguinte de produtos"
          disabled={currentPage === pageCount}
          onClick={() => setPage(currentPage + 1)}
        >
          <ChevronRight size={16} />
        </button>
      </nav>
    </div>
  );
}

AssociationProductPicker.propTypes = {
  products: PropTypes.arrayOf(PropTypes.shape({
    id: PropTypes.oneOfType([PropTypes.number, PropTypes.string]).isRequired,
    name: PropTypes.string.isRequired,
    image: PropTypes.string,
    status: PropTypes.string,
    description: PropTypes.string,
    meta: PropTypes.string,
    source: PropTypes.object.isRequired,
  })).isRequired,
  selectedId: PropTypes.oneOfType([PropTypes.number, PropTypes.string]),
  onSelect: PropTypes.func.isRequired,
  noun: PropTypes.oneOf(['produto', 'jibbitz']),
};
