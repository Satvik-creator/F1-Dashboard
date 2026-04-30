"""
F1 Data Client - Integrates FastF1, PostgreSQL, and Redis
"""

import fastf1
import pandas as pd
import os
import json
import redis
from datetime import datetime
from dotenv import load_dotenv
from sqlalchemy.orm import Session as DBSession
from sqlalchemy import desc
from models import Event, Driver, Team, Session as SessionModel, SessionResult, DriverStanding, ConstructorStanding

load_dotenv()


class F1Client:
    def __init__(self, db_session: DBSession, cache_dir=None):
        if cache_dir is None:
            cache_dir = os.getenv('CACHE_DIR', 'backend/cache')
            
        if not os.path.exists(cache_dir):
            os.makedirs(cache_dir, exist_ok=True)
            
        fastf1.Cache.enable_cache(cache_dir)
        self.db = db_session
        self.year = 2026  # Current season
        self.cache_dir = cache_dir
        
        # Redis setup
        redis_host = os.getenv('REDIS_HOST', 'localhost')
        redis_port = int(os.getenv('REDIS_PORT', 6379))
        redis_db = int(os.getenv('REDIS_DB', 0))
        
        try:
            self.redis = redis.Redis(host=redis_host, port=redis_port, db=redis_db, decode_responses=True)
            self.redis.ping()
            print(f"✓ Connected to Redis at {redis_host}:{redis_port}")
        except redis.ConnectionError:
            print(f"⚠ Redis at {redis_host}:{redis_port} not connected")
            self.redis = None

    def get_calendar(self):
        """Get F1 calendar for current season"""
        cache_key = f"f1_calendar_{self.year}"
        
        # Check Redis cache
        if self.redis:
            cached = self.redis.get(cache_key)
            if cached:
                return json.loads(cached)
        
        # Query database
        try:
            events = self.db.query(Event).filter(
                Event.year == self.year
            ).order_by(Event.round_number).all()
            
            result = []
            for event in events:
                result.append({
                    "round": event.round_number,
                    "name": event.name,
                    "location": f"{event.location}, {event.country}",
                    "date": event.event_date.strftime('%Y-%m-%d'),
                    "status": "completed" if event.event_date < datetime.now().date() else "upcoming",
                    "event_id": event.id
                })
            
            # Cache result
            if self.redis:
                self.redis.setex(cache_key, 86400, json.dumps(result))
            
            return result
            
        except Exception as e:
            print(f"✗ Error fetching calendar: {e}")
            return []

    def get_driver_standings(self):
        """Get current driver standings"""
        cache_key = f"f1_standings_{self.year}"
        
        # Check Redis
        if self.redis:
            cached = self.redis.get(cache_key)
            if cached:
                return json.loads(cached)
        
        try:
            standings = self.db.query(
                DriverStanding,
                Driver,
                Team
            ).select_from(DriverStanding).join(
                Driver, DriverStanding.driver_id == Driver.id
            ).join(
                Team, Driver.team_id == Team.id
            ).filter(
                DriverStanding.year == self.year
            ).order_by(DriverStanding.position).all()
            
            result = []
            for standing, driver, team in standings:
                result.append({
                    "position": standing.position,
                    "driver_id": driver.id,
                    "abbreviation": driver.abbreviation,
                    "first_name": driver.first_name,
                    "last_name": driver.last_name,
                    "name": f"{driver.first_name} {driver.last_name}",
                    "team": team.name,
                    "points": standing.points,
                    "wins": standing.wins
                })
            
            # Cache
            if self.redis:
                self.redis.setex(cache_key, 3600, json.dumps(result))
            
            return result
            
        except Exception as e:
            print(f"✗ Error fetching driver standings: {e}")
            return []

    def get_constructor_standings(self):
        """Get current constructor standings"""
        cache_key = f"f1_constructor_standings_{self.year}"
        
        if self.redis:
            cached = self.redis.get(cache_key)
            if cached:
                return json.loads(cached)
        
        try:
            standings = self.db.query(
                ConstructorStanding,
                Team
            ).select_from(ConstructorStanding).join(
                Team, ConstructorStanding.team_id == Team.id
            ).filter(
                ConstructorStanding.year == self.year
            ).order_by(ConstructorStanding.position).all()
            
            result = []
            for standing, team in standings:
                result.append({
                    "position": standing.position,
                    "team_id": team.id,
                    "team_name": team.name,
                    "points": standing.points,
                    "wins": standing.wins
                })
            
            if self.redis:
                self.redis.setex(cache_key, 3600, json.dumps(result))
            
            return result
            
        except Exception as e:
            print(f"✗ Error fetching constructor standings: {e}")
            return []

    def get_session_data(self, year: int, round_num: int, session_type: str = 'R'):
        """Get session results from database"""
        cache_key = f"f1_session_{year}_{round_num}_{session_type}"
        
        if self.redis:
            cached = self.redis.get(cache_key)
            if cached:
                return json.loads(cached)
        
        try:
            event = self.db.query(Event).filter(
                Event.year == year,
                Event.round_number == round_num
            ).first()
            
            if not event:
                return {"error": "Event not found"}
            
            session = self.db.query(SessionModel).filter(
                SessionModel.event_id == event.id,
                SessionModel.session_type == session_type
            ).first()
            
            if not session or not session.data_loaded:
                return {"error": "Session data not available"}
            
            results = self.db.query(
                SessionResult,
                Driver,
                Team
            ).select_from(SessionResult).join(
                Driver, SessionResult.driver_id == Driver.id
            ).join(
                Team, Driver.team_id == Team.id
            ).filter(
                SessionResult.session_id == session.id
            ).order_by(SessionResult.position).all()
            
            result_list = []
            for res, driver, team in results:
                result_list.append({
                    "position": res.position,
                    "driver": f"{driver.first_name} {driver.last_name}",
                    "abbreviation": driver.abbreviation,
                    "team": team.name,
                    "points": res.points,
                    "status": res.status,
                    "grid_position": res.grid_position,
                    "fastest_lap": res.fastest_lap,
                    "best_lap_time": res.best_lap_time
                })
            
            result_data = {
                "event": event.name,
                "round": event.round_number,
                "session_type": session_type,
                "results": result_list
            }
            
            if self.redis:
                self.redis.setex(cache_key, 86400, json.dumps(result_data))
            
            return result_data
            
        except Exception as e:
            print(f"✗ Error fetching session data: {e}")
            return {"error": str(e)}

    def get_most_recent_session(self):
        """Get most recent completed session"""
        try:
            session = self.db.query(SessionModel).join(Event).filter(
                Event.year == self.year
            ).order_by(desc(Event.event_date)).first()
            
            return session
        except Exception as e:
            print(f"✗ Error getting recent session: {e}")
            return None

    def sync_data_from_fastf1(self):
        """Sync new/updated data from FastF1 to database"""
        print("🔄 Syncing data from FastF1...")
        from data_ingestion import sync_events, init_teams, init_drivers, sync_standings
        
        try:
            init_teams(self.db)
            init_drivers(self.db, self.year)
            sync_events(self.db, self.year)
            sync_standings(self.db, self.year)
            print("✓ FastF1 data synced")
        except Exception as e:
            print(f"✗ Error syncing from FastF1: {e}")


# Backward compatibility function for FastAPI dependency
def get_f1_client(db: DBSession) -> F1Client:
    """Create F1 client instance with DB session"""
    return F1Client(db)
