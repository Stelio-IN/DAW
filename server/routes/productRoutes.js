import { Router } from 'express';
import productController from '../controllers/productController.js';
import { authenticateToken, requireAdmin } from '../middleware/authMiddleware.js';

const router = Router();

router.post('/', productController.createProduct);
router.get('/', productController.getAllProducts);
router.get('/busca-id/:id', productController.getProductById);
router.put('/:id', productController.updateProduct);
router.delete('/:id', productController.deleteProduct);
router.get('/pr', productController.products);
router.get('/pr/filters', productController.filterProducts);
router.get('/pr/:id', productController.getProductsEspecific);
router.get('/compras', authenticateToken, requireAdmin, productController.ProductHistory);
router.get('/comprasUsuario', authenticateToken, productController.UsuarioProductHistory);
router.get('/compras/:orderId', authenticateToken, requireAdmin, productController.ProductHistoryByOrderId);
router.get('/pr/byCategories/:categoryIds', productController.getProductsByCategories);
router.get('/pr/byColor/:colorId', productController.getProductsByColor);
router.get('/pr/byPrice/:min/:max', productController.getProductsByPrice);
router.get('/pr/bySizes/:sizeIds', productController.getProductsBySize);
router.get('/pr/pr/byNav', productController.getProductsFilteredMenu);
router.get('/pr/byGender/:genderId', productController.getProductsByGender);

// Administração
router.use(['/faturamento', '/pedido', '/lucro', '/pedidos-promocao', '/perdas-promocao', '/categorias', '/produto', '/estoque'], authenticateToken, requireAdmin);
router.get('/faturamento/mensal', productController.getFaturamentoMesAtual);
router.get('/pedido/mensal', productController.getTotalPedidosMensais);
router.get('/lucro/mensal', productController.getLucroMesAtual);
router.get('/pedidos-promocao/mensal', productController.getVendasPromocaoMensal);
router.get('/perdas-promocao/mensal', productController.getPerdasPromocaoMensal);
router.get('/faturamento/diario', productController.getFaturamentoPorDia);
router.get('/categorias/mais-vendidas', productController.getCategoriasMaisVendidas);
router.get('/categorias/mais-vendidas-mensal', productController.getCategoriasVendidasPorMes);
router.get('/produto/mais-vendidos-mensal', productController.getProdutosMaisVendidosPorMes );
router.get('/produto/maior-margem', productController.getProdutosMaiorMargemPorMes );
router.get('/faturamento/por-hora', productController.getpedidosEReceitaPorHora);
router.get('/estoque/total', productController.estoqueTotal);
router.get('/estoque/zero', productController.Semestoque);
router.get('/Produto/SemEstoque', productController.ProdutosSemEstoqueDetalhado);
router.get('/Produto/estoque-critico', productController.ProdutosEstoqueCritico);
router.get('/Produto/estoque-por-cor', productController.ProdutosComEstoquePorCor);
router.get('/Produto/buscar-nome/:id', productController.getProductByName);



export default router;
