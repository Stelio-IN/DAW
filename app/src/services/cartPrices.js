// Zero in older stock records means no size-specific price was supplied.
export function variantBasePrice(size, product) {
  const value = Number(size?.base_price ?? 0);
  return value === 0 ? Number(product.base_price) : value;
}

export function needsPrice(item) {
  return item.type === "product" && !item.is_on_promotion &&
    Number(item.price ?? 0) === 0 && Number(item.product_id) > 0 && Number(item.product_color_size_id) > 0;
}

export async function restorePrices(items, signal) {
  const requests = new Map();
  return Promise.all(items.map(async item => {
    if (!needsPrice(item)) return item;
    const id = Number(item.product_id);
    if (!requests.has(id)) {
      requests.set(id, fetch("http://localhost:3005/api/products/pr/" + id, { signal })
        .then(response => response.ok ? response.json() : null)
        .catch(() => null));
    }
    const product = await requests.get(id);
    if (Number(product?.product_id) !== id || !Array.isArray(product.colors)) return item;
    const color = product.colors.find(c => Number(c.product_color_id) === Number(item.product_color_id));
    const size = color?.sizes?.find(s => Number(s.product_color_size_id) === Number(item.product_color_size_id));
    if (!size) return item;
    const price = variantBasePrice(size, product);
    return Number.isFinite(price) && price > 0 ? { ...item, base_price: price, price } : item;
  }));
}
