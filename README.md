# AI Business Insights Platform

An AI-powered business analytics platform that transforms uploaded CSV datasets into interactive dashboards, KPI metrics, trend graphs, data anomalies, and automated strategic recommendations.

---

## Key Features

- **Premium Homepage**: A polished corporate landing page styled under the "Analytical Architect" system. Uses Space Grotesk/Inter typography, deep dark-grey hues, subtle gradients, and ghost borders.
- **Dynamic Product Preview**: Displays high-fidelity dashboard metrics (Revenue, Profit, Orders, Margin, Charts, AI Insights) which seamlessly switch from demo data to real-time fetched values when a user logs in.
- **Responsive Mobile Navigation**: Converts to a responsive slide-down hamburger drawer at a mobile size of 390px.
- **Dataset Profiler**: Automatically scans and parses uploaded `.csv` tables to evaluate column data types, missing values, and record distribution.
- **AI Trend & Anomaly Detection**: Highlights growth indicators and pinpoints numerical outliers using Interquartile Range (IQR) calculations.
- **Executive Summaries**: Dynamically renders markdown business intelligence summaries.

---

## Tech Stack

- **Frontend**: HTML5, Vanilla JavaScript, Tailwind CSS (via CDN with customized token configuration).
- **Backend**: Node.js (ES Modules), Express.js.
- **Database**: MongoDB (Mongoose ORM).
- **Authentication**: JSON Web Tokens (JWT) and Bcrypt hashing.
- **File Upload**: Multer multipart forms.

---

## Project Structure

```
├── backend/
│   ├── config/            # Environment configurations and DB client
│   ├── controllers/       # Route action controllers
│   ├── middleware/        # Error handlers and JWT authenticators
│   ├── models/            # Mongoose database schemas
│   ├── public/            # Static files served at the root (Frontend)
│   │   ├── js/            # Client scripts (api.js, auth.js, index.js, etc.)
│   │   ├── index.html     # Premium Landing page
│   │   ├── dashboard.html # KPI Dashboard page
│   │   └── login.html     # Security and sign-up page
│   ├── routes/            # REST API route directories
│   ├── sample-data/       # sample.csv for testing
│   ├── scripts/           # DB seeding script
│   ├── services/          # Analytical computation logic
│   └── server.js          # App entry script
├── DECISIONS.md           # Implementation decisions and AI logs
├── TESTING.md             # In-depth testing guides
└── package.json           # Root lock files and configurations
```

---

## Local Setup Instructions

### Prerequisites
- Node.js 18+ installed.
- MongoDB running locally (or an Atlas MongoDB connection URI).

### Installation & Run Commands
1. Navigate to the `backend/` directory:
   ```bash
   cd backend
   ```
2. Install packages:
   ```bash
   npm install
   ```
3. Copy the environment template:
   ```bash
   cp .env.example .env
   ```
4. Verify environment values inside `backend/.env`.
5. Seed demo account credentials:
   ```bash
   npm run seed
   ```
6. Start in development mode:
   ```bash
   npm run dev
   ```
   Or production mode:
   ```bash
   npm start
   ```
7. Open your browser to `http://localhost:5000` to view the platform.

### Demo Credentials
- **Email**: `demo@architect.ai`
- **Password**: `demo12345`

---

## Environment Variables

Configure these settings inside `backend/.env` (do not commit to Git):

- `PORT` (Default: `5000`): The local web server port.
- `NODE_ENV` (Default: `development`): Execution context.
- `MONGODB_URI`: Connection endpoint for MongoDB.
- `JWT_SECRET`: Crypto signature phrase for securing session keys.
- `MAX_UPLOAD_MB`: Upper limit on dataset uploads (default 50).
- `MAX_CSV_ROWS`: Row parsing limit (default 10000).

---

## Deployment to Vercel

The frontend is served statically by the backend server. To deploy the frontend to Vercel as a standalone static app:

1. Create a `vercel.json` in the project root:
   ```json
   {
     "cleanUrls": true,
     "public": true,
     "rewrites": [
       { "source": "/(.*)", "destination": "/backend/public/$1" }
     ]
   }
   ```
2. Build command: Run a no-op build step since the frontend requires no bundling:
   ```bash
   npm run build
   ```
3. Deploy files from `backend/public/` to Vercel.
