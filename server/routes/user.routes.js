import express from 'express';
import { addFriend, deleteFriend, editProfile, getAllUsers, getOrdersForShop, getProfile, getTransactionHistory, loginUser, logoutUser, registerUser, sendFriendRequest, startAcceptingOrders, updateDeliveryLocation } from '../controllers/user.controller.js';
import { auth, protectRoute, actAsSelf, requireRole } from '../middlewares/auth.user.js';
import { transferCoins, verifyShop } from '../controllers/admin.controller.js';
import { sendOtp, verifyOtp } from '../controllers/otp.controller.js';

const router = express.Router();

// PUBLIC
router.post('/register', registerUser);
router.post('/login', loginUser);
router.get('/logout', logoutUser);
router.post('/send-otp', sendOtp);
router.post('/verify-otp', verifyOtp);

// LOGGED IN (profile works before OTP too, so the app can refresh the user)
router.get('/profile/:userId', protectRoute, actAsSelf, getProfile);

// LOGGED IN + VERIFIED, own account only
router.post('/edit', ...auth, editProfile);
router.get('/transactions/:userId', ...auth, getTransactionHistory);
router.get('/orders/:userId', ...auth, requireRole('Shopkeeper'), getOrdersForShop);
router.post('/location', ...auth, requireRole('Student'), updateDeliveryLocation);
router.post('/accept-orders', ...auth, requireRole('Student'), startAcceptingOrders);
router.get('/all', ...auth, getAllUsers);

// FRIENDS
router.post('/send-request', ...auth, sendFriendRequest);
router.post('/add-friend', ...auth, addFriend);
router.post('/remove-friend', ...auth, deleteFriend);

// ADMIN
router.post('/verify-shop', ...auth, requireRole('Admin'), verifyShop);
router.post('/transfer-points', ...auth, requireRole('Admin'), transferCoins);

export default router;
