import { QueryTypes } from "sequelize";
import db from "../../models/index.js";

export class OrderError extends Error {
  constructor(status, message, details = {}) {
    super(message);
    this.status = status;
    this.details = details;
  }
}

const PRODUCT_QUERY = `
  SELECT pcs.product_color_size_id, pcs.product_color_id, pc.product_id, p.name,
    COALESCE(NULLIF(pcs.price_override, 0), p.price) AS base_price, COALESCE(pcs.cost_price, 0) AS unit_cost
  FROM product_color_sizes pcs
  JOIN productcolors pc ON pc.product_color_id = pcs.product_color_id
  JOIN products p ON p.product_id = pc.product_id
  WHERE pcs.product_color_size_id = :id`;

const JIBBITZ_QUERY = `
  SELECT j.jibbitz_id, j.name, j.price AS base_price,
    COALESCE((SELECT s.cost_price FROM jibbitz_stock s WHERE s.jibbitz_id = j.jibbitz_id ORDER BY s.stock_id LIMIT 1), 0) AS unit_cost
  FROM jibbitz j WHERE j.jibbitz_id = :id`;

// Mesma prioridade da loja: tamanho, depois cor, depois produto.
const PRODUCT_PROMOTION = {
  from: "promotions pr JOIN product_promotions link ON link.promotion_id = pr.promotion_id",
  where: `(link.product_color_size_id = :product_color_size_id OR link.product_color_id = :product_color_id OR link.product_id = :product_id)`,
  order: `CASE WHEN link.product_color_size_id IS NOT NULL THEN 1 WHEN link.product_color_id IS NOT NULL THEN 2 ELSE 3 END, link.id`,
};

const JIBBITZ_PROMOTION = {
  from: `jibbitz_promotions pr JOIN jibbitz_promotion_items link ON link.promotion_id = pr.promotion_id
    LEFT JOIN jibbitz_group_items member ON member.group_id = link.group_id`,
  where: `(link.jibbitz_id = :jibbitz_id OR member.jibbitz_id = :jibbitz_id) AND pr.status = 'ativo'`,
  order: "link.id",
};

const quoteItem = async (item, transaction) => {
  const isProduct = item?.type === "product";
  if (!isProduct && item?.type !== "jibbitz") throw new OrderError(400, "Tipo de artigo não suportado.");
  const id = Number(isProduct ? item.product_color_size_id : item.jibbitz_id);
  const quantity = Number(item.quantity);
  if (!Number.isSafeInteger(id) || id < 1) throw new OrderError(400, "Artigo inválido no carrinho.");
  if (!Number.isSafeInteger(quantity) || quantity < 1) throw new OrderError(400, "Quantidade inválida no carrinho.");

  const select = (sql, replacements) => db.sequelize.query(sql, { replacements, type: QueryTypes.SELECT, transaction });
  const [record] = await select(isProduct ? PRODUCT_QUERY : JIBBITZ_QUERY, { id });
  if (!record) throw new OrderError(404, "Um dos artigos do carrinho já não está disponível. Retire-o para continuar.");

  const source = isProduct ? PRODUCT_PROMOTION : JIBBITZ_PROMOTION;
  const [promotion] = await select(`
    SELECT pr.promotion_id, pr.name, pr.discount_percentage, pr.promo_stock_limit,
      COALESCE(pr.promo_stock_used, 0) AS promo_stock_used,
      ROUND(CAST(:base_price AS DECIMAL(10,2)) * (1 - pr.discount_percentage / 100), 2) AS promo_price
    FROM ${source.from}
    WHERE ${source.where} AND NOW() BETWEEN pr.start_date AND pr.end_date
      AND (pr.promo_stock_limit IS NULL OR COALESCE(pr.promo_stock_used, 0) < pr.promo_stock_limit)
    ORDER BY ${source.order} LIMIT 1`, record);

  const basePrice = Number(record.base_price);
  const price = promotion ? Number(promotion.promo_price) : basePrice;
  if (!Number.isFinite(price) || price <= 0) throw new OrderError(409, `${record.name} não tem um preço válido.`);
  return { type: item.type, record, quantity, basePrice, price, unitCost: Number(record.unit_cost), promotion: promotion || null };
};

// Calcula preços, promoções e custos só com dados da base de dados.
export const quoteCart = async (cart, transaction) => {
  if (!Array.isArray(cart)) throw new OrderError(400, "Carrinho inválido.");
  const quotes = [];
  const reserved = new Map();
  for (const item of cart) {
    const quote = await quoteItem(item, transaction);
    const { promotion } = quote;
    if (promotion && promotion.promo_stock_limit !== null) {
      // Vários artigos do carrinho podem partilhar o limite da mesma promoção.
      const key = `${quote.type}-${promotion.promotion_id}`;
      const taken = reserved.get(key) || 0;
      const available = promotion.promo_stock_limit - promotion.promo_stock_used - taken;
      if (quote.quantity > available) {
        throw new OrderError(409, `A promoção "${promotion.name}" só tem ${Math.max(0, available)} unidades disponíveis para ${quote.record.name}. Reduza a quantidade.`);
      }
      reserved.set(key, taken + quote.quantity);
    }
    quotes.push(quote);
  }
  return quotes;
};

// Versão para o cliente: não inclui custos.
export const toCartPrices = quotes => quotes.map(({ basePrice, price, promotion }) => ({
  base_price: basePrice,
  price,
  is_on_promotion: Boolean(promotion),
  promotion_id: promotion?.promotion_id ?? null,
  promotion_name: promotion?.name ?? null,
  discount_percentage: promotion ? Number(promotion.discount_percentage) : null,
  promo_price: promotion ? price : null,
  promo_stock_used: promotion?.promo_stock_used ?? 0,
  promo_stock_limit: promotion?.promo_stock_limit ?? null,
}));

// O cliente nunca paga um valor diferente do que lhe foi apresentado.
export const assertPrices = (cart, quotes) => {
  if (cart.some((item, index) => !(Math.abs(Number(item.price) - quotes[index].price) < 0.005))) {
    throw new OrderError(409, "O preço de um ou mais artigos mudou. Confirme o novo total antes de pagar.", {
      code: "PRICE_CHANGED", items: toCartPrices(quotes),
    });
  }
};
