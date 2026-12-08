# FindYourParts — Bontel Group

FindYourParts is an automotive parts marketplace. It is built with Next.js 16 (App Router, Cache Components), TypeScript, Tailwind CSS v4, MongoDB (Mongoose) and Stripe Checkout.

## 1. Requirements

- Node.js 20.9 or newer
- A MongoDB database, either MongoDB Atlas or self-hosted
- A Stripe account, for payments
- An SMTP mailbox, for order, contact and password-reset emails

## 2. Install

```bash
npm install
cp .env.example .env.local   # then fill in the values (see section 3)
```

Never commit `.env.local`, because it is git-ignored. Only `.env.example` belongs in git.

## 3. Environment variables

| Variable | Required | Purpose |
|---|---|---|
| `MONGODB_URI` | Yes | MongoDB connection string |
| `AUTH_SECRET` | Yes | Long random string used to sign tokens. Generate it with `openssl rand -base64 48` |
| `AUTH_URL` / `NEXT_PUBLIC_SITE_URL` | Yes | Public site URL, e.g. `https://findyourparts.com` |
| `STRIPE_SECRET_KEY` | Yes, for checkout | Stripe secret key (server only) |
| `STRIPE_WEBHOOK_SECRET` | Yes, for checkout | Signing secret of the webhook endpoint |
| `NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY` | Optional | Publishable key |
| `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, `SMTP_SECURE` | Yes, for email | SMTP transport |
| `FROM_EMAIL` | Yes, for email | Sender address |
| `CONTACT_EMAIL` | Yes, for email | Inbox for contact-form notifications |
| `CRON_SECRET` | Yes in production | Protects `/api/cron/release-reservations` |
| `SHOW_DEMO_PRODUCTS` | No | `true` only on staging, to show seeded demo products |

Only the `NEXT_PUBLIC_*` values reach the browser.

## 4. Database setup

1. Create a MongoDB Atlas cluster and a database user. Allow network access from your host (on Vercel, `0.0.0.0/0` or the Atlas Vercel integration).
2. Put the connection string in `MONGODB_URI`.
3. Seed the base content: settings, homepage sections, the 8 categories and draft legal pages.

```bash
npm run seed             # base content only
npm run seed -- --demo   # adds clearly-labelled demo products, for staging only
```

## 5. Create the first admin

No admin credentials are hardcoded. Run:

```bash
npm run create-admin -- --email owner@yourdomain.com --name "Owner Name"
```

The script prompts for the password with hidden input. You can supply it through the `ADMIN_PASSWORD` environment variable instead. To sign in, open `/admin/login`.

## 6. Run locally

```bash
npm run dev        # http://localhost:3000
npm run lint
npm run typecheck
npm test           # 44 unit and integration tests (in-memory MongoDB)
npm run build && npm start
```

## 7. Stripe setup

1. In the Stripe Dashboard, open **Developers → Webhooks → Add endpoint** and enter:
   `https://YOUR_DOMAIN/api/webhooks/stripe`
2. Select these events:
   - `checkout.session.completed`
   - `checkout.session.async_payment_succeeded`
   - `checkout.session.async_payment_failed`
   - `checkout.session.expired`
   - `charge.refunded`
3. Copy the signing secret into `STRIPE_WEBHOOK_SECRET`.
4. For local testing:
   ```bash
   stripe listen --forward-to localhost:3000/api/webhooks/stripe
   ```

The webhook is the only thing that marks an order as paid. The success page never marks an order as paid. Stock is reserved when checkout starts and released when the session expires. As a safety net, the daily cron releases any stale reservations.

## 8. Email (SMTP)

Use any SMTP provider, such as Google Workspace, Microsoft 365, Postmark, SES or Brevo. If SMTP is not configured, sending is skipped and a warning is logged, so the site keeps working.

## 9. Deploy to Vercel

1. Push the repository to GitHub and import it in Vercel. The framework preset is Next.js.
2. Add every variable from section 3 under **Production** and **Preview**.
3. `vercel.json` registers a daily cron for `/api/cron/release-reservations`. Vercel sends `CRON_SECRET` automatically.
4. Deploy. Then update the Stripe webhook URL to point at the production domain.

## 10. Custom domain

1. In Vercel, go to **Project → Settings → Domains** and add `findyourparts.com` and `www.findyourparts.com`.
2. At the DNS provider, add the records Vercel shows (an A record for the apex, a CNAME for `www`).
3. Update `AUTH_URL`, `NEXT_PUBLIC_SITE_URL` and the Stripe webhook URL, then redeploy.

## 11. Admin portal

The admin portal lives at `/admin`. From there the team manages:

- Products: CSV import and export, and stock adjustments
- Categories and orders: status, tracking and refund notes
- Homepage sections, pages, services, testimonials and FAQs
- Settings, contact messages and the media library

Images are stored in MongoDB in 2 MB chunks. Uploads are type-checked by their file signature and served with long cache headers.

## 12. Content still needed before launch

- Approved Privacy Policy, Terms, and Shipping & Returns text. These pages are seeded as drafts and marked "pending approval".
- Real product photography and a hero image. Every image slot can be replaced from the admin portal.
- Approved brand or partner logos. None are included.
- Real testimonials. None are seeded, so no reviews or ratings are invented.
