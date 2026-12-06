import mongoose from 'mongoose';
import { sendMessageToUser } from '../src/socket.js';

const idOf = (v) => (v?._id ?? v)?.toString();

const TEXT = {
    customer: {
        Pending: 'Order placed. Looking for a delivery partner.',
        Accepted: 'A delivery partner accepted your order.',
        Completed: 'Your order is ready for pickup.',
        'Out for Delivery': 'Your order is on the way! Keep your OTP ready.',
        Delivered: 'Delivered. Enjoy!',
        Cancelled: 'Your order was cancelled.',
    },
    courier: {
        Accepted: 'Order accepted. The shop is preparing it.',
        Completed: 'The order is ready. Go pick it up.',
        Delivered: 'Delivered. Coins added to your wallet.',
        Cancelled: 'This order was cancelled.',
    },
    shop: {
        Pending: 'New order received!',
        Accepted: 'A delivery partner is assigned to an order.',
        Delivered: 'An order was delivered.',
        Cancelled: 'An order was cancelled.',
    },
};

// Tell everyone involved in an order that it changed, so their screens update without a refresh.
// Called automatically after every order save/update (see order.model.js).
export async function broadcastOrder(order) {
    try {
        if (!order) return;
        const Shop = mongoose.model('Shop');
        const Product = mongoose.model('Product');

        const owners = new Set();
        if (order.shopId) {
            const shop = await Shop.findById(order.shopId).select('owner').lean();
            if (shop?.owner) owners.add(idOf(shop.owner));
        } else if (order.productDetails?.length) {
            const ids = order.productDetails.map((d) => idOf(d.item)).filter(Boolean);
            const products = await Product.find({ _id: { $in: ids } }).select('shopkeeperId').lean();
            products.forEach((p) => p.shopkeeperId && owners.add(idOf(p.shopkeeperId)));
        }

        const customer = idOf(order.userId);
        const courier = idOf(order.deliveryPersonId);
        const send = (userId, role) => {
            if (!userId) return;
            sendMessageToUser(userId, {
                event: 'order-updated',
                data: { orderId: idOf(order), status: order.orderStatus, role, message: TEXT[role]?.[order.orderStatus] || null },
            });
        };

        send(customer, 'customer');
        if (courier && courier !== customer) send(courier, 'courier');
        owners.forEach((o) => { if (o !== customer && o !== courier) send(o, 'shop'); });
    } catch (error) {
        console.error('broadcastOrder error:', error.message);
    }
}
