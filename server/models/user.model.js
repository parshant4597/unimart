import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';

const userSchema = new mongoose.Schema({
  name: {
    type: String,
    required: true,
  },
  socketId: {
    type: String,
  },
  referredBy: {
    type: String,
  },
  account: {
    type: String,
    enum: ['Active', 'Deactivated', 'Suspended'],
    default: 'Active',
  },
  sid: {
    type: Number,
    minlength: 8,
    maxlength: 8,
    required: function () {
      return this.role === 'Student';
    },
    unique: function () {
      return this.role === 'Student';
    },
    sparse: true,
  },
  email: {
    type: String,
    required: true,
    unique: true,
    lowercase: true,
    trim: true,
  },
  phone: {
    type: Number,
    minlength: 10,
    maxlength: 10,
  },
  address: {
    type: String,
    default: "",
  },
  cart: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Cart',
  },
  password: {
    type: String,
    minlength: 6,
    required: true,
  },
  role: {
    type: String,
    enum: ['Student', 'Shopkeeper', 'Admin'],
    required: true,
  },
  coins: {
    type: Number,
    default: 0,
  },
  transactionHistory: [
    {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Transaction',
    },
  ],
  orderHistory: [
    {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Order',
    },
  ],
  rating: {
    type: Number,
    default: 0,
  },
  isShopVerified: {
    type: Boolean,
    default: false,
  },
  isEmailVerified: {
    type: Boolean,
    default: false,
  },
  referalCode: {
    type: String,
    unique: true,
    default: function () {
      if (this.role === 'Student') {
        return this.name.substring(0, 3).toUpperCase() + this.sid;
      } else {
        return this.name.substring(0, 3).toUpperCase() + this._id;
      }
    },
  },
  agreesToDeliver: {
    type: Boolean,
    default: false,
  },
  // Last place a delivering student shared (refreshed by the app while "Earn coins" is on)
  deliveryLocation: {
    lat: Number,
    lng: Number,
    updatedAt: Date,
  },
  friendList: [{
    id: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User"
    },
    status: {
      type: "String",
      enum: ["Approved", "Declined", "Sent", "Received"]
    }
  }],
  shopType: {
    type: String,
    enum: ["food", "print"],
  },
  shopId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "Shop",
  },
  otp: { 
    type: String, 
    required: false, 
    select: false 
  },
  otpExpires: { 
    type: Date, 
    required: false, 
    select: false 
  },
  otpAttempts: {
    type: Number,
    default: 0,
    select: false,
  },
  otpLastSent: {
    type: Date,
    select: false,
  },
});

// Never send password or OTP data to the client
userSchema.set('toJSON', {
  transform: (_doc, ret) => {
    delete ret.password;
    delete ret.otp;
    delete ret.otpExpires;
    delete ret.otpAttempts;
    delete ret.otpLastSent;
    delete ret.deliveryLocation; // private
    delete ret.socketId;      // internal: used only by the server to push live events
    delete ret.orderHistory;  // not used by the app; orders are fetched from /cart/order/history
    delete ret.__v;
    return ret;
  },
});

userSchema.methods.toSafeJSON = function () {
  return this.toJSON();
};

// to compare hashed passwords
userSchema.methods.comparePassword = async function (password) {
  return bcrypt.compare(password, this.password);
};

// to generate token
userSchema.methods.generateToken = function () {
  return jwt.sign(
    { id: this._id, email: this.email, role: this.role },
    process.env.JWT_SECRET,
    { expiresIn: '1d' }
  );
};

// to verify a JWT token
userSchema.statics.verifyToken = function (token) {
  return jwt.verify(token, process.env.JWT_SECRET);
};

// Export the model
const User = mongoose.model('User', userSchema);

export default User;
