# Minahkin's Closet

A small e-commerce store built with the MERN stack and Firebase Authentication.
Customers pay by **bank transfer**; an admin verifies each payment by hand and marks it **Paid** or **Failed**.
The customer gets a notification either way.

```
client/   React (Vite) storefront + admin dashboard
server/   Express API, MongoDB (Mongoose), Firebase Admin token checks
```

## How the pieces fit

1. The browser signs in with **Firebase Auth** and receives an ID token.
2. Every API call sends `Authorization: Bearer <token>`.
3. The server verifies the token with the **Firebase Admin SDK**, then finds or creates the matching user in MongoDB.
4. Roles live in MongoDB (`customer` / `admin`). Emails listed in `ADMIN_EMAILS` become admins **once Firebase has verified the email**.
5. Prices, totals and stock are always calculated on the server, never trusted from the browser.

### Order life cycle

| Status | Meaning | Who changes it |
|---|---|---|
| `pending_payment` | Order placed, customer sees the bank details | system |
| `awaiting_verification` | Customer tapped "I have paid" | customer |
| `paid` | Admin confirmed the money arrived | admin |
| `failed` | Admin could not confirm it (stock is returned) | admin |

Each change creates a notification for the customer (bell icon + Notifications page).

## Setup

### 1. Prerequisites
- Node.js 20+
- A MongoDB database: local install, or a free [MongoDB Atlas](https://www.mongodb.com/atlas) cluster
- A Firebase project (free Spark plan is enough)

### 2. Firebase
1. [Firebase console](https://console.firebase.google.com) > create a project.
2. **Build > Authentication > Sign-in method**: enable **Email/Password** and **Google**.
3. **Project settings > General > Your apps**: add a **Web app** and copy its config into `client/.env`.
4. **Project settings > Service accounts > Generate new private key**: save the file as `server/serviceAccountKey.json` (it is git-ignored. Never commit it).

### 3. Server
```bash
cd server
cp .env.example .env        # then edit: MONGODB_URI, ADMIN_EMAILS ...
npm install
npm run seed                # sample products + placeholder bank details
npm run dev                 # http://localhost:5000
```

### 4. Client
```bash
cd client
cp .env.example .env        # paste your Firebase web config
npm install
npm run dev                 # http://localhost:5173
```

### 5. Become an admin
Put your email in `ADMIN_EMAILS` in `server/.env`, register in the app with that email
(or use Google sign-in), and **verify the email address** (Firebase sends a link).
After the next request you are an admin and will see an **Admin** link in the header.
Then open **Admin > Payment account** and enter the real bank details.

## API overview

| Method & path | Who | Purpose |
|---|---|---|
| `GET /api/products`, `GET /api/products/:id` | public | browse, search, filter, sort, paginate |
| `GET /api/auth/me`, `PATCH /api/auth/me` | signed in | profile |
| `POST /api/orders` | signed in | place an order from the cart |
| `GET /api/orders/mine`, `GET /api/orders/:id` | signed in | own orders (admins can open any) |
| `POST /api/orders/:id/paid` | owner | "I have paid" |
| `GET /api/notifications`, `PATCH .../read-all`, `PATCH .../:id/read` | signed in | notifications |
| `GET /api/settings/payment` | signed in | bank details to pay into |
| `/api/admin/stats`, `/products`, `/orders`, `/upload`, `PATCH /orders/:id/verify`, `PUT /settings/payment` | admin | management |

## Deploying
See **[DEPLOY.md](DEPLOY.md)** for the step-by-step guide to hosting everything on Vercel (site + API) with Cloudinary for photos.

## Notes
- Product images are saved to `server/uploads/` in development. On Vercel they go to Cloudinary (set `CLOUDINARY_URL`).
- The sample product illustrations are static files in `client/public/seed/`.
- The root `package.json` and `api/index.js` exist only for Vercel. For local development keep using `client/` and `server/`.
- The design mockups this was built from are in the Claude artifact shared during planning.
