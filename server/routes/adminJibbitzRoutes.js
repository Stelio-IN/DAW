import { Router } from 'express';
import jibbitz from '../controllers/adminJibbitzController.js';
import { receiveImage } from '../middleware/receiveImage.js';

// Montado em /api/admin/jibbitz: a autenticação de administrador é feita em adminRoutes.js.
const router = Router();

// As rotas com nome fixo ficam antes de /:id.
router.get('/vendas', jibbitz.listSales);

router.get('/categorias', jibbitz.listCategories);
router.post('/categorias', jibbitz.createCategory);
router.put('/categorias/:id', jibbitz.updateCategory);
router.delete('/categorias/:id', jibbitz.removeCategory);

router.get('/grupos', jibbitz.listGroups);
router.post('/grupos', jibbitz.createGroup);
router.put('/grupos/:id', jibbitz.updateGroup);
router.delete('/grupos/:id', jibbitz.removeGroup);
router.post('/grupos/:id/itens', jibbitz.addGroupItem);
router.delete('/grupos/itens/:itemId', jibbitz.removeGroupItem);

router.get('/promocoes', jibbitz.listPromotions);
router.post('/promocoes', jibbitz.createPromotion);
router.put('/promocoes/:id', jibbitz.updatePromotion);
router.delete('/promocoes/:id', jibbitz.removePromotion);
router.post('/promocoes/:id/itens', jibbitz.addPromotionItem);
router.delete('/promocoes/itens/:itemId', jibbitz.removePromotionItem);

router.put('/imagens/:imageId', jibbitz.updateImage);
router.put('/imagens/:imageId/principal', jibbitz.makePrimary);
router.delete('/imagens/:imageId', jibbitz.removeImage);

router.get('/', jibbitz.list);
router.post('/', jibbitz.create);
router.get('/:id', jibbitz.detail);
router.put('/:id', jibbitz.update);
router.delete('/:id', jibbitz.remove);
router.put('/:id/stock', jibbitz.updateStock);
router.post('/:id/imagens', jibbitz.addImage);
router.post('/:id/imagens/upload', receiveImage, jibbitz.uploadImage);

export default router;
