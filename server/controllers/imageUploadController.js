import cloudinary from '../config/cloudinary.js';
import db from '../models/index.js';

const ProductImage = db.ProductImage;

export const matchesImageType = (file) => {
  const data = file.buffer;
  switch (file.mimetype) {
    case 'image/jpeg': return data.length >= 3 && data.subarray(0, 3).equals(Buffer.from([0xff, 0xd8, 0xff]));
    case 'image/png': return data.length >= 8 && data.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]));
    case 'image/gif': return data.length >= 6 && ['GIF87a', 'GIF89a'].includes(data.toString('ascii', 0, 6));
    case 'image/webp': return data.length >= 12 && data.toString('ascii', 0, 4) === 'RIFF' && data.toString('ascii', 8, 12) === 'WEBP';
    case 'image/avif': return data.length >= 12 && data.toString('ascii', 4, 8) === 'ftyp' && ['avif', 'avis'].includes(data.toString('ascii', 8, 12));
    default: return false;
  }
};

export const uploadToCloudinary = (file, folder) => new Promise((resolve, reject) => {
  const stream = cloudinary.uploader.upload_stream(
    { folder, resource_type: 'image' },
    (error, result) => error ? reject(error) : resolve(result)
  );
  stream.on('error', reject);
  stream.end(file.buffer);
});

const uploadImage = async (req, res) => {
  const productColorId = Number(req.params.product_color_id);
  if (!Number.isSafeInteger(productColorId) || productColorId < 1) {
    return res.status(400).json({ error: 'Cor do produto inválida.' });
  }
  if (!req.file || !matchesImageType(req.file)) {
    return res.status(400).json({ error: 'Envie uma imagem válida correspondente ao formato indicado.' });
  }

  try {
    const color = await db.ProductColor.findByPk(productColorId);
    if (!color) return res.status(404).json({ error: 'Cor do produto não encontrada.' });
    const upload = await uploadToCloudinary(req.file, `products/colors/${productColorId}`);

    const image = await ProductImage.create({
      product_color_id: productColorId,
      image_url: upload.secure_url,
      is_primary: false,
    });

    return res.status(200).json({
      message: 'Imagem enviada com sucesso!',
      image,
    });
  } catch (err) {
    console.error('Erro ao fazer upload:', err);
    return res.status(500).json({ error: 'Erro ao fazer upload da imagem.' });
  }
};





export default { uploadImage };
