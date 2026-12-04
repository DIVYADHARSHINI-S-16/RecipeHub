# RecipeHub — Recipe Sharing Platform (MERN Stack)

A full-stack recipe sharing platform built with MongoDB, Express, React (Vite), and Tailwind CSS.

## Features
- JWT Authentication (Register / Login / Profile / Change Password)
- Recipe CRUD with difficulty levels (`Easy`, `Medium`, `Hard`), dietary/style tags, and Cloudinary image upload
- Search across recipe titles, descriptions, ingredients, and tags
- Filter by category, difficulty, and max cooking time, plus sorting (Newest, Top Rated, Quickest, Most Reviewed)
- Ratings & Reviews (1–5 stars + comments) and Favorites (Saved Recipes)
- Dynamic Ingredient Servings Scaler & Print-friendly recipe layout
- **Cook Mode**: Full-screen step-by-step kitchen guide with Screen Wake Lock and auto-detected step timers
- **Smart Shopping List**: Add scaled ingredients to a persistent grocery checklist drawer
- **Demo Fallback & Seed Script**: Local/serverless fallback store if MongoDB is temporarily unreachable, plus `npm run seed` for MongoDB

## Project Structure
```
recipe-sharing-platform/
├── api/          → Unified Vercel serverless entrypoint (mounts backend/app.js)
├── backend/      → Express API (auth, recipes, users, reviews, upload, seed, demo fallback)
├── frontend/     → React + Vite client app
├── vercel.json   → Unified Vercel config (frontend + /api/* serverless)
└── render.yaml   → Render blueprint for standalone backend hosting
```

## Setup Instructions

### 1. Backend
```bash
cd backend
npm install
```

Copy `backend/.env.example` to `backend/.env` and configure:
```env
PORT=5000
MONGO_URI=mongodb+srv://<user>:<password>@<cluster>.mongodb.net/recipe-sharing-platform
JWT_SECRET=your_super_secret_jwt_key_change_this
JWT_EXPIRES_IN=7d
NODE_ENV=development
ALLOW_DEMO_FALLBACK=true

CLOUDINARY_CLOUD_NAME=your_cloud_name
CLOUDINARY_API_KEY=your_api_key
CLOUDINARY_API_SECRET=your_api_secret
```

Seed sample recipes into MongoDB (optional):
```bash
npm run seed
```
Demo seed user credentials: `maya@recipehub.dev` / `RecipeHub123!`.

Start backend:
```bash
npm run dev
```

### 2. Frontend
```bash
cd frontend
npm install
npm run dev
```
Frontend runs at `http://localhost:5173`.

## Deployment Options

### Option A: Unified Vercel Deployment (Recommended)
1. In Vercel Project Settings, set **Root Directory** to `recipe-sharing-platform`.
2. Add environment variables in Vercel: `MONGO_URI`, `JWT_SECRET`, `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET`.
3. `frontend/.env.production` defaults `VITE_API_BASE_URL=/api`, so frontend and `/api/*` run on the same origin with zero CORS or Render cold-start issues.

### Option B: Separate Backend (Render or Vercel `backend/`) + Frontend (Vercel `frontend/`)
1. Deploy `recipe-sharing-platform/backend` on Render (using `render.yaml` or `npm start`) or as a separate Vercel project.
2. Set `VITE_API_BASE_URL=https://<your-backend-domain>/api` in your frontend Vercel project environment variables.
