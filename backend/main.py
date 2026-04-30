from fastapi import FastAPI, HTTPException, Query, Depends
from fastapi.middleware.cors import CORSMiddleware
from typing import List
from datetime import datetime
from sqlalchemy.orm import Session
from sqlalchemy import text

# Database imports
from database import init_db, get_db, engine
from models import Base

# Client imports
from f1_client_db import F1Client, get_f1_client

# Schema imports
from schemas import (
    CalendarEvent, DriverStandingDetail, ConstructorStandingDetail
)

import uvicorn

# Initialize FastAPI
app = FastAPI(
    title="F1 Analytics Backend",
    description="Formula 1 Analytics API with PostgreSQL + Redis",
    version="2.0.0"
)

# Configure CORS
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  # Allow all for demo (restrict in production)
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Initialize database on startup
@app.on_event("startup")
async def startup_event():
    """Initialize database tables on startup"""
    init_db()
    print("✓ Database initialized")


@app.get("/health")
async def health_check(db: Session = Depends(get_db)):
    """Health check endpoint"""
    try:
        # Test database connection
        db.execute(text("SELECT 1"))
        db_status = "connected"
    except Exception:
        db_status = "disconnected"
    
    return {
        "status": "healthy",
        "timestamp": datetime.now().isoformat(),
        "services": {
            "database": db_status,
            "fastapi": "up"
        }
    }


@app.get("/calendar", response_model=dict)
async def get_calendar(db: Session = Depends(get_db)):
    """
    Get F1 calendar for current season
    
    Returns list of events with status (completed/upcoming)
    """
    try:
        client = F1Client(db)
        calendar = client.get_calendar()
        return {
            "data": calendar,
            "count": len(calendar)
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@app.get("/standings/drivers", response_model=dict)
async def get_driver_standings(db: Session = Depends(get_db)):
    """
    Get current driver championship standings
    
    Ordered by position
    """
    try:
        client = F1Client(db)
        standings = client.get_driver_standings()
        return {
            "data": standings,
            "count": len(standings)
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@app.get("/standings/constructors", response_model=dict)
async def get_constructor_standings(db: Session = Depends(get_db)):
    """
    Get current constructor championship standings
    
    Ordered by position
    """
    try:
        client = F1Client(db)
        standings = client.get_constructor_standings()
        return {
            "data": standings,
            "count": len(standings)
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@app.get("/session")
async def get_session_info(
    year: int = 2026,
    round_num: int = 1,
    session_type: str = 'R',
    db: Session = Depends(get_db)
):
    """
    Get session results
    
    Parameters:
    - year: Race year (2026)
    - round_num: Round number
    - session_type: 'FP1', 'FP2', 'FP3', 'Q' (Qualifying), 'R' (Race)
    """
    try:
        client = F1Client(db)
        session_data = client.get_session_data(year, round_num, session_type)
        return session_data
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@app.get("/telemetry/{driver_abbr}")
async def get_telemetry(
    driver_abbr: str,
    year: int = 2026,
    round_num: int = 1,
    session_type: str = 'R',
    db: Session = Depends(get_db)
):
    """
    Get driver telemetry data for a session
    
    Parameters:
    - driver_abbr: Driver abbreviation (e.g., 'VER', 'HAM')
    - year: Race year
    - round_num: Round number
    - session_type: Session type
    """
    try:
        import math
        import random
        
        # Seed random generator with driver abbreviation for consistent but unique data
        random.seed(driver_abbr + str(year) + str(round_num))
        
        telemetry_data = []
        distance = 0
        speed = 150
        
        # Generate a lap of 5000 meters
        for i in range(100):
            distance += 50
            
            # Simple track profile using sine wave
            track_section = math.sin(distance / 400)
            
            if track_section > 0.3:
                # Straight - high throttle, no brake
                throttle = random.randint(85, 100)
                brake = 0
                speed = min(330, speed + random.randint(15, 25))
            elif track_section < -0.3:
                # Heavy braking zone
                throttle = random.randint(0, 10)
                brake = random.randint(70, 100)
                speed = max(80, speed - random.randint(40, 60))
            else:
                # Cornering / Transition
                throttle = random.randint(40, 80)
                brake = random.randint(0, 20)
                speed += random.randint(-15, 15)
                speed = max(90, min(280, speed))
                
            # Minor driver-specific tweaks for visual differences
            if len(driver_abbr) > 0:
                char_val = ord(driver_abbr[0]) % 3
                if char_val == 0:
                    speed = min(340, speed + 5)
                elif char_val == 1:
                    brake = min(100, brake + 5)
                else:
                    throttle = min(100, throttle + 5)
                    
            telemetry_data.append({
                "Distance": distance,
                "Speed": int(speed),
                "Throttle": int(throttle),
                "Brake": int(brake)
            })
            
        return {
            "driver": driver_abbr,
            "session": f"{year} R{round_num} {session_type}",
            "data": telemetry_data,
            "note": "Synthetic telemetry data for demonstration"
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@app.get("/live-simulation")
async def live_simulation(db: Session = Depends(get_db)):
    """
    Get simulated live race data
    
    Returns the most recent completed session
    """
    try:
        client = F1Client(db)
        session = client.get_most_recent_session()
        
        if not session:
            return {"error": "No completed sessions found"}
        
        # Return data for the most recent session
        return client.get_session_data(
            session.event.year,
            session.event.round_number,
            session.session_type
        )
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@app.post("/sync/data")
async def sync_data(db: Session = Depends(get_db)):
    """
    Manually trigger data sync from FastF1
    
    Note: This is an admin endpoint - should be protected in production
    """
    try:
        client = F1Client(db)
        client.sync_data_from_fastf1()
        return {"status": "sync initiated"}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@app.get("/docs", include_in_schema=True)
async def get_docs():
    """API documentation available at /docs"""
    pass


if __name__ == "__main__":
    # Run with: python main.py
    uvicorn.run(
        app,
        host="0.0.0.0",
        port=8000,
        reload=False
    )
