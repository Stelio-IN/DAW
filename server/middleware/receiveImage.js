import multer from 'multer';

const INVALID_FORMAT = 'Formato não permitido. Use JPEG, PNG, WebP, AVIF ou GIF.';
const allowedTypes = new Set(['image/jpeg', 'image/png', 'image/webp', 'image/avif', 'image/gif']);
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024 + 1, files: 1, fields: 5, parts: 6, fieldSize: 1024 },
  fileFilter: (req, file, callback) => {
    if (!allowedTypes.has(file.mimetype)) return callback(new Error(INVALID_FORMAT));
    return callback(null, true);
  },
});

// Recebe um único ficheiro no campo "image" e responde em JSON quando o envio é inválido.
export const receiveImage = (req, res, next) => {
  const reject = (status, message) => res.status(status).json({ error: message, message });
  upload.single('image')(req, res, error => {
    if (!error) return next();
    if (error instanceof multer.MulterError) {
      return error.code === 'LIMIT_FILE_SIZE'
        ? reject(413, 'A imagem deve ter no máximo 5 MB.')
        : reject(400, 'Pedido de upload inválido.');
    }
    if (error.message === INVALID_FORMAT) return reject(415, INVALID_FORMAT);
    console.error('Erro ao receber imagem:', error);
    return reject(400, 'Não foi possível receber a imagem.');
  });
};
