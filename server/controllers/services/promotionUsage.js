import { Op, literal } from "sequelize";
import { OrderError } from "./pricing.js";

// Reserva unidades da promoção sem ultrapassar o limite e termina-a quando este é atingido.
export const consumePromotion = async (model, promotion, quantity, transaction) => {
  const where = { promotion_id: promotion.promotion_id };
  const [reserved] = await model.update(
    { promo_stock_used: literal(`COALESCE(promo_stock_used, 0) + ${quantity}`) },
    {
      where: {
        ...where,
        [Op.or]: [
          { promo_stock_limit: null },
          literal(`COALESCE(promo_stock_used, 0) + ${quantity} <= promo_stock_limit`),
        ],
      },
      transaction,
    }
  );
  if (!reserved) throw new OrderError(409, `A promoção "${promotion.name}" esgotou. Atualize o carrinho.`);
  await model.update(
    { end_date: new Date() },
    { where: { ...where, [Op.and]: literal("promo_stock_used >= promo_stock_limit") }, transaction }
  );
};
