# 🌸 Yuna — E-Commerce Web App

Fashion, beauty and home store with a full admin panel. React + Vite + Tailwind on the front, Node + Express + Prisma + PostgreSQL on the back.

## What is inside

**Storefront** — Home, Shop (filters), Product (reviews), Cart (coupon codes), Checkout (Chapa / CBE transfer / cash on delivery), Order Confirmed, Track Order, My Orders, Wishlist, Profile, FAQ, Contact, About, AI shopping assistant.

**Admin panel (`/admin`)** — Dashboard, Products, Categories, Orders, Customers, Payments, Coupons, Analytics, Marketing, Reviews, Messages, Settings, Customizer.

## Run it

```bash
# 1. Backend
cd backend
cp .env.example .env          # fill in the values
npm install
npx prisma migrate deploy     # creates all tables, including the new admin ones
npm run seed                  # sample products (optional)
npm run seed:admin            # starter categories + YUNA20 coupon (optional)
npm run dev                   # http://localhost:5000

# 2. Frontend (new terminal)
cd frontend
cp .env.example .env
npm install
npm run dev                   # http://localhost:5173
```

Admin login: `http://localhost:5173/admin/login` with the `ADMIN_EMAIL` / `ADMIN_PASSWORD` from your backend `.env`.

## How the admin pages connect

| Admin page | Backend route | What it controls |
|---|---|---|
| Categories | `/api/category/*` | "Shop by Category" list and images |
| Customers | `/api/user/list` + orders | Customer list, spend, order history |
| Payments | `/api/order/list`, `/api/order/cbe/verify` | Paid / pending, approve or reject CBE transfers |
| Coupons | `/api/coupon/*` | Discount codes applied in the cart |
| Reviews | `/api/review/*` | Approve, reply, delete customer reviews |
| Messages | `/api/message/*` | Inbox for the Contact form |
| Analytics | orders + users + products | Charts for sales, status, categories, growth |
| Marketing | site settings | Announcement bar and home headline |