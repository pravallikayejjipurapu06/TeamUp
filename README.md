# TeamUp – Student Project Collaboration Platform

A full-stack responsive web application for university students to form project teams, match by skills and interests, manage invitations and join requests, assign and track tasks, communicate in team channels, and moderate content via an admin governance dashboard.

---

## Technology Stack

- **Frontend:** React.js (Vite), HTML5, CSS3, JavaScript (ES6+), Bootstrap 5, Bootstrap Icons, React Router, Axios
- **Backend:** Node.js (`>=18.0.0`), Express.js, REST APIs, Express Validator, Helmet, Express Rate Limit, CORS
- **Database:** MongoDB & Mongoose ODM (8 collections: `Users`, `Projects`, `Teams`, `Invitations`, `JoinRequests`, `Tasks`, `Messages`, `Reports`)
- **Security:** JSON Web Tokens (JWT), `bcryptjs` password hashing, role-based access control (`leader`, `member`, `admin`), regex escaping, privacy-filtered populates
- **Deployment Targets:** MongoDB Atlas (Database) + Render (Backend API) + Vercel (Frontend SPA)

---

## Project Structure

```text
teamup/
├── backend/
│   ├── config/
│   │   ├── db.js               # MongoDB / Atlas connection (+ dev-only memory fallback)
│   │   ├── env.js              # Environment validation & JWT/CORS helpers
│   │   └── seedData.js         # Sample data across all 8 collections
│   ├── controllers/            # Auth, Users, Projects, Teams, Invitations, JoinRequests, Tasks, Messages, Reports, Admin
│   ├── middleware/             # JWT auth, role authorization, express-validator, error handler
│   ├── models/                 # Mongoose schemas & indexes for all 8 collections
│   ├── routes/                 # Express REST API routes + auth rate limiter
│   ├── tests/
│   │   └── api.test.js         # Automated supertest integration & security test suite
│   ├── utils/
│   │   └── regex.js            # Safe search regex escaping
│   ├── .env.example            # Safe backend environment template
│   ├── app.js                  # Express app, Helmet, CORS, health check, routes
│   ├── seed.js                 # Explicit manual seed script
│   └── server.js               # HTTP server + graceful shutdown
├── frontend/
│   ├── src/
│   │   ├── assets/             # Blue-and-white theme CSS & TeamUp SVG logo
│   │   ├── components/         # SidebarLayout, ProjectCard, Avatar, StatusBadge, ReportModal, ProtectedRoute
│   │   ├── context/            # AuthContext (JWT & 401 session sync)
│   │   ├── pages/              # Login, Register, Dashboard, Projects, ProjectDetail, TeamsTasks, Students, Collaborations, Profile, AdminDashboard
│   │   ├── services/           # Axios API client (api.js)
│   │   ├── App.jsx
│   │   └── main.jsx
│   ├── .env.example            # Safe frontend environment template
│   ├── vercel.json             # Vercel SPA routing rewrite
│   └── vite.config.js          # Local dev server & /api proxy
├── .gitignore                  # Ignores node_modules, dist, and all real .env files
├── render.yaml                 # Render backend deployment blueprint
└── README.md
```

---

## Local Development Setup (Windows / VS Code)

### 1. Prerequisites
- **Node.js 18+** (`node -v`)
- **Git** (`git --version`)
- **MongoDB Community Server** or a free **MongoDB Atlas** cluster

### 2. Install Dependencies
Open the `teamup` folder in VS Code and run in PowerShell:
```powershell
npm run install:all
```

### 3. Configure Local Environment Variables
Create `backend\.env` by copying `backend\.env.example`:
```powershell
Copy-Item backend\.env.example backend\.env
```
Edit `backend\.env` and set a strong `JWT_SECRET` (you can generate one with):
```powershell
node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"
```
> **Local DB Note:** When `NODE_ENV=development` and `ALLOW_IN_MEMORY_FALLBACK=true`, the backend automatically starts a temporary in-memory MongoDB instance and seeds sample accounts if local MongoDB is not running. In production (`NODE_ENV=production`), both in-memory fallback and auto-seeding are strictly disabled.

### 4. Run Locally in Two VS Code PowerShell Terminals
**Terminal 1 — Backend API (`http://localhost:5000`):**
```powershell
cd c:\Users\prava\teamup\backend
npm run dev
```

**Terminal 2 — React Frontend (`http://localhost:5173`):**
```powershell
cd c:\Users\prava\teamup\frontend
npm run dev
```
Open **`http://localhost:5173`** in your browser. In local dev mode (`npm run dev`), quick demo login buttons are available for testing (`arjun@teamup.edu` / `Student@123`, `priya@teamup.edu` / `Student@123`, `admin@teamup.edu` / `Admin@123`). They are automatically hidden in production builds.

### 5. Optional: Seed an External/Atlas Development Database Manually
```powershell
cd c:\Users\prava\teamup\backend
npm run seed
```
*(In production, `npm run seed` refuses to run unless `CONFIRM_PRODUCTION_SEED=true` is explicitly provided.)*

---

## Testing & Security Verification Commands

Run these commands from PowerShell before pushing to GitHub or deploying:

1. **Run Backend Integration & Security Tests (16 tests):**
   ```powershell
   cd c:\Users\prava\teamup\backend
   npm test
   ```
2. **Build Frontend for Production:**
   ```powershell
   cd c:\Users\prava\teamup\frontend
   npm run build
   ```
3. **Check Production Dependencies for Known Vulnerabilities:**
   ```powershell
   cd c:\Users\prava\teamup\backend
   npm audit --omit=dev
   cd c:\Users\prava\teamup\frontend
   npm audit --omit=dev
   ```

---

## Production Deployment Guide (MongoDB Atlas + Render + Vercel)

### Step 1: Prepare GitHub Repository
1. Ensure `.env` files are never committed (`.gitignore` excludes `.env`, `backend/.env`, `frontend/.env`).
2. Initialize Git (if not already initialized) and push to a GitHub repository:
   ```powershell
   cd c:\Users\prava\teamup
   git init
   git status
   git add .
   git commit -m "Prepare TeamUp for production deployment"
   ```
   *(Check `git status` first to confirm `backend/.env` and `node_modules/` are NOT listed.)*

### Step 2: Set Up MongoDB Atlas (Database)
1. Create a free M0 cluster at [MongoDB Atlas](https://www.mongodb.com/cloud/atlas).
2. Under **Database Access**, create a database user with a strong password and `readWriteAnyDatabase` (or `readWrite` on the `teamup` database).
3. Under **Network Access**, allow access from Render (`0.0.0.0/0` for Render dynamic outbound IPs, or Render's static outbound IPs on paid plans).
4. Click **Connect -> Drivers** and copy the SRV connection string, adding `/teamup` before the `?`:
   ```text
   mongodb+srv://<db_user>:<db_password>@<cluster>.mongodb.net/teamup?retryWrites=true&w=majority
   ```

### Step 3: Deploy Backend to Render
1. Go to [Render](https://render.com/) -> **New +** -> **Web Service** and connect your GitHub repo.
2. Configure the service settings:
   - **Root Directory:** `backend`
   - **Runtime:** `Node`
   - **Build Command:** `npm install`
   - **Start Command:** `npm start`
   - **Health Check Path:** `/api/health`
3. Add these **Environment Variables** in Render:
   - `NODE_ENV` = `production`
   - `MONGO_URI` = *(your MongoDB Atlas SRV string)*
   - `JWT_SECRET` = *(a newly generated 64+ character random hex string)*
   - `JWT_EXPIRE` = `7d`
   - `CLIENT_URL` = `https://your-teamup-app.vercel.app` *(update once Vercel URL is created; comma-separate multiple URLs without spaces if needed)*
4. Deploy and verify `https://your-render-service.onrender.com/api/health` returns `{"status":"ok","db":"connected",...}`.

### Step 4: Deploy Frontend to Vercel
1. Go to [Vercel](https://vercel.com/) -> **Add New Project** and import the same GitHub repo.
2. Configure project settings:
   - **Root Directory:** `frontend`
   - **Framework Preset:** `Vite`
   - **Build Command:** `npm run build`
   - **Output Directory:** `dist`
3. Add the **Environment Variable** in Vercel:
   - `VITE_API_URL` = `https://your-render-service.onrender.com/api`
4. Deploy! `frontend/vercel.json` automatically handles React Router client-side routes on page refresh.
5. Copy your live Vercel URL (e.g. `https://teamup-xyz.vercel.app`) back into Render's `CLIENT_URL` environment variable and redeploy/save Render so CORS accepts requests from your live frontend.
