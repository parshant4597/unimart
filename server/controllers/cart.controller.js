import { DELIVERY_RADIUS_M, LOCATION_MAX_AGE_MS, distanceMetres } from '../utils/geo.js';
import { PERSON, FRIEND, SHOP_OWNER, SHOP_CARD, PRODUCT_LINE, PRODUCT_CARD, SHOP_WITH_OWNER } from '../utils/fields.js';
import User from '../models/user.model.js';
import Cart from '../models/cart.model.js';
import Shop from '../models/shop.model.js';
import Coupon from '../models/coupon.model.js';
import Product from '../models/product.model.js';
import bcrypt from 'bcryptjs';
import { log } from 'console';
import Order from '../models/order.model.js';
import Transaction from '../models/transaction.model.js';
import { sendMessageToUser } from '../src/socket.js';


export const addToCart = async (req, res) => {
    try {
        const { userId, productId, quantity = 1 } = req.body;

        if (!userId || !productId) {
            return res.status(400).json({ message: "User ID and Product ID are required." });
        }

        const product = await Product.findById(productId).populate('shopkeeperId', 'name');
        if (!product) {
            return res.status(404).json({ message: "Product not found." });
        }

        let cart = await Cart.findOne({ userId });

        if (!cart) {
            cart = new Cart({ userId, items: [], totalPrice: 0 });
        } else {
            // Check if the cart already contains items from a different shop
            // (items only hold the product id, so look up the first product's shop)
            if (cart.items.length > 0) {
                const first = await Product.findById(cart.items[0].productId).select('shopkeeperId');
                if (first && first.shopkeeperId.toString() !== product.shopkeeperId._id.toString()) {
                    return res.status(400).json({ message: "Your cart has items from another shop. Clear it first to order from here." });
                }
            }
        }

        const existingItem = cart.items.find(item => item.productId.toString() === productId);

        if (existingItem) {
            existingItem.quantity += quantity;
            existingItem.total += product.price;
            cart.totalPrice += product.price;
        } else {
            cart.items.push({
                productId,
                quantity,
                name: product.productName,
                price: product.price,
            });
            cart.totalPrice += product.price;
        }

        await cart.save();

        res.status(200).json({
            message: "Product added to cart successfully.",
            cart,
        });
    } catch (error) {
        // console.error(error);


        res.status(500).json({ message: "Internal server error." });
    }
};

export const removeItemFromCart = async (req, res) => {
    try {
        const { userId, productId, quantity = 1 } = req.body;

        // Validate input
        if (!userId || !productId) {
            return res.status(400).json({ message: "User ID and Product ID are required." });
        }

        // Fetch cart
        const cart = await Cart.findOne({ userId });
        if (!cart) {
            return res.status(404).json({ message: "Cart not found." });
        }

        // Find the item in the cart
        const itemIndex = cart.items.findIndex(item => item.productId.toString() === productId);

        if (itemIndex === -1) {
            return res.status(404).json({ message: "Product not found in cart." });
        }

        // Reduce quantity or remove item
        const item = cart.items[itemIndex];
        if (item.quantity > quantity) {
            // Reduce quantity
            item.quantity -= quantity;
            cart.totalPrice -= item.price;
            item.total -= item.price;
        } else {
            // Remove item from cart (and its price from the total)
            cart.totalPrice -= item.price * item.quantity;
            cart.items.splice(itemIndex, 1);
        }

        // Save the updated cart
        await cart.save();

        res.status(200).json({
            message: "Product removed from cart successfully.",
            cart,
        });
    } catch (error) {
        // console.error(error);


        res.status(500).json({ message: "Internal server error." });
    }
};

export const getCart = async (req, res) => {
    try {
        const { userId } = req.params;

        if (!userId) {
            return res.status(400).json({ message: "User ID is required." });
        }

        const cart = await Cart.findOne({ userId }).populate({ path: 'items.productId', model: 'Product', select: PRODUCT_CARD });

        if (!cart) {
            return res.status(404).json({ message: "Cart not found." });
        }

        res.status(200).json(cart);
    } catch (error) {
        // console.error(error);


        res.status(500).json({ message: "Internal server error." });
    }
}

// In progress - to be completed soon
export const applyCoupon = async (req, res) => {
    try {
        const { code, cartId } = req.body;

        if (!cartId) {
            return res.status(400).json({ message: "Cart NOT found." });
        }

        const coupon = await Coupon.findOne({ code });
        if (!coupon) {
            return res.status(400).json({ message: "Invalid Coupon code" });
        }

        const cart = await Cart.findById(cartId);
        if (!cart) {
            return res.status(400).json({ message: "Cart NOT found." });
        }


    } catch (error) {
        console.error(error);
        if (!res.headersSent) res.status(500).json({ message: "Internal Server Error" });
    }
};

export const orderCart = async (req, res) => {
    try {
        const { userId, comments } = req.body;

        if (!userId) {
            return res.status(400).json({ message: "User ID is required." });
        }

        const user = await User.findById(userId);

        if (!user) return res.status(404).json({ message: "User not found." });

        const cart = await Cart.findOne({ userId }).populate({
            path: 'items.productId',
            select: PRODUCT_LINE,
            populate: { path: 'shopkeeperId', select: 'shopId' },
        });
        if (!cart) {
            return res.status(404).json({ message: "Cart not found." });
        }

        // Ensure all items in the cart belong to the same shop
        const shopIds = cart.items.map(item => item.productId.shopkeeperId._id.toString());
        const uniqueShopIds = [...new Set(shopIds)];
        if (uniqueShopIds.length > 1) {
            return res.status(400).json({ message: "All items in the cart must belong to the same shop." });
        }

        const cartItems = cart.items.map(item => {
            return {
                item: item.productId,
                totalPrice: item.total,
            }
        });

        if (cart.items.length === 0) return res.status(400).json({ message: "Cart is empty." });
        const orderTotal = cartItems.reduce((sum, i) => sum + (i.totalPrice || 0), 0);
        const shopId = cart.items[0].productId.shopkeeperId.shopId;

        // Take the coins now. The condition makes it safe even if two orders are placed at once.
        const charged = await User.findOneAndUpdate(
            { _id: userId, coins: { $gte: orderTotal } },
            { $inc: { coins: -orderTotal } },
            { new: true }
        );
        if (!charged) {
            return res.status(400).json({ message: `Not enough coins. You need ${orderTotal} pts and have ${user.coins} pts.` });
        }

        let order;
        try {
            order = new Order({
                comments: comments,
                userId,
                productDetails: cartItems,
                shopId,
                orderTotal,
                chargedAtOrder: true,
            });
            await order.save();
        } catch (err) {
            await User.findByIdAndUpdate(userId, { $inc: { coins: orderTotal } }); // give the coins back
            throw err;
        }

        const debit = await new Transaction({
            userId, coinsEarned: 0, coinsSpent: orderTotal, orderId: order._id, title: "Order Payment",
        }).save();
        await User.findByIdAndUpdate(userId, { $push: { transactionHistory: debit._id } });

        // Clear cart
        cart.items = [];
        cart.totalPrice = 0;
        await cart.save();

        res.status(200).json({
            message: "Order placed successfully. Waiting for the acceptance!",
            order: order,
            coins: charged.coins,
        });
    } catch (error) {
        // console.error(error);


        res.status(500).json({ message: "Internal server error." });
    }
};

export const findAOrder = async (req, res) => {
    try {
        const { userId } = req.params;

        if (!userId) {
            return res.status(400).json({ message: "User ID is required." });
        }

        const order = await Order.find({ userId })
            .select('+otp') // the customer must see the delivery code to share it
            .populate('userId', PERSON)
            .populate('deliveryPersonId', PERSON)
            .populate(SHOP_WITH_OWNER)
            .populate('productDetails.item', PRODUCT_LINE);

        if (!order) {
            return res.status(404).json({ message: "Order not found." });
        }

        res.status(200).json({
            message: "Order found successfully.",
            order,
        });
    } catch (error) {
        // console.error(error);


        res.status(500).json({ message: "Internal server error." });
    }
}

export const sendRequest = async (req, res) => {
    try {
        const { orderId, sendToFriends } = req.body;

        // Validate orderId
        if (!orderId) {
            return res.status(400).json({ message: "No order ID provided." });
        }

        // Only the person who placed the order can send delivery requests for it
        const ownOrder = await Order.findById(orderId).select('userId');
        if (!ownOrder) return res.status(404).json({ message: "Order not found." });
        if (ownOrder.userId?.toString() !== req.user._id.toString()) {
            return res.status(403).json({ message: "This is not your order." });
        }

        // Fetch the order details and populate related fields
        const order = await Order.findById(orderId)
            .populate('userId', PERSON)
            .populate('productDetails.item', PRODUCT_LINE);

        // Validate the existence of the order
        if (!order) {
            return res.status(400).json({ message: "No order exists with this ID." });
        }

        // Ensure the order status is "Pending"
        if (order?.orderStatus !== "Pending") {
            return res.status(400).json({ message: "Delivery Partner already assigned." });
        }

        // Filter approved friends (read from the logged-in customer, so the
        // friend list is not sent to delivery people inside the order)
        const placedByFriends = (req.user.friendList || []).filter(
            (friend) => friend.status === 'Approved' && friend.id.toString() !== order.userId._id.toString()
        );

        const populatedFriends = await Promise.all(
            placedByFriends.map(async (friend) => {
                const populatedFriend = await User.findById(friend.id).select('_id');
                return {
                    populatedFriend,
                };
            })
        );

        // Log debugging information
        // console.log("sendToFriends:", sendToFriends);
        // console.log("Friend List:", order.userId.friendList);

        // Fetch shop details concurrently
        const shops = await Promise.all(
            order.productDetails.map(async (product) => {
                if (product.item.shopkeeperId) {
                    return await Shop.findOne({ owner: product.item.shopkeeperId }).select('shopName location').lean();
                }
                return null;
            })
        );

        // Calculate delivery fee
        let totalFee = 0;
        order.productDetails.forEach((product) => {
            totalFee += product?.totalPrice || 0;
        });
        const deliveryFee = Math.ceil(0.08 * totalFee);

        // Who may get the request: students who chose to deliver, are not the customer,
        // and (when the shop has a location) shared a fresh location within 250 m of it.
        const shopPoint = shops.find((sh) => sh?.location?.lat != null)?.location;
        const candidates = sendToFriends
            ? populatedFriends.map((f) => f.populatedFriend?._id).filter(Boolean)
            : null;
        const query = { agreesToDeliver: true, role: 'Student', _id: { $ne: order.userId._id } };
        if (candidates) query._id = { $in: candidates, $ne: order.userId._id };
        const deliverers = await User.find(query).select('_id deliveryLocation').lean();

        const recipients = !shopPoint
            ? deliverers // shop has not set a location yet: fall back to every opted-in student
            : deliverers.filter((d) => {
                const loc = d.deliveryLocation;
                if (loc?.lat == null || !loc.updatedAt) return false;
                if (Date.now() - new Date(loc.updatedAt).getTime() > LOCATION_MAX_AGE_MS) return false;
                return distanceMetres(shopPoint, loc) <= DELIVERY_RADIUS_M;
            });

        // The browser only needs the shop name, not where it is
        const shopsForClient = shops.map((sh) => sh && { _id: sh._id, shopName: sh.shopName });
        recipients.forEach((u) => {
            sendMessageToUser(u._id, {
                event: "order-request",
                data: { order, shops: shopsForClient, deliveryFee },
            });
        });

        // Respond with success
        return res.status(200).json({
            message: recipients.length
                ? "Requests sent to nearby delivery partners."
                : "No delivery partner is near the shop right now.",
            notified: recipients.length,
            order,
            shops: shopsForClient,
        });
    } catch (error) {
        // Log and respond with error
        console.error("Error in sendRequest:", error);
        return res.status(500).json({ message: "Internal Server Error", error: error.message });
    }
};

export const confirmOrder = async (req, res) => {
    try {
        const { orderId, userId } = req.body;

        if (!orderId) return res.status(400).json({ message: "No order ID found." });

        if (!userId) return res.status(400).json({ message: "No user ID found." });

        const order = await Order.findById(orderId);
        if (!order) return res.status(404).json({ message: "Order not found." });
        if (order.userId.toString() === userId.toString()) {
            return res.status(400).json({ message: "You cannot deliver your own order." });
        }
        if (order.orderStatus !== "Pending" || order.deliveryPersonId) {
            return res.status(400).json({ message: order.orderStatus === "Cancelled" ? "This order was cancelled." : "Another delivery partner already took this order." });
        }

        // Claim the order in one step so two partners tapping Accept together cannot both win
        const updatedOrder = await Order.findOneAndUpdate(
            { _id: orderId, orderStatus: "Pending", deliveryPersonId: null },
            { deliveryPersonId: userId, orderStatus: "Accepted" },
            { new: true }
        )
            .populate('userId', PERSON)
            .populate('productDetails.item', PRODUCT_LINE);

        if (!updatedOrder) return res.status(400).json({ message: "Another delivery partner already took this order." });



        const deliveryPerson = await User.findById(userId).select('-password');

        if (!deliveryPerson) {
            return res.status(404).json({ message: "Delivery person not found." });
        }

        // Send message to the user who placed the order
        sendMessageToUser(updatedOrder?.userId, {
            event: 'order-accepted',
            data: { updatedOrder, deliveryPerson },
        });

        // Send message to all shopkeepers associated with the order
        const shopkeeperIds = updatedOrder.productDetails.map(detail => detail.item.shopkeeperId);
        for (const shopkeeper of shopkeeperIds) {
            sendMessageToUser(shopkeeper, {
                event: 'order-accepted',
                data: { updatedOrder, deliveryPerson },
            });
        }

        return res.status(200).json({ message: "Order confirmed and notifications sent.", updatedOrder });
    } catch (err) {
        // console.log(err);


        return res.status(500).json({ message: err.message });
    }
};

// Give the coins back for a food order that was paid at order time and then cancelled.
// Safe to call twice: the `refunded` flag makes the second call do nothing.
export const refundOrder = async (orderId) => {
    const o = await Order.findOneAndUpdate(
        { _id: orderId, chargedAtOrder: true, refunded: { $ne: true } },
        { refunded: true },
        { new: true }
    );
    if (!o) return 0;
    await User.findByIdAndUpdate(o.userId, { $inc: { coins: o.orderTotal } });
    const t = await new Transaction({
        userId: o.userId, coinsEarned: o.orderTotal, coinsSpent: 0, orderId: o._id, title: "Order Refund",
    }).save();
    await User.findByIdAndUpdate(o.userId, { $push: { transactionHistory: t._id } });
    sendMessageToUser(o.userId, { event: "transaction-event-trigger", data: await User.findById(o.userId).populate('friendList.id', FRIEND) });
    return o.orderTotal;
};

export const cancelOrder = async (req, res) => {
    try {
        const { orderId, shopkeeperId } = req.body;

        if (!orderId) return res.status(400).json({ message: "Order ID not found." });
        if (!shopkeeperId) return res.status(400).json({ message: "Shopkeeper ID not found." });

        const order = await Order.findById(orderId).populate('productDetails.item');

        if (!order) return res.status(400).json({ message: "Order not found." });

        // Verify that the request is being sent by the shopkeeper from whose shop the order is placed
        const isAuthorized = order.productDetails.some(detail => detail.item.shopkeeperId.toString() === shopkeeperId);
        if (!isAuthorized) return res.status(403).json({ message: "You are not authorized to cancel this order." });

        if (order.orderStatus === "Cancelled" || order.orderStatus === "Delivered") {
            return res.status(400).json({ message: `This order is already ${order.orderStatus.toLowerCase()}.` });
        }
        // Once the partner has the food the shop can no longer take it back
        if (order.orderStatus === "Out for Delivery") {
            return res.status(400).json({ message: "The delivery partner has already picked this order up." });
        }

        // Change the status only if nobody moved it on in the meantime
        const cancelled = await Order.findOneAndUpdate(
            { _id: order._id, orderStatus: { $in: ["Pending", "Accepted", "Completed"] } },
            { orderStatus: "Cancelled" },
            { new: true }
        );
        if (!cancelled) return res.status(400).json({ message: "This order has already moved on and cannot be cancelled." });

        sendMessageToUser(order.userId, { event: 'order-cancelled', data: { order: cancelled } });
        if (order.deliveryPersonId) {
            sendMessageToUser(order.deliveryPersonId, { event: 'order-cancelled', data: { order: cancelled } });
        }
        const refunded = await refundOrder(order._id);

        res.status(200).json({ message: refunded ? `Order cancelled. ${refunded} pts refunded to the customer.` : "Order cancelled successfully.", order });
    } catch (error) {
        // console.log(error);


        res.status(500).json({ message: "Internal server error." });
    }
}

export const markOrderForPickup = async (req, res) => {
    try {
        const { orderId, shopkeeperId } = req.body;

        if (!orderId) return res.status(400).json({ message: "Order ID is required." });
        if (!shopkeeperId) return res.status(400).json({ message: "Shopkeeper ID is required." });

        const order = await Order.findById(orderId).populate('productDetails.item');

        if (!order) return res.status(404).json({ message: "Order not found." });

        const isAuthorized = order.productDetails.some(detail => detail.item.shopkeeperId.toString() === shopkeeperId);
        if (!isAuthorized) return res.status(403).json({ message: "You are not authorized to mark this order for pickup." });

        if (order.orderStatus === "Completed") return res.status(400).json({ message: "Order already marked as Completed!" });
        // Only an order that a delivery partner has accepted can be marked ready (never one already picked up)
        if (order.orderStatus !== "Accepted") {
            return res.status(400).json({ message: order.orderStatus === "Pending" ? "No delivery partner has accepted this order yet." : `This order is already ${order.orderStatus.toLowerCase()}.` });
        }

        order.orderStatus = "Completed";
        await order.save();

        const shopKeeper = await User.findById(shopkeeperId).select('-password');
        shopKeeper?.orderHistory?.push(order);

        const shop = await Shop.findOne({ owner: shopkeeperId }).select('shopName');
        const shopName = shop ? shop.shopName : 'Unknown Shop';

        if (order.deliveryPersonId) {
            sendMessageToUser(order.deliveryPersonId, {
                event: 'order-ready-for-pickup',
                data: { order, shopName },
            });
        }

        shopKeeper?.orderHistory?.push(order);
        await shopKeeper.save();

        res.status(200).json({ message: "Order marked as prepared for pickup.", order });
    } catch (error) {
        // console.log(error);


        res.status(500).json({ message: "Internal server error." });
    }
}

export const getActiveOrdersByDeliveryPerson = async (req, res) => {
    try {
        const { deliveryPersonId } = req.params;

        if (!deliveryPersonId) {
            return res.status(400).json({ message: "Delivery Person ID is required." });
        }

        const orders = await Order.find({
            deliveryPersonId,
            orderStatus: { $in: ["Accepted", "Out for Delivery", "Completed"] }
        })
            .populate('userId', PERSON)
            .populate(SHOP_WITH_OWNER)
            .populate('productDetails.item', PRODUCT_LINE);

        // No active deliveries is a normal answer (an empty list), not an error
        const sentOrders = orders.filter(order => order?.pdfLink ? null : order);

        res.status(200).json({
            message: "Active orders found successfully.",
            orders: sentOrders,
        });
    } catch (error) {
        // console.error(error);


        res.status(500).json({ message: "Internal server error." });
    }
};

export const markOrderOutForDelivery = async (req, res) => {
    try {
        const { orderId, deliveryPersonId } = req.body;

        if (!orderId) return res.status(400).json({ message: "Order ID is required." });
        if (!deliveryPersonId) return res.status(400).json({ message: "Delivery Person ID is required." });

        const order = await Order.findById(orderId).populate('productDetails.item');

        if (!order) return res.status(404).json({ message: "Order not found." });

        if (order.deliveryPersonId?.toString() !== deliveryPersonId) {
            return res.status(403).json({ message: "You are not authorized to update this order." });
        }

        // The delivery partner may confirm pickup as soon as they hold the food, even if
        // the shop forgot to press "Mark ready".
        if (order.orderStatus !== "Completed" && order.orderStatus !== "Accepted") {
            return res.status(400).json({ message: "Order is not in a state that can be marked as out for delivery." });
        }

        order.orderStatus = "Out for Delivery";

        // Generate a 4-digit OTP
        const otp = Math.floor(1000 + Math.random() * 9000).toString();
        order.otp = otp;

        await order.save();

        // Notify the user who placed the order
        sendMessageToUser(order.userId, {
            event: 'order-out-for-delivery',
            data: { order },
        });

        res.status(200).json({ message: "Order status updated to Out for Delivery.", order });
    } catch (error) {
        res.status(500).json({ message: "Internal server error." });
    }
};

export const processOrderDelivery = async (req, res) => {
    try {
        const { orderId, deliveryPersonId, otp } = req.body;

        if (!orderId) return res.status(400).json({ message: "Order ID is required." });
        if (!deliveryPersonId) return res.status(400).json({ message: "Delivery Person ID is required." });
        if (!otp) return res.status(400).json({ message: "OTP is required." });

        const order = await Order.findById(orderId)
            .select('+otp')
            .populate('userId', PERSON)
            .populate('productDetails.item', PRODUCT_LINE)
            .populate('deliveryPersonId', PERSON);

        if (!order) return res.status(404).json({ message: "Order not found." });

        // Only the delivery person assigned to this order can complete it
        if (order.deliveryPersonId?._id?.toString() !== deliveryPersonId) {
            return res.status(403).json({ message: "You are not assigned to this order." });
        }

        if (order.orderStatus !== "Out for Delivery") {
            return res.status(400).json({ message: order.orderStatus === "Delivered" ? "This order is already delivered." : "This order is not out for delivery." });
        }
        if (!otp || order.otp !== String(otp)) {
            return res.status(400).json({ message: "Invalid OTP." });
        }

        // Close the order in one step: a double tap or a retry can only pay out once
        const closed = await Order.findOneAndUpdate(
            { _id: order._id, orderStatus: "Out for Delivery" },
            { orderStatus: "Delivered", otp: null },
            { new: true }
        );
        if (!closed) return res.status(400).json({ message: "This order is already delivered." });

        const totalOrderValue = order.productDetails.reduce((acc, item) => acc + item.totalPrice, 0);
        const totalDeliveryPersonEarnings = Math.ceil(totalOrderValue * 0.08);
        const totalShopKeeperEarnings = Math.ceil(totalOrderValue * 0.87);
        const totalAdminEarnings = totalOrderValue - totalDeliveryPersonEarnings - totalShopKeeperEarnings;

        const [user, deliveryPerson, admin, shopkeeper] = await Promise.all([
            User.findById(order.userId._id),
            User.findById(order.deliveryPersonId._id),
            User.findOne({ role: 'Admin' }).sort({ createdAt: 1 }),
            User.findOne({ shopId: order.shopId })
        ]);

        if (!shopkeeper || !admin) {
            return res.status(500).json({ message: "Shop owner or admin account not found." });
        }

        const tx = (userId, earned, spent, title) =>
            new Transaction({ userId, coinsEarned: earned, coinsSpent: spent, orderId: order._id, title }).save();
        // $inc changes balances in the database itself, so two updates at once never overwrite each other
        const pay = async (person, amount, title) => {
            const t = await tx(person._id, amount > 0 ? amount : 0, amount < 0 ? -amount : 0, title);
            await User.updateOne({ _id: person._id }, { $inc: { coins: amount }, $push: { transactionHistory: t._id } });
        };

        await Promise.all([
            // Food orders were already paid when placed; older orders are charged now
            order.chargedAtOrder ? null : pay(user, -totalOrderValue, "Order Debit"),
            pay(deliveryPerson, totalDeliveryPersonEarnings, "Delivery Credit"),
            pay(shopkeeper, totalShopKeeperEarnings, "Order Credit"),
            pay(admin, totalAdminEarnings, "Order Commission"),
        ]);

        sendMessageToUser(user, {
            event: "transaction-event-trigger",
            data: await User.findById(user._id).populate('friendList.id', FRIEND)
        })

        sendMessageToUser(deliveryPerson, {
            event: "transaction-event-trigger",
            data: await User.findById(deliveryPerson._id).populate('friendList.id', FRIEND)
        })

        sendMessageToUser(shopkeeper, {
            event: "transaction-event-trigger",
            data: await User.findById(shopkeeper._id)
        })

        sendMessageToUser(admin, {
            event: "transaction-event-trigger",
            data: await User.findById(admin._id)
        })

        return res.status(200).json({
            message: "Order processed and marked as delivered successfully.",
            order: await Order.findById(orderId),
            user: order.userId._id
        });
    } catch (error) {
        res.status(500).json({ message: "Internal server error." });
    }
};

export const getOrderHistory = async (req, res) => {
    try {
        const { userId } = req.params;

        if (!userId) {
            return res.status(400).json({ message: "User ID is required." });
        }

        // Shops see every order placed with them; students see the orders they delivered
        const shop = await Shop.findOne({ owner: userId }).select('_id');
        const filter = shop
            ? { shopId: shop._id }
            : { deliveryPersonId: userId, orderStatus: { $in: ["Delivered", "Cancelled"] } };

        const orders = await Order.find(filter)
            .sort({ createdAt: -1 })
            .populate('userId', PERSON)
            .populate('deliveryPersonId', PERSON)
            .populate(SHOP_WITH_OWNER)
            .populate('productDetails.item', PRODUCT_LINE);

        res.status(200).json({
            message: "Order history retrieved successfully.",
            orders,
        });
    } catch (error) {
        res.status(500).json({ message: "Internal server error." });
    }
};
// Empty the cart (used when switching to a different shop)
export const clearCart = async (req, res) => {
    try {
        const { userId } = req.body;
        if (!userId) return res.status(400).json({ message: "User ID is required." });
        const cart = await Cart.findOneAndUpdate({ userId }, { items: [], totalPrice: 0 }, { new: true });
        res.status(200).json({ message: "Cart cleared.", cart });
    } catch (error) {
        res.status(500).json({ message: "Internal server error." });
    }
};


// The customer cancels their own order while nobody has accepted it yet; coins come straight back
export const cancelMyOrder = async (req, res) => {
    try {
        const { orderId } = req.body;
        if (!orderId) return res.status(400).json({ message: "Order ID is required." });

        const order = await Order.findOneAndUpdate(
            { _id: orderId, userId: req.user._id, orderStatus: "Pending", pdfLink: { $exists: false } },
            { orderStatus: "Cancelled" },
            { new: true }
        );
        if (!order) {
            return res.status(400).json({ message: "You can only cancel an order that no delivery partner has accepted yet." });
        }
        const refunded = await refundOrder(order._id);
        return res.status(200).json({
            message: refunded ? `Order cancelled. ${refunded} pts refunded.` : "Order cancelled.",
            order,
            refunded,
        });
    } catch (error) {
        return res.status(500).json({ message: "Internal server error." });
    }
};
