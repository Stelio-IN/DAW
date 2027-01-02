import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowLeft, ArrowRight, Check, ChevronDown, CircleCheck, CreditCard, Globe, Info, Mailbox, MapPin, MapPinned, Package, Pencil, Phone, ShoppingBag, Truck, UserRound } from "lucide-react";
import { getToken } from "../../services/userStorage";
import { notify } from "../../services/alerts";
import { EmptyList, ProductImage } from "./CustomerUI";
import { money } from "./customerDisplay";
import useCartPrices from "./useCartPrices";
import PayPalButton from "./Paypal";
import paypal from "../../assets/img/paypal-logo.png";
import mpesa from "../../assets/img/mpesa.png";
import emola from "../../assets/img/emola.png";
import "../../assets/style/pagamento.css";

const methods = [
  ["mpesa", "M-Pesa", mpesa],
  ["emola", "e-Mola", emola],
  ["card", "Cartão", null],
  ["paypal", "PayPal", paypal],
];

const fields = [
  ["first_name", "Nome", "Primeiro nome", "given-name", UserRound, 75],
  ["last_name", "Apelido", "Último nome", "family-name", UserRound, 74],
  ["phone", "Telefone", "+258 84 000 0000", "tel", Phone, 20],
  ["country", "País", "Moçambique", "country-name", Globe, 100],
  ["address1", "Endereço", "Bairro, rua e número da casa", "address-line1", MapPin, 255],
  ["address2", "Complemento", "Apartamento ou ponto de referência", "address-line2", MapPinned, 255, true],
  ["city", "Cidade", "Ex. Maputo", "address-level2", MapPin, 100],
  ["province", "Província", "Ex. Maputo", "address-level1", MapPinned, 100, true],
  ["postal_code", "Código postal", "Código postal", "postal-code", Mailbox, 20, true],
];

function readCart() {
  try {
    const items = JSON.parse(localStorage.getItem("cart"));
    return Array.isArray(items) ? items.map(item => ({
      ...item, quantity: Number(item.quantity ?? 1), price: Number(item.price),
      ...(item.type === "product" ? {
        product_id: Number(item.product_id), product_color_id: Number(item.product_color_id),
        product_color_size_id: Number(item.product_color_size_id),
      } : { jibbitz_id: Number(item.jibbitz_id) }),
    })) : [];
  } catch {
    return [];
  }
}

function cartKey(items) {
  return JSON.stringify(items.map(item => [item.type, item.type === "product" ? item.product_color_size_id : item.jibbitz_id, item.quantity]));
}

function validItem(item) {
  const id = item.type === "product" ? item.product_color_size_id : item.type === "jibbitz" ? item.jibbitz_id : null;
  return Number.isSafeInteger(id) && id > 0 && Number.isSafeInteger(item.quantity) && item.quantity > 0 &&
    Number.isFinite(item.price) && item.price > 0;
}

export default function Pay() {
  const [cart, setCart] = useState(readCart);
  const checkingPrices = useCartPrices(cart, setCart);
  const [delivery, setDelivery] = useState(null);
  const [method, setMethod] = useState("");
  const [busy, setBusy] = useState(false);
  const [summaryOpen, setSummaryOpen] = useState(false);
  const [receipt, setReceipt] = useState(null);
  const [issue, setIssue] = useState("");
  const submitting = useRef(false);
  const heading = useRef(null);
  const total = cart.reduce((sum, item) => sum + item.price * item.quantity, 0);
  const subtotal = cart.reduce((sum, item) => sum + (item.base_price ?? item.price) * item.quantity, 0);
  const quantity = cart.reduce((sum, item) => sum + item.quantity, 0);
  const hasCharms = cart.some(item => item.type === "jibbitz");
  const reviewing = Boolean(delivery);
  const [draft, setDraft] = useState({ country: "Moçambique" });

  useEffect(() => {
    function sync(event) {
      if ((event.key === "cart" || event.key === null) && !submitting.current) {
        setCart(readCart());
        setDelivery(null);
        setMethod("");
      }
    }
    window.addEventListener("storage", sync);
    return () => window.removeEventListener("storage", sync);
  }, []);

  useEffect(() => {
    heading.current?.focus({ preventScroll: true });
    window.scrollTo(0, 0);
  }, [reviewing, receipt, issue]);

  // Aplica ao carrinho os preços calculados pelo servidor; devolve true se algum mudou.
  function applyPrices(items) {
    if (cartKey(readCart()) !== cartKey(cart)) throw new Error("O carrinho mudou noutra janela. Tente novamente.");
    const changed = cart.some((item, index) => Math.abs(item.price - items[index].price) >= 0.005);
    const updated = cart.map((item, index) => ({ ...item, ...items[index] }));
    localStorage.setItem("cart", JSON.stringify(updated));
    setCart(readCart());
    window.dispatchEvent(new Event("cart-change"));
    return changed;
  }

  async function confirmPrices() {
    const token = getToken();
    if (!token) throw new Error("A sessão expirou. Inicie sessão novamente.");
    const response = await fetch("http://localhost:3005/api/orders/quote", {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: "Bearer " + token },
      body: JSON.stringify({ cart }),
    });
    const data = await response.json().catch(() => ({}));
    if (!response.ok) throw new Error(data.message || "Não foi possível confirmar os preços. Tente novamente.");
    if (applyPrices(data.items)) notify("Os preços do carrinho foram actualizados. Confirme o novo total.");
  }

  async function continueToPayment(event) {
    event.preventDefault();
    const form = event.currentTarget;
    const values = Object.fromEntries([...new FormData(form)].map(([key,value]) => [key,value.trim()]));
    const missing = fields.find(([key,,,,,,optional]) => !optional && !values[key]);
    if (missing) {
      form.elements.namedItem(missing[0]).focus();
      notify("Preencha o campo " + missing[1] + ".");
      return;
    }
    if (!/^[+\d][\d ()-]*$/.test(values.phone) || values.phone.replace(/\D/g, "").length < 9) {
      form.elements.namedItem("phone").focus();
      notify("Indique um número de telefone válido, incluindo o indicativo se necessário.");
      return;
    }
    setDraft(values);
    setBusy(true);
    try {
      await confirmPrices();
      setDelivery(values);
    } catch (error) {
      notify(error.message || "Não foi possível confirmar os preços.", "error");
    } finally {
      setBusy(false);
    }
  }

  async function placeOrder(paypalId) {
    if (submitting.current || !delivery || !method || (method === "paypal" && !paypalId)) return;
    submitting.current = true;
    setBusy(true);
    try {
      const token = getToken();
      if (!token) throw new Error("A sessão expirou. Inicie sessão novamente.");
      const response = await fetch("http://localhost:3005/api/orders/", {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: "Bearer " + token },
        body: JSON.stringify({
          customer: { deliveryInfo: { ...delivery, address1: [delivery.address1, delivery.address2].filter(Boolean).join(", ") } },
          cart, paymentMethod: method,
        }),
      });
      const data = await response.json();
      if (data.code === "PRICE_CHANGED" && !paypalId) applyPrices(data.items);
      if (!response.ok) throw new Error(data.message || "Não foi possível registar o pedido. Verifique o carrinho.");
      setReceipt(data.order || {});
      if (JSON.stringify(readCart()) === JSON.stringify(cart)) {
        localStorage.removeItem("cart");
        window.dispatchEvent(new Event("cart-change"));
      }
    } catch (error) {
      if (paypalId) setIssue(paypalId);
      else {
        submitting.current = false;
        notify(error.message || "Não foi possível registar o pedido.", "error");
      }
    } finally {
      setBusy(false);
    }
  }

  if (receipt || issue) return <div className="cx-page checkout">
    <div className="cx-empty checkout-result">
      {issue ? <Info /> : <CircleCheck />}
      <h1 tabIndex={-1} ref={heading}>{issue ? "Verifique o pagamento" : "Pedido registado"}</h1>
      {issue ? <p>Não repita o pagamento. Contacte o apoio pelo e-mail suporte@crocsmz.co.mz com a referência PayPal <b>{issue}</b>.</p> :
        <p>{receipt.order_id && "Pedido #" + receipt.order_id + " · "}{money(receipt.total_amount ?? total)}
          {method !== "paypal" && " · Simulação sem cobrança."}</p>}
      <Link className="cx-primary" to="/minhasCompras">Minhas compras <ArrowRight /></Link>
    </div>
  </div>;

  if (checkingPrices) return <div className="cx-page checkout" role="status">A actualizar os preços…</div>;
  const invalid = cart.find(item => !validItem(item));
  if (!cart.length || invalid) return <div className="cx-page checkout">
    {!cart.length ? <EmptyList icon={ShoppingBag} title="O carrinho está vazio" text="Adicione artigos antes de avançar para o pagamento." /> :
      <div className="cx-empty"><Info /><h2>{invalid.name || "Artigo indisponível"}</h2>
        <p>{!Number.isFinite(invalid.price) || invalid.price <= 0
          ? "Não foi possível confirmar o preço deste artigo."
          : "O artigo não tem uma referência ou quantidade válida."} Verifique a selecção no carrinho.</p>
        <Link className="cx-primary" to="/carrinho">Voltar ao carrinho</Link></div>}
  </div>;

  return <div className="cx-page checkout">
    <div className="checkout-wrap">
      <Link className="checkout-back" to="/carrinho"><ArrowLeft /> Voltar ao carrinho</Link>
      <div className="checkout-heading">
        <h1 ref={heading} tabIndex={-1}>Finalizar compra</h1>
        <ol aria-label="Etapas da compra">
          <li aria-current={!reviewing ? "step" : undefined}><span>{reviewing ? <Check /> : 1}</span> Entrega</li>
          <li aria-current={reviewing ? "step" : undefined}><span>2</span> Pagamento</li>
        </ol>
      </div>
      <div className="checkout-layout">
        <div className="checkout-panel">
          <div className="checkout-title"><Truck /><h2>Dados de entrega</h2>
            {reviewing && <button type="button" disabled={busy} onClick={() => setDelivery(null)}><Pencil /> Editar</button>}
          </div>
          {!reviewing ? <form className="checkout-fields" onSubmit={continueToPayment}>
            {fields.map(([key,label,placeholder,autocomplete,Icon,max,optional]) =>
              <label key={key} className={key.startsWith("address") ? "checkout-wide" : undefined}>
                {label} {optional && <small>(opcional)</small>}
                <span><Icon /><input name={key} type={key === "phone" ? "tel" : "text"}
                  required={!optional} readOnly={key === "country"} maxLength={max}
                  autoComplete={autocomplete} defaultValue={draft[key]} placeholder={placeholder} /></span>
              </label>)}
            <button className="cx-primary checkout-wide" type="submit" disabled={busy}>Continuar para pagamento <ArrowRight /></button>
          </form> : <>
            <div className="checkout-address">
              <b>{delivery.first_name} {delivery.last_name}</b> · {delivery.phone}
              <p>{[delivery.address1,delivery.address2,delivery.city,delivery.province,delivery.postal_code,delivery.country].filter(Boolean).join(", ")}</p>
            </div>
            <div className="checkout-title"><CreditCard /><h2>Método de pagamento</h2></div>
            <div className="checkout-methods" role="radiogroup" aria-label="Método de pagamento">
              {methods.map(([id,label,logo]) => <label key={id}>
                <input type="radio" name="method" checked={method === id} disabled={busy || (id === "paypal" && hasCharms)} onChange={() => setMethod(id)} />
                {logo ? <img src={logo} alt="" /> : <CreditCard />}
                <span>{label}<small>{id === "paypal" ? hasCharms ? "Indisponível com Jibbitz" : "Pagamento em USD" : "Simulação"}</small></span>
              </label>)}
            </div>
            {method === "paypal" ? <PayPalButton totalMZN={total} cartItems={cart} onPaymentSuccess={placeOrder} onIssue={setIssue} onBusy={setBusy} /> :
              method ? <>
                <p className="checkout-info"><Info /> Esta simulação regista o pedido e actualiza o stock, sem efectuar uma cobrança.</p>
                <button type="button" className="cx-primary" disabled={busy} onClick={() => placeOrder()}>
                  {busy ? "A registar…" : "Simular pagamento · " + money(total)}
                </button>
              </> : <p className="checkout-info"><Info /> Escolha um método para continuar.</p>}
          </>}
        </div>
        <aside className="checkout-panel checkout-summary">
          <div className="checkout-title"><Package /><h2>Resumo do pedido</h2><b>{quantity}</b></div>
          <button type="button" className="checkout-expand" aria-expanded={summaryOpen} aria-controls="checkout-details"
            onClick={() => setSummaryOpen(open => !open)}>
            <Package />{summaryOpen ? "Ocultar resumo" : "Resumo do pedido"} ({quantity}) <ChevronDown />
          </button>
          <div id="checkout-details" className={summaryOpen ? "expanded" : ""}>
          <div className="checkout-products">
            {cart.map(item => <div key={item.cart_item_id} className="checkout-product">
              <ProductImage src={item.image_url || item.primary_image_url} />
              <div><b>{item.name}</b>
                <p>{item.type === "jibbitz" ? "Jibbitz" : [item.color, item.size && "Tam. " + item.size, item.size_type].filter(Boolean).join(" · ")}</p>
                <p>{item.quantity} × {money(item.price)}</p>
              </div>
              <strong>{money(item.price * item.quantity)}</strong>
            </div>)}
          </div>
          <div className="cx-row">Subtotal <span>{money(subtotal)}</span></div>
          {subtotal > total && <div className="cx-row cx-saving">Desconto <b>− {money(subtotal - total)}</b></div>}
          <div className="cx-row">Entrega <span>{money(0)}</span></div>
          </div>
          <div className="cx-row cx-total">Total <b>{money(total)}</b></div>
        </aside>
      </div>
    </div>
  </div>;
}
