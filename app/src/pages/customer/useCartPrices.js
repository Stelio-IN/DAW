import { useEffect, useState } from "react";
import { needsPrice, restorePrices } from "../../services/cartPrices";

export default function useCartPrices(cart, setCart) {
  const [checked, setChecked] = useState(null);
  const pending = checked !== cart && cart.some(needsPrice);
  useEffect(() => {
    if (!pending) return;
    const controller = new AbortController();
    const snapshot = localStorage.getItem("cart");
    restorePrices(cart, controller.signal).then(items => {
      if (controller.signal.aborted) return;
      if (localStorage.getItem("cart") !== snapshot) {
        setChecked(cart);
        return;
      }
      if (items.some((item, index) => item !== cart[index])) {
        localStorage.setItem("cart", JSON.stringify(items));
        setCart(items);
        setChecked(items);
        window.dispatchEvent(new Event("cart-change"));
      } else setChecked(cart);
    });
    return () => controller.abort();
  }, [cart, setCart, pending]);
  return pending;
}
