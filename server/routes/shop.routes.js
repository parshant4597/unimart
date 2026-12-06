import express from 'express';
import { auth, requireRole } from '../middlewares/auth.user.js';
import { cancelPrintOrder, createShop, getAllShops, getShopLocation, clearShopLocation, getPrinters, getPrintOrders, getUnverifiedShops, markPrintAsPickedUp, markPrintForPickup, setShopLocation } from '../controllers/shop.controller.js';

const router = express.Router();
const shopkeeper = [...auth, requireRole('Shopkeeper')];

router.get('/get-shops', ...auth, getAllShops);
router.get('/get-unverified', ...auth, requireRole('Admin'), getUnverifiedShops);
router.post('/create-shop', ...shopkeeper, createShop);
router.post('/location', ...shopkeeper, setShopLocation);
router.get('/location', ...shopkeeper, getShopLocation);
router.delete('/location', ...shopkeeper, clearShopLocation);

// Print
router.get('/get-printers', ...auth, getPrinters);
router.get('/get-print-orders/:userId', ...shopkeeper, getPrintOrders);
router.post('/mark-order-completed', ...shopkeeper, markPrintForPickup);
router.post('/mark-as-picked', ...auth, markPrintAsPickedUp);
router.post('/mark-as-cancelled', ...shopkeeper, cancelPrintOrder);

export default router;
