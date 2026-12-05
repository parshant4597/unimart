import express from 'express';
import { addProduct, deleteProduct, getMenuByShopkeeperId, getProductsForShopkeeper } from '../controllers/product.controller.js';
import { auth, requireRole } from '../middlewares/auth.user.js';

const router = express.Router();
const shopkeeper = [...auth, requireRole('Shopkeeper')];

router.get('/menu/:userId', ...shopkeeper, getMenuByShopkeeperId);
router.get('/delete/:productId', ...shopkeeper, deleteProduct);
router.post('/add', ...shopkeeper, addProduct);
router.get('/:shopId', ...auth, getProductsForShopkeeper);

export default router;
