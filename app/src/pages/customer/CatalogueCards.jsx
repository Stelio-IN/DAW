import { Heart, RefreshCw } from "lucide-react";
import { Link } from "react-router-dom";
import PropTypes from "prop-types";
import { useFavorites } from "../../context/FavoritesContext";
import { ProductImage } from "./CustomerUI";
import { itemName, itemPrice } from "./useCatalogue";
import { productKey, productUrl, money } from "./customerDisplay";

export default function CatalogueCards({ source, items = source.items, rail = false }) {
  const { favorites, toggleFavorite } = useFavorites();
  if (source.loading) return <p className="market-note" role="status">A carregar artigos…</p>;
  if (source.error) return <div className="market-note" role="alert">Não foi possível carregar os artigos.
    <button onClick={source.retry}><RefreshCw /> Tentar novamente</button></div>;
  if (!items.length) return <p className="market-note" role="status">Nenhum artigo encontrado.</p>;
  return <div className={rail ? "market-rail" : "market-grid"}>
    {items.map(item => {
      const saved = favorites.some(f => productKey(f) === productKey(item));
      const colors = Array.isArray(item.colors) ? [...new Map(item.colors.map(c => [c.color_id, c])).values()] : [];
      return <article className="cx-card" key={productKey(item)}>
        <Link to={productUrl(item)}>
          <ProductImage src={item.primary_image_url} />
          <h2>{itemName(item)}</h2>
          <div className="market-price">
            <b>{money(itemPrice(item))}</b>
            {item.promo_price != null && item.promo_price < Number(item.base_price) && <s>{money(item.base_price)}</s>}
          </div>
          {item.promotion_name && <small>{item.promotion_name}</small>}
          {!!colors.length && <div className="market-colors">
            {colors.slice(0,6).map(c => <i key={c.color_id} title={c.name} style={{ backgroundColor: c.hex_code }} />)}
            {colors.length > 6 && <small>+{colors.length - 6}</small>}
          </div>}
        </Link>
        <button className="cx-icon" aria-label={"Favorito " + itemName(item)} aria-pressed={saved}
          onClick={() => toggleFavorite(item)}><Heart fill={saved ? "currentColor" : "none"} /></button>
      </article>;
    })}
  </div>;
}
CatalogueCards.propTypes = {
  source: PropTypes.shape({ items: PropTypes.array, loading: PropTypes.bool, error: PropTypes.bool, retry: PropTypes.func }).isRequired,
  items: PropTypes.array,
  rail: PropTypes.bool,
};
