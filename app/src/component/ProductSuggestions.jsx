import { useEffect, useRef, useState } from "react";
import PropTypes from "prop-types";
import { Link } from "react-router-dom";
import { FiArrowLeft, FiArrowRight } from "react-icons/fi";
import "../assets/style/catalogo.css";

const ProductSuggestions = ({ type, currentID }) => {
  const isJibbitz = type === "jibbitz";
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const trackRef = useRef(null);
  const title = isJibbitz ? "Sugestões de Jibbitz" : "Sugestões de produtos";

  useEffect(() => {
    const controller = new AbortController();
    const idKey = isJibbitz ? "jibbitz_id" : "product_id";
    setLoading(true);
    setError("");
    setItems([]);
    trackRef.current?.scrollTo({ left: 0, behavior: "instant" });

    const loadSuggestions = async () => {
      try {
        const response = await fetch(
          isJibbitz
            ? "http://localhost:3005/api/jibbitz/jibs/"
            : "http://localhost:3005/api/products/pr",
          { signal: controller.signal },
        );
        if (!response.ok) throw new Error("Não foi possível carregar as sugestões.");
        const data = await response.json();
        if (!Array.isArray(data) || data.some((item) => !item || item[idKey] == null)) {
          throw new Error("Resposta inválida ao carregar as sugestões.");
        }
        if (!controller.signal.aborted) {
          setItems(data.filter((item) => String(item[idKey]) !== String(currentID)));
        }
      } catch (err) {
        if (controller.signal.aborted) return;
        console.error("Erro ao carregar sugestões:", err);
        setError(err.message);
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    };

    loadSuggestions();
    return () => controller.abort();
  }, [isJibbitz, currentID]);

  const scrollCarousel = (direction) => {
    const track = trackRef.current;
    const card = track?.querySelector(".product");
    if (card) {
      track.scrollBy({
        left: direction * (card.getBoundingClientRect().width + 20),
        behavior: "smooth",
      });
    }
  };

  return (
    <div className={`main product-suggestions ${isJibbitz ? "home-jibbitz-carousel" : "home-product-carousel"}`}>
      <header>
        <h2>{title}</h2>
        <div className="jibbitz-carousel-controls">
          <button
            type="button"
            aria-label={isJibbitz ? "Jibbitz anteriores" : "Produtos anteriores"}
            disabled={!items.length}
            onClick={() => scrollCarousel(-1)}
          >
            <FiArrowLeft size={24} />
          </button>
          <button
            type="button"
            aria-label={isJibbitz ? "Próximos Jibbitz" : "Próximos produtos"}
            disabled={!items.length}
            onClick={() => scrollCarousel(1)}
          >
            <FiArrowRight size={24} />
          </button>
        </div>
      </header>
      <section ref={trackRef} aria-label={`Carrossel de ${title.toLowerCase()}`} aria-busy={loading}>
        {loading ? (
          <p role="status">A carregar sugestões...</p>
        ) : error ? (
          <p role="alert">{error}</p>
        ) : items.length === 0 ? (
          <p>Não há outras sugestões disponíveis neste momento.</p>
        ) : items.map((item) => {
          const id = isJibbitz ? item.jibbitz_id : item.product_id;
          const name = isJibbitz ? item.name : item.product_name;
          const isPromo = isJibbitz && Number(item.is_on_promotion) === 1;
          const basePrice = Number(isJibbitz ? item.base_price : item.price);
          const price = isPromo ? Number(item.promo_price) : basePrice;
          return (
            <div className={`product product-card ${isJibbitz ? "jibbitz-card" : ""}`} key={id}>
              <picture>
                <img src={item.primary_image_url} alt={name} loading="lazy" />
              </picture>
              <div className="detail">
                <p><small>{name}</small></p>
                <samp>
                  {isPromo && <del>{basePrice.toLocaleString("pt-MZ", { style: "currency", currency: "MZN" })}</del>}
                  <span>{price.toLocaleString("pt-MZ", { style: "currency", currency: "MZN" })}</span>
                </samp>
              </div>
              <div className="button">
                {!isJibbitz && Array.isArray(item.colors) && (
                  <div className="colors">
                    {item.colors.map((color, index) => (
                      <div
                        key={color.product_color_id ?? index}
                        className="color-box"
                        style={{ backgroundColor: color.hex_code }}
                        title={color.name}
                      />
                    ))}
                  </div>
                )}
                <Link
                  className="product-button product-card-link"
                  to={`/${isJibbitz ? "jibbitz" : "produto"}/detalhes/${id}`}
                  aria-label={`Ver detalhes de ${name}`}
                >
                  ver mais
                </Link>
              </div>
            </div>
          );
        })}
      </section>
    </div>
  );
};

ProductSuggestions.propTypes = {
  type: PropTypes.oneOf(["product", "jibbitz"]).isRequired,
  currentID: PropTypes.oneOfType([PropTypes.number, PropTypes.string]).isRequired,
};

export default ProductSuggestions;
