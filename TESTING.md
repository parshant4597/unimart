# Testing UniMart

## 1. Start everything

```bash
npm run dev          # API on http://localhost:4071, app on http://localhost:5173
npm run seed:test    # creates/resets the test accounts (safe to run any time)
```

The logins and the shared password are written to **`test-accounts.local.md`** in the project root.
That file is git-ignored and changes every time you run `seed:test`.

Open the app at http://localhost:5173. It is built for phones, so in Chrome press
`F12` → device toolbar (`Ctrl+Shift+M`) → pick a phone size.

## 2. Test accounts

| Account | Log in with | Starts with |
|---|---|---|
| Student A | SID `90000001` | 500 coins, friends with B |
| Student B | SID `90000002` | 500 coins, "Earn Coins" ON (gets delivery requests) |
| Food shopkeeper | `otp.unimart+test-food-shop@gmail.com` | **Test Canteen**, approved, 4 menu items |
| Print shopkeeper | `otp.unimart+test-print-shop@gmail.com` | **Test Print Shop**, approved |
| Pending shopkeeper | `otp.unimart+test-pending-shop@gmail.com` | **Test Pending Cafe**, waiting for admin |
| Admin | `otp.unimart+test-admin@gmail.com` | 1000 coins to hand out |

All test accounts are already email-verified, so they skip the OTP screen.

Tip: use one normal window and one Incognito window (or two browsers) to be two people at once,
for example Student A ordering and Student B delivering.

## 3. Things to test by hand

### OTP sign-up (uses a real email)
1. Register with **your own email** (any 8-digit SID and 10-digit phone not used before).
2. You land on the OTP page and get an email from UniMart within a minute.
3. Try a wrong code (shows attempts left), "Resend" (60 s timer), then the right code → home page.

### Food order with delivery
1. **Student A**: Home → Test Canteen → add items → Cart → place order → send request to friends.
2. **Student B** (other window): the live request pops up → accept it.
3. **Food shopkeeper**: Home shows the order → mark it ready for pickup.
4. **Student B**: Orders → mark "Out for Delivery".
5. **Student A**: Orders shows a 4-digit delivery OTP. Give it to B.
6. **Student B**: enter the OTP → order delivered.
7. Check wallets: A pays the order, B earns 8 %, the canteen earns 87 %.

### Print order
1. **Student A**: Print on Demand → pick Test Print Shop → upload a PDF → send.
   (PDF upload needs `VITE_FILESTACK_API_KEY` in `app/.env`.)
2. **Print shopkeeper**: mark the order completed.
3. **Student A**: mark it picked up (5-coin print fee).

### Friends
- Student A → Profile → send a request to any other SID; that user accepts it from their profile.

### Admin
- **Admin** → Admin Insights: approve **Test Pending Cafe**; it then shows on students' home page.
- **Admin** → Wallet: send coins to SID `90000001` (asks for the admin password).

### Security checks
- Log out, then open http://localhost:5173/wallet → sent to login.
- Logged in as a student, open http://localhost:5173/admininsights → no admin data loads.

## 4. Automatic check of the whole flow

With the server running:

```bash
npm run test:flow
```

It logs in as the test accounts and runs a food order, a print order, admin actions and
security checks through the API, printing PASS/FAIL for each step and the coin changes.

## 5. Reset or remove

```bash
npm run seed:test               # back to the starting state (coins, orders, shops)
npm run seed:test -- --clean    # remove all test data
```

Test orders pay a small commission to the platform admin, which may be a real account.
`seed:test` (and `--clean`) reverses those payments, so always run it after testing.
