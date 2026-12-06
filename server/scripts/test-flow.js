// End-to-end API check using the seeded test accounts.
//   npm run seed:test     (once, creates the accounts)
//   npm run test:flow     (server must be running on PORT)
// It places real orders on the TEST accounts only. Run "npm run seed:test" again afterwards
// to reset coins and orders to the starting state.
import 'dotenv/config';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const here = path.dirname(fileURLToPath(import.meta.url));
const accountsFile = path.resolve(here, '../../test-accounts.local.md');
if (!fs.existsSync(accountsFile)) {
    console.error('No test accounts yet. Run "npm run seed:test" first.');
    process.exit(1);
}
const PW = fs.readFileSync(accountsFile, 'utf8').match(/Test@[0-9a-f]+/)[0];
const B = `http://localhost:${process.env.PORT || 4071}/api/v1`;

const call = async (method, p, token, body) => {
    const r = await fetch(B + p, {
        method,
        headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) },
        body: body ? JSON.stringify(body) : undefined,
    });
    let j = {};
    try { j = await r.json(); } catch { /* empty body */ }
    return [r.status, j];
};

let failed = 0;
const step = (name, [status, json], ok = status < 300) => {
    console.log(`${ok ? 'PASS' : 'FAIL'}  ${name.padEnd(40)} ${status} ${json.message || ''}`);
    if (!ok) failed++;
    return json;
};
const login = async (credential) => (await call('POST', '/users/login', null, { credential, password: PW }))[1];

const A = await login('90000001');
const D = await login('90000002');
const S = await login('otp.unimart+test-food-shop@gmail.com');
const P = await login('otp.unimart+test-print-shop@gmail.com');
const ADM = await login('otp.unimart+test-admin@gmail.com');
if (!A.token || !D.token || !S.token || !P.token || !ADM.token) {
    console.error('Could not log in to the test accounts. Run "npm run seed:test" again.');
    process.exit(1);
}
const [a, d, s, p] = [A.user._id, D.user._id, S.user._id, P.user._id];

const coinsOf = async () => (await call('GET', `/users/profile/${a}`, A.token))[1].user.coins;

console.log('\n--- Food order: Aarav orders, Diya delivers ---');
const [, shops] = await call('GET', '/shops/get-shops', A.token);
const canteen = shops.shops.find((x) => x.shopName === 'Campus Canteen');
const [, menu] = await call('GET', `/products/${canteen._id}`, A.token);
const coinsStart = await coinsOf();
step('add Samosa to cart', await call('POST', '/cart/add', A.token, { userId: a, productId: menu.products[0]._id }));
step('add Cold Coffee to cart', await call('POST', '/cart/add', A.token, { userId: a, productId: menu.products[3]._id }));
const placed = step('place order', await call('POST', '/cart/order', A.token, { userId: a, comments: 'Leave at the door' }));
const orderId = (placed.order || placed.newOrder)?._id;
const orderTotal = placed.order?.orderTotal;
step('coins are taken when the order is placed', [200, {}], (await coinsOf()) === coinsStart - orderTotal);
// 250 m rule: the shop is pinned, Student B must be opted in AND close to it
const SHOP = { lat: 28.6139, lng: 77.2090 };
step('canteen pins its location', await call('POST', '/shops/location', S.token, SHOP));
const req1 = (loc) => call('POST', '/cart/order/request', A.token, { orderId, sendToFriends: true });
step('Student B shares a spot 1 km away', await call('POST', '/users/location', D.token, { lat: SHOP.lat + 0.009, lng: SHOP.lng }));
const far = await req1();
step('far away: nobody is notified', [far[0], far[1]], far[0] === 200 && far[1].notified === 0);
step('Student B moves 110 m from the shop', await call('POST', '/users/location', D.token, { lat: SHOP.lat + 0.001, lng: SHOP.lng }));
const near = await req1();
step('nearby: Student B is notified', [near[0], near[1]], near[0] === 200 && near[1].notified === 1);
step('Student B accepts the delivery', await call('POST', '/cart/order/confirm', D.token, { orderId, userId: d }));
step('canteen marks it ready for pickup', await call('POST', '/cart/order/markForPickup', S.token, { orderId, shopkeeperId: s }));
step('Student B marks it out for delivery', await call('POST', '/cart/order/markForDelivery', D.token, { orderId, deliveryPersonId: d }));
const [, mine] = await call('GET', `/cart/order/${a}`, A.token);
const myOrder = mine.order.find((x) => x._id === orderId);
const [, deliveries] = await call('GET', `/cart/order/delivery/${d}`, D.token);
step('customer can see the delivery OTP', [myOrder?.otp ? 200 : 500, {}]);
step('delivery person cannot see the OTP', [JSON.stringify(deliveries).includes('"otp"') ? 500 : 200, {}]);
step('wrong OTP is rejected', await call('POST', '/cart/order/markDelivered', D.token, { orderId, deliveryPersonId: d, otp: '0000' }), true);
step('right OTP completes the delivery', await call('POST', '/cart/order/markDelivered', D.token, { orderId, deliveryPersonId: d, otp: myOrder?.otp }));
step('delivery does not charge a second time', [200, {}], (await coinsOf()) === coinsStart - orderTotal);

// Take the fake test pin off again, or real partners far from it would never get requests
step('canteen removes the test pin', await call('DELETE', '/shops/location', S.token));

console.log('\n--- Cancel: customer gets the coins back ---');
step('add Vada Pav to cart', await call('POST', '/cart/add', A.token, { userId: a, productId: menu.products[1]._id }));
const second = await call('POST', '/cart/order', A.token, { userId: a });
const secondId = second[1].order?._id;
const secondTotal = second[1].order?.orderTotal;
step('second order is charged', [second[0], {}], (await coinsOf()) === coinsStart - orderTotal - secondTotal);
step('customer cancels before anyone accepts', await call('POST', '/cart/order/cancel-mine', A.token, { orderId: secondId }));
step('coins are refunded', [200, {}], (await coinsOf()) === coinsStart - orderTotal);
const again = await call('POST', '/cart/order/cancel-mine', A.token, { orderId: secondId });
step('cancelling twice is refused, no double refund', again, again[0] === 400 && (await coinsOf()) === coinsStart - orderTotal);

console.log('\n--- Print order: Aarav prints at Quick Print & Xerox ---');
const [, printers] = await call('GET', '/shops/get-printers', A.token);
const printShop = printers.printers.find((x) => x.shopName === 'Quick Print & Xerox');
const pr = step('send print request', await call('POST', '/cart/print/request', A.token, {
    userId: a, vendorId: printShop?._id, fileLink: 'https://example.com/test.pdf', comments: '2 copies, black and white',
}));
const printId = (pr.order || pr.newOrder || pr.printOrder)?._id;
const [, printOrders] = await call('GET', `/shops/get-print-orders/${p}`, P.token);
const printOrderId = printId || printOrders.orders?.[0]?._id;
step('print shop marks it completed', await call('POST', '/shops/mark-order-completed', P.token, { orderId: printOrderId, shopkeeperId: p }));
step('Student A marks it picked up', await call('POST', '/shops/mark-as-picked', A.token, { orderId: printOrderId, userId: a }));

console.log('\n--- Admin ---');
const [, pending] = await call('GET', '/shops/get-unverified', ADM.token);
const pendingShop = pending.shops?.find((x) => x.shopName === 'Momo Mania');
step('admin sees the pending shop', [pendingShop ? 200 : 404, {}]);
step('admin approves the pending shop', await call('POST', '/users/verify-shop', ADM.token, { shopId: pendingShop?._id }));
step('admin sends 50 coins to Student B', await call('POST', '/users/transfer-points', ADM.token, {
    userSID: 90000002, adminId: ADM.user._id, amount: 50, title: 'Test Points', password: PW,
}));

console.log('\n--- Security ---');
step('student cannot approve shops', await call('POST', '/users/verify-shop', A.token, { shopId: pendingShop?._id }), true);
step("student cannot read another student's cart", await call('GET', `/cart/getcart/${d}`, A.token), true);

console.log('\n--- Coins after the run ---');
for (const [name, u] of [['Student A', A], ['Student B', D], ['Canteen', S], ['Print shop', P], ['Admin', ADM]]) {
    const [, prof] = await call('GET', `/users/profile/${u.user._id}`, u.token);
    console.log(`${name.padEnd(12)} ${u.user.coins} -> ${prof.user?.coins}`);
}

console.log(failed ? `\n${failed} step(s) FAILED` : '\nAll steps passed.');
process.exitCode = failed ? 1 : 0;
