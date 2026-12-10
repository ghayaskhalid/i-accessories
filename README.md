# i-accessories — Production iPhone Accessories Store

Precision-engineered iPhone accessories storefront built with **Next.js 15 (App Router)**, **TypeScript**, **Tailwind CSS**, **Prisma ORM**, **Supabase (PostgreSQL + Storage)**, **Zod**, and **PayPal REST API v2**.

---

## Features

- **Apple-Inspired Storefront**: Sticky navbar with live search and category links, simultaneous Category + iPhone Model filtering (`iPhone 17 Pro Max` through `iPhone 14`), sorting, and multi-image product pages with complementary accessories.
- **Persistent Cart & Checkout**: `localStorage`-backed shopping bag, dynamic `$50` free shipping progress bar (`$5.99` flat rate), and real-time Zod-validated shipping form.
- **PayPal Checkout + Webhook**: Server-calculated totals from Prisma, PayPal Smart Buttons (`@paypal/react-paypal-js`), atomic `$transaction` stock decrement, and `PAYMENT.CAPTURE.COMPLETED` webhook backup.
- **Protected Admin Dashboard (`/admin`)**: HTTP-only HMAC-SHA256 signed session cookie auth (`ADMIN_PASSWORD`), order status management (`PENDING`, `PAID`, `SHIPPED`, `CANCELLED`), product CRUD with inline stock editing, and direct image upload to Supabase Storage (`product-images`).

---

## 1. Initialize Git & Push to a Private GitHub Repository

Verify `.gitignore` excludes `.env`, `.next`, and `node_modules`, then push the codebase to a private GitHub repository:

```bash
git init
git branch -M main
git add .
git commit -m "Initial commit: i-accessories e-commerce platform"
```

Create a **private** repository on GitHub (e.g., `i-accessories`), then link and push:

```bash
git remote add origin https://github.com/<YOUR_USERNAME>/i-accessories.git
git push -u origin main
```

*(Or with GitHub CLI: `gh repo create i-accessories --private --source=. --remote=origin --push`)*

---

## 2. Connect Supabase (PostgreSQL + Storage)

1. Create a new project at [supabase.com](https://supabase.com).
2. Go to **Project Settings → Database → Connection string** and copy both URLs:
   - **`DATABASE_URL`** (Transaction pooler, port `6543`, with `?pgbouncer=true&connection_limit=1`):
     ```env
     DATABASE_URL="postgresql://postgres.[PROJECT-REF]:[PASSWORD]@aws-0-[REGION].pooler.supabase.com:6543/postgres?pgbouncer=true&connection_limit=1"
     ```
   - **`DIRECT_URL`** (Session/Direct connection, port `5432`, used by Prisma migrations):
     ```env
     DIRECT_URL="postgresql://postgres.[PROJECT-REF]:[PASSWORD]@aws-0-[REGION].pooler.supabase.com:5432/postgres"
     ```
3. Go to **Project Settings → API** and copy:
   - **`NEXT_PUBLIC_SUPABASE_URL`**: `https://[PROJECT-REF].supabase.co`
   - **`SUPABASE_SERVICE_ROLE_KEY`**: Service Role secret key (keep strictly server-side).
4. Create the public Storage bucket for product photos:
   - Go to **Storage → New bucket**
   - Bucket name: **`product-images`**
   - Toggle **Public bucket** to **ON** and save. *(Note: `POST /api/admin/upload` also creates this public bucket automatically if it does not exist yet.)*
5. Push the Prisma schema and seed the 12 iPhone accessories from your local machine:
   ```bash
   cp .env.example .env
   # Paste DATABASE_URL and DIRECT_URL into .env
   npx prisma generate
   npx prisma db push
   npm run db:seed
   ```

---

## 3. Configure PayPal Business API Credentials

1. Log in to the [PayPal Developer Dashboard](https://developer.paypal.com/dashboard/).
2. Under **Apps & Credentials**, select **Sandbox** (for testing) or **Live** (for production) and create or open a REST API app.
3. Copy your credentials:
   - **`NEXT_PUBLIC_PAYPAL_CLIENT_ID`**: Your PayPal Client ID
   - **`PAYPAL_CLIENT_SECRET`**: Your PayPal Secret
   - **`PAYPAL_API_BASE`**:
     - Sandbox testing: `https://api-m.sandbox.paypal.com`
     - Production live: `https://api-m.paypal.com`
4. *(Recommended)* Add a **PayPal Webhook**:
   - Webhook URL: `https://i-accessories.vercel.app/api/paypal/webhook`
   - Event type: **`PAYMENT.CAPTURE.COMPLETED`**
   - Copy the generated Webhook ID into **`PAYPAL_WEBHOOK_ID`**.

---

## 4. Deploy to Vercel (Free Tier)

1. Go to [vercel.com/new](https://vercel.com/new) and import your private GitHub repository.
2. Keep the default **Next.js** framework preset (`npm run build` runs `prisma generate && next build`, and `postinstall` runs `prisma generate`).
3. Under **Environment Variables**, add all required variables:

| Variable | Value / Notes |
| --- | --- |
| `DATABASE_URL` | Supabase pooler URL (port `6543`) |
| `DIRECT_URL` | Supabase direct URL (port `5432`) |
| `NEXT_PUBLIC_SITE_URL` | `https://i-accessories.vercel.app` |
| `NEXT_PUBLIC_PAYPAL_CLIENT_ID` | PayPal REST App Client ID |
| `PAYPAL_CLIENT_SECRET` | PayPal REST App Secret |
| `PAYPAL_API_BASE` | `https://api-m.sandbox.paypal.com` or `https://api-m.paypal.com` |
| `PAYPAL_WEBHOOK_ID` | PayPal Webhook ID (optional backup verification) |
| `ADMIN_PASSWORD` | Strong password for `/admin/login` |
| `ADMIN_SESSION_SECRET` | Optional 32+ char random HMAC secret |
| `NEXT_PUBLIC_SUPABASE_URL` | `https://[PROJECT-REF].supabase.co` |
| `SUPABASE_SERVICE_ROLE_KEY` | Supabase Service Role key for `product-images` uploads |
| `RESEND_API_KEY` | Optional Resend API key for order & shipping emails |
| `RESEND_FROM_EMAIL` | Verified Resend sender (e.g., `i-accessories <orders@yourdomain.com>`) |

4. Click **Deploy**.
5. Once live, verify:
   - Storefront & filtering at `/`
   - PayPal sandbox checkout flow at `/checkout`
   - Admin login at `/admin/login`, order status updates at `/admin/orders`, and Supabase image uploads at `/admin/products`.

---

## Local Development

```bash
npm install
npx prisma generate
npm run dev
```

Verify types and production build locally:

```bash
npx tsc --noEmit
npm run lint
npm run build
```
