import { useState } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, Heart, Minus, Plus, ShoppingCart, Trash2 } from "lucide-react";
import { useFavorites } from "../../context/FavoritesContext";
import { money, productKey, productUrl } from "./customerDisplay";
import { EmptyList, ProductImage } from "./CustomerUI";
import useCartPrices from "./useCartPrices";

export default function Carrinho() {
  const [cart, setCart] = useState(() => (JSON.parse(localStorage.getItem("cart")) || [])
    .map(item => ({ ...item, quantity: Number(item.quantity) || 1 })));
  const { favorites, toggleFavorite } = useFavorites();
  const checkingPrices = useCartPrices(cart, setCart);
  if (checkingPrices) return <div className="cx-page" role="status">A actualizar os preços…</div>;
  const save = items => {
    setCart(items);
    localStorage.setItem("cart", JSON.stringify(items));
    window.dispatchEvent(new Event("cart-change"));
  };
  const change = (item, delta) => {
    const quantity = item.quantity + delta;
    if (quantity < 1 || (delta > 0 && quantity > item.stock_quantity)) return;
    save(cart.map(entry => entry === item ? { ...item, quantity } : entry));
  };
  const count = cart.reduce((sum, item) => sum + item.quantity, 0);
  const subtotal = cart.reduce((sum, item) => sum + (item.base_price ?? item.price) * item.quantity, 0);
  const total = cart.reduce((sum, item) => sum + item.price * item.quantity, 0);

  return <section className="cx-page">
    <div className="cx-wrap">
      <h1><ShoppingCart /> Carrinho <small>{count}</small></h1>
      {!cart.length ? <EmptyList icon={ShoppingCart} title="O seu carrinho está vazio"
        text="Escolha um par de Crocs ou descubra os novos Jibbitz." /> :
        <div className="cx-cart">
          <div className="cx-stack">
            {cart.map(item => {
              const saved = favorites.some(f => productKey(f) === productKey(item));
              return <article className="cx-item" key={item.cart_item_id}>
                <ProductImage src={item.image_url || item.primary_image_url} />
                <div>
                  <Link to={productUrl(item)}><h2>{item.name}</h2></Link>
                  <p>{item.type === "jibbitz" ? "Jibbitz" : [item.color, item.size && "Tamanho " + item.size, item.size_type, item.sku].filter(Boolean).join(" · ")}</p>
                  <p>{money(item.price)} / un.</p>
                  <b>{money(item.price * item.quantity)}</b>
                </div>
                <div className="cx-tools">
                  <div className="cx-step">
                    <button aria-label={"Diminuir quantidade de " + item.name} disabled={item.quantity <= 1} onClick={() => change(item,-1)}><Minus /></button>
                    <output>{item.quantity}</output>
                    <button aria-label={"Aumentar quantidade de " + item.name} disabled={item.quantity >= item.stock_quantity} onClick={() => change(item,1)}><Plus /></button>
                  </div>
                  <button aria-pressed={saved} aria-label={"Favorito " + item.name} onClick={() => toggleFavorite(item)}>
                    <Heart fill={saved ? "currentColor" : "none"} />
                  </button>
                  <button aria-label={"Remover " + item.name} onClick={() => save(cart.filter(entry => entry !== item))}><Trash2 /></button>
                </div>
              </article>;
            })}
          </div>
          <aside className="cx-summary">
            <h2>Resumo do pedido</h2>
            <div className="cx-row">Subtotal <b>{money(subtotal)}</b></div>
            {subtotal > total && <div className="cx-row cx-saving">Desconto <b>− {money(subtotal-total)}</b></div>}
            <div className="cx-row">Entrega <span>A calcular</span></div>
            <div className="cx-row cx-total" aria-live="polite">Total <b>{money(total)}</b></div>
            <Link className="cx-primary" to="/pagamento">Finalizar compra <ArrowRight /></Link>
            <Link className="cx-text" to="/loja">Continuar a comprar</Link>
          </aside>
        </div>}
    </div>
  </section>;
}
