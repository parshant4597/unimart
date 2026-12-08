import nodemailer from 'nodemailer';
import crypto from 'crypto';
import bcrypt from 'bcryptjs';
import User from '../models/user.model.js';
import { FRIEND, SHOP_CARD } from '../utils/fields.js';

const OTP_TTL_MS = 10 * 60 * 1000;      // OTP valid for 10 minutes
const RESEND_COOLDOWN_MS = 60 * 1000;   // wait 60 s between OTP emails
const MAX_ATTEMPTS = 5;                 // wrong tries before the OTP is burnt

// Created on first use so it always sees the values from .env
// (Gmail needs a 16-letter App Password in EMAIL_PASS, not the normal password)
let transporter;
const getTransporter = () => {
    if (!transporter) {
        transporter = nodemailer.createTransport({
            // Port 587 + STARTTLS: many college/office networks block 465
            host: process.env.SMTP_HOST || 'smtp.gmail.com',
            port: Number(process.env.SMTP_PORT) || 587,
            secure: Number(process.env.SMTP_PORT) === 465,
            connectionTimeout: 15000,
            auth: {
                user: process.env.EMAIL_USER,
                pass: process.env.EMAIL_PASS,
            },
        });
    }
    return transporter;
};

// Render's free plan blocks SMTP ports, so on Render we send through Brevo's HTTPS API instead.
// Set BREVO_API_KEY (and EMAIL_USER = a sender verified in Brevo) to use it; otherwise SMTP is used.
const sendViaBrevo = async ({ to, subject, html }) => {
    const resp = await fetch('https://api.brevo.com/v3/smtp/email', {
        method: 'POST',
        headers: { 'api-key': process.env.BREVO_API_KEY, 'content-type': 'application/json', accept: 'application/json' },
        body: JSON.stringify({ sender: { name: 'UniMart', email: process.env.EMAIL_USER }, to: [{ email: to }], subject, htmlContent: html }),
    });
    if (!resp.ok) throw new Error(`Brevo ${resp.status}: ${await resp.text()}`);
};

const sendMail = ({ to, subject, html }) =>
    process.env.BREVO_API_KEY
        ? sendViaBrevo({ to, subject, html })
        : getTransporter().sendMail({ from: `"UniMart" <${process.env.EMAIL_USER}>`, to, subject, html });

// Checks the SMTP login once at startup so a wrong password shows in the console immediately
export const verifyMailer = async () => {
    if (process.env.BREVO_API_KEY) {
        console.log('OTP emails will be sent through the Brevo API.');
        return;
    }
    if (!process.env.EMAIL_USER || !process.env.EMAIL_PASS) {
        console.warn('EMAIL_USER / EMAIL_PASS missing in .env - OTP emails will fail.');
        return;
    }
    try {
        await getTransporter().verify();
        console.log('Mail server is ready to send OTPs.');
    } catch (err) {
        console.error('Mail server login failed:', err.message);
    }
};

const generateOtp = () => crypto.randomInt(100000, 1000000).toString(); // 6 digits

const otpEmailHtml = (otp) => `
    <div style="font-family: Arial, sans-serif; text-align: center; padding: 20px;">
        <h2 style="color: #FF4539;">Verify Your Email Address</h2>
        <p>Thank you for registering with UniMart!</p>
        <p>Your OTP code is:</p>
        <h1 style="color: #333; letter-spacing: 6px;">${otp}</h1>
        <p style="color: #888;">This OTP is valid for 10 minutes.</p>
        <p>If you did not request this, please ignore this email.</p>
        <p>Best regards,<br/>The UniMart Team</p>
    </div>`;

// POST /api/v1/users/send-otp  { email }
export const sendOtp = async (req, res) => {
    try {
        const email = req.body?.email?.trim().toLowerCase();
        if (!email) return res.status(400).json({ message: 'Email is required.' });

        const user = await User.findOne({ email }).select('+otpLastSent');
        if (!user) return res.status(404).json({ message: 'No account found with this email.' });

        if (user.isEmailVerified) {
            return res.status(400).json({ message: 'Email is already verified.' });
        }

        if (user.otpLastSent && Date.now() - user.otpLastSent.getTime() < RESEND_COOLDOWN_MS) {
            const wait = Math.ceil((RESEND_COOLDOWN_MS - (Date.now() - user.otpLastSent.getTime())) / 1000);
            return res.status(429).json({ message: `Please wait ${wait}s before requesting a new OTP.`, retryAfter: wait });
        }

        const otp = generateOtp();

        await sendMail({
            to: email,
            subject: 'Verify Your Email Address : UniMart',
            html: otpEmailHtml(otp),
        });

        // Store only a hash of the OTP, never the plain code
        user.otp = await bcrypt.hash(otp, 8);
        user.otpExpires = new Date(Date.now() + OTP_TTL_MS);
        user.otpAttempts = 0;
        user.otpLastSent = new Date();
        await user.save();

        return res.status(200).json({ message: 'OTP sent to your email.', cooldown: RESEND_COOLDOWN_MS / 1000 });
    } catch (error) {
        console.error('sendOtp error:', error.message);
        return res.status(500).json({ message: 'Could not send OTP email. Please try again.' });
    }
};

// POST /api/v1/users/verify-otp  { email, otp }
export const verifyOtp = async (req, res) => {
    try {
        const email = req.body?.email?.trim().toLowerCase();
        const otp = req.body?.otp?.toString().trim();

        if (!email || !otp) return res.status(400).json({ message: 'Email and OTP are required.' });
        if (!/^\d{6}$/.test(otp)) return res.status(400).json({ message: 'OTP must be 6 digits.' });

        const user = await User.findOne({ email }).select('+otp +otpExpires +otpAttempts');
        if (!user) return res.status(404).json({ message: 'User not found!' });

        if (user.isEmailVerified) {
            return res.status(200).json({ message: 'Email already verified.', user: user.toSafeJSON() });
        }

        if (!user.otp || !user.otpExpires) {
            return res.status(400).json({ message: 'No OTP requested. Please request a new one.' });
        }

        if (Date.now() > user.otpExpires.getTime()) {
            return res.status(400).json({ message: 'OTP has expired. Please request a new one.' });
        }

        if ((user.otpAttempts || 0) >= MAX_ATTEMPTS) {
            return res.status(429).json({ message: 'Too many wrong attempts. Please request a new OTP.' });
        }

        const ok = await bcrypt.compare(otp, user.otp);
        if (!ok) {
            user.otpAttempts = (user.otpAttempts || 0) + 1;
            await user.save();
            return res.status(400).json({ message: `Invalid OTP. ${MAX_ATTEMPTS - user.otpAttempts} attempt(s) left.` });
        }

        user.isEmailVerified = true;
        user.otp = undefined;
        user.otpExpires = undefined;
        user.otpAttempts = 0;
        await user.save();

        const fresh = await User.findById(user._id).populate('friendList.id', FRIEND).populate('shopId', SHOP_CARD);
        return res.status(200).json({ message: 'Email verified successfully!', user: fresh.toSafeJSON() });
    } catch (error) {
        console.error('verifyOtp error:', error.message);
        return res.status(500).json({ message: 'Could not verify OTP. Please try again.' });
    }
};
