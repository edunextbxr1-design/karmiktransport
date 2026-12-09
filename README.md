# Transport Manager – setup guide (GitHub Pages + Firebase)

Do the steps in order. Everything here uses free plans. Costs and limits change, so check the
Firebase and GitHub pricing pages before you rely on them.

## Part A – Firebase (login + database)

1. Go to https://console.firebase.google.com and sign in with a Google account.
2. **Add project** → name it (e.g. `transport-manager`) → turn Google Analytics off → Create.
3. **Build → Authentication → Get started → Sign-in method → Email/Password → Enable → Save.**
4. **Build → Firestore Database → Create database** → choose a location near your customers
   (e.g. Mumbai `asia-south1`) → **Start in production mode** → Create.
5. In Firestore open the **Rules** tab, delete everything, paste the contents of `firestore.rules`,
   click **Publish**. (These rules enforce the 10-day trial on the server.)
6. **Project settings (gear icon) → General → Your apps → Web icon `</>`** → nickname → Register app.
   Copy the `firebaseConfig` values shown.
7. Open `firebase-config.js` and paste the values. Also set `OWNER_WHATSAPP` (your number with country
   code, no +) and optionally `PAY_LINK` (your Razorpay payment link).
   The Firebase config is not secret. Your security comes from the rules in step 5.

## Part B – GitHub Pages (free hosting)

1. Create an account at https://github.com and click **New repository**.
2. Name it e.g. `transport-app`, choose **Public** (free Pages needs public), tick "Add a README"? – no, leave empty → Create.
3. **Add file → Upload files** → drag in ALL files from this folder
   (`index.html, auth-layer.js, firebase-config.js, plans.js, manifest.json, sw.js, icon-192.png, icon-512.png`)
   → **Commit changes**. (`firestore.rules` and this README are optional.)
4. **Settings → Pages → Build and deployment → Source: Deploy from a branch → Branch: `main`, folder `/ (root)` → Save.**
5. Wait 1–2 minutes. Your app is at `https://YOUR-USERNAME.github.io/transport-app/`.

## Part C – Connect them (do not skip)

1. Firebase console → **Authentication → Settings → Authorized domains → Add domain** →
   `YOUR-USERNAME.github.io` (domain only, no https:// and no path).
2. Open your app URL on your phone → **Start free trial** with an email and password.
3. Android Chrome: menu → **Add to Home screen / Install app**. iPhone Safari: Share → **Add to Home Screen**.

## Part D – Running the trial and subscriptions

* New signup → 10-day trial is stored on the server. After it ends the app turns **read-only**
  (customers can still view and download a backup) and shows a Subscribe button.
* **When a customer pays you** (UPI / Razorpay link): Firebase console → Firestore Database → `users` →
  open their document (find them by `email`) → **Add field** → name `paidUntil`, type **timestamp**,
  pick a date about one month ahead → Save. Next month, edit that date again.
  Console edits bypass the rules, so only you can do this.
* Later you can automate this with a Razorpay webhook + Firebase Cloud Function (needs Firebase's
  pay-as-you-go plan; the free usage quota is usually enough at small scale).

## Super admin portal (payments, plans, customer support)
One-time setup:
1. Sign up in your app with YOUR email.
2. Firebase console → **Authentication → Users** → copy your **User UID**.
3. Firestore Database → **Start collection** → ID `admins` → Document ID = **paste your UID** → add any field (e.g. `role` = `admin`) → Save.
4. Publish the new `firestore.rules` (Rules tab) and upload the new files to GitHub (`index.html`, `auth-layer.js`, `plans.js`).
5. Sign out and in again. You now have an **Admin** tab and never face a trial limit.

Daily use (Admin tab):
* **Mark paid** (after the customer pays your personal UPI): choose 30 days / 60 days / 1 year, check the amount,
  type the UPI reference, Confirm. Their access is extended from the latest of today, their current paid-until
  date, or their trial end. The payment is logged and shown in the dashboard totals.
* Change plan prices in `plans.js` (re-upload to GitHub).
* **Open their data**: you view and edit that customer's vehicles, drivers and bookings. A red banner shows
  whose account you are in; tap **Back to my admin** to return.
* **Send password reset**: emails the customer a Firebase reset link. Nobody (including you) can see or set
  a password directly. Tell customers to check spam.
* **Clear paid**: removes a paid-until date (e.g. for a mistaken entry; the payment log entry stays).
* Because you can open customer data, say so in your terms and privacy policy.

## Updating the app later
Upload the changed file(s) to GitHub (Add file → Upload files, same name → Commit). Pages redeploys in a minute.
Users may need to close and reopen the app to get the update.

## Moving your existing data
In the old single-page version: Settings → copy the backup text. In the new app: Settings → paste it
into the backup box → **Restore from text**.

## Driver salary (inside the app)
Drivers tab → add salary type (monthly or per trip), amount, joining date and exit date. **Driver salary & advances**
shows each month: monthly pay is pro-rated by days between joining and exit; per-trip pay = completed or
confirmed (not cancelled) trips on the driver's vehicle × rate. Add advances, deductions and bonuses, then
**Mark salary paid** (also recorded as a "Driver pay" vehicle expense) or send a salary slip on WhatsApp.

## Good to know
* Each customer's data is separate (`users/{their id}/data/main`) and set up under their own login.
  They enter their own business name in Settings, and it appears on their invoices and WhatsApp messages.
* One person can create several accounts with different emails to get several trials. Asking for a phone
  number or charging a small signup fee reduces this.
* Add a privacy policy and terms before selling: you store customer and driver ID details.
