# CloudWise AI Backend — Flask + PostgreSQL

This standalone module adds persistent sign-in sessions, dashboard-progress saving, data APIs, report history and downloadable PDF reports. It is intended as a prototype to hand over for later integration.

## Requirements
Python 3.10+, PostgreSQL running locally, VS Code.

## 1. Create database
In psql or pgAdmin, create a local database user and database:

```sql
CREATE USER cloudwise_user WITH PASSWORD 'choose_a_strong_local_password';
CREATE DATABASE cloudwise_ai OWNER cloudwise_user;
```

If the user/database already exist from your earlier starter, reuse them instead of creating duplicates.

## 2. Configure and install
In VS Code terminal:

```bash
python3 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
cp .env.example .env
```

Edit `.env` with your database password and a long random `SECRET_KEY`. Keep `.env` private.

## 3. Run
```bash
python run.py
```
Open `http://127.0.0.1:5001/api/health`. It should report database connected.

## 4. Register and sign in
Register:
```bash
curl -i -c cookies.txt -X POST http://127.0.0.1:5001/api/auth/register \
  -H 'Content-Type: application/json' \
  -d '{"name":"Demo User","email":"demo@example.com","password":"a-long-demo-password"}'
```

The cookie file saves the session for curl tests. Or use Postman and enable cookie handling.

Sign in:
```bash
curl -i -c cookies.txt -b cookies.txt -X POST http://127.0.0.1:5001/api/auth/login \
  -H 'Content-Type: application/json' \
  -d '{"email":"demo@example.com","password":"a-long-demo-password"}'
```

Check current user:
```bash
curl -b cookies.txt http://127.0.0.1:5001/api/auth/me
```

## 5. Save progress and restore it later
Save current dashboard state (example):
```bash
curl -b cookies.txt -X PUT http://127.0.0.1:5001/api/dashboard/state \
  -H 'Content-Type: application/json' \
  -d '{"last_section":"recommendations","state":{"selected_provider":"AWS","date_range":"30d","theme":"light"}}'
```

Restore it:
```bash
curl -b cookies.txt http://127.0.0.1:5001/api/dashboard/state
```

Your frontend should call the save endpoint after meaningful changes and fetch the saved state after login. Store preferences/progress, not passwords or secrets.

## 6. Create and print a PDF report
Create a saved report snapshot:
```bash
curl -b cookies.txt -X POST http://127.0.0.1:5001/api/reports \
  -H 'Content-Type: application/json' \
  -d '{"title":"My CloudWise Dashboard Report"}'
```
List the signed-in user's reports:
```bash
curl -b cookies.txt http://127.0.0.1:5001/api/reports
```
Download PDF (replace 1 with the returned report ID):
```bash
curl -b cookies.txt -o cloudwise-report.pdf http://127.0.0.1:5001/api/reports/1/pdf
```
Open the PDF and print it. The generated PDF is a basic report snapshot. You can later expand it with charts, resource details, forecasting graphs, recommendation explanations, date ranges and branding.

## Main API endpoints
- `GET /api/health`
- `POST /api/auth/register`
- `POST /api/auth/login`
- `POST /api/auth/logout`
- `GET /api/auth/me`
- `GET /api/dashboard/state`
- `PUT /api/dashboard/state`
- `GET /api/resources`, `POST /api/resources`
- `GET /api/metrics`, `POST /api/metrics`
- `GET /api/costs`, `POST /api/costs`
- `GET /api/summary`
- `GET /api/anomalies`
- `GET /api/recommendations`, `POST /api/recommendations`
- `POST /api/reports`
- `GET /api/reports`
- `GET /api/reports/<report_id>/pdf`

## Important integration/security notes
- Flask's signed session cookie is HTTP-only. Configure HTTPS and `COOKIE_SECURE=1` in production. For a cross-origin frontend, configure CORS and cookie credentials correctly; frontend fetch calls need `credentials: "include"`.
- This prototype uses database tables created by `db.create_all()`. For schema changes after data exists, use database migrations.
- Resources, metrics, costs and recommendations are still shared demo tables in this prototype. Before real multi-user use, add `owner_user_id`/tenant ownership to those records and enforce ownership in every query. Do not expose this prototype publicly with real customer data until that work is done.
- The PDF includes saved summary counts, not full chart rendering. Add detailed report sections after the team decides which dashboard metrics and charts to include.
- Demo values are not live cloud-provider billing data. No infrastructure is modified automatically.
- The existing CloudWise UI includes a Node.js backend; this Flask backend runs on port 5001 as a separate service until your team integrates or consolidates them.
