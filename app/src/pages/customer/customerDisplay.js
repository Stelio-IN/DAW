const currency = new Intl.NumberFormat("pt-MZ", { style: "currency", currency: "MZN", currencyDisplay: "code" });
export const money = value => value == null || !Number.isFinite(Number(value)) ? "—" : currency.format(value);
export const productKey = item => item.jibbitz_id != null ? "j-" + item.jibbitz_id : "p-" + item.product_id;
export const productUrl = item => item.jibbitz_id != null
  ? "/jibbitz/detalhes/" + item.jibbitz_id : "/produto/detalhes/" + item.product_id;
