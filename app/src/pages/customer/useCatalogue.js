import { useEffect, useState } from "react";

export function useCatalogue(path) {
  const [result, setResult] = useState({});
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    if (!path) return;
    const controller = new AbortController();
    fetch("http://localhost:3005/api/" + path, { signal: controller.signal })
      .then(async response => {
        if (!response.ok) throw new Error();
        const items = await response.json();
        if (!Array.isArray(items)) throw new Error();
        if (!controller.signal.aborted) setResult({ path, items });
      })
      .catch(() => {
        if (!controller.signal.aborted) setResult({ path, error: true });
      });
    return () => controller.abort();
  }, [path, attempt]);
  return {
    loading: Boolean(path) && path !== result.path,
    items: path === result.path ? result.items || [] : [],
    error: path === result.path && result.error,
    retry: () => { setResult({}); setAttempt(n => n + 1); },
  };
}

export const itemName = item => item.product_name || item.name || "Crocs";
export const itemPrice = item => Number(item.promo_price ?? item.base_price ?? item.price);
