"""
Data ingestion script to populate PostgreSQL from FastF1 API
Run once to seed the database, then use incremental updates
"""

import fastf1
import pandas as pd
from sqlalchemy.orm import Session
from database import SessionLocal, init_db
from models import Event, Driver, Team, Session as SessionModel, SessionResult
from datetime import datetime
import json

def init_teams(db: Session):
    """Initialize F1 teams"""
    teams_data = [
        ("Mercedes", "MER", "#00D2BE"),
        ("Red Bull", "RBR", "#1E41FF"),
        ("Ferrari", "FER", "#DC0000"),
        ("McLaren", "MCL", "#FF8700"),
        ("Alpine", "ALP", "#0082FA"),
        ("Alfa Romeo", "ARR", "#B12039"),
        ("Aston Martin", "AMR", "#006F62"),
        ("Haas", "HAA", "#FFFFFF"),
        ("AlphaTauri", "AT", "#2B4562"),
        ("Williams", "WIL", "#005AFF"),
    ]
    
    for name, abbr, color in teams_data:
        existing = db.query(Team).filter(Team.name == name).first()
        if not existing:
            team = Team(name=name, abbreviation=abbr, color=color)
            db.add(team)
    
    db.commit()
    print("✓ Teams initialized")


def init_drivers(db: Session, year: int = 2026):
    """Initialize drivers from FastF1 schedule"""
    try:
        schedule = fastf1.get_event_schedule(year)
        # Filter out testing events
        race_schedule = schedule[schedule['EventFormat'] != 'testing']
        
        if race_schedule.empty:
            print(f"⚠ No race events found for {year}")
            return
        
        # Get first actual race to fetch driver data
        first_race = race_schedule.iloc[0]
        round_num = int(first_race['RoundNumber'])
        
        try:
            session = fastf1.get_session(year, round_num, 'R')
            session.load()
        except Exception:
            # Fall back to qualifying if race isn't available
            try:
                session = fastf1.get_session(year, round_num, 'Q')
                session.load()
            except Exception as inner_e:
                print(f"⚠ Could not load session for round {round_num}: {inner_e}")
                return
        
        # session.drivers is a list of driver numbers
        driver_numbers = session.drivers
        
        for drv_num in driver_numbers:
            try:
                drv_info = session.get_driver(drv_num)
                abbr = drv_info['Abbreviation']
                existing = db.query(Driver).filter(Driver.abbreviation == abbr).first()
                if not existing:
                    # Try to find team
                    team_name = drv_info.get('TeamName', '')
                    team = db.query(Team).filter(Team.name == team_name).first()
                    
                    driver = Driver(
                        driver_number=int(drv_num),
                        abbreviation=abbr,
                        first_name=drv_info.get('FirstName', ''),
                        last_name=drv_info.get('LastName', ''),
                        team_id=team.id if team else None
                    )
                    db.add(driver)
            except Exception as drv_err:
                print(f"  ⚠ Skipping driver {drv_num}: {drv_err}")
                continue
        
        db.commit()
        print(f"✓ Drivers initialized for {year}")
    except Exception as e:
        print(f"✗ Error initializing drivers: {e}")
        db.rollback()


def sync_events(db: Session, year: int = 2026):
    """Sync F1 events/races from FastF1"""
    try:
        schedule = fastf1.get_event_schedule(year)
        schedule = schedule[schedule['EventFormat'] != 'testing']
        
        for _, row in schedule.iterrows():
            existing = db.query(Event).filter(
                Event.year == year,
                Event.round_number == int(row['RoundNumber'])
            ).first()
            
            if not existing:
                event = Event(
                    year=year,
                    round_number=int(row['RoundNumber']),
                    name=row['EventName'],
                    location=row['Location'],
                    country=row['Country'],
                    circuit_id=str(row['Circuit']) if 'Circuit' in row else None,
                    event_date=row['EventDate'].date()
                )
                db.add(event)
        
        db.commit()
        print(f"✓ Events synced for {year}")
    except Exception as e:
        print(f"✗ Error syncing events: {e}")
        db.rollback()


def sync_session_data(db: Session, year: int, round_num: int, session_type: str = 'R'):
    """Sync session results and telemetry"""
    try:
        # Get event and session
        event_obj = fastf1.get_event(year, round_num)
        
        session_map = {'FP1': 'FP1', 'FP2': 'FP2', 'FP3': 'FP3', 'Q': 'Q', 'R': 'Race'}
        session_name = session_map.get(session_type, 'Race')
        
        session = event_obj.get_session(session_name)
        session.load()
        
        # Create/update event in DB
        db_event = db.query(Event).filter(
            Event.year == year,
            Event.round_number == round_num
        ).first()
        
        if not db_event:
            db_event = Event(
                year=year,
                round_number=round_num,
                name=event_obj.name,
                location=event_obj.Location,
                country=event_obj.Country,
                event_date=event_obj.EventDate.date()
            )
            db.add(db_event)
            db.flush()
        
        # Create session
        db_session = db.query(SessionModel).filter(
            SessionModel.event_id == db_event.id,
            SessionModel.session_type == session_type
        ).first()
        
        if not db_session:
            db_session = SessionModel(
                event_id=db_event.id,
                session_type=session_type,
                session_start=getattr(session, 'date', None),
                session_end=None
            )
            db.add(db_session)
            db.flush()
        
        # Process results
        results = session.results
        for _, result in results.iterrows():
            driver_abbr = result['Abbreviation']
            driver = db.query(Driver).filter(Driver.abbreviation == driver_abbr).first()
            
            if driver:
                existing_result = db.query(SessionResult).filter(
                    SessionResult.session_id == db_session.id,
                    SessionResult.driver_id == driver.id
                ).first()
                
                if not existing_result:
                    session_result = SessionResult(
                        session_id=db_session.id,
                        driver_id=driver.id,
                        position=result.get('Position') if pd.notna(result.get('Position')) else None,
                        grid_position=result.get('GridPosition') if pd.notna(result.get('GridPosition')) else None,
                        points=float(result.get('Points')) if pd.notna(result.get('Points')) else 0,
                        status=str(result.get('Status')) if pd.notna(result.get('Status')) else None,
                        fastest_lap=result.get('FastestLap') if pd.notna(result.get('FastestLap')) else False,
                        laps_completed=int(result.get('Laps')) if pd.notna(result.get('Laps')) else 0
                    )
                    db.add(session_result)
        
        db_session.data_loaded = True
        db.commit()
        print(f"✓ Session data synced: {year} R{round_num} {session_type}")
        
    except Exception as e:
        print(f"✗ Error syncing session data: {e}")
        db.rollback()


def sync_standings(db: Session, year: int = 2026):
    """Sync driver and constructor standings from FastF1"""
    from models import DriverStanding, ConstructorStanding
    
    try:
        # Load the most recent completed race to get standings
        schedule = fastf1.get_event_schedule(year)
        race_schedule = schedule[schedule['EventFormat'] != 'testing']
        
        # Find the most recent completed round
        from datetime import datetime as dt
        today = dt.now().date()
        completed = race_schedule[pd.to_datetime(race_schedule['EventDate']).dt.date < today]
        
        if completed.empty:
            print(f"⚠ No completed events for {year} standings")
            return
        
        latest_round = int(completed.iloc[-1]['RoundNumber'])
        
        # Load the race session for standings
        session = fastf1.get_session(year, latest_round, 'R')
        session.load()
        
        results = session.results
        
        # Build driver standings from results
        position = 1
        for _, row in results.iterrows():
            try:
                abbr = row['Abbreviation']
                driver = db.query(Driver).filter(Driver.abbreviation == abbr).first()
                
                if not driver:
                    continue
                
                existing = db.query(DriverStanding).filter(
                    DriverStanding.year == year,
                    DriverStanding.driver_id == driver.id
                ).first()
                
                points = float(row['Points']) if pd.notna(row.get('Points')) else 0
                
                if existing:
                    existing.position = position
                    existing.points = points
                else:
                    standing = DriverStanding(
                        year=year,
                        driver_id=driver.id,
                        position=position,
                        points=points,
                        wins=1 if position == 1 else 0
                    )
                    db.add(standing)
                
                position += 1
            except Exception as drv_err:
                print(f"  ⚠ Skipping standings for driver: {drv_err}")
                continue
        
        # Build constructor standings from team aggregation
        team_points = {}
        for _, row in results.iterrows():
            try:
                team_name = row.get('TeamName', '')
                points = float(row['Points']) if pd.notna(row.get('Points')) else 0
                
                if team_name:
                    if team_name not in team_points:
                        team_points[team_name] = 0
                    team_points[team_name] += points
            except Exception:
                continue
        
        sorted_teams = sorted(team_points.items(), key=lambda x: x[1], reverse=True)
        for pos, (team_name, points) in enumerate(sorted_teams, 1):
            team = db.query(Team).filter(Team.name == team_name).first()
            if not team:
                # Try partial match
                team = db.query(Team).filter(Team.name.ilike(f"%{team_name.split()[0]}%")).first()
            
            if team:
                existing = db.query(ConstructorStanding).filter(
                    ConstructorStanding.year == year,
                    ConstructorStanding.team_id == team.id
                ).first()
                
                if existing:
                    existing.position = pos
                    existing.points = points
                else:
                    c_standing = ConstructorStanding(
                        year=year,
                        team_id=team.id,
                        position=pos,
                        points=points,
                        wins=0
                    )
                    db.add(c_standing)
        
        db.commit()
        print(f"✓ Standings synced for {year}")
        
        # Also sync the session data for this latest round so the live dashboard has data
        sync_session_data(db, year, latest_round, 'R')
        
    except Exception as e:
        print(f"✗ Error syncing standings: {e}")
        db.rollback()


def seed_database():
    """Initialize and seed database with F1 2026 data"""
    print("🚀 Starting database initialization...")
    
    # Create tables
    init_db()
    print("✓ Database tables created")
    
    db = SessionLocal()
    
    try:
        # Initialize master data
        init_teams(db)
        init_drivers(db, year=2026)
        sync_events(db, year=2026)
        
        # Sync standings
        print("\n📊 Syncing standings...")
        sync_standings(db, year=2026)
        
        # Sync a sample session
        print("\n📊 Syncing sample session data...")
        sync_session_data(db, year=2026, round_num=1, session_type='R')
        
        print("\n✅ Database seeding complete!")
        
    finally:
        db.close()


if __name__ == "__main__":
    seed_database()

