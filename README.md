# ShopZone 🛍️

A full-stack e-commerce web application built with **Next.js 14**, **MongoDB**, and **CSS Modules** — no external UI frameworks.

---

## Tech Stack

| Layer | Technology |
|-------|-----------|
| Frontend & Backend | Next.js 14 (App Router) |
| Database | MongoDB + Mongoose |
| Authentication | JWT + HttpOnly Cookies + bcryptjs |
| Styling | CSS Modules + CSS Variables |
| Payments | Stripe |


---

## Features

- **3 user roles** — Customer, Seller, Admin
- **Product management** — CRUD, search, filters, categories, stock tracking
- **Cart & Checkout** — persistent cart, guest checkout, 3-step flow
- **Order lifecycle** — Pending → Confirmed → Processing → Shipped → Delivered
- **Reviews & Ratings** — aggregated star ratings
- **Wishlist** — save products across sessions
- **Admin panel** — manage users, products, categories, and orders
- **Seller dashboard** — revenue stats, product CRUD, order history

---

## Getting Started

### Prerequisites
- Node.js 18+
- MongoDB (local or Atlas)

### Installation

```bash
# 1. Install dependencies
npm install

# 2. Configure environment
cp .env.example .env.local
# Edit .env.local with your MongoDB URI and JWT secret

# 3. Start development server
npm run dev
```

Open [http://localhost:3000](http://localhost:3000)

---

## Project Structure

```
src/
├── app/
│   ├── (auth)/       # Login, Register
│   ├── (shop)/       # Products, Cart, Checkout
│   ├── (user)/       # Profile, Orders, Wishlist
│   ├── (seller)/     # Seller Dashboard
│   ├── (admin)/      # Admin Panel
│   └── api/          # REST API routes
├── components/       # Reusable UI components
├── context/          # Auth, Cart, Toast providers
├── lib/              # MongoDB, JWT, Stripe, Email
├── models/           # Mongoose schemas
└── utils/            # Formatters, validators, constants
```
