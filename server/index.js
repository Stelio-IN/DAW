import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
dotenv.config();
import paypal from '@paypal/checkout-server-sdk';

// Importação das rotas
import routerUser from './routes/userRoutes.js';
import routerProduct from './routes/productRoutes.js';
import routerCategory from './routes/categoryRoutes.js';
import routerColor from './routes/colorRoutes.js';
import routerProductColor from './routes/productColorRoutes.js';
import routerProductImage from './routes/productImageRoutes.js';
import routerOrder from './routes/orderRoutes.js';
import routerOrderItem from './routes/orderItemRoutes.js';

import routerGender from './routes/genderRoutes.js';
import routerSize from './routes/sizeRoutes.js';
import routerSizeType from './routes/sizeTypeRoutes.js';

import paymentRoutes from './routes/paymentRoutes.js';

import imageUploadRoutes from './routes/imageUpload.js';
import jibbitzRoutes from './routes/jibbitzRoutes.js';
import routerProductColorSize from './routes/productColorSizeRoutes.js';
import routerProductPromotion from './routes/productPromotionRoutes.js';
import routerPromotion from './routes/promotionRoutes.js';
import { authenticateToken, requireAdmin, adminForWrites } from './middleware/authMiddleware.js';
import adminRoutes from './routes/adminRoutes.js';



const app = express();

// Opções de CORS
const corsOptions = {
  origin: ['http://localhost:5173', 'http://localhost:5174'], // frontend (Vite)
  methods: ['GET', 'POST', 'PUT', 'DELETE'],
  allowedHeaders: ['Content-Type', 'Authorization'],
  credentials: true,
};

// Middleware
app.use(cors(corsOptions));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Rotas
app.use('/api/users', routerUser);
app.use('/api/admin', adminRoutes);
app.use('/api/products', adminForWrites, routerProduct);
app.use('/api/categories', adminForWrites, routerCategory);
app.use('/api/colors', adminForWrites, routerColor);
app.use('/api/product-colors', adminForWrites, routerProductColor);
app.use('/api/product-color-size', authenticateToken, requireAdmin, routerProductColorSize);
app.use('/api/product-images', adminForWrites, routerProductImage);
app.use('/api/product-product-promotions', adminForWrites, routerProductPromotion);
app.use('/api/product-promotions', adminForWrites, routerPromotion);
app.use('/api/orders', routerOrder);
app.use('/api/orderitems', routerOrderItem);
app.use('/api/gender', adminForWrites, routerGender);
app.use('/api/sizes', adminForWrites, routerSize);
app.use('/api/sizesType', adminForWrites, routerSizeType);
app.use('/api', paymentRoutes);
app.use('/api/images', authenticateToken, requireAdmin, imageUploadRoutes);
app.use('/api/jibbitz', jibbitzRoutes);

// Rota de teste
app.get('/', (req, res) => {
    res.json('API DAO SEMESTRAL WORK');
});



// Porta do servidor
const PORT = process.env.PORT || 3005;
if (process.env.NODE_ENV !== 'test') {
  app.listen(PORT, () => console.log(`Server running on port ${PORT}`));
}



const environment = new paypal.core.SandboxEnvironment('AerA9zAAOphDi3X_h8qYVVrKhKLDSbnI0YNH_CsgcPmV5uQOB5zaq-MH5QgLiGgsLYUm0KplpHV8OJoF', 'EPpS6S2sZ6vQx6TufxeoMxhmXkr4Q9CIllVyjqxcdU3GnxCA3yijNhHlD5xZ-LOHKNX3ZRX2c7LV8N4Y');
const client = new paypal.core.PayPalHttpClient(environment);

app.post('/create-order', authenticateToken, requireAdmin, async (req, res) => {
  const request = new paypal.orders.OrdersCreateRequest();
  request.requestBody({
    intent: 'CAPTURE',
    purchase_units: [
      {
        amount: {
          currency_code: 'USD',
          value: '10.00',
        },
      },
    ],
  });

  const response = await client.execute(request);
  res.json({ id: response.result.id });
});

app.post('/capture-order', authenticateToken, requireAdmin, async (req, res) => {
  const { orderID } = req.body;
  const request = new paypal.orders.OrdersCaptureRequest(orderID);
  const response = await client.execute(request);
  res.json(response.result);
});

export default app;
