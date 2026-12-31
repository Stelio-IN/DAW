import { useEffect, useRef, useState } from "react";
import PropTypes from "prop-types";
import { notify } from "../../services/alerts";
import { getToken } from "../../services/userStorage";

export default function PayPalButton({ totalMZN, cartItems, onPaymentSuccess, onIssue, onBusy }) {
  const container = useRef(null);
  const callbacks = useRef({});
  const [usd, setUsd] = useState("");
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    callbacks.current = { onPaymentSuccess, onIssue, onBusy };
  }, [onPaymentSuccess, onIssue, onBusy]);

  useEffect(() => {
    const controller = new AbortController();
    const target = container.current;
    let buttons;
    let capturing = false;

    async function start() {
      if (!window.paypal?.Buttons) throw new Error();
      const response = await fetch("https://open.er-api.com/v6/latest/MZN", { signal: controller.signal });
      if (!response.ok) throw new Error();
      const rate = (await response.json()).rates?.USD;
      const amount = (totalMZN * rate).toFixed(2);
      if (!Number.isFinite(Number(amount)) || Number(amount) <= 0) throw new Error();
      if (controller.signal.aborted) return;
      setUsd(amount);
      buttons = window.paypal.Buttons({
        createOrder: (_, actions) => {
          if (!getToken()) throw new Error("Sessão expirada.");
          callbacks.current.onBusy(true);
          return actions.order.create({ purchase_units: [{ amount: { currency_code: "USD", value: amount } }] });
        },
        onApprove: async (data, actions) => {
          if (capturing) return;
          capturing = true;
          try {
            const details = await actions.order.capture();
            if (details.status !== "COMPLETED") throw new Error();
            const saved = await fetch("http://localhost:3005/api/payments", {
              method: "POST",
              headers: { "Content-Type": "application/json", Authorization: "Bearer " + getToken() },
              body: JSON.stringify({
                payerName: details.payer.name.given_name,
                payerEmail: details.payer.email_address,
                totalUSD: amount,
                orderId: details.id,
                cartItems,
              }),
            });
            if (!saved.ok) throw new Error();
            await callbacks.current.onPaymentSuccess(details.id);
          } catch {
            callbacks.current.onIssue(data.orderID || "PayPal");
          }
        },
        onCancel: () => callbacks.current.onBusy(false),
        onError: () => {
          if (controller.signal.aborted || capturing) return;
          callbacks.current.onBusy(false);
          notify("Não foi possível iniciar o PayPal. Verifique a ligação e a sessão.", "error");
        },
      });
      await buttons.render(target);
    }
    start().catch(() => { if (!controller.signal.aborted) setFailed(true); });
    return () => {
      controller.abort();
      buttons?.close?.();
      target.replaceChildren();
    };
  }, [totalMZN, cartItems, attempt]);

  return <div className="checkout-paypal">
    {failed ? <div role="alert">PayPal indisponível neste momento.
      <button type="button" className="cx-text" onClick={() => { setFailed(false); setUsd(""); setAttempt(n => n + 1); }}>Tentar novamente</button>
    </div> : <p role="status">{usd ? "Total no PayPal · " + usd + " USD" : "A preparar o PayPal…"}</p>}
    <div ref={container} hidden={failed} />
  </div>;
}

PayPalButton.propTypes = {
  totalMZN: PropTypes.number.isRequired,
  cartItems: PropTypes.array.isRequired,
  onPaymentSuccess: PropTypes.func.isRequired,
  onIssue: PropTypes.func.isRequired,
  onBusy: PropTypes.func.isRequired,
};
