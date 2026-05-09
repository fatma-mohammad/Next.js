# ShopHub — Full-Stack E-Commerce Platform

Production-ready e-commerce app built with Next.js 15, Express.js, MongoDB, TypeScript.

---

## ✅ Features Checklist

### User Management
- [x] Registration & Login (Email + Password)
- [x] Email confirmation after registration
- [x] Forgot / Reset password
- [x] Google OAuth login
- [x] Profile management (name, phone, avatar, addresses)
- [x] Saved payment cards (Stripe)
- [x] Multi-user roles: Customer, Seller, Admin
- [x] Wishlist & Favorites
- [x] Order history
- [x] Reviews & Ratings

### Product Management
- [x] Categories
- [x] Product CRUD with image upload (Cloudinary)
- [x] Stock management
- [x] Full-text search + filter by price & category

### Shopping Cart & Checkout
- [x] Add/remove items, quantity adjustment
- [x] Order summary with price breakdown
- [x] Guest checkout
- [x] Stripe (Credit Card)
- [x] PayPal
- [x] Cash on Delivery
- [x] Wallet (internal balance)
- [x] Promo codes & discounts

### Order Management
- [x] Order placement & confirmation
- [x] Order tracking with status progress bar
- [x] Email notifications (confirmation + status updates)

### Admin Panel
- [x] User management (approve/restrict — soft delete)
- [x] Product & category management
- [x] Order & shipping management
- [x] Promo code management
- [x] Banners & homepage content management

### Seller Dashboard
- [x] Seller registration & profile
- [x] Product listing & inventory management
- [x] Order processing & status updates
- [x] Earnings & pending payout tracking

### Wallet
- [x] View balance
- [x] Top up via Stripe
- [x] Pay with wallet at checkout

---

## 🚀 Quick Start

### Requirements
- Node.js 18+
- MongoDB (local or Atlas)

### 1. Backend
```bash
cd backend
npm install
cp .env.example .env
# Edit .env with your credentials
npm run dev
# Runs on http://localhost:5000
```

### 2. Frontend
```bash
cd frontend
npm install
cp .env.example .env.local
# Edit .env.local
npm run dev
# Runs on http://localhost:3000
```

---

## 📁 Structure

```
ecommerce/
├── backend/src/
│   ├── config/          # DB, Cloudinary
│   ├── controllers/     # auth, user, product, order, cart, review, promo, banner
│   ├── middleware/      # auth, error, validation
│   ├── models/          # User, Product, Category, Order, Cart, Review, PromoCode, Banner
│   ├── routes/          # All REST routes
│   ├── services/        # email, upload, paypal
│   ├── types/
│   ├── utils/           # jwt, response helpers
│   └── server.ts
│
└── frontend/app/
    ├── page.tsx                  # Home (dynamic banners)
    ├── products/                 # Listing + detail
    ├── cart/
    ├── checkout/                 # 4 payment methods
    ├── profile/                  # Profile, orders, wishlist, addresses, password
    ├── orders/[id]/              # Order detail + tracker
    ├── wallet/                   # Wallet balance + top-up
    ├── auth/
    │   ├── login/
    │   ├── register/
    │   ├── verify-email/
    │   ├── forgot-password/
    │   └── reset-password/
    ├── admin/
    │   ├── dashboard/
    │   ├── products/
    │   ├── orders/
    │   ├── users/
    │   └── banners/              # CMS for banners
    └── seller/dashboard/         # Seller panel
```

---

## 🔑 Key API Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | /api/auth/register | Register + send verification email |
| POST | /api/auth/login | Login |
| GET  | /api/auth/verify-email | Verify email token |
| POST | /api/auth/forgot-password | Send reset email |
| POST | /api/auth/reset-password | Reset password |
| POST | /api/auth/google | Google OAuth |
| GET  | /api/auth/me | Current user |
| GET  | /api/products | List with search & filters |
| POST | /api/orders | Place order (all payment methods) |
| POST | /api/orders/paypal/capture | Capture PayPal payment |
| GET  | /api/users/wallet | Wallet balance |
| POST | /api/users/wallet/topup | Stripe top-up |
| GET  | /api/banners | Active banners |
| GET  | /api/users/seller/stats | Seller dashboard stats |

---

## 💳 Payment Methods

| Method | Status | Notes |
|--------|--------|-------|
| Credit Card | ✅ | Stripe — use test card 4242 4242 4242 4242 |
| PayPal | ✅ | Sandbox mode |
| Cash on Delivery | ✅ | |
| Wallet | ✅ | Top up via Stripe, then pay instantly |
