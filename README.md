# FleetFlow

FleetFlow is a mobile-first transport fleet management platform for SR Transports.

## Structure

- `frontend/`: Next.js PWA
- `backend/`: FastAPI service
- `docs/`: architecture, database, workflow, API, security, and development documentation
- `docker-compose.yml`: local PostgreSQL and application containers

## Local Development

Frontend:

```powershell
cd frontend
npm install
npm run dev
```

Backend:

```powershell
cd backend
python -m venv .venv
.venv\Scripts\Activate.ps1
pip install -r requirements.txt
uvicorn main:app --reload
```

Copy `.env.example` to `.env` and replace placeholder values before using external services.

See [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md) for migration, smoke-test, and hosting guidance.
