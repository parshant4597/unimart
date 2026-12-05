// Creates a ready-to-use set of TEST accounts, shops and menu items.
//
//   npm run seed:test          -> (re)create test data, writes ../test-accounts.local.md
//   npm run seed:test -- --clean  -> only remove test data
//
// Every test record uses an email like otp.unimart+test-...@gmail.com, so the script
// can find and remove exactly its own data and never touches real users.
import '../src/polyfills.js';
import 'dotenv/config';
import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import User from '../models/user.model.js';
import Shop from '../models/shop.model.js';
import Product from '../models/product.model.js';
import Cart from '../models/cart.model.js';
import Order from '../models/order.model.js';
import Transaction from '../models/transaction.model.js';

const TEST_EMAIL = /^otp\.unimart\+test-[a-z0-9-]+@gmail\.com$/;
const email = (tag) => `otp.unimart+test-${tag}@gmail.com`;
const img = (text) => `https://placehold.co/400x300/FF4539/FFFFFF/png?text=${encodeURIComponent(text)}`;

const clean = async () => {
    const users = await User.find({ email: TEST_EMAIL }).select('_id');
    const ids = users.map((u) => u._id);
    const shops = await Shop.find({ owner: { $in: ids } }).select('_id');

    // Test orders pay commission to the platform admin, who may be a REAL account.
    // Undo those payments so test runs never change real balances.
    const testOrders = await Order.find({ $or: [{ userId: { $in: ids } }, { deliveryPersonId: { $in: ids } }, { shopId: { $in: shops.map((s) => s._id) } }] }).select('_id');
    const leaked = await Transaction.find({ orderId: { $in: testOrders.map((o) => o._id) }, userId: { $nin: ids } });
    for (const t of leaked) {
        await User.updateOne({ _id: t.userId }, {
            $inc: { coins: -((t.coinsEarned || 0) - (t.coinsSpent || 0)) },
            $pull: { transactionHistory: t._id },
        });
        await t.deleteOne();
    }

    const r = {
        reversedRealTransactions: leaked.length,
        orders: (await Order.deleteMany({ $or: [{ userId: { $in: ids } }, { deliveryPersonId: { $in: ids } }, { shopId: { $in: shops.map((s) => s._id) } }] })).deletedCount,
        transactions: (await Transaction.deleteMany({ userId: { $in: ids } })).deletedCount,
        carts: (await Cart.deleteMany({ userId: { $in: ids } })).deletedCount,
        products: (await Product.deleteMany({ shopkeeperId: { $in: ids } })).deletedCount,
        shops: (await Shop.deleteMany({ owner: { $in: ids } })).deletedCount,
        users: (await User.deleteMany({ _id: { $in: ids } })).deletedCount,
    };
    // Remove test users from real users' friend lists, just in case someone added them
    await User.updateMany({}, { $pull: { friendList: { id: { $in: ids } } } });
    return r;
};

const seed = async () => {
    const password = `Test@${crypto.randomBytes(3).toString('hex')}`;
    const hash = await bcrypt.hash(password, 10);
    const base = { password: hash, isEmailVerified: true, account: 'Active', address: 'Test Hostel, Room 101' };

    const make = (fields) => new User({ ...base, ...fields }).save();

    const studentA = await make({ name: 'Test Student A', email: email('student-a'), sid: 90000001, phone: 9000000001, role: 'Student', coins: 500 });
    const studentB = await make({ name: 'Test Student B', email: email('student-b'), sid: 90000002, phone: 9000000002, role: 'Student', coins: 500, agreesToDeliver: true });
    const foodOwner = await make({ name: 'Test Canteen Owner', email: email('food-shop'), phone: 9000000003, role: 'Shopkeeper', coins: 0 });
    const printOwner = await make({ name: 'Test Print Owner', email: email('print-shop'), phone: 9000000004, role: 'Shopkeeper', coins: 0 });
    const pendingOwner = await make({ name: 'Test Pending Owner', email: email('pending-shop'), phone: 9000000005, role: 'Shopkeeper', coins: 0 });
    const admin = await make({ name: 'Test Admin', email: email('admin'), phone: 9000000006, role: 'Admin', coins: 1000 });

    // A and B are already friends (for "friends only" delivery requests)
    studentA.friendList.push({ id: studentB._id, status: 'Approved' });
    studentB.friendList.push({ id: studentA._id, status: 'Approved' });
    await studentA.save();
    await studentB.save();

    const makeShop = async (owner, shopName, shopType, verified) => {
        const shop = await new Shop({ shopName, shopType, verified, owner: owner._id, shopImage: img(shopName) }).save();
        owner.shopId = shop._id;
        owner.shopType = shopType;
        owner.isShopVerified = verified;
        await owner.save();
        return shop;
    };

    const canteen = await makeShop(foodOwner, 'Test Canteen', 'food', true);
    await makeShop(printOwner, 'Test Print Shop', 'print', true);
    await makeShop(pendingOwner, 'Test Pending Cafe', 'food', false); // for the admin to verify

    const menu = [
        { productName: 'Test Samosa', desc: 'Two crispy samosas with chutney', price: 20, isVeg: true },
        { productName: 'Test Veg Burger', desc: 'Aloo tikki burger', price: 50, isVeg: true },
        { productName: 'Test Chicken Roll', desc: 'Spicy chicken roll', price: 80, isVeg: false },
        { productName: 'Test Cold Coffee', desc: 'Chilled coffee, 300 ml', price: 40, isVeg: true },
    ];
    for (const m of menu) {
        const p = await new Product({ ...m, shopkeeperId: foodOwner._id, productImg: img(m.productName.replace('Test ', '')) }).save();
        canteen.menu.push(p._id);
    }
    await canteen.save();

    return { password, accounts: [
        ['Student A (orders food)', studentA, 'SID 90000001, 500 coins, friends with B'],
        ['Student B (delivers)', studentB, 'SID 90000002, 500 coins, Earn Coins ON'],
        ['Food shopkeeper', foodOwner, 'Shop "Test Canteen" (verified, 4 items)'],
        ['Print shopkeeper', printOwner, 'Shop "Test Print Shop" (verified)'],
        ['Pending shopkeeper', pendingOwner, 'Shop "Test Pending Cafe" (waits for admin)'],
        ['Admin', admin, '1000 coins to transfer'],
    ] };
};

const main = async () => {
    await mongoose.connect(process.env.MONGO_URI);
    const removed = await clean();
    console.log('Removed old test data:', removed);

    if (process.argv.includes('--clean')) return;

    const { password, accounts } = await seed();

    const here = path.dirname(fileURLToPath(import.meta.url));
    const outFile = path.resolve(here, '../../test-accounts.local.md');
    const rows = accounts.map(([role, u, note]) => `| ${role} | \`${u.sid ?? u.email}\` | ${note} |`).join('\n');
    fs.writeFileSync(outFile, `# UniMart test accounts (local only, not committed)

Created by \`npm run seed:test\` on ${new Date().toLocaleString('en-IN')}.
Run it again any time to reset everything to this starting state.

**Password for every account:** \`${password}\`

Log in with the SID (students) or the email (everyone else).

| Account | Login | Notes |
|---|---|---|
${rows}

Emails go to the sender inbox (otp.unimart+...), so these accounts are already marked as verified.
To test the OTP email itself, register a new account with your own email.

Remove all test data: \`npm run seed:test -- --clean\`
`);
    console.log(`Test accounts created. Details: ${outFile}`);
};

main()
    .catch((err) => { console.error(err); process.exitCode = 1; })
    .finally(() => mongoose.disconnect());
