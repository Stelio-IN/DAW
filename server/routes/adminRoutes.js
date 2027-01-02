import { Router } from 'express';
import { Op, QueryTypes } from 'sequelize';
import db from '../models/index.js';
import { authenticateToken, requireAdmin } from '../middleware/authMiddleware.js';
import adminJibbitzRoutes from './adminJibbitzRoutes.js';

const router = Router();
router.use(authenticateToken, requireAdmin);
router.use('/jibbitz', adminJibbitzRoutes);

const transitions = {
  NOT_RECORDED: ['PENDING'],
  PENDING: ['PREPARING', 'CANCELLED'],
  PREPARING: ['SHIPPED', 'CANCELLED'],
  SHIPPED: ['DELIVERED', 'CANCELLED'],
  DELIVERED: [],
  CANCELLED: [],
};

router.get('/customers', async (req, res) => {
  try {
    const search = String(req.query.search || '').trim().slice(0, 100);
    const page = Math.max(1, Number.parseInt(req.query.page, 10) || 1);
    const limit = 20;
    const where = {
      tipo_usuario: 'comum',
      ...(search ? { [Op.or]: [
        { username: { [Op.like]: `%${search}%` } },
        { email: { [Op.like]: `%${search}%` } },
      ] } : {}),
    };
    const result = await db.User.findAndCountAll({
      attributes: ['user_id', 'username', 'email', 'createdAt'],
      where, limit, offset: (page - 1) * limit, order: [['user_id', 'DESC']],
    });
    res.json({ customers: result.rows, total: result.count, page, limit });
  } catch (error) {
    console.error('Erro ao consultar clientes:', error);
    res.status(500).json({ message: 'Não foi possível consultar os clientes.' });
  }
});

router.get('/customers/:id/orders', async (req, res) => {
  try {
    const userId = Number(req.params.id);
    if (!Number.isSafeInteger(userId) || userId < 1) return res.status(400).json({ message: 'Cliente inválido.' });
    const user = await db.User.findOne({
      where: { user_id: userId, tipo_usuario: 'comum' },
      attributes: ['user_id', 'username', 'email', 'createdAt'],
    });
    if (!user) return res.status(404).json({ message: 'Cliente não encontrado.' });
    const orders = await db.Order.findAll({
      where: { user_id: userId },
      attributes: ['order_id', 'order_date', 'total_amount', 'payment_status', 'phone'],
      order: [['order_date', 'DESC'], ['order_id', 'DESC']],
    });
    return res.json({ customer: user, orders });
  } catch (error) {
    console.error('Erro ao consultar pedidos do cliente:', error);
    return res.status(500).json({ message: 'Não foi possível consultar o histórico do cliente.' });
  }
});

router.get('/orders/:id/fulfillment', async (req, res) => {
  try {
    const orderId = Number(req.params.id);
    if (!Number.isSafeInteger(orderId) || orderId < 1) return res.status(400).json({ message: 'Pedido inválido.' });
    const order = await db.Order.findByPk(orderId, { attributes: ['order_id'] });
    if (!order) return res.status(404).json({ message: 'Pedido não encontrado.' });
    const rows = await db.sequelize.query('SELECT fulfillment_status FROM order_fulfillment WHERE order_id = :orderId', {
      replacements: { orderId }, type: QueryTypes.SELECT,
    });
    const history = await db.sequelize.query(
      'SELECT h.previous_status, h.new_status, h.changed_at, u.username AS changed_by FROM order_fulfillment_history h LEFT JOIN users u ON u.user_id = h.changed_by WHERE h.order_id = :orderId ORDER BY h.id DESC',
      { replacements: { orderId }, type: QueryTypes.SELECT }
    );
    return res.json({ status: rows[0]?.fulfillment_status || 'NOT_RECORDED', history });
  } catch (error) {
    console.error('Erro ao consultar entrega:', error);
    return res.status(500).json({ message: 'Não foi possível consultar a entrega. Verifique se a migração foi aplicada.' });
  }
});

router.put('/orders/:id/fulfillment', async (req, res) => {
  const orderId = Number(req.params.id);
  const nextStatus = req.body?.status;
  if (!Number.isSafeInteger(orderId) || orderId < 1 || !Object.hasOwn(transitions, nextStatus)) {
    return res.status(400).json({ message: 'Pedido ou estado inválido.' });
  }
  try {
    const result = await db.sequelize.transaction(async (transaction) => {
      const order = await db.Order.findByPk(orderId, { attributes: ['order_id'], transaction, lock: transaction.LOCK.UPDATE });
      if (!order) return { code: 404, message: 'Pedido não encontrado.' };
      const rows = await db.sequelize.query('SELECT fulfillment_status FROM order_fulfillment WHERE order_id = :orderId', {
        replacements: { orderId }, type: QueryTypes.SELECT, transaction,
      });
      const previous = rows[0]?.fulfillment_status || 'NOT_RECORDED';
      if (!transitions[previous]?.includes(nextStatus)) return { code: 409, message: 'Transição de estado não permitida.' };
      await db.sequelize.query(
        'INSERT INTO order_fulfillment (order_id, fulfillment_status, updated_at) VALUES (:orderId, :nextStatus, NOW()) ON DUPLICATE KEY UPDATE fulfillment_status = VALUES(fulfillment_status), updated_at = NOW()',
        { replacements: { orderId, nextStatus }, transaction }
      );
      await db.sequelize.query(
        'INSERT INTO order_fulfillment_history (order_id, previous_status, new_status, changed_by, changed_at) VALUES (:orderId, :previous, :nextStatus, :userId, NOW())',
        { replacements: { orderId, previous, nextStatus, userId: req.user.user_id }, transaction }
      );
      return { code: 200, status: nextStatus };
    });
    return res.status(result.code).json(result.code === 200 ? { status: result.status } : { message: result.message });
  } catch (error) {
    console.error('Erro ao atualizar entrega:', error);
    return res.status(500).json({ message: 'Não foi possível atualizar a entrega. Verifique se a migração foi aplicada.' });
  }
});

export default router;
