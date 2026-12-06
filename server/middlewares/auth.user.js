import User from "../models/user.model.js";
import jwt from 'jsonwebtoken';

const USER_CACHE_MS = 3000;
const userCache = new Map();
setInterval(() => {
    const now = Date.now();
    for (const [id, u] of userCache) if (u.__expires < now) userCache.delete(id);
}, 30000).unref();

// 1. Must be logged in: reads the JWT from the "Authorization: Bearer <token>" header (or the cookie)
export const protectRoute = async (req, res, next) => {
    try {
        const token = req.headers['authorization']?.split(' ')[1] || req.cookies?.token;
        if (!token) {
            return res.status(401).json({ message: "Please log in to continue." });
        }

        let decoded;
        try {
            decoded = jwt.verify(token, process.env.JWT_SECRET);
        } catch {
            return res.status(401).json({ message: "Session expired. Please log in again." });
        }

        // One screen fires several requests at once; look the user up once per few seconds
        // instead of once per request (every lookup is a round trip to the remote database).
        let user = userCache.get(decoded.id);
        if (!user || user.__expires < Date.now()) {
            user = await User.findById(decoded.id);
            // only keep fully set-up users, so e-mail verification and bans are never delayed
            if (user && user.account === 'Active' && user.isEmailVerified) {
                userCache.set(decoded.id, Object.assign(user, { __expires: Date.now() + USER_CACHE_MS }));
            }
        }
        if (!user) {
            return res.status(401).json({ message: "User not found. Please log in again." });
        }

        if (user.account !== 'Active') {
            return res.status(403).json({ message: `Your account is ${user.account}.` });
        }

        req.user = user;
        next();
    } catch (error) {
        console.error("Error in protectRoute middleware:", error);
        res.status(500).json({ message: "Internal Server Error" });
    }
};

// 2. Must have a verified email (OTP done)
export const requireVerifiedEmail = (req, res, next) => {
    if (!req.user?.isEmailVerified) {
        return res.status(403).json({ message: "Please verify your email first." });
    }
    next();
};

// 3. Must have one of these roles, e.g. requireRole('Admin') or requireRole('Shopkeeper', 'Admin')
export const requireRole = (...roles) => (req, res, next) => {
    if (!roles.includes(req.user?.role)) {
        return res.status(403).json({ message: "You are not allowed to do this." });
    }
    next();
};

// 4. You can only act as yourself.
// The API takes the acting user's id in fields like userId / shopkeeperId / deliveryPersonId.
// If the client sends someone else's id we refuse; if it sends none we fill in the logged-in user.
const SELF_FIELDS = ['userId', 'shopkeeperId', 'deliveryPersonId', 'owner', 'adminId'];

export const actAsSelf = (req, res, next) => {
    const me = req.user._id.toString();

    for (const source of [req.params, req.body]) {
        if (!source) continue;
        for (const field of SELF_FIELDS) {
            if (source[field] !== undefined && source[field] !== null && source[field] !== '' && String(source[field]) !== me) {
                return res.status(403).json({ message: "You can only perform this action for your own account." });
            }
        }
    }

    // Fill missing body ids so controllers always get the logged-in user
    if (req.body && typeof req.body === 'object') {
        for (const field of SELF_FIELDS) {
            if (field in req.body) req.body[field] = me;
        }
    }
    next();
};

// Everything a normal protected route needs
export const auth = [protectRoute, requireVerifiedEmail, actAsSelf];
