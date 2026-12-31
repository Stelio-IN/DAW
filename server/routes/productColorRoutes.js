import { Router } from 'express';
import productColorController from '../controllers/productColorController.js';
import { authenticateToken, requireAdmin } from '../middleware/authMiddleware.js';

const router = Router();

router.post('/', productColorController.createProductColor);
router.get('/', productColorController.getAllProductColors);
router.get('/prod/:id', productColorController.getProductColorsByProductId);
router.get('/prod/', productColorController.getAllProducts);
router.get('/prod-info/', authenticateToken, requireAdmin, productColorController.getAllProductInfo);
router.get('/:id', productColorController.getProductColorById);
router.put('/:id', productColorController.updateProductColor);
router.delete('/:id', productColorController.deleteProductColor);

export default router;
