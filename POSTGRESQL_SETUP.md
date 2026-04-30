# PostgreSQL Setup Guide - F1 Dashboard

## Overview
Your F1 Dashboard now has a **PostgreSQL database layer** that replaces direct FastF1 API calls. This provides:
- ✅ Persistent data storage
- ✅ Better performance with caching
- ✅ Historical data tracking
- ✅ Support for multiple users
- ✅ Scalable architecture

---

## New Architecture

```
FastF1 API → Data Ingestion → PostgreSQL ← Backend API ← Frontend
                            ↓
                          Redis Cache
```

---

## Files Added/Modified

### New Backend Files
1. **`database.py`** - PostgreSQL connection & session management
2. **`models.py`** - SQLAlchemy ORM models
3. **`schemas.py`** - Pydantic schemas for API responses
4. **`f1_client_db.py`** - Updated F1 client using database
5. **`data_ingestion.py`** - Script to populate database from FastF1

### Updated Files
- **`main.py`** - Now uses database dependency injection
- **`requirements.txt`** - Added `sqlalchemy`, `psycopg2-binary`, `alembic`
- **`docker-compose.yml`** - Added PostgreSQL service
- **`env.txt`** - Added `DATABASE_URL` variable

---

## Setup Instructions

### Option 1: Docker (Recommended - Production Ready)

#### Step 1: Install Docker & Docker Compose
```bash
# macOS (using Homebrew)
brew install docker

# Alternatively, download Docker Desktop: https://www.docker.com/products/docker-desktop
```

#### Step 2: Update Environment Variables
```bash
cd /Users/satvikkapoor/Desktop/F1-dashboard
cp backend/env.txt backend/.env
```

The `.env` now includes:
```
DATABASE_URL=postgresql://f1user:f1password@postgres:5432/f1_dashboard
REDIS_HOST=redis
REDIS_PORT=6379
```

#### Step 3: Build & Start Services
```bash
docker-compose up -d

# Wait for services to be healthy
sleep 5

# Verify all services running
docker-compose ps
```

Expected output:
```
NAME              STATUS
f1_postgres       Up (healthy)
f1_redis          Up (healthy)
f1_backend        Up
f1dash            (frontend)
```

#### Step 4: Initialize Database with Sample Data
```bash
# Open a new terminal in the backend container
docker-compose exec backend bash

# Inside container:
python data_ingestion.py

# Exit container
exit
```

#### Step 5: Access Services
- **Frontend**: http://localhost:3000
- **Backend API**: http://localhost:8000
- **API Docs**: http://localhost:8000/docs
- **PostgreSQL**: `localhost:5432`
- **Redis**: `localhost:6379`

---

### Option 2: Local Development (Without Docker)

#### Step 1: Install PostgreSQL
```bash
# macOS with Homebrew
brew install postgresql@16

# Start PostgreSQL
brew services start postgresql@16

# Verify installation
psql --version
```

#### Step 2: Create Database
```bash
# Create database and user
psql -U postgres -c "CREATE USER f1user WITH PASSWORD 'f1password';"
psql -U postgres -c "CREATE DATABASE f1_dashboard OWNER f1user;"
```

#### Step 3: Install Python Dependencies
```bash
cd backend

# Create virtual environment
python -m venv venv
source venv/bin/activate

# Install packages
pip install -r requirements.txt
```

#### Step 4: Setup Environment Variables
```bash
cp env.txt .env

# Edit .env if needed (for local development, defaults work)
# DATABASE_URL=postgresql://f1user:f1password@localhost:5432/f1_dashboard
```

#### Step 5: Initialize Database
```bash
# Run data ingestion script
python data_ingestion.py

# You should see:
# ✓ Database tables created
# ✓ Teams initialized
# ✓ Drivers initialized for 2026
# ✓ Events synced for 2026
# ✓ Session data synced
```

#### Step 6: Start Backend Server
```bash
python main.py

# Server runs on http://localhost:8000
```

#### Step 7: Start Frontend (separate terminal)
```bash
cd f1dash
npm run dev

# Frontend runs on http://localhost:5173
```

---

## Database Schema

### Core Tables

#### `events`
Race events for each round
```sql
- id (PK)
- year, round_number
- name, location, country, circuit_id
- event_date
```

#### `drivers`
F1 drivers
```sql
- id (PK)
- driver_number, abbreviation (unique)
- first_name, last_name
- team_id (FK)
- headshot_url
```

#### `teams`
F1 teams/constructors
```sql
- id (PK)
- name, abbreviation (unique)
- color (hex)
```

#### `sessions`
Practice/Qualifying/Race sessions
```sql
- id (PK)
- event_id (FK)
- session_type ('FP1', 'FP2', 'FP3', 'Q', 'R')
- session_start, session_end
- data_loaded (boolean)
```

#### `session_results`
Session results per driver
```sql
- id (PK)
- session_id, driver_id (FKs)
- position, points, status
- grid_position, fastest_lap, poles
- best_lap_time, laps_completed
```

#### `telemetry_data`
Lap-by-lap telemetry points
```sql
- id (PK)
- session_id, driver_id (FKs)
- lap_number
- distance, speed, throttle, brake
- gear, rpm, drs
```

#### `driver_standings` & `constructor_standings`
Championship standings snapshots
```sql
- id (PK)
- year, position, points, wins
- driver_id or team_id (FK)
```

---

## API Endpoints

### New/Updated Endpoints

#### Get Driver Standings
```bash
GET /standings/drivers
# Returns: [{"position": 1, "driver_id": 1, "abbreviation": "VER", ...}]
```

#### Get Constructor Standings (NEW)
```bash
GET /standings/constructors
# Returns: [{"position": 1, "team_id": 1, "team_name": "Red Bull", ...}]
```

#### Sync Data from FastF1 (ADMIN)
```bash
POST /sync/data
# Manually refresh data from FastF1 API
```

#### Health Check (Enhanced)
```bash
GET /health
# Now checks database connection too
```

---

## Data Ingestion & Updates

### Initial Data Load
```bash
python data_ingestion.py

# This:
# 1. Creates all tables
# 2. Initializes teams
# 3. Fetches drivers from FastF1
# 4. Syncs all events for 2026
# 5. Loads sample session data
```

### Incremental Updates
To sync new sessions or update standings:
```bash
# Via API
curl -X POST http://localhost:8000/sync/data

# Or programmatically
from data_ingestion import sync_session_data
from database import SessionLocal

db = SessionLocal()
sync_session_data(db, year=2026, round_num=3, session_type='R')
```

### Scheduled Updates (Advanced)
Consider using APScheduler for automatic updates:
```python
from apscheduler.schedulers.background import BackgroundScheduler

scheduler = BackgroundScheduler()
scheduler.add_job(func=sync_latest_data, trigger="interval", hours=1)
scheduler.start()
```

---

## Performance Notes

### Caching Strategy
- **Redis**: 1-hour cache for standings, 24-hour for session data
- **Database**: Primary source of truth
- **FastF1**: Called only when data is not in DB

### Query Optimization
- Indexed columns: `(year, round_number)`, `(session_id, driver_id, lap_number)`
- Connection pooling: 20 connections with pre-ping
- Batch queries where possible

### Data Volume
- ~1000 lap points × 2 drivers × 22 events = ~44K telemetry rows/year
- ~22 results × 20 drivers × 5 session types = ~2.2K result rows/year
- Easily manageable even with 10+ years of historical data

---

## Troubleshooting

### PostgreSQL Connection Error
```
Error: could not connect to server: Connection refused
```
**Solution**: Ensure PostgreSQL is running
```bash
# Check if running
psql -U f1user -d f1_dashboard -c "SELECT 1;"

# Start if stopped
brew services start postgresql@16
```

### Permission Denied on Data Ingestion
```bash
# Make sure virtual environment is activated
source venv/bin/activate

# Then run script
python data_ingestion.py
```

### Docker Container Won't Start
```bash
# Check logs
docker-compose logs backend

# Rebuild
docker-compose down -v
docker-compose build --no-cache
docker-compose up -d
```

### Tables Already Exist Error
```bash
# Reset database (careful - deletes data!)
docker-compose exec postgres psql -U f1user -d f1_dashboard -c "DROP SCHEMA public CASCADE; CREATE SCHEMA public;"

# Then reinitialize
docker-compose exec backend python data_ingestion.py
```

---

## Next Steps

1. **Run the project** with Docker or local setup
2. **Access API docs** at `http://localhost:8000/docs`
3. **Test endpoints** - try `/calendar`, `/standings/drivers`
4. **Integrate frontend** - update API calls to use new endpoints
5. **Add telemetry data** - implement full telemetry pipeline
6. **Set up scheduling** - automated daily data syncs

---

## Key Improvements in This Version

| Feature | Before | After |
|---------|--------|-------|
| Data Storage | RAM only | PostgreSQL |
| Performance | Slow on first load | Instant with caching |
| Multi-user Support | No | Yes |
| Historical Data | No | Yes |
| Scalability | Limited | Enterprise-ready |
| Constructor Standing | ❌ | ✅ NEW |
| Admin Sync Endpoint | ❌ | ✅ NEW |
| Type Safety | Partial | Full (Pydantic) |

---

For questions or issues, check the API docs at `/docs` after starting the server!
