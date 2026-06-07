# ARCHITECT — AI Business Insights Platform

Stitch-exported HTML UI wired to an Express.js + MongoDB API with JWT authentication.

## Project structure

```
stitch_ai_business_insights_platform/
├── backend/
│   ├── config/db.js              # MongoDB connection
│   ├── controllers/              # Route handlers
│   ├── middleware/               # Auth, validation, uploads, errors
│   ├── models/                   # Mongoose schemas
│   ├── routes/                   # API routers
│   ├── services/dataProfilingService.js  # CSV profiling, KPIs, trends, anomalies
│   ├── services/analyticsService.js
│   ├── validators/               # express-validator rules
│   ├── public/                   # Frontend (HTML + js/)
│   │   ├── login.html
│   │   ├── upload.html
│   │   ├── summary.html
│   │   ├── dashboard.html
│   │   ├── analysis.html
│   │   └── js/api.js             # API client
│   ├── uploads/                  # CSV storage (gitignored)
│   ├── server.js
│   ├── .env.example
│   └── package.json
├── login_ai_business_insights_generator/    # Original Stitch export
├── upload_dataset_ai_business_insights_generator/
├── kpi_dashboard_ai_business_insights_generator/
└── deep_analysis_ai_business_insights_generator/
```

## API endpoints

| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| POST | `/api/auth/register` | Public | Create account |
| POST | `/api/auth/login` | Public | Sign in |
| GET | `/api/auth/me` | Bearer | Current user |
| GET | `/api/datasets` | Bearer | List datasets |
| GET | `/api/datasets/:id` | Bearer | Dataset metadata |
| GET | `/api/datasets/:id/summary` | Bearer | Full dataset profile + preview |
| GET | `/api/datasets/:id/preview` | Bearer | First 10 rows |
| POST | `/api/datasets/upload` | Bearer | Upload CSV (`dataset`, `dataset_name`) — builds profile |
| POST | `/api/insights/generate` | Bearer | Save one data-driven insight |
| POST | `/api/insights/generate-all` | Bearer | Persist all auto-generated insights |
| GET | `/api/insights` | Bearer | List insights (`?dataset_id=`) |
| POST | `/api/reports/generate` | Bearer | Build executive report |
| GET | `/api/reports` | Bearer | List reports |
| GET | `/api/analytics/dashboard` | Bearer | Profile-based dashboard (no static KPIs) |
| GET | `/api/analytics/analysis` | Bearer | Trends, anomalies, charts, dynamic table |
| GET | `/api/health` | Public | Health check |

## Run locally

### Prerequisites

- Node.js 18+
- MongoDB running locally or Atlas URI

### Setup

```bash
cd backend
cp .env.example .env
# Edit .env — set MONGODB_URI and JWT_SECRET
npm install
npm run dev
```

Open [http://localhost:5000/login.html](http://localhost:5000/login.html).

Optional demo data: `npm run seed` (see [TESTING.md](./TESTING.md)).

### Production

```bash
cd backend
npm install --production
NODE_ENV=production node server.js
```

Set strong `JWT_SECRET`, secure `MONGODB_URI`, and optional `CLIENT_ORIGIN` for CORS.

## Application workflow

```
Login → Upload CSV → Dataset Summary → Dashboard → Analysis → Reports
```

| Step | Page | What happens |
|------|------|----------------|
| 1 | `/login.html` | JWT issued; session stored in `localStorage` |
| 2 | `/upload.html` | CSV parsed, profiled, saved to MongoDB |
| 3 | `/summary.html?dataset=:id` | Row/column stats, missing values, column types, 10-row preview |
| 4 | `/dashboard.html?dataset=:id` | Dynamic KPI cards, trend chart, category distribution, preview |
| 5 | `/analysis.html?dataset=:id` | Full table, charts, trends, anomalies, insights |
| 6 | Reports | `POST /api/reports/generate` builds summary from profile + stored insights |

Uploading a **new** CSV always profiles that file and becomes the **latest** dataset (or pass `?dataset=` to view a specific upload).

## Upload process

1. User selects a `.csv` file and optional display name.
2. Multer saves the file to `backend/uploads/`.
3. `csv-parser` reads rows (up to `MAX_CSV_ROWS`).
4. `profileDataset()` computes:
   - Row/column counts, missing values per column
   - Numeric vs categorical column detection
   - Dynamic KPIs (only uses columns like `revenue` / `users` if they exist in the file)
   - Category distribution, trend series, IQR anomalies
   - Auto-generated insight sentences
5. MongoDB document stores `raw_data`, `summary`, and metadata.
6. Browser redirects to **Dataset Summary**.

## Data flow

```
CSV file
  → parse rows
  → profileDataset()  [in-memory analytics]
  → Dataset.summary + Dataset.raw_data  [MongoDB]
  → GET /api/analytics/dashboard  → dashboard UI
  → GET /api/analytics/analysis     → analysis UI
  → POST /api/insights/generate-all → Insight collection
  → POST /api/reports/generate      → Report collection
```

No hardcoded business metrics: if your CSV has no `revenue` column, the dashboard shows **Total Rows**, **Total Columns**, and **Missing Values** (or averages of detected numeric fields).

## API flow (authenticated)

All protected routes send `Authorization: Bearer <token>`.

1. **Upload:** `POST /api/datasets/upload` → `{ dataset_id, summary }`
2. **Summary page:** `GET /api/datasets/:id/summary`
3. **Dashboard:** `GET /api/analytics/dashboard?dataset_id=` → profile, KPIs, trend, distribution, preview
4. **Analysis:** `GET /api/analytics/analysis?dataset_id=` → table, charts, trends, anomalies
5. **Persist insights:** `POST /api/insights/generate-all`
6. **Report:** `POST /api/reports/generate`

## MongoDB collections

| Collection | Purpose | Key fields |
|------------|---------|------------|
| `users` | Accounts | `name`, `email`, `password` (hashed) |
| `datasets` | Uploaded CSV data | `user_id`, `dataset_name`, `raw_data[]`, `summary{}`, `row_count`, `column_count`, `uploaded_at` |
| `insights` | Saved insight records | `user_id`, `dataset_id`, `insight_text`, `insight_type` |
| `reports` | Generated reports | `user_id`, `dataset_id`, `report_summary` |
| `activitylogs` | Audit trail | `user_id`, `action`, `timestamp` |

The `summary` object on each dataset is the single source of truth for dashboard and analysis UI (recomputed from `raw_data` only if `summary` is missing on legacy records).

Full API and E2E test steps: **[TESTING.md](./TESTING.md)**

## Sample CSV

```csv
name,category,revenue,architect
Product A,Enterprise,120000,Liam Sterling
Product B,Mid-Market,45000,Sarah Chen
```
