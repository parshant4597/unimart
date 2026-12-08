import Order from '.././models/order.model.js'
import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import { fileURLToPath } from 'url';

export const UPLOAD_DIR = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'uploads');

// Stores the PDF sent as the raw request body and returns a link to it
export const uploadPrintFile = async (req, res) => {
    const buf = req.body;
    if (!Buffer.isBuffer(buf) || buf.length < 5 || buf.subarray(0, 5).toString() !== '%PDF-') {
        return res.status(400).json({ message: 'Please upload a valid PDF file.' });
    }
    try {
        await fs.promises.mkdir(UPLOAD_DIR, { recursive: true });
        const name = `${crypto.randomUUID()}.pdf`;
        await fs.promises.writeFile(path.join(UPLOAD_DIR, name), buf);
        const base = process.env.PUBLIC_URL || `${req.protocol}://${req.get('host')}`;
        res.status(201).json({ url: `${base}/uploads/${name}` });
    } catch {
        res.status(500).json({ message: 'Could not save the file. Please try again.' });
    }
};

export const postPrintOrder = async (req, res) => {
    const { fileLink, userId, vendorId, comments } = req.body;

    try {
        if (!fileLink || !userId || !vendorId) {
            return res.status(400).json({ message: 'Missing required fields' });
        }

        const newOrder = new Order({
            pdfLink: fileLink,
            userId: userId,
            shopId: vendorId,
            orderStatus: "Pending",
            comments: comments,
            orderTotal: 5,
            prePayment: false,
            deliveryPersonId: userId,
        });

        await newOrder.save();

        res.status(201).json({ message: 'Print order posted successfully', order: { fileLink, userId, vendorId, comments } });
    } catch (error) {
        // console.error("Error sending print request:", error);


        res.status(500).json({ message: "Error sending print request. Please try again." });
    }
};

