# CloudWise AI updated local demo

Keep the original project as a backup. This distribution deliberately excludes .env files, password hashes, existing customer records, SQLite database, and virtual environments. Copy your original root .env and backend/.env privately if needed, set GROQ_MODEL=openai/gpt-oss-120b, and rotate the exposed admin PIN and password (first sign-in enrolls a new password). Existing records can be migrated locally by copying data/demo_data.json from the old project before starting; do not copy old credentials if you want fresh enrollment. Copy the old backend instance database only if you need its existing records.

## Start on macOS
Terminal 1: cd into backend, activate your Python environment, install requirements if necessary, run python3 run.py (port 5001). Seed demo data with python3 seed_demo.py if needed, following backend/README.md.
Terminal 2: cd into the project root, run export PATH="/opt/homebrew/bin:$PATH" then npm start. Open http://localhost:3000.

## Tracking
Hosting: complete hosting setup and submit on the bill page (or submit on hosted-platform.html). Storage: choose provider and submit; save the displayed token. Cancellation and migration: submit the respective forms and save the server-issued token. Admin: enter PIN, enroll/login, select the matching track, enter the token. Request details display in the dashboard. Tokens are request references, not standalone authentication credentials. Wrong-track tokens fail. Logout invalidates the server session.

## Verification
Node API smoke tests passed for all four submissions and lookups, wrong-track rejection, unauthenticated rejection, admin enrollment, logout, and private state file protection. Inline JavaScript syntax checked. Live Groq, Flask ML and browser end-to-end workflows were not tested in this environment. SMTP is not implemented; email delivery is explicitly simulated. Hosting/storage prices and migration bills are estimates, not real provisioning or payment. Public demo submission endpoints are not production customer authentication. Migration tokens are shown once; public bill restoration is not supported.
