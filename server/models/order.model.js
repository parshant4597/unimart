import mongoose from 'mongoose';

const orderSchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
  },
  shopId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Shop',
  },
  productDetails: [{
    item: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Product',
    }, totalPrice: Number
  }],
  deliveryPersonId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
  },
  orderStatus: {
    type: String,
    enum: ['Pending', 'Accepted', 'Completed', 'Out for Delivery', 'Delivered', 'Cancelled'],
    default: 'Pending',
  },
  comments: String,
  pdfLink: String,
  orderTotal: Number,
  friendsOnly: {
    type: Boolean,
    default: false,
  },
  time: {
    type: Date,
    default: Date.now,
  },
  prePayment: {
    type: Boolean,
    default: true,
  },
  // Delivery code. Hidden by default so the delivery person never receives it;
  // only the customer's own order view selects it with '+otp'.
  otp: {
    type: String,
    select: false,
  }
}, { timestamps: true });

const Order = mongoose.model('Order', orderSchema);
export default Order;
