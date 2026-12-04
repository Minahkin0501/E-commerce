# Deploying Minahkin's Closet on Vercel

One Vercel project serves everything: the React site (static) and the API (`/api/*` runs as a serverless function from `api/index.js`).
It uses the **same MongoDB Atlas** database and **same Firebase project** you use locally.

## 0. How it fits together

```
Browser ──► Vercel
             ├─ /            React app (client/dist)
             └─ /api/...     api/index.js ─► server/src/app.js (Express) ─► MongoDB Atlas
                                           ─► Firebase Admin (verifies tokens)
                                           ─► Cloudinary (product photos)
```

## 1. Cloudinary (product photo storage)

Vercel's disk is read-only, so uploaded photos must live elsewhere.

1. Create a free account at https://cloudinary.com.
2. Open the **Dashboard** (or **Settings → API Keys**) and copy the **API environment variable**. It looks like
   `cloudinary://123456789012345:AbCdEf...@your-cloud-name`.
3. Keep it for step 4. (You can also put it in `server/.env` as `CLOUDINARY_URL=...` to test uploads locally.)

## 2. Put the project on GitHub

```powershell
cd C:\Users\Other\Desktop\E-commerce
git init
git add .
git status
```
**Check the list before continuing**: it must NOT contain `.env`, `server/.env`, `client/.env` or `serviceAccountKey.json`.
(They are in `.gitignore`.) If any appear, stop and tell me.

```powershell
git commit -m "Minahkin's Closet"
```
Then create an empty repository on https://github.com/new (keep it **Private**) and run the two commands GitHub shows
(`git remote add origin ...` and `git push -u origin main`; if your branch is called `master`, use `git branch -M main` first).

## 3. Import into Vercel

1. https://vercel.com → sign up with GitHub → **Add New… → Project** → import your repository.
2. **Framework Preset:** `Other`. **Root Directory:** leave as the repository root. Don't change the build settings: `vercel.json` already sets them.
3. Open **Environment Variables** and add everything in step 4 **before** you click Deploy.

## 4. Environment variables (Vercel → Project → Settings → Environment Variables)

Server:

| Name | Value |
|---|---|
| `MONGODB_URI` | the same Atlas connection string as in `server/.env` |
| `FIREBASE_PROJECT_ID` | `project_id` from `serviceAccountKey.json` |
| `FIREBASE_CLIENT_EMAIL` | `client_email` from the same file |
| `FIREBASE_PRIVATE_KEY` | `private_key` from the same file, the whole value including `-----BEGIN PRIVATE KEY-----` and `-----END PRIVATE KEY-----` |
| `ADMIN_EMAILS` | your admin email(s), comma separated |
| `DELIVERY_FEE` | `0` (the dispatch team confirms delivery), or a flat fee in naira |
| `SMTP_USER` | the Gmail address that sends verification emails (optional) |
| `SMTP_PASS` | a Google **App password** for that address |
| `CLOUDINARY_URL` | the value from step 1 |
| `CLIENT_URL` | your site address, e.g. `https://minahkins-closet.vercel.app` (you can add it after the first deploy) |
| `CRON_SECRET` | any long random string (e.g. 32+ characters). Vercel sends it to the daily cleanup job; without it that job is refused |
| `ORDER_EXPIRY_HOURS` | optional, hours before an unpaid order is cancelled and its stock released (default `24`) |

**Unpaid-order cleanup:** `vercel.json` schedules `/api/cron/expire` once a day (Vercel's free plan allows daily jobs). Between runs, expired orders are also cleaned up whenever someone browses the shop or views their orders, so stock never stays locked for long. Orders already marked "I have paid" are never expired.

Client (these are baked in at build time, so changing one means **redeploying**):

| Name | Value |
|---|---|
| `VITE_FIREBASE_API_KEY` | from `client/.env` |
| `VITE_FIREBASE_AUTH_DOMAIN` | from `client/.env` |
| `VITE_FIREBASE_PROJECT_ID` | from `client/.env` |
| `VITE_FIREBASE_APP_ID` | from `client/.env` |
| `VITE_DELIVERY_FEE` | same number as `DELIVERY_FEE` |

Do **not** set `VITE_API_URL` (leave it unset). Never put the service account file in the repository.

## 5. Allow your new domain

1. **Firebase console → Authentication → Settings → Authorized domains → Add domain**: add your Vercel domain
   (e.g. `minahkins-closet.vercel.app`, without `https://`). Without this, Google sign-in fails.
2. **MongoDB Atlas → Security → Network Access**: make sure `0.0.0.0/0` (allow from anywhere) is listed.
   Vercel's addresses change, so a single IP won't work.

## 6. Deploy and check

Click **Deploy**. When it finishes:

- `https://<your-app>.vercel.app/api/health` should show `{"ok":true}`.
- `https://<your-app>.vercel.app/api/products` should list the products.
- Open the site, sign in with your admin email (verified) and check the **Admin** link appears.
- Edit a product and upload a photo: it should appear and the image address should start with `https://res.cloudinary.com/`.
- Run the order test (place an order → "I have paid" → mark Paid/Failed).

## 7. Updating the site later

Push to GitHub and Vercel redeploys by itself:
```powershell
git add .
git commit -m "describe your change"
git push
```

## If something goes wrong

| Symptom | Likely cause |
|---|---|
| Deploy fails during build | open the build log on Vercel and send me the red lines |
| `/api/health` gives 500 or the site shows "database unavailable" | `MONGODB_URI` wrong, or Atlas Network Access doesn't allow `0.0.0.0/0` |
| Sign-in works but "session expired" everywhere | `FIREBASE_*` variables missing or the private key pasted incompletely |
| Google sign-in popup error `auth/unauthorized-domain` | step 5.1 not done |
| Page refresh on `/shop` gives 404 | `vercel.json` missing from the repository root |
| Photo upload fails | `CLOUDINARY_URL` missing/wrong, or the image is over 4 MB |
| Changed an env variable and nothing happened | Vercel → Deployments → latest → **Redeploy** |

Vercel's free "Hobby" plan is meant for personal and non-commercial projects: fine for a school project. A real shop should use a paid plan or another host.
