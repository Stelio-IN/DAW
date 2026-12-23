import { Router } from 'express';
import orderController from '../controllers/orderController.js';
import { authenticateToken, requireAdmin } from '../middleware/authMiddleware.js';

const router = Router();

router.post('/', authenticateToken, orderController.createOrder);
router.get('/', authenticateToken, requireAdmin, orderController.getAllOrders);
router.get('/:id', authenticateToken, requireAdmin, orderController.getOrderById);
router.put('/:id', authenticateToken, requireAdmin, orderController.updateOrder);
router.delete('/:id', authenticateToken, requireAdmin, orderController.deleteOrder);

export default router;
