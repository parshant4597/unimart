import { PERSON, FRIEND, SHOP_OWNER, SHOP_CARD, PRODUCT_LINE, PRODUCT_CARD, SHOP_WITH_OWNER } from '../utils/fields.js';
import User from '../models/user.model.js';
import Shop from '../models/shop.model.js';
import Order from '../models/order.model.js';
import Product from '../models/product.model.js';
import bcrypt from 'bcryptjs';
import Transaction from '../models/transaction.model.js';
import { sendMessageToUser } from '../src/socket.js';
import { isValidPoint } from '../utils/geo.js';

export const registerUser = async (req, res) => {
    try {
        const { name, phone, address, password, sid, role } = req.body;
        const email = req.body.email?.trim().toLowerCase();
        const referalCode = (req.body.referalCode || "").trim();

        // Validate input
        if (!name || !email || !phone || !address || !password || !role) {
            return res.status(400).json({ message: 'All fields are required.' });
        }

        if (!['Student', 'Shopkeeper'].includes(role)) {
            return res.status(400).json({ message: 'Invalid role.' });
        }

        if (password.length < 6) {
            return res.status(400).json({ message: 'Password must be at least 6 characters long.' });
        }

        if (!/^\d{10}$/.test(phone)) {
            return res.status(400).json({ message: 'Phone number must be a 10-digit number.' });
        }

        if (role === 'Student' && !/^\d{8}$/.test(sid || '')) {
            return res.status(400).json({ message: 'SID must be an 8-digit number.' });
        }

        // Check if email, SID or phone already exists
        const conditions = [{ email }, { phone }];
        if (sid) conditions.push({ sid });
        const existingUser = await User.findOne({ $or: conditions });

        if (existingUser) {
            const field = existingUser.email === email ? 'Email' : String(existingUser.phone) === String(phone) ? 'Phone number' : 'SID';
            return res.status(400).json({ message: `${field} already in use.` });
        }

        // Validate the referral code before creating anything
        let referredBy = null;
        if (referalCode) {
            referredBy = await User.findOne({ referalCode });
            if (!referredBy) return res.status(400).json({ message: "Invalid Referral Code" });
        }

        // Hash the password
        const hashedPass = await bcrypt.hash(password, 10);

        // Referral
        // console.log(referalCode);

        // Create a new user
        const user = new User({
            name,
            sid: role === 'Student' ? sid : undefined,
            referredBy: referalCode,
            password: hashedPass,
            email,
            role,
            phone, 
            address
        });

        
        if (referredBy) {
            const referal = new Transaction({
                userId: referredBy._id,
                coinsEarned: 20,
                coinsSpent: 0,
                title: "Referal Bonus"
            });

            const referal_registered = new Transaction({
                userId: user._id,
                coinsEarned: 20,
                coinsSpent: 0,
                title: "Referal Bonus"
            });

            referredBy.coins += 20;
            user.coins += 20;
            user.transactionHistory.push(referal_registered);
            referredBy.transactionHistory.push(referal);

            sendMessageToUser(referredBy, {
                event: "transaction-event-trigger",
                data: await User.findById(referredBy?._id).populate('friendList.id', FRIEND)
            })

            await referal.save();
            await referal_registered.save();
            await referredBy.save();
        }


        // Save the user to the database
        await user.save();

        // Generate auth token
        const token = user.generateToken();

        // Respond with success
        res.status(201).json({
            message: "User registered successfully.",
            token,
            user,
        });
    } catch (err) {
        console.error(err);
        res.status(500).json({ message: "Internal Server Error" });
    }
};

export const loginUser = async (req, res) => {
    try {
        const { credential, password } = req.body;

        // console.log(req.body);



        if (!credential || !password) {
            return res.status(400).json({ message: "All fields are required." });
        }

        // Determine if the credential is an email or sid
        let user;
        if (credential.includes("@")) {
            user = await User.findOne({ email: credential.trim().toLowerCase() }).populate('friendList.id', FRIEND).populate('shopId', SHOP_CARD);
        } else {
            user = await User.findOne({ sid: credential }).populate('friendList.id', FRIEND).populate('shopId', SHOP_CARD);
        }

        if (!user) {
            return res.status(400).json({ message: "Invalid Credentials." });
        }

        const auth = await user.comparePassword(password);

        if (!auth) {
            return res.status(400).json({ message: "Invalid Credentials." });
        }

        const isActive = user?.account;

        // console.log(isActive);



        if (isActive === 'Suspended') {
            return res.status(400).json({ message: "User's Account is Suspended." });
        }
        if (isActive === 'Deactivated') {
            return res.status(400).json({
                message: "User's Account is Deactivated Temporarily. Kindly contact Admin to activate your account."
            });
        }

        const token = await user.generateToken();

        // Respond with success
        res.status(200).cookie("token", token).json({
            message: "User Logged In.",
            token,
            user
        });

    } catch (error) {
        // console.log(error);


        res.status(500).json({ message: "Internal Server Error" });
    }
};

export const logoutUser = async (req, res) => {
    try {
        res.cookie("token", "", { maxAge: 0 });
        res.status(200).json({ message: "User logged out." })
    } catch (err) {
        console.error(err);
        if (!res.headersSent) res.status(500).json({ message: "Internal Server Error" });
    }
}

export const getProfile = async (req, res) => {
    try {
        const { userId } = req.params;

        if (!userId) return res.status(400).json({ message: "User Not Found" });

        const user = await User.findById(userId).select('-password');

        if (!user) return res.status(400).json({ message: "User Not Found" });

        return res.status(200).json({
            user
        })
    } catch (error) {
        console.error(error);
        if (!res.headersSent) res.status(500).json({ message: "Internal Server Error" });
    }
}

export const getTransactionHistory = async (req, res) => {
    try {
        const { userId } = req.params;

        if (!userId) return res.status(400).json({ message: "User Not Found" });

        const transactions = await User.findById(userId).select('transactionHistory').populate({ path: 'transactionHistory', select: 'title coinsEarned coinsSpent orderId createdAt', options: { sort: { createdAt: -1 } } });

        if (!transactions) return res.status(400).json({ message: "No Transactions Yet" });

        return res.status(200).json({
            transactions: transactions?.transactionHistory
        })
    } catch (error) {
        console.error(error);
        if (!res.headersSent) res.status(500).json({ message: "Internal Server Error" });
    }
}

export const getOrdersForShop = async (req, res) => {
    try {
        const { userId } = req.params;

        if (!userId) {
            return res.status(400).json({ message: "User ID not provided." });
        }

        const shop = await Shop.findOne({ owner: userId });

        if (!shop) {
            return res.status(400).json({ message: "Shop not registered." });
        }

        // Ask the database only for this shop's orders (it used to load every order and filter here)
        const myProducts = await Product.find({ shopkeeperId: shop.owner }).select('_id').lean();
        const shopOrders = await Order.find({
            'productDetails.item': { $in: myProducts.map((p) => p._id) },
            orderStatus: { $in: ['Pending', 'Accepted', 'Completed', 'Out for Delivery'] },
        })
            .populate("productDetails.item", PRODUCT_CARD)
            .populate("deliveryPersonId", PERSON);

        return res.status(200).json({
            orders: shopOrders,
        });
    } catch (error) {
        // console.error("Error in getOrdersForShop:", error.message, error.stack);


        return res.status(500).json({ message: "Internal server error." });
    }
};

export const startAcceptingOrders = async (req, res) => {
    try {
        const { userId } = req.body;
        const user = await User.findById(userId);
        user.agreesToDeliver = !user.agreesToDeliver;
        await user.save();
        return res.status(200).json({
            message: "User Updated.",
            user: await User.findById(userId).select('-password')
        });
    } catch (error) {
        // console.log(error);


        res.status(500).json({ message: "Internal Server Error" });
    }
};

export const editProfile = async (req, res) => {
    try {
        const { userId, address, phone } = req.body;

        if (!userId) return res.status(400).json({
            message: "User ID is required.",
        });

        if (!address || !phone) {
            return res.status(400).json({ message: "All fields are required." });
        }

        // console.log(phone);
        const existingPhoneUser = await User.findOne({ phone });

        if (existingPhoneUser && existingPhoneUser._id.toString() !== userId) {
            return res.status(400).json({ message: "Phone number already in use." });
        }

        if (!/^\d{10}$/.test(phone)) {
            return res.status(400).json({ message: "Phone number invalid." });
        }

        const user = await User.findByIdAndUpdate(userId, { address: address, phone: phone });

        await user.save();

        return res.status(200).json({
            message: "User saved!",
            user: await User.findById(userId).populate('friendList.id', FRIEND).select('-password'),
        })
    } catch (error) {
        console.error(error);
        if (!res.headersSent) res.status(500).json({ message: "Internal Server Error" });
    }
};

export const getAllUsers = async (req, res) => {
    try {
        // Admins see full details; everyone else only sees what the friend search needs
        const fields = req.user?.role === 'Admin'
            ? 'name email phone sid role account coins isShopVerified isEmailVerified shopType'
            : 'name sid role';
        const users = await User.find().select(fields);
        const shopkeepers = users.filter(user => user.role === 'Shopkeeper');
        const students = users.filter(user => user.role === 'Student');
        return res.status(200).json({
            totalUsers: users,
            shopkeepers: shopkeepers,
            students: students
        });
    } catch (error) {
        // console.log(error);


        res.status(500).json({ message: "Internal Server Error" });
    }
};


// Friends

export const addFriend = async (req, res) => {
    try {
        const { userId, friendSID } = req.body;

        if (!userId || !friendSID) {
            return res.status(400).json({ message: "User ID and Friend SID are required." });
        }

        const user = await User.findById(userId);
        const friend = await User.findOne({ sid: friendSID });

        if (!user || !friend) {
            return res.status(404).json({ message: "User or Friend not found." });
        }

        const existingFriend = user.friendList.find(f => f.id.toString() === friend._id.toString());
        if (existingFriend) {
            if (existingFriend.status === "Approved") {
                return res.status(400).json({ message: "Friend already added." });
            } else if (existingFriend.status === "Received") {
                existingFriend.status = "Approved";
                await user.save();
                const friendIndex = friend?.friendList?.findIndex(f => f.id.toString() === userId);
                if (friendIndex !== -1 && friend?.friendList[friendIndex].status === "Sent") {
                    friend.friendList[friendIndex].status = "Approved";
                    await friend.save();
                }
                sendMessageToUser(friend, {
                    event: "friendRequestApproved",
                    data: await User.findById(friend._id).populate('friendList.id', FRIEND),
                });
                return res.status(200).json({
                    message: "Friend request approved.",
                    user: await User.findById(userId).populate('friendList.id', FRIEND).select('-password')
                });
            }
        }

        return res.status(200).json({
            message: "Friend added successfully.",
            user: await User.findById(userId).populate('friendList.id', FRIEND).select('-password')
        });
    } catch (error) {
        // console.error(error);


        res.status(500).json({ message: "Internal Server Error" });
    }
};

export const sendFriendRequest = async (req, res) => {
    try {
        const { userId, friendSID } = req.body;

        if (!userId || !friendSID) {
            return res.status(400).json({ message: "User ID and Friend SID are required." });
        }

        const user = await User.findById(userId);
        const receiver = await User.findOne({ sid: friendSID });

        if (!user || !receiver) {
            return res.status(404).json({ message: "User or Friend not found." });
        }

        const existingRequest = user?.friendList?.find(friend => friend.id.toString() === receiver._id.toString());
        if (existingRequest) {
            return res.status(400).json({ message: "Friend request already sent or user already in friend list." });
        }

        user.friendList.push({ id: receiver._id, status: "Sent" });
        receiver.friendList.push({ id: userId, status: "Received" });

        await user.save();
        await receiver.save();

        sendMessageToUser(receiver, {
            event: "friendRequestReceived",
            data: await User.findById(receiver._id).populate('friendList.id', FRIEND),
        });

        return res.status(200).json({
            message: "Friend request sent successfully.",
            user: await User.findById(userId).populate('friendList.id', FRIEND).select('-password')
        });
    } catch (error) {
        // console.error(error);


        res.status(500).json({ message: "Internal Server Error" });
    }
};

export const deleteFriend = async (req, res) => {
    try {
        const { userId, friendSID } = req.body;

        if (!userId || !friendSID) {
            return res.status(400).json({ message: "User ID and Friend SID are required." });
        }

        const user = await User.findById(userId);
        const friend = await User.findOne({ sid: friendSID });

        if (!user || !friend) {
            return res.status(404).json({ message: "User or Friend not found." });
        }

        user.friendList = user.friendList.filter(f => f.id.toString() !== friend._id.toString());
        friend.friendList = friend.friendList.filter(f => f.id.toString() !== userId);

        await user.save();
        await friend.save();

        sendMessageToUser(friend, {
            event: "friendDeleted",
            data: await User.findById(friend._id).populate('friendList.id', FRIEND),
        });

        return res.status(200).json({
            message: "Friend deleted successfully.",
            user: await User.findById(userId).populate('friendList.id', FRIEND).select('-password')
        });
    } catch (error) {
        // console.error(error);


        res.status(500).json({ message: "Internal Server Error" });
    }
};

// A delivering student shares where they are (the app does this while "Earn coins" is on)
export const updateDeliveryLocation = async (req, res) => {
    try {
        const lat = Number(req.body.lat), lng = Number(req.body.lng);
        if (!isValidPoint(lat, lng)) return res.status(400).json({ message: "Send a valid latitude and longitude." });
        await User.findByIdAndUpdate(req.user._id, { deliveryLocation: { lat, lng, updatedAt: new Date() } });
        return res.status(200).json({ message: "Location updated." });
    } catch (error) {
        res.status(500).json({ message: "Internal Server Error" });
    }
};
