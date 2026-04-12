from fastapi import FastAPI, HTTPException, Query
from fastapi.middleware.cors import CORSMiddleware
from typing import List, Optional
from datetime import datetime
from f1_client import F1Client
import uvicorn

app = FastAPI(title="F1 Analytics Backend")

# F1 Client (FastF1 wrapper)
client = F1Client(cache_dir='backend/cache')

# Configure CORS
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"], # Allow all for demo
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

@app.get("/health")
async def health_check():
    redis_status = "connected" if client.redis and client.redis.ping() else "disconnected"
    return {
        "status": "healthy",
        "timestamp": datetime.now().isoformat(),
        "services": {
            "redis": redis_status,
            "fastapi": "up"
        }
    }

@app.get("/calendar")
async def get_calendar():
    try:
        return client.get_calendar()
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@app.get("/standings/drivers")
async def get_driver_standings():
    try:
        return client.get_driver_standings()
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@app.get("/session")
async def get_session_info(year: int = 2026, round_num: int = 1, session_type: str = 'R'):
    try:
        return client.get_session_data(year, round_num, session_type)
    except Exception as e:
        detail = "Network connectivity error. Please check your internet connection." if "getaddrinfo failed" in str(e) else str(e)
        raise HTTPException(status_code=500, detail=detail)

@app.get("/telemetry/{driver_abbr}")
async def get_telemetry(driver_abbr: str, year: int = 2026, round_num: int = 1, session_type: str = 'R'):
    try:
        return client.get_telemetry(year, round_num, session_type, driver_abbr)
    except Exception as e:
        detail = "Network connectivity error. Please check your internet connection." if "getaddrinfo failed" in str(e) else str(e)
        raise HTTPException(status_code=500, detail=detail)

@app.get("/live-simulation")
async def live_simulation():
    # Simulate current progress of the most recent race
    # In a real app, this would poll the live timing service
    # For simulation, we return the session info for the most recent completed race
    try:
        session = client.get_most_recent_session()
        # We don't load() here to save time if we just need metadata,
        # but the client session helper does load. 
        # For simulation, let's just return the latest session summary.
        return client.get_session_data(session.event.Year, int(session.event.RoundNumber), 'R')
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

if __name__ == "__main__":
    uvicorn.run(app, host="0.0.0.0", port=8000)
