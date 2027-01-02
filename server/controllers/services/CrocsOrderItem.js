import { Op, literal } from "sequelize";
import db from "../../models/index.js";
import { OrderError } from "./pricing.js";
import { consumePromotion } from "./promotionUsage.js";

const { OrderItem, PromotionSale, ProductColorSize, Promotion } = db;

/**
 * Regista UM produto do pedido. Os valores vêm de quoteCart (base de dados),
 * nunca do carrinho enviado pelo browser.
 */
export const processCrocsOrderItem = async ({ quote, order, customer, paymentMethod, transaction }) => {
  const { record, quantity, basePrice, price, unitCost, promotion } = quote;
  const { product_id, product_color_id, product_color_size_id } = record;

  const [updated] = await ProductColorSize.update(
    { stock_quantity: literal(`stock_quantity - ${quantity}`) },
    { where: { product_color_size_id, stock_quantity: { [Op.gte]: quantity } }, transaction }
  );
  if (!updated) throw new OrderError(409, `Stock insuficiente para ${record.name}.`);
  if (promotion) await consumePromotion(Promotion, promotion, quantity, transaction);

  const subtotal = basePrice * quantity;
  const total = price * quantity;
  const discount = subtotal - total;
  const totalCost = unitCost * quantity;

  await OrderItem.create(
    {
      order_id: order.order_id,
      product_id,
      product_color_size_id,
      color_id: product_color_id,
      quantity,

      unit_price: basePrice,
      base_price: price,

      discount_percentage: promotion ? Number(promotion.discount_percentage) / 100 : 0,
      discount_amount: discount,
      total_discount: discount,

      total_sem_promocao: promotion ? 0 : subtotal,
      total_com_promocao: promotion ? total : 0,

      custo_unidade: unitCost,
      custo_total: totalCost,

      promotion_id: promotion?.promotion_id || 0,
      promotion_name: promotion?.name || null,

      lucro_sem_promocao: promotion ? 0 : subtotal - totalCost,
      lucro_com_promocao: promotion ? total - totalCost : 0,
    },
    { transaction }
  );

  if (promotion) {
    await PromotionSale.create(
      {
        promotion_id: promotion.promotion_id,
        order_id: order.order_id,
        product_id,
        product_color_id,
        product_color_size_id,
        quantity,
        base_price: basePrice,
        promo_price: price,
        discount_value: discount,
        sold_at: new Date(),
        payment_method: paymentMethod,
        customer_phone: customer.deliveryInfo.phone,
      },
      { transaction }
    );
  }

  return { subtotal, total, discount };
};
