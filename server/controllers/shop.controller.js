import { PERSON, FRIEND, SHOP_OWNER, SHOP_CARD, PRODUCT_LINE, PRODUCT_CARD, SHOP_WITH_OWNER } from '../utils/fields.js';
import Shop from "../models/shop.model.js";
import User from "../models/user.model.js";
import Order from "../models/order.model.js";
import { isValidPoint } from '../utils/geo.js';
import Transaction  from "../models/transaction.model.js";

export const getAllShops = async (req, res) => {
    try {
        const shops = await Shop.find({ verified: true }).select(SHOP_CARD);
        // console.log(shops);


        if (!shops) return res.status(400).json({
            message: "No Shops Found Near You."
        });

        return res.status(200).json({ shops });
    } catch (error) {
        console.error(error);
        if (!res.headersSent) res.status(500).json({ message: "Internal Server Error" });
    }
}

export const createShop = async (req, res) => {
    try {
        const { shopName, shopType, shopImage, owner, lat, lng } = req.body;

        // console.log("SHOP: ", shopType);



        // Validate input
        if (!shopName || !shopImage || !owner || !shopType) {
            return res.status(400).json({ message: "All fields are required." });
        }

        // Check for duplicate shop
        const prevShop = await Shop.findOne({ $or: [{ shopName }, { owner }] });
        if (prevShop) {
            return res.status(400).json({
                message: "A shop with the same name or the logged account already exists."
            });
        }

        // Create shop
        const newShop = new Shop({ shopImage, shopName, owner, shopType });
        if (isValidPoint(Number(lat), Number(lng))) newShop.location = { lat: Number(lat), lng: Number(lng) };
        await newShop.save();

        // Update user
        const user = await User.findByIdAndUpdate(
            owner,
            { shopId: newShop?._id, shopType: shopType, isShopVerified: true },
            { new: true }
        );
        if (!user) {
            return res.status(404).json({ message: "Owner not found." });
        }

        // Return success response
        return res.status(201).json({
            message: "Restaurant Listed.",
            shop: newShop,
            user
        });
    } catch (error) {
        // console.error("Error creating shop:", error.message);


        return res.status(500).json({ error: error.message });
    }
};

export const getUnverifiedShops = async (req, res) => {
    try {
        const shops = await Shop.find({ verified: false }).select(SHOP_CARD).populate('owner', 'name email phone');

        if (!shops) return res.status(400).json({
            message: "Can't find any recent shop registrations."
        })
        return res.status(200).json({
            shops
        })
    } catch (error) {
        console.error(error);
        if (!res.headersSent) res.status(500).json({ message: "Internal Server Error" });
    }
}

// PRINTS

export const getPrinters = async (req, res) => {
    try {
        const printers = await Shop.find({ shopType: "print", verified: true }).select(SHOP_CARD).populate('owner', SHOP_OWNER);

        if (!printers || printers.length === 0) {
            return res.status(404).json({ message: "No printers found." });
        }

        return res.status(200).json({ printers });
    } catch (error) {
        // console.error("Error fetching printers:", error.message);


        return res.status(500).json({ error: error.message });
    }
}

export const getPrintOrders = async (req, res) => {
    try {
        const { userId } = req.params;

        if (!userId) return res.status(400).json({
            message: "No UserID Found."
        });

        const user = await User.findById(userId);

        const shopId = user.shopId;

        const orders = await Order.find({ shopId }).populate('userId', PERSON);

        if (!orders || orders.length === 0) {
            return res.status(404).json({ message: "No orders found." });
        };

        return res.status(200).json({ orders });
    } catch (error) {
        console.error("Error fetching print orders:", error.message);
        return res.status(500).json({ error: error.message });
    }
}

export const markPrintForPickup = async (req, res) => {
    try {
        const { orderId, shopkeeperId } = req.body;

        if (!orderId) return res.status(400).json({ message: "Order ID is required." });
        if (!shopkeeperId) return res.status(400).json({ message: "Shopkeeper ID is required." });

        const order = await Order.findById(orderId).populate("shopId");

        if (!order) return res.status(404).json({ message: "Order not found." });

        const isAuthorized = order?.shopId?.owner?.toString() === shopkeeperId;

        if (!isAuthorized) return res.status(403).json({ message: "This order is not from your shop." });

        if (order.orderStatus === "Completed") return res.status(400).json({ message: "Order already marked as Completed!" });

        order.orderStatus = "Completed";
        await order.save();

        const shopKeeper = await User.findById(shopkeeperId).select('-password');
        shopKeeper?.orderHistory?.push(orderId);
        await shopKeeper?.save();

        res.status(200).json({ message: "Order marked as prepared for pickup.", order });
    } catch (error) {
        console.log(error);
        res.status(500).json({ message: "Internal server error." });
    }
}

export const markPrintAsPickedUp = async (req, res) => {
    try {
        const { orderId, userId } = req.body;

        if (!orderId) return res.status(400).json({ message: "Order ID is required." });
        if (!userId) return res.status(400).json({ message: "User ID is required." });

        const order = await Order.findById(orderId);

        if (!order) return res.status(404).json({ message: "Order not found." });

        const isAuthorized = order?.userId?.toString() === userId;

        if (!isAuthorized) return res.status(403).json({ message: "You are not authorized to mark this order as picked up." });

        if (order.orderStatus === "Delivered") return res.status(400).json({ message: "Order already marked as Picked Up!" });

        order.orderStatus = "Delivered";

        await order.save();
        
        const placedBy = await User.findById(order?.userId);

        const adminAcc = await User.findOne({ role: "Admin" });

        const admin_txn = new Transaction({
            userId: adminAcc?._id,
            coinsSpent: 0,
            coinsEarned: 5,
            title: "Print Commission",
            orderId: order?._id,
        });
        
        const user_txn = new Transaction({
            userId: userId,
            coinsSpent: 5,
            coinsEarned: 0,
            title: "Print Debit",
            orderId: order?._id,
        });

        await admin_txn.save();

        await user_txn.save();


        placedBy.coins -= 5;
        await placedBy.save();

        adminAcc.coins += 5;
        await adminAcc.save();

        placedBy?.transactionHistory?.push(user_txn);
        adminAcc?.transactionHistory?.push(admin_txn);

        await placedBy.save();
        await adminAcc.save();

        return res.status(200).json({ message: "Order marked as picked up.", order });
    } catch (error) {
        console.error(error);
        if (!res.headersSent) res.status(500).json({ message: "Internal Server Error" });
    }
}

export const cancelPrintOrder = async (req, res) => {
    try {
        const { orderId, shopkeeperId } = req.body;

        if (!orderId) return res.status(400).json({ message: "Order ID is required." });
        if (!shopkeeperId) return res.status(400).json({ message: "Shopkeeper ID is required." });

        const order = await Order.findById(orderId).populate("shopId");

        if (!order) return res.status(404).json({ message: "Order not found." });

        const isAuthorized = order?.shopId?.owner?.toString() === shopkeeperId;

        if (!isAuthorized) return res.status(403).json({ message: "You are not authorized to cancel this order." });

        if (order?.orderStatus === "Cancelled") return res.status(400).json({ message: "Order already cancelled!" });

        order.orderStatus = "Cancelled";
        await order.save();

        res.status(200).json({ message: "Order cancelled.", order });
    } catch (error) {
        console.error(error);
        if (!res.headersSent) res.status(500).json({ message: "Internal Server Error" });
    }
}

// The shopkeeper sets (or reads) where their shop is; delivery requests go to students within 250 m of it
export const setShopLocation = async (req, res) => {
    try {
        const lat = Number(req.body.lat), lng = Number(req.body.lng);
        if (!isValidPoint(lat, lng)) return res.status(400).json({ message: "Send a valid latitude and longitude." });
        const shop = await Shop.findOneAndUpdate({ owner: req.user._id }, { location: { lat, lng } }, { new: true }).select('location');
        if (!shop) return res.status(404).json({ message: "You do not have a shop yet." });
        return res.status(200).json({ message: "Shop location saved.", location: shop.location });
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: "Internal Server Error" });
    }
};

// Remove the pin: every delivery partner on campus is notified again
export const clearShopLocation = async (req, res) => {
    try {
        const shop = await Shop.findOneAndUpdate({ owner: req.user._id }, { $unset: { location: 1 } });
        if (!shop) return res.status(404).json({ message: "You do not have a shop yet." });
        return res.status(200).json({ message: "Shop pin removed.", location: null });
    } catch (error) {
        res.status(500).json({ message: "Internal Server Error" });
    }
};

export const getShopLocation = async (req, res) => {
    try {
        const shop = await Shop.findOne({ owner: req.user._id }).select('location');
        return res.status(200).json({ location: shop?.location?.lat != null ? shop.location : null });
    } catch (error) {
        res.status(500).json({ message: "Internal Server Error" });
    }
};
