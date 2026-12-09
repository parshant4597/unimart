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

// Real dish photos from Wikimedia Commons (free to use and to link directly)
const W = 'https://thumb.wikimedia.org/wikipedia/commons/thumb/';
const U = 'https://upload.wikimedia.org/wikipedia/commons/';
const photo = {
    samosa: `${W}c/c4/Samosas%2C_snack_food_at_Wikipedia%27s_16th_Birthday_celebration_in_Chittagong_%2801%29.jpg/960px-Samosas%2C_snack_food_at_Wikipedia%27s_16th_Birthday_celebration_in_Chittagong_%2801%29.jpg`,
    vadaPav: `${W}4/4e/Vada_Pav-Indian_street_food.JPG/960px-Vada_Pav-Indian_street_food.JPG`,
    pavBhaji: `${U}4/4a/Bambayya_Pav_bhaji.jpg`,
    choleBhature: `${W}9/9e/Chole_Bhature_from_Nagpur.JPG/960px-Chole_Bhature_from_Nagpur.JPG`,
    chai: `${U}8/89/Chai_In_Sakora.jpg`,
    kathiRoll: `${W}f/fc/Kolkata_Rolls.jpg/960px-Kolkata_Rolls.jpg`,
    masalaDosa: `${W}b/ba/Masala_Dosa_2023.jpg/960px-Masala_Dosa_2023.jpg`,
    idli: `${U}1/11/Idli_Sambar.JPG`,
    meduVada: `${W}1/1b/Medu_Vada.JPG/960px-Medu_Vada.JPG`,
    uttapam: `${W}c/c6/Mini_Uttappam.jpg/960px-Mini_Uttappam.jpg`,
    upma: `${W}8/86/A_photo_of_Upma.jpg/960px-A_photo_of_Upma.jpg`,
    filterCoffee: `${W}5/51/Filter_kaapi.JPG/960px-Filter_kaapi.JPG`,
    pizza: `${W}9/91/Pizza-3007395.jpg/960px-Pizza-3007395.jpg`,
    margherita: `${W}5/57/Neapolitan_pizza_at_Trappica_%2848701940197%29.jpg/960px-Neapolitan_pizza_at_Trappica_%2848701940197%29.jpg`,
    garlicBread: `${W}5/59/Garlicbread.jpg/960px-Garlicbread.jpg`,
    fries: `${U}8/83/French_Fries.JPG`,
    nuggets: `${U}6/64/Chicken_Nuggets.jpg`,
    pasta: `${W}3/3f/%28Pasta%29_by_David_Adam_Kess_%28pic.2%29.jpg/960px-%28Pasta%29_by_David_Adam_Kess_%28pic.2%29.jpg`,
    brownie: `${W}6/68/Chocolatebrownie.JPG/960px-Chocolatebrownie.JPG`,
    juice: `${W}f/fd/Orange_juice_1.jpg/960px-Orange_juice_1.jpg`,
    orangeJuice: `${W}0/05/Orangejuice.jpg/960px-Orangejuice.jpg`,
    lassi: `${W}f/f1/Salt_lassi.jpg/960px-Salt_lassi.jpg`,
    milkshake: `${W}6/68/Strawberry_milk_shake_%28cropped%29.jpg/960px-Strawberry_milk_shake_%28cropped%29.jpg`,
    falooda: `${W}8/85/Faluda.JPG/960px-Faluda.JPG`,
    fruitSalad: `${W}7/74/Fruktsallad_%28Fruit_salad%29.jpg/960px-Fruktsallad_%28Fruit_salad%29.jpg`,
    biryaniCover: `${W}5/5a/%22Hyderabadi_Dum_Biryani%22.jpg/960px-%22Hyderabadi_Dum_Biryani%22.jpg`,
    biryani: `${W}7/7c/Hyderabadi_Chicken_Biryani.jpg/960px-Hyderabadi_Chicken_Biryani.jpg`,
    butterChicken: `${W}4/41/Butter_Chicken_%26_Butter_Naan_-_Home_-_Chandigarh_-_India_-_0006.jpg/960px-Butter_Chicken_%26_Butter_Naan_-_Home_-_Chandigarh_-_India_-_0006.jpg`,
    paneerTikka: `${W}f/f2/Paneer_tikka.jpg/960px-Paneer_tikka.jpg`,
    naan: `${W}4/4e/Annapurna_Naan.jpg/960px-Annapurna_Naan.jpg`,
    dalMakhani: `${W}6/69/Punjabi_style_Dal_Makhani.jpg/960px-Punjabi_style_Dal_Makhani.jpg`,
    gulabJamun: `${U}c/c1/Gulab-jamun-wallpaper-1.jpg`,
    thali: `${U}4/49/Vegetarian_Curry.jpeg`,
    momos: `${W}a/a1/Momo_nepal.jpg/960px-Momo_nepal.jpg`,
    photocopier: `${W}e/ef/Fuji_Xerox_Document_Centre_505_and_Taiwan_Xerox_Walk-In_120D_at_ROC_National_Central_Library_20101211.jpg/960px-Fuji_Xerox_Document_Centre_505_and_Taiwan_Xerox_Walk-In_120D_at_ROC_National_Central_Library_20101211.jpg`,
    printer: `${W}6/6f/Canon_PIXMA_TS207_Printer_picture.jpg/960px-Canon_PIXMA_TS207_Printer_picture.jpg`,
};

const item = (productName, price, isVeg, desc, productImg) => ({ productName, price, isVeg, desc, productImg });

// Shops to create. `tag` builds the owner's login email (otp.unimart+test-<tag>@gmail.com).
const SHOPS = [
    {
        tag: 'food-shop', owner: 'Ravi (Campus Canteen)', shopName: 'Campus Canteen', shopType: 'food', verified: true, image: photo.thali,
        menu: [
            item('Samosa (2 pcs)', 20, true, 'Crispy potato samosas with green and tamarind chutney', photo.samosa),
            item('Vada Pav', 25, true, 'Mumbai-style spicy potato fritter in a soft pav', photo.vadaPav),
            item('Pav Bhaji', 70, true, 'Buttery mashed vegetable curry with two toasted pavs', photo.pavBhaji),
            item('Masala Chai', 15, true, 'Kadak chai with ginger and cardamom', photo.chai),
            item('Chole Bhature', 90, true, 'Spicy chickpea curry with two fluffy bhature', photo.choleBhature),
            item('Chicken Kathi Roll', 80, false, 'Grilled chicken, onions and mint chutney in a paratha', photo.kathiRoll),
        ],
    },
    {
        tag: 'south-cafe', owner: 'Lakshmi (Dosa Junction)', shopName: 'Dosa Junction', shopType: 'food', verified: true, image: photo.masalaDosa,
        menu: [
            item('Masala Dosa', 60, true, 'Crisp dosa with potato masala, sambar and chutney', photo.masalaDosa),
            item('Idli Sambar (3 pcs)', 40, true, 'Steamed rice cakes with sambar and coconut chutney', photo.idli),
            item('Medu Vada (2 pcs)', 40, true, 'Crunchy lentil doughnuts with sambar', photo.meduVada),
            item('Onion Uttapam', 55, true, 'Thick rice pancake topped with onion and chilli', photo.uttapam),
            item('Upma', 35, true, 'Semolina cooked with vegetables and curry leaves', photo.upma),
            item('Filter Coffee', 20, true, 'Strong South Indian coffee with frothy milk', photo.filterCoffee),
        ],
    },
    {
        tag: 'pizza', owner: 'Arjun (Slice of Italy)', shopName: 'Slice of Italy', shopType: 'food', verified: true, image: photo.pizza,
        menu: [
            item('Margherita Pizza', 149, true, 'Tomato, mozzarella and fresh basil, 8 inch', photo.margherita),
            item('Garlic Bread', 79, true, 'Toasted bread with garlic butter and herbs', photo.garlicBread),
            item('French Fries', 69, true, 'Salted crispy fries with ketchup', photo.fries),
            item('Chicken Nuggets (6 pcs)', 119, false, 'Golden fried nuggets with a dip', photo.nuggets),
            item('White Sauce Pasta', 129, true, 'Penne in creamy cheese sauce with vegetables', photo.pasta),
            item('Chocolate Brownie', 59, true, 'Warm fudgy brownie', photo.brownie),
        ],
    },
    {
        tag: 'juice-bar', owner: 'Meera (Juice Junction)', shopName: 'Juice Junction', shopType: 'food', verified: true, image: photo.juice,
        menu: [
            item('Fresh Orange Juice', 50, true, 'Freshly squeezed, no added sugar, 300 ml', photo.orangeJuice),
            item('Sweet Lassi', 40, true, 'Thick chilled yoghurt drink', photo.lassi),
            item('Strawberry Milkshake', 70, true, 'Strawberries, milk and ice cream', photo.milkshake),
            item('Royal Falooda', 90, true, 'Rose syrup, vermicelli, basil seeds and ice cream', photo.falooda),
            item('Fruit Salad Bowl', 60, true, 'Seasonal cut fruits', photo.fruitSalad),
        ],
    },
    {
        tag: 'biryani', owner: 'Imran (Biryani House)', shopName: 'Biryani House', shopType: 'food', verified: true, image: photo.biryaniCover,
        menu: [
            item('Chicken Dum Biryani', 160, false, 'Hyderabadi biryani with raita and salan', photo.biryani),
            item('Butter Chicken', 180, false, 'Creamy tomato gravy, serves one', photo.butterChicken),
            item('Paneer Tikka', 150, true, 'Tandoor-grilled paneer with mint chutney', photo.paneerTikka),
            item('Dal Makhani', 120, true, 'Slow-cooked black lentils with butter', photo.dalMakhani),
            item('Butter Naan', 30, true, 'Soft tandoori naan with butter', photo.naan),
            item('Gulab Jamun (2 pcs)', 40, true, 'Warm milk dumplings in sugar syrup', photo.gulabJamun),
        ],
    },
    {
        tag: 'pending-shop', owner: 'Tenzin (Momo Mania)', shopName: 'Momo Mania', shopType: 'food', verified: false, image: photo.momos,
        menu: [
            item('Veg Steamed Momos (8 pcs)', 60, true, 'With spicy red chutney', photo.momos),
            item('Chicken Steamed Momos (8 pcs)', 80, false, 'With spicy red chutney', photo.momos),
        ],
    },
    { tag: 'print-shop', owner: 'Suresh (Quick Print)', shopName: 'Quick Print & Xerox', shopType: 'print', verified: true, image: photo.photocopier, menu: [] },
    { tag: 'print-2', owner: 'Neha (Copy Corner)', shopName: 'Copy Corner', shopType: 'print', verified: true, image: photo.printer, menu: [] },
];

const seed = async () => {
    const password = `Test@${crypto.randomBytes(3).toString('hex')}`;
    const hash = await bcrypt.hash(password, 10);
    const base = { password: hash, isEmailVerified: true, account: 'Active', address: 'Boys Hostel 3, Room 214' };
    const make = (fields) => new User({ ...base, ...fields }).save();

    const studentA = await make({ name: 'Parshant Goyal', email: email('student-a'), sid: 90000001, phone: 9000000001, role: 'Student', coins: 500 });
    const studentB = await make({ name: 'Aayush Gupta', email: email('student-b'), sid: 90000002, phone: 9000000002, role: 'Student', coins: 500, agreesToDeliver: true, address: 'Girls Hostel 1, Room 105' });
    const studentC = await make({ name: 'Saksham Grover', email: email('student-c'), sid: 90000003, phone: 9000000007, role: 'Student', coins: 20 });
    const admin = await make({ name: 'UniMart Admin (test)', email: email('admin'), phone: 9000000006, role: 'Admin', coins: 1000 });

    // A and B are friends (for "friends only" delivery requests); C has sent A a request
    studentA.friendList.push({ id: studentB._id, status: 'Approved' }, { id: studentC._id, status: 'Received' });
    studentB.friendList.push({ id: studentA._id, status: 'Approved' });
    studentC.friendList.push({ id: studentA._id, status: 'Sent' });
    await Promise.all([studentA.save(), studentB.save(), studentC.save()]);

    const shopRows = [];
    let phone = 9000000100;
    for (const def of SHOPS) {
        const owner = await make({ name: def.owner, email: email(def.tag), phone: phone++, role: 'Shopkeeper', coins: 0, address: 'PEC Market, Sector 12, Chandigarh' });
        const shop = await new Shop({ shopName: def.shopName, shopType: def.shopType, verified: def.verified, owner: owner._id, shopImage: def.image }).save();
        for (const m of def.menu) {
            const p = await new Product({ ...m, shopkeeperId: owner._id }).save();
            shop.menu.push(p._id);
        }
        await shop.save();
        owner.shopId = shop._id;
        owner.shopType = def.shopType;
        owner.isShopVerified = def.verified;
        await owner.save();
        const what = def.shopType === 'print' ? 'print shop' : `${def.menu.length} menu items`;
        shopRows.push([`Shop: ${def.shopName}`, owner, `${what}${def.verified ? '' : ', **waiting for admin approval**'}`]);
    }

    return { password, accounts: [
        ['Student A: Parshant', studentA, 'SID 90000001, 500 coins, friends with Aayush, has a friend request from Saksham'],
        ['Student B: Aayush (delivers)', studentB, 'SID 90000002, 500 coins, Earn Coins ON'],
        ['Student C: Saksham (low balance)', studentC, 'SID 90000003, only 20 coins (test "not enough coins")'],
        ['Admin', admin, '1000 coins to transfer, approves shops'],
        ...shopRows,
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
