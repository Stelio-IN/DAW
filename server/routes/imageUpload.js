import express from 'express';
import multer from 'multer';
import imageUploadController from '../controllers/imageUploadController.js';

const allowedTypes = new Set(['image/jpeg', 'image/png', 'image/webp', 'image/gif']);
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024 + 1, files: 1, fields: 5, parts: 6, fieldSize: 1024 },
  fileFilter: (req, file, callback) => {
    if (!allowedTypes.has(file.mimetype)) {
      return callback(new Error('Formato não permitido. Use JPEG, PNG, WebP ou GIF.'));
    }
    return callback(null, true);
  },
});
const router = express.Router();

router.post('/upload/:product_color_id', (req, res, next) => {
  upload.single('image')(req, res, error => {
    if (!error) return next();
    if (error instanceof multer.MulterError) {
      const message = error.code === 'LIMIT_FILE_SIZE' ? 'A imagem deve ter no máximo 5 MB.' : 'Pedido de upload inválido.';
      return res.status(error.code === 'LIMIT_FILE_SIZE' ? 413 : 400).json({ error: message });
    }
    if (error.message === 'Formato não permitido. Use JPEG, PNG, WebP ou GIF.') {
      return res.status(415).json({ error: error.message });
    }
    console.error('Erro ao receber imagem:', error);
    return res.status(400).json({ error: 'Não foi possível receber a imagem.' });
  });
}, imageUploadController.uploadImage);

export default router;
