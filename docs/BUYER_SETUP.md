# Going live: setup guide

Budget about 30 minutes. You need a GitHub account, a Vercel account, a Razorpay business account (KYC), and a domain for email.

## 1. Deploy to Vercel
1. Push this repository to your GitHub account.
2. In Vercel, choose **Add New → Project**, import the repo, and keep the defaults. Vercel runs `npm run vercel-build`, which applies database migrations and then builds.

## 2. Database (Neon Postgres)
1. Go to Vercel **Project → Storage → Create Database → Neon**, and connect it to the project.
2. This adds `DATABASE_URL` automatically. Use the **pooled** connection string.

## 3. Image uploads (Vercel Blob)
Go to **Storage → Create → Blob** and connect it. This adds `BLOB_READ_WRITE_TOKEN`. Admin uploads (logos, covers, banners) will then work.

## 4. Secrets and settings
In **Settings → Environment Variables (Production)**, add:

| Variable | Value |
|---|---|
| `APP_URL` | `https://your-domain.com` |
| `ADMIN_PATH` | Something unguessable, e.g. `ops-7f3k2m9x`. **Keep it private.** |
| `SESSION_SECRET` | Output of `node -e "console.log(require('crypto').randomBytes(48).toString('base64url'))"` |
| `ENCRYPTION_KEY` | A *different* value generated with the same command |
| `DEMO_MODE` | `false` |

> ⚠️ Never change `ENCRYPTION_KEY` after admins have enrolled 2FA. If you do, run `admin:create` again for each admin.

## 5. Payments (Razorpay)
1. In Razorpay Dashboard → **Account & Settings → API Keys**, generate keys. Start with **Test Mode** keys (`rzp_test_…`).
2. Set `RAZORPAY_KEY_ID` and `RAZORPAY_KEY_SECRET`.
3. In Dashboard → **Webhooks → Add**:
   - URL: `https://your-domain.com/api/webhooks/razorpay`
   - Events: `payment.captured`, `order.paid`, `payment.failed`
   - Secret: any strong string. Put the same value in `RAZORPAY_WEBHOOK_SECRET`.
4. Test a purchase with Razorpay's test UPI ID `success@razorpay`.
5. After KYC approval, switch to **Live Mode** keys and add a live-mode webhook with the same URL.

Razorpay reviews your site during activation. The store already includes the **Terms**, **Privacy**, **Refund policy** and **Contact** pages they check. Fill in your real contact details in Admin → Site settings.

## 6. Email (Resend)
1. Create a Resend account, add your domain and add the DNS records it shows.
2. Set `RESEND_API_KEY` and `EMAIL_FROM`, e.g. `Crystara <orders@your-domain.com>`.

## 7. First admin account
Run this locally against the production database:

```bash
DATABASE_URL="<your Neon URL>" APP_URL=https://your-domain.com ADMIN_PATH=<same as Vercel> \
ENCRYPTION_KEY=<same as Vercel> SESSION_SECRET=<same as Vercel> \
npm run admin:create -- --email you@your-domain.com --name "Owner"
```

Scan the QR code with an authenticator app and store the password in a password manager. Then sign in at `https://your-domain.com/<ADMIN_PATH>`. Add staff from **Admin → Staff**; each person sets up their own 2FA on first sign-in.

## 8. Make it yours
In **Admin → Site settings**, set your store name, logo, brand colours, support contacts, announcement and policies. In **Games & packs**, edit or replace the demo games, set real prices, and upload artwork you have the rights to use.

## 9. Optional: bot protection
Create a Cloudflare Turnstile widget and set `TURNSTILE_SITE_KEY` and `TURNSTILE_SECRET_KEY` to protect the email-code endpoint from abuse.

---

### Running a public demo
Set `DEMO_MODE=true` and leave the Razorpay and Resend keys empty. Run `npm run db:seed` against the demo database. This creates a read-only **demo admin** (`demo@crystara.demo` / `Demo-Store-2026!`) whose 2FA code can be filled from the login screen. It can change order statuses but nothing else. **Never enable demo mode on a real store.**

### Legal note
- The demo catalogue uses each game's **official store artwork** (`public/images/games`, `public/images/banners`). That artwork and the game names are trademarks and copyright of their publishers (Moonton, Garena, Krafton, HoYoverse). Using them in a commercial store is your responsibility: get permission, use official partner or reseller assets, or replace them from **Admin → Games & packs**.
- Some publishers restrict the resale of in-game currency. Check the terms for each game you list.
