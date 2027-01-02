import db from '../models/index.js';
const Order = db.Order;

import { processOrder } from './services/orderService.js';
import { OrderError, quoteCart, toCartPrices } from './services/pricing.js';

const sendOrderError = (res, error) => {
  if (error instanceof OrderError) {
    return res.status(error.status).json({ message: error.message, ...error.details });
  }
  console.error('Erro ao processar o pedido:', error);
  return res.status(500).json({ message: 'Não foi possível registar o pedido.' });
};

// Preços atuais do carrinho, para o cliente confirmar antes de pagar.
const quoteOrder = async (req, res) => {
  try {
    res.json({ items: toCartPrices(await quoteCart(req.body?.cart)) });
  } catch (error) {
    sendOrderError(res, error);
  }
};

/*const createOrder = async (req, res) => {
  try {
    const { customer, cart, paymentMethod } = req.body;

    const result = await processOrder({ ...customer, id: req.user.user_id }, cart, paymentMethod);

    res.status(201).json({
      message: 'Pedido criado com sucesso!',
      order: result
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};
*/

const createOrder = async (req, res) => {
  try {
    const { customer, cart, paymentMethod } = req.body;

    // Para teste, não chamamos nenhuma API externa
    // Só simulamos que o pagamento foi concluído
    const result = await processOrder({ ...customer, id: req.user.user_id }, cart, paymentMethod);

    // Simula que o pagamento foi bem sucedido
    // Atualizamos o status do pedido para 'paid' apenas para teste
    // await Order.update({ status: 'paid' }, { where: { order_id: result.order_id } });

    res.status(201).json({
      message: 'Pedido criado com sucesso! (teste sem pagamento real)',
      order: result
    });
  } catch (error) {
    sendOrderError(res, error);
  }
};

const getAllOrders = async (req, res) => {
  try {
    const orders = await Order.findAll();
    res.status(200).json(orders);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

const getOrderById = async (req, res) => {
  try {
    const order = await Order.findByPk(req.params.id);
    if (order) {
      res.status(200).json(order);
    } else {
      res.status(404).json({ message: 'Order not found' });
    }
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

const updateOrder = async (req, res) => {
  if (Object.hasOwn(req.body || {}, 'user_id') || Object.hasOwn(req.body || {}, 'order_id')) {
    return res.status(400).json({ message: 'Não é permitido alterar a identidade ou o cliente do pedido.' });
  }
  try {
    const [updated] = await Order.update(req.body, {
      where: { order_id: req.params.id },
    });
    if (updated) {
      const updatedOrder = await Order.findByPk(req.params.id);
      res.status(200).json(updatedOrder);
    } else {
      res.status(404).json({ message: 'Order not found' });
    }
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

const deleteOrder = async (req, res) => {
  try {
    const deleted = await Order.destroy({
      where: { order_id: req.params.id },
    });
    if (deleted) {
      res.status(204).json({ message: 'Order deleted' });
    } else {
      res.status(404).json({ message: 'Order not found' });
    }
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

export default{
    createOrder,
    quoteOrder,
    getAllOrders,
    getOrderById,
    updateOrder,
    deleteOrder
};