import { Router } from 'express';
import orderItemController from '../controllers/orderItemController.js';
import { authenticateToken, requireAdmin } from '../middleware/authMiddleware.js';
const router = Router();

router.post('/', authenticateToken, requireAdmin, orderItemController.createOrderItem);
router.get('/', authenticateToken, requireAdmin, orderItemController.getAllOrderItems);
router.get('/:id', authenticateToken, requireAdmin, orderItemController.getOrderItemById);
router.put('/:id', authenticateToken, requireAdmin, orderItemController.updateOrderItem);
router.delete('/:id', authenticateToken, requireAdmin, orderItemController.deleteOrderItem);

router.get('/orders/my', authenticateToken, orderItemController.getOrderDetails);

export default router;
