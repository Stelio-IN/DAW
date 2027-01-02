import express from 'express';
import imageUploadController from '../controllers/imageUploadController.js';
import { receiveImage } from '../middleware/receiveImage.js';

const router = express.Router();

router.post('/upload/:product_color_id', receiveImage, imageUploadController.uploadImage);

export default router;
