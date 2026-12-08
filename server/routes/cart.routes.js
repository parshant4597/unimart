import express from 'express';
import { auth, requireRole } from '../middlewares/auth.user.js';
import { addToCart, cancelMyOrder, cancelOrder, clearCart, confirmOrder, findAOrder, getActiveOrdersByDeliveryPerson, getCart, getOrderHistory, markOrderForPickup, markOrderOutForDelivery, orderCart, processOrderDelivery, removeItemFromCart, sendRequest } from '../controllers/cart.controller.js';
import { postPrintOrder, uploadPrintFile } from '../controllers/printer.controller.js';

const router = express.Router();
const shopkeeper = [...auth, requireRole('Shopkeeper')];
const student = [...auth, requireRole('Student')];

// Every cart/order route needs a logged-in, verified user acting for themselves
router.get('/getcart/:userId', ...auth, getCart);
router.post('/add', ...student, addToCart);
router.post('/remove', ...student, removeItemFromCart);
router.post('/clear', ...student, clearCart);

router.post('/order', ...student, orderCart);
router.get('/order/history/:userId', ...auth, getOrderHistory);
router.get('/order/delivery/:deliveryPersonId', ...student, getActiveOrdersByDeliveryPerson);
router.get('/order/:userId', ...auth, findAOrder);

router.post('/order/request', ...student, sendRequest);
router.post('/order/confirm', ...student, confirmOrder);
router.post('/order/cancel', ...shopkeeper, cancelOrder);
router.post('/order/cancel-mine', ...student, cancelMyOrder);
router.post('/order/markForPickup', ...shopkeeper, markOrderForPickup);
router.post('/order/markForDelivery', ...student, markOrderOutForDelivery);
router.post('/order/markDelivered', ...student, processOrderDelivery);

// Printing
router.post('/print/upload', ...student, express.raw({ type: 'application/pdf', limit: '20mb' }), uploadPrintFile);
router.post('/print/request', ...student, postPrintOrder);

export default router;
