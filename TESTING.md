# Testing Guide — ARCHITECT AI Business Insights

## Prerequisites

1. MongoDB running locally (or Atlas URI in `.env`)
2. Node.js 18+
3. Backend configured:

```bash
cd backend
cp .env.example .env
# Edit JWT_SECRET and MONGODB_URI
npm install
npm run seed    # optional demo user
npm run dev
```

**Demo credentials (after seed):**

- Email: `demo@architect.ai`
- Password: `demo12345`

**Sample CSV:** `backend/sample-data/sample.csv`

---

## Health check

```http
GET /api/health
```

Expected: `{ "success": true, "status": "ok", "mongodb": "connected", ... }`

---

## API reference

Base URL: `http://localhost:5000`

All protected routes require header:

```http
Authorization: Bearer <token>
```

### Auth

| Method | Endpoint | Body | Expected |
|--------|----------|------|----------|
| POST | `/api/auth/register` | `{ "name", "email", "password" }` | 201 + `token` |
| POST | `/api/auth/login` | `{ "email", "password" }` | 200 + `token` |
| GET | `/api/auth/me` | — | 200 + user profile |

**Validation errors:** 400 if email invalid or password &lt; 8 chars.

### Datasets

| Method | Endpoint | Notes | Expected |
|--------|----------|-------|----------|
| GET | `/api/datasets` | Bearer | `{ success, data: [...] }` |
| GET | `/api/datasets/:id` | Valid Mongo ID | Dataset metadata (no `raw_data`) |
| GET | `/api/datasets/:id/summary` | Valid Mongo ID | Full profile object |
| GET | `/api/datasets/:id/preview` | Valid Mongo ID | First 10 rows |
| POST | `/api/datasets/upload` | `multipart/form-data`: `dataset` (file), `dataset_name` | 201 + `dataset_id`, `rowCount` |

### Insights

| Method | Endpoint | Body | Expected |
|--------|----------|------|----------|
| POST | `/api/insights/generate` | `{ "dataset_id" }` | 201 + one insight |
| POST | `/api/insights/generate-all` | `{ "dataset_id" }` | 201 + all profile insights |
| GET | `/api/insights` | Optional `?dataset_id=` | List of insights |

### Reports

| Method | Endpoint | Body | Expected |
|--------|----------|------|----------|
| POST | `/api/reports/generate` | `{ "dataset_id" }` | 201 + report |
| GET | `/api/reports` | — | List of reports |

### Analytics

| Method | Endpoint | Query | Expected |
|--------|----------|-------|----------|
| GET | `/api/analytics/dashboard` | `?dataset_id=` (optional) | KPIs, metrics, activity |
| GET | `/api/analytics/analysis` | `?dataset_id=` (optional) | Rows + insights (empty state if no dataset) |

---

## cURL examples

### Register

```bash
curl -s -X POST http://localhost:5000/api/auth/register \
  -H "Content-Type: application/json" \
  -d "{\"name\":\"Test User\",\"email\":\"test@example.com\",\"password\":\"password123\"}"
```

### Login (save token)

```bash
TOKEN=$(curl -s -X POST http://localhost:5000/api/auth/login \
  -H "Content-Type: application/json" \
  -d "{\"email\":\"demo@architect.ai\",\"password\":\"demo12345\"}" | jq -r .token)
echo $TOKEN
```

### Upload CSV

```bash
curl -s -X POST http://localhost:5000/api/datasets/upload \
  -H "Authorization: Bearer $TOKEN" \
  -F "dataset_name=Q3 Sales" \
  -F "dataset=@backend/sample-data/sample.csv"
```

### Dashboard

```bash
curl -s http://localhost:5000/api/analytics/dashboard \
  -H "Authorization: Bearer $TOKEN" | jq .
```

### Generate insight

```bash
DATASET_ID="<paste from upload response>"
curl -s -X POST http://localhost:5000/api/insights/generate \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d "{\"dataset_id\":\"$DATASET_ID\"}"
```

### Generate report

```bash
curl -s -X POST http://localhost:5000/api/reports/generate \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d "{\"dataset_id\":\"$DATASET_ID\"}"
```

### Analysis data

```bash
curl -s "http://localhost:5000/api/analytics/analysis?dataset_id=$DATASET_ID" \
  -H "Authorization: Bearer $TOKEN" | jq .
```

---

## UI end-to-end flow

| Step | URL | Verify |
|------|-----|--------|
| 1. Register | `/login.html` → Request Access → submit | Redirects to dashboard |
| 2. Login | `/login.html` | Token in `localStorage` |
| 3. Upload | `/upload.html` | Select `sample.csv` → redirects to **summary** with `?dataset=` |
| 4. Summary | `/summary.html` | Rows, columns, missing values, column lists, 10-row preview |
| 5. Dashboard | `/dashboard.html` | Dynamic KPI labels/values from CSV; trend bars; distribution from categories |
| 6. Analysis | **Deep Analysis** | Dynamic table headers match CSV columns; trends & anomalies listed |
| 7. Insight | **Save Insights to DB** | Insights persisted from profile |
| 8. Report | **Generate Deep Report** | Report text references real column names and stats |

### Logout

Sidebar **Logout** clears token and returns to `/login.html`.

### Auth guard

Visit `/dashboard.html` without token → redirect to login.

---

## Error cases to verify

| Action | Expected |
|--------|----------|
| Login wrong password | 401, message on login form |
| API call without token | 401 |
| Upload non-CSV | 400 |
| Upload empty CSV | 400 |
| Invalid `dataset_id` in URL query | 400 validation error |
| Generate report with no insights | 201 report noting no insights |

---

## Frontend pages

| Page | Scripts |
|------|---------|
| `/login.html` | api, utils, auth, login |
| `/upload.html` | api, utils, auth, upload |
| `/summary.html` | api, utils, auth, summary |
| `/dashboard.html` | api, utils, charts, auth, dashboard |
| `/analysis.html` | api, utils, charts, auth, analysis |

---

## Troubleshooting

| Issue | Fix |
|-------|-----|
| `JWT_SECRET is not configured` | Set `JWT_SECRET` in `backend/.env` |
| MongoDB connection refused | Start MongoDB or fix `MONGODB_URI` |
| KPIs show zeros | Upload a CSV with numeric `revenue` column |
| Analysis empty | Run seed or upload; check `?dataset=` matches your dataset ID |
