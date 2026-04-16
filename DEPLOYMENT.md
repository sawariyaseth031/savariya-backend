# Backend Deployment Guide

## Stack
- Express.js running on Render.com (free tier)
- MongoDB Atlas M0 (free — 512MB, always free)
- Images stored in MongoDB GridFS (no separate storage service needed)

---

## Step 1 — MongoDB Atlas (free database)

1. Sign up at mongodb.com/cloud/atlas
2. Create a free **M0** cluster (choose any region close to India)
3. **Database Access** → Add Database User → create username + password
4. **Network Access** → Add IP Address → Allow Access from Anywhere (`0.0.0.0/0`)
5. **Clusters** → Connect → Drivers → copy the connection string
   Replace `<password>` with your user password and add database name:
   `mongodb+srv://username:password@cluster0.xxxxx.mongodb.net/woodcraft?retryWrites=true&w=majority`

---

## Step 2 — Deploy to Render.com (free)

1. Push `woodcraft-backend/` to a **GitHub repository**
2. Go to render.com → New + → Web Service
3. Connect your GitHub repo
4. Configure:
   - **Name:** woodcraft-backend
   - **Runtime:** Node
   - **Build Command:** `npm install`
   - **Start Command:** `npm start`
   - **Instance Type:** Free
5. **Environment Variables** → Add All:

   | Variable | Value |
   |----------|-------|
   | `MONGODB_URI` | your Atlas connection string |
   | `JWT_SECRET` | run `node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"` and paste |
   | `ADMIN_PASSWORD` | your chosen admin password |
   | `FRONTEND_URL` | your Vercel URL (add after frontend is deployed) |
   | `BACKEND_URL` | `https://woodcraft-backend.onrender.com` (your Render URL) |

6. Click **Create Web Service**

Your backend URL: `https://woodcraft-backend.onrender.com`

---

## Step 3 — Keep Render awake with UptimeRobot (free, critical)

Free Render instances sleep after 15 min of inactivity. UptimeRobot prevents this.

1. Sign up free at uptimerobot.com
2. **Add New Monitor** → HTTP(s)
3. **URL:** `https://woodcraft-backend.onrender.com/api/health`
4. **Monitoring Interval:** 5 minutes
5. Save — your backend now stays awake 24/7

The frontend also silently pings `/api/health` on every page load as a backup.

---

## Local Development

```bash
cd woodcraft-backend
cp .env.example .env
# Fill in MONGODB_URI (can use Atlas free cluster for dev too)
# Set JWT_SECRET and ADMIN_PASSWORD
npm install
npm run dev
# Server runs at http://localhost:5000
```

---

## API Routes Reference

### Public (no auth needed)
| Method | Route | Description |
|--------|-------|-------------|
| GET | `/api/health` | Health check (used by UptimeRobot) |
| GET | `/api/categories` | All categories with product counts |
| GET | `/api/categories?featured=true&limit=5` | Featured categories only |
| GET | `/api/categories/:slug` | Single category by slug |
| GET | `/api/products` | All products |
| GET | `/api/products?category=dining-room` | Products filtered by category slug |
| GET | `/api/products?featured=true&limit=5` | Featured products |
| GET | `/api/products?search=teak` | Search products |
| GET | `/api/products/:slug` | Single product with related products |
| GET | `/api/files/:fileId` | Serve an uploaded image |
| POST | `/api/enquiries` | Submit contact form |

### Admin (JWT required — `Authorization: Bearer <token>`)
| Method | Route | Description |
|--------|-------|-------------|
| POST | `/api/auth/login` | Login, returns JWT token |
| GET | `/api/auth/check` | Verify token is valid |
| GET | `/api/admin/stats` | Dashboard stats |
| GET | `/api/categories/admin/all` | All categories (uncached) |
| POST | `/api/categories/admin` | Create category |
| PATCH | `/api/categories/admin/:id` | Update category |
| DELETE | `/api/categories/admin/:id` | Delete category + all its products |
| GET | `/api/products/admin/all` | All products (uncached) |
| GET | `/api/products/admin/:id` | Single product by ID |
| POST | `/api/products/admin` | Create product |
| PATCH | `/api/products/admin/:id` | Update product |
| DELETE | `/api/products/admin/:id` | Delete product + GridFS images |
| POST | `/api/files/upload` | Upload image → stored in GridFS |
| DELETE | `/api/files/:fileId` | Delete image from GridFS |
| GET | `/api/enquiries/admin` | All enquiries |
| PATCH | `/api/enquiries/admin/:id` | Mark read/unread |
| DELETE | `/api/enquiries/admin/:id` | Delete enquiry |
