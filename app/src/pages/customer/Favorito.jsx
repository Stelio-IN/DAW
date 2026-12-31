import { Link } from "react-router-dom";
import { ArrowUpRight, Heart } from "lucide-react";
import { useFavorites } from "../../context/FavoritesContext.jsx";
import { EmptyList, ProductImage } from "./CustomerUI";
import { money, productKey, productUrl } from "./customerDisplay";

export default function Favoritos() {
  const { favorites, toggleFavorite } = useFavorites();
  return <section className="cx-page">
    <div className="cx-wrap">
      <h1><Heart /> Favoritos <small>{favorites.length}</small></h1>
      {!favorites.length ? <EmptyList icon={Heart} title="Ainda não tem favoritos"
        text="Toque no coração de um artigo para o guardar aqui." /> :
        <div className="cx-grid">
          {favorites.map(item => {
            const name = item.product_name || item.name;
            const src = item.primary_image_url || item.image_url || item.images?.[0]?.image_url || item.colors?.[0]?.images?.[0]?.image_url;
            return <article className="cx-card" key={productKey(item)}>
              <Link to={productUrl(item)}>
                <ProductImage src={src} />
                <span className="cx-tag">{item.jibbitz_id ? "Jibbitz" : "Calçado"}</span>
                <h2>{name}</h2>
                <div className="cx-row"><b>{money(item.base_price ?? item.price)}</b><ArrowUpRight /></div>
              </Link>
              <button className="cx-icon" aria-label={"Remover dos favoritos " + name} title="Remover dos favoritos"
                onClick={() => toggleFavorite(item)}><Heart fill="currentColor" /></button>
            </article>;
          })}
        </div>}
    </div>
  </section>;
}
