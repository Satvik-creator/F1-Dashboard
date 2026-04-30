import fastf1
import pandas as pd
import os
from datetime import datetime
import json
import redis
from dotenv import load_dotenv

load_dotenv()

class F1Client:
    def __init__(self, cache_dir=None):
        if cache_dir is None:
            cache_dir = os.getenv('CACHE_DIR', 'backend/cache')
            
        if not os.path.exists(cache_dir):
            os.makedirs(cache_dir, exist_ok=True)
            
        fastf1.Cache.enable_cache(cache_dir)
        self.year = 2026 # Current season
        
        redis_host = os.getenv('REDIS_HOST', 'localhost')
        redis_port = int(os.getenv('REDIS_PORT', 6379))
        redis_db = int(os.getenv('REDIS_DB', 0))
        
        try:
            self.redis = redis.Redis(host=redis_host, port=redis_port, db=redis_db, decode_responses=True)
            self.redis.ping()
            print(f"Connected to Redis at {redis_host}:{redis_port}")
        except redis.ConnectionError:
            print(f"Warning: Redis at {redis_host}:{redis_port} not connected, caching disabled")
            self.redis = None

    def get_calendar(self):
        cache_key = f"f1_calendar_{self.year}"
        if self.redis:
            cached = self.redis.get(cache_key)
            if cached:
                return json.loads(cached)

        try:
            schedule = fastf1.get_event_schedule(self.year)
            # Filter out preseason testing
            schedule = schedule[schedule['EventFormat'] != 'testing']
            
            result = []
            for _, row in schedule.iterrows():
                result.append({
                    "round": int(row['RoundNumber']),
                    "name": row['EventName'],
                    "location": f"{row['Location']}, {row['Country']}",
                    "date": row['EventDate'].strftime('%Y-%m-%d'),
                    "status": "completed" if row['EventDate'].tz_localize(None) < datetime.now() else "upcoming"
                })
                
            if self.redis:
                self.redis.setex(cache_key, 86400, json.dumps(result))
                
            return result
        except Exception as e:
            print(f"Error fetching calendar: {e}")
            # If we fall through here and have no redis data, we return empty list 
            # or could return a hardcoded fallback for 2026 if critical.
            return []

    def get_driver_standings(self):
        if self.redis:
            cache_key = f"f1_standings_{self.year}"
            cached = self.redis.get(cache_key)
            if cached:
                return json.loads(cached)

        # Since FastF1 doesn't have a direct standings API, we simulate or fetch.
        # For a production dashboard, we'd aggregate points from all races.
        # Here we'll fetch the most recent race results and use them as a proxy or 
        # just use hardcoded/cached data for the demo to ensure speed.
        # In a real app, we'd query a database or persistent cache.
        try:
            # We'll use the most recent race results as proof of concept
            latest_session = self.get_most_recent_session()
            latest_session.load()
            results = latest_session.results
            
            standings = []
            for _, row in results.iterrows():
                standings.append({
                    "position": int(row['Position']),
                    "name": row['FullName'],
                    "team": row['TeamName'],
                    "points": float(row['Points']),
                    "abbreviation": row['Abbreviation']
                })
            result_sorted = sorted(standings, key=lambda x: x['points'], reverse=True)
            if self.redis:
                self.redis.setex(cache_key, 3600, json.dumps(result_sorted))
            return result_sorted
        except Exception as e:
            print(f"Error fetching standings: {e}")
            return []

    def get_most_recent_session(self):
        schedule = fastf1.get_event_schedule(self.year)
        completed = schedule[schedule['EventDate'].dt.tz_localize(None) < datetime.now()]
        if completed.empty:
            # If no current season races done, use previous year's finale
            return fastf1.get_session(self.year - 1, 'Abu Dhabi', 'R')
        
        last_round = completed.iloc[-1]['RoundNumber']
        return fastf1.get_session(self.year, int(last_round), 'R')

    def get_session_data(self, year, round_num, session_type='R'):
        if self.redis:
            cache_key = f"f1_session_{year}_{round_num}_{session_type}"
            cached = self.redis.get(cache_key)
            if cached:
                return json.loads(cached)

        session = fastf1.get_session(year, round_num, session_type)
        session.load()
        
        results = []
        for _, row in session.results.iterrows():
            results.append({
                "pos": int(row['Position']),
                "driver": row['FullName'],
                "team": row['TeamName'],
                "status": row['Status'],
                "points": row['Points'],
                "grid": int(row['GridPosition'])
            })
            
        # Extract race control messages safely
        messages = []
        try:
            rcm = session.race_control_messages
            if rcm is not None and not rcm.empty:
                messages = rcm['Message'].tolist()
        except Exception:
            messages = []

        result_data = {
            "event": session.event['EventName'],
            "session": session.name,
            "results": results,
            "messages": messages
        }
        
        if self.redis:
            self.redis.setex(cache_key, 86400, json.dumps(result_data))
            
        return result_data

    def get_telemetry(self, year, round_num, session_type, driver_abbr):
        cache_key = f"f1_telemetry_{year}_{round_num}_{session_type}_{driver_abbr}"
        if self.redis:
            cached = self.redis.get(cache_key)
            if cached:
                return json.loads(cached)

        try:
            session = fastf1.get_session(year, round_num, session_type)
            session.load()
            
            laps = session.laps.pick_driver(driver_abbr)
            if laps.empty:
                return []
                
            fastest = laps.pick_fastest()
            if fastest is None or pd.isna(fastest['LapTime']):
                return []
                
            telemetry = fastest.get_telemetry()
            
            # Downsample for frontend performance
            # We'll take every 5th row
            telemetry = telemetry.iloc[::5].copy()
            
            # Convert Time column to total seconds (float) for JSON compatibility
            if 'Time' in telemetry.columns:
                telemetry['Time'] = telemetry['Time'].dt.total_seconds()
                
            result_data = telemetry[['Time', 'Speed', 'Throttle', 'Brake', 'nGear', 'RPM', 'Distance']].to_dict(orient='records')
            
            if self.redis:
                self.redis.setex(cache_key, 86400, json.dumps(result_data))
                
            return result_data
        except Exception as e:
            print(f"Error fetching telemetry for {driver_abbr}: {e}")
            # Raise exception so the API can return a focused error message
            raise e
