import { Op, literal } from "sequelize";
import db from "../../models/index.js";
import { OrderError } from "./pricing.js";
import { consumePromotion } from "./promotionUsage.js";

const { JibbitzStock, JibbitzOrderItem, JibbitzPromotion, JibbitzPromotionSale } = db;

/**
 * Regista UM jibbitz do pedido. Os valores vêm de quoteCart (base de dados),
 * nunca do carrinho enviado pelo browser.
 */
export const processJibbitzOrderItem = async ({ quote, order, transaction }) => {
  const { record, quantity, basePrice, price, unitCost, promotion } = quote;
  const { jibbitz_id } = record;

  // Só o registo de stock mais antigo é usado, tal como no painel de administração.
  const stock = await JibbitzStock.findOne({ where: { jibbitz_id }, order: [["stock_id", "ASC"]], transaction });
  const [updated] = stock ? await JibbitzStock.update(
    { stock_quantity: literal(`stock_quantity - ${quantity}`) },
    { where: { stock_id: stock.stock_id, stock_quantity: { [Op.gte]: quantity } }, transaction }
  ) : [0];
  if (!updated) throw new OrderError(409, `Stock insuficiente para ${record.name}.`);
  if (promotion) await consumePromotion(JibbitzPromotion, promotion, quantity, transaction);

  const subtotal = basePrice * quantity;
  const total = price * quantity;
  const discount = subtotal - total;
  const totalCost = unitCost * quantity;

  await JibbitzOrderItem.create(
    {
      order_id: order.order_id,
      jibbitz_id,
      quantity,

      base_price: basePrice,
      total_base_price: subtotal,

      promo_unit_price: promotion ? price : 0,
      total_promo_price: promotion ? total : 0,
      profit_with_promo: promotion ? total - totalCost : 0,

      is_on_promotion: Boolean(promotion),
      promotion_id: promotion?.promotion_id || null,
      discount_percentage: promotion ? Number(promotion.discount_percentage) : 0,
      discount_amount: discount,

      unit_cost: unitCost,
      total_cost: totalCost,
      profit_without_promo: subtotal - totalCost,
    },
    { transaction }
  );

  if (promotion) {
    await JibbitzPromotionSale.create(
      {
        promotion_id: promotion.promotion_id,
        order_id: order.order_id,
        jibbitz_id,
        quantity,
        base_price: basePrice,
        promo_price: price,
        discount_value: discount,
      },
      { transaction }
    );
  }

  return { subtotal, total, discount };
};
