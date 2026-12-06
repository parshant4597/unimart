import mongoose from 'mongoose';

const shopSchema = new mongoose.Schema({
    shopName: {
        type: String,
        required: true,
    },
    shopType: {
        type: String,
        enum: ["food", "print"],
    },
    verified: {
        type: Boolean,
        default: false,
    },
    shopImage: {
        type: String,
        required: true,
    },
    shopRating: [{
        rater: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
        }, rating: {
            type: Number
        }
    }],
    owner: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
    },
    // Where the shop is. Delivery requests only go to students within 250 m of this point.
    location: {
        lat: Number,
        lng: Number,
    },
    menu: [{
        type: mongoose.Schema.Types.ObjectId,
        ref: "Product",
    }],
    shopOrders: [{
        type: mongoose.Schema.Types.ObjectId,
        ref: "Order",
    }]
})

const Shop = mongoose.model('Shop', shopSchema)

export default Shop;