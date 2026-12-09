// Must be the first import: loads .env before any other module reads process.env
import './polyfills.js';
import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import http from 'http';
import cookieParser from 'cookie-parser';
import { connectDB } from '../config/db.js';
import userRoutes from '../routes/user.routes.js';
import productRoutes from '../routes/product.routes.js';
import shopRoutes from '../routes/shop.routes.js';
import cartRoutes from '../routes/cart.routes.js';
import { initializeSocket } from './socket.js';
import { verifyMailer } from '../controllers/otp.controller.js';
import { UPLOAD_DIR } from '../controllers/printer.controller.js';

const REQUIRED_ENV = ['PORT', 'MONGO_URI', 'JWT_SECRET', 'EMAIL_USER', ...(process.env.BREVO_API_KEY ? [] : ['EMAIL_PASS'])];
const missing = REQUIRED_ENV.filter((key) => !process.env[key]);
if (missing.length) {
    console.error(`Missing in server/.env: ${missing.join(', ')}`);
    process.exit(1);
}

const app = express();
const server = http.createServer(app);

// CLIENT_URL can be a comma-separated list, e.g. "http://localhost:5173,https://unimart.vercel.app"
const allowedOrigins = (process.env.CLIENT_URL || 'http://localhost:5173')
    .split(',')
    .map((o) => o.trim());

// On a developer laptop also accept localhost, 127.0.0.1 and LAN addresses (any port), so the site
// works whichever way it is opened. On Render (RENDER is set) only CLIENT_URL is allowed.
const LOCAL_ORIGIN = /^https?:\/\/(localhost|127\.0\.0\.1|\[::1\]|192\.168\.\d+\.\d+|10\.\d+\.\d+\.\d+)(:\d+)?$/;
const corsOrigin = (origin, cb) => cb(null, !origin || allowedOrigins.includes(origin) || (!process.env.RENDER && LOCAL_ORIGIN.test(origin)));

app.use(cors({ origin: corsOrigin, credentials: true }));
app.use(express.urlencoded({ extended: true }));
app.use(express.json());
app.use(cookieParser());

initializeSocket(server, corsOrigin);

app.get('/', (_req, res) => res.json({ status: 'ok', service: 'UniMart API' }));

app.use('/uploads', express.static(UPLOAD_DIR, { index: false, setHeaders: (res) => res.set('Content-Type', 'application/pdf') }));
app.use('/api/v1/users', userRoutes);
app.use('/api/v1/products', productRoutes);
app.use('/api/v1/shops', shopRoutes);
app.use('/api/v1/cart', cartRoutes);

app.use((_req, res) => res.status(404).json({ message: 'Route not found.' }));

// Catches errors thrown in any route so the server never hangs or crashes
app.use((err, _req, res, _next) => {
    console.error(err);
    res.status(500).json({ message: 'Internal Server Error' });
});

const start = async () => {
    await connectDB();
    verifyMailer();
    server.listen(process.env.PORT, () => {
        console.log(`Server running on http://localhost:${process.env.PORT}`);
    });
};

start();
