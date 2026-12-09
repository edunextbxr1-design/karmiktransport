# Test checklist (use a dummy customer + your admin account)

Use two emails: your admin account and a test customer (e.g. a second Gmail). Use a private/incognito window for the customer.

## 1. Signup and trial
- [ ] Open your GitHub Pages link; the login screen appears.
- [ ] "Start free trial" with the test email. The app opens on Settings; banner says "Free trial: 10 days left".
- [ ] Set a business name. The header shows it.
- [ ] Sign out, sign in again. Your data is still there.
- [ ] Wrong password shows a clear message. "Forgot password?" sends an email.

## 2. Core features (as the test customer)
- [ ] Load demo data (Settings). Check Book, Calendar (red/green), Vehicles, Drivers, Reports.
- [ ] Create a booking with return time, free KM, fuel/toll. WhatsApp buttons open with the business name and the disclaimer.
- [ ] Trip completed msg marks it Completed and creates an invoice number.
- [ ] Invoice shows logo, GSTIN, GST split. Print / Save as PDF works.
- [ ] Dues reminder button opens WhatsApp.
- [ ] Drivers → Driver salary: monthly and per-trip driver, advance, deduction, Mark salary paid, slip.
- [ ] Delete demo data. Settings → Download backup downloads a file.

## 3. Trial expiry (server-side check)
- [ ] In Firebase console, edit the test user's `trialEndsAt` to yesterday.
- [ ] Reload the customer app: banner says trial ended and a save shows an error (data read-only). Backup download still works.

## 4. Admin
- [ ] Admin tab shows the customer. Mark paid → 30 days, enter a test amount and UPI ref. Customer reloads: banner says subscribed and saving works again.
- [ ] Payment shows in Recent payments and the dashboard totals.
- [ ] Open their data, change something, Back to my admin. The customer sees the change.
- [ ] Send password reset arrives in the test inbox (check spam).
- [ ] A normal customer account cannot see an Admin tab.

## 5. Phone
- [ ] Install to home screen (Android Chrome / iPhone Safari). It opens full-screen with the icon.
- [ ] Sign in works after closing and reopening.
