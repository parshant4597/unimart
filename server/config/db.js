import mongoose from 'mongoose';

export const connectDB = async () => {
    try {
        await mongoose.connect(process.env.MONGO_URI);
        console.log(`Database is connected (${mongoose.connection.name}).`);
    } catch (error) {
        console.error('Database connection failed:', error.message);
        console.error('Check MONGO_URI and that your IP is allowed in MongoDB Atlas > Network Access.');
        process.exit(1);
    }
};
