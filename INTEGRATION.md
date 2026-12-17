# CloudWise AI + Alexa

Local demo, Node.js 18+ and Python 3.10–3.12 recommended. Open two terminals in this folder.

Terminal 1:
```
cd backend
python3 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
cp .env.example .env
python seed_demo.py
python run.py
```
Change SECRET_KEY in backend/.env. SQLite is the local default; PostgreSQL can be configured using DATABASE_URL. On Windows activate with `.venv\Scripts\activate`.

Terminal 2 (project root):
```
cp .env.example .env
npm start
```
Before starting, put your Groq API key in root .env and set a new ADMIN_ACCESS_KEY. Open http://localhost:3000. Alexa FAQs and navigation work without a key; live answers need a valid Groq key/model. Dashboard Python backend analytics panel has separate registration/sign-in and connects to Flask through /api/backend/. Existing website login and subscription demo remain separate from Flask auth and data. The analytics panel displays actual API JSON, not redesigned charts. Seed data is shared sample data; not production multi-tenant or live billing. Do not expose this demo to the internet. Uploaded backend .env was excluded to avoid distributing credentials. Rotate any previously exposed keys. 
