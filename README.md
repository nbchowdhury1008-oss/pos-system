# Super Shop POS System (Monorepo)

A production-grade Point of Sale (POS) system built for departmental stores, designed with a modular monolith architecture.

## Tech Stack
- **Backend:** Python FastAPI, SQLAlchemy (ORM), Alembic (migrations), PostgreSQL, Pytest.
- **Frontend:** Next.js (App Router, TypeScript), Tailwind CSS, IndexedDB (offline storage client).
- **Orchestration:** Docker Compose.

## Project Structure
```text
pos-system/
├── backend/            # FastAPI Application
│   ├── app/
│   │   ├── api/        # REST Route handlers
│   │   ├── core/       # Configurations, DB connectors, exceptions
│   │   ├── models/     # Database models
│   │   ├── schemas/    # Pydantic validation schemas
│   │   └── tests/      # Pytest suite
│   ├── alembic/        # DB Migrations
│   ├── Dockerfile
│   └── requirements.txt
├── frontend/           # Next.js Application
│   ├── app/            # App Router pages and layouts
│   ├── src/
│   │   ├── components/ # Shared components
│   │   ├── lib/        # API client and local database utils
│   │   └── styles/     # Styling configurations
│   ├── Dockerfile
│   └── package.json
├── docker-compose.yml
├── .env.example
└── README.md
```

## Running the Project

### Using Docker Compose
1. Ensure Docker Desktop is running.
2. Clone the repository and navigate into it.
3. Build and launch all containers:
   ```bash
   docker-compose up --build
   ```
4. Access the applications:
   - **Frontend:** `http://localhost:3000`
   - **Backend API:** `http://localhost:8000`
   - **Interactive API Docs (Swagger):** `http://localhost:8000/docs`

### Running Locally (Development Mode)

#### 1. Backend Setup
1. Navigate to backend:
   ```bash
   cd backend
   ```
2. Create and activate virtual environment:
   ```bash
   python -m venv venv
   # On Windows:
   venv\Scripts\activate
   # On macOS/Linux:
   source venv/bin/activate
   ```
3. Install dependencies:
   ```bash
   pip install -r requirements.txt
   ```
4. Start the development server:
   ```bash
   uvicorn app.main:app --reload
   ```

#### 2. Frontend Setup
1. Navigate to frontend:
   ```bash
   cd frontend
   ```
2. Install npm dependencies:
   ```bash
   npm install
   ```
3. Start the next.js development server:
   ```bash
   npm run dev
   ```
