# Cloud Deployment Guide (100% Free Stack: MongoDB Atlas + Render + Vercel/Netlify)

This guide deploys the full-stack Event Ticket Booking System using **free-tier services** (no paid plans required):
- **Database:** MongoDB Atlas **Free M0** (free forever, 512 MB)
- **Backend:** Render **Free Web Service** (free, no credit card required; note: sleeps after ~15 min idle and wakes in ~30–50s on the first request)
- **Frontend:** Vercel **Hobby (Free)** or Netlify **Starter (Free)**

---

## Step 1 — Set Up MongoDB Atlas (Cloud Database)
1. Sign in to [MongoDB Atlas](https://www.mongodb.com/atlas) and create a **Free M0** cluster.
2. Under **Database Access**, create a database user (username + strong password) with **Read and write to any database** permissions.
3. Under **Network Access**, add `0.0.0.0/0` (allows connections from cloud hosts like Render/Railway whose outbound IPs rotate).
4. Click **Connect → Drivers**, copy your connection string, and include a database name, e.g.:
   ```text
   mongodb+srv://<username>:<password>@<cluster>.mongodb.net/ticket_system?retryWrites=true&w=majority
   ```

---

## Step 2 — Deploy the Backend API (Render)
1. Push your repository to GitHub.
2. On [Render](https://render.com), click **New → Web Service** and connect your GitHub repository.
3. Configure the service:
   - **Root Directory:** `Backend`
   - **Build Command:** `npm install`
   - **Start Command:** `npm start`
   - **Health Check Path:** `/api/health`
4. Add **Environment Variables**:
   - `MONGODB_URI` = your MongoDB Atlas connection string from Step 1
   - `JWT_SECRET` = a long random secret string
   - `CORS_ORIGIN` = *(leave blank initially, then set to your Vercel/Netlify URL after Step 3)*
5. Deploy and verify `https://<your-backend>.onrender.com/api/health` returns `{"status":"ok","database":"connected"}`.

---

## Step 3 — Deploy the Frontend SPA (Vercel or Netlify)

### Option A: Vercel
1. On [Vercel](https://vercel.com), click **Add New → Project** and import your GitHub repository.
2. Set **Root Directory** to `Frontend` (Framework Preset: **Vite**).
3. Add **Environment Variable**:
   - `VITE_API_URL` = `https://<your-backend>.onrender.com`
4. Deploy. (`Frontend/vercel.json` is already configured for SPA rewrites.)

### Option B: Netlify
1. On [Netlify](https://app.netlify.com), import your GitHub repository.
2. Configure:
   - **Base directory:** `Frontend`
   - **Build command:** `npm run build`
   - **Publish directory:** `Frontend/dist`
3. Add **Environment Variable**:
   - `VITE_API_URL` = `https://<your-backend>.onrender.com`
4. Deploy. (`Frontend/public/_redirects` is already configured for SPA rewrites.)

---

## Step 4 — Lock Down CORS & Seed Your Admin User in Atlas
1. Go back to **Render → Environment** and set:
   - `CORS_ORIGIN` = `https://<your-frontend-url>` (no trailing slash)
   and redeploy/restart the backend.
2. To create the Admin account in your fresh MongoDB Atlas database, run from your local `Backend/` folder with your Atlas URI (or in Render's Shell tab):
   ```powershell
   $env:MONGODB_URI="mongodb+srv://<username>:<password>@<cluster>.mongodb.net/ticket_system?retryWrites=true&w=majority"
   $env:ADMIN_NAME="Admin"
   $env:ADMIN_EMAIL="Jatin@gmail.com"
   $env:ADMIN_PASSWORD="your_admin_password"
   npm run seed:admin
   ```
   *(Never commit real passwords or Atlas URIs into Git.)*
