import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { ChevronDown, Package, RefreshCw, ShoppingBag } from "lucide-react";
import { getToken, clearUser } from "../../services/userStorage.js";
import { EmptyList, ProductImage } from "./CustomerUI";
import { money } from "./customerDisplay";

const states = { PAID: "Pago", PENDING: "Pendente", CANCELLED: "Cancelado", REFUNDED: "Reembolsado", FAILED: "Falhou", SHIPPED: "Enviado", DELIVERED: "Entregue" };

export default function HistoricoCompras() {
  const [orders, setOrders] = useState(null);
  const [error, setError] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const navigate = useNavigate();

  useEffect(() => {
    const controller = new AbortController();
    const token = getToken();
    async function load() {
      try {
        const response = await fetch("http://localhost:3005/api/orderitems/orders/my", {
          headers: { Authorization: "Bearer " + token }, signal: controller.signal,
        });
        if (response.status === 401 && getToken() === token) {
          clearUser();
          navigate("/login", { state: { from: "/minhasCompras" }, replace: true });
          return;
        }
        if (!response.ok) throw new Error();
        const data = await response.json();
        if (!Array.isArray(data)) throw new Error();
        setOrders(data);
      } catch {
        if (!controller.signal.aborted) setError(true);
      }
    }
    load();
    return () => controller.abort();
  }, [navigate, attempt]);

  return <section className="cx-page">
    <div className="cx-wrap">
      <h1><ShoppingBag /> Minhas compras</h1>
      {error ? <div className="cx-empty" role="alert">
        <p>Não foi possível carregar as compras.</p>
        <button className="cx-primary" onClick={() => { setError(false); setAttempt(attempt + 1); }}><RefreshCw /> Tentar novamente</button>
      </div> : !orders ? <p role="status">A carregar compras…</p> :
        !orders.length ? <EmptyList icon={Package} title="Ainda não há compras" text="Os seus pedidos vão aparecer aqui." /> :
        <div className="cx-stack">
          {orders.map(order => {
            const items = [...(order.items?.products || []), ...(order.items?.jibbitz || [])];
            const status = order.status || order.payment_status;
            return <details key={order.order_id} className="cx-order">
              <summary>
                <span><b>Pedido #{order.order_id}</b><br />{new Date(order.order_date).toLocaleDateString("pt-MZ")}</span>
                <span className="cx-badge">{states[status] || status}</span>
                <b>{money(order.total_amount)}</b><ChevronDown />
              </summary>
              {items.map(item => {
                const accessory = item.jibbitz_id != null;
                const total = accessory ? (Number(item.total_promo_price) > 0 ? item.total_promo_price : item.total_base_price)
                  : Number(item.total_com_promocao) > 0 ? item.total_com_promocao : item.total_sem_promocao ?? item.unit_price * item.quantity;
                return <article className="cx-item" key={(accessory ? "j" : "p") + item.order_item_id}>
                  <ProductImage src={item.primary_image_url} />
                  <div>
                    <h2>{item.product_name || item.jibbitz_name}</h2>
                    <p>{[item.color_name, item.size && "Tamanho " + item.size].filter(Boolean).join(" · ")}</p>
                    <p>{item.quantity} × {money(total / item.quantity)}</p>
                  </div>
                  <b>{money(total)}</b>
                </article>;
              })}
              {!items.length && <p>Detalhes dos artigos indisponíveis.</p>}
            </details>;
          })}
        </div>}
    </div>
  </section>;
}
