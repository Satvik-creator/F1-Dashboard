from sqlalchemy import Column, Integer, String, Float, DateTime, ForeignKey, Boolean, Text, Date, Index
from sqlalchemy.orm import relationship
from datetime import datetime
from database import Base

class Event(Base):
    """F1 Race Event"""
    __tablename__ = "events"
    
    id = Column(Integer, primary_key=True, index=True)
    year = Column(Integer, nullable=False)
    round_number = Column(Integer, nullable=False)
    name = Column(String(255), nullable=False)
    location = Column(String(255), nullable=False)
    country = Column(String(255), nullable=False)
    circuit_id = Column(String(100))
    event_date = Column(Date, nullable=False)
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)
    
    sessions = relationship("Session", back_populates="event", cascade="all, delete-orphan")
    
    __table_args__ = (
        Index('idx_event_year_round', 'year', 'round_number'),
    )


class Session(Base):
    """F1 Session (Practice, Qualifying, Race)"""
    __tablename__ = "sessions"
    
    id = Column(Integer, primary_key=True, index=True)
    event_id = Column(Integer, ForeignKey("events.id"), nullable=False)
    session_type = Column(String(50), nullable=False)  # 'FP1', 'FP2', 'FP3', 'Q', 'R'
    session_start = Column(DateTime)
    session_end = Column(DateTime)
    data_loaded = Column(Boolean, default=False)
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)
    
    event = relationship("Event", back_populates="sessions")
    results = relationship("SessionResult", back_populates="session", cascade="all, delete-orphan")
    telemetry_data = relationship("TelemetryData", back_populates="session", cascade="all, delete-orphan")


class Driver(Base):
    """F1 Driver"""
    __tablename__ = "drivers"
    
    id = Column(Integer, primary_key=True, index=True)
    driver_number = Column(Integer, unique=True)
    abbreviation = Column(String(10), nullable=False, unique=True)
    first_name = Column(String(100), nullable=False)
    last_name = Column(String(100), nullable=False)
    team_id = Column(Integer, ForeignKey("teams.id"))
    headshot_url = Column(String(500))
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)
    
    team = relationship("Team", back_populates="drivers")
    results = relationship("SessionResult", back_populates="driver")
    telemetry_data = relationship("TelemetryData", back_populates="driver")


class Team(Base):
    """F1 Team"""
    __tablename__ = "teams"
    
    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(100), nullable=False, unique=True)
    abbreviation = Column(String(10), nullable=False, unique=True)
    color = Column(String(7))  # Hex color code
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)
    
    drivers = relationship("Driver", back_populates="team")


class SessionResult(Base):
    """Session Results (P1, P2, P3, Qualifying, Race)"""
    __tablename__ = "session_results"
    
    id = Column(Integer, primary_key=True, index=True)
    session_id = Column(Integer, ForeignKey("sessions.id"), nullable=False)
    driver_id = Column(Integer, ForeignKey("drivers.id"), nullable=False)
    position = Column(Integer)  # Final position
    grid_position = Column(Integer)  # Starting position (for races)
    points = Column(Float, default=0)
    status = Column(String(50))  # 'Finished', 'DNF', etc.
    gaps = Column(String(100))  # Gap to leader
    intervals = Column(String(100))  # Interval to previous
    fastest_lap = Column(Boolean, default=False)
    poles = Column(Boolean, default=False)
    best_lap_time = Column(String(20))  # Formatted time string
    laps_completed = Column(Integer)
    created_at = Column(DateTime, default=datetime.utcnow)
    
    session = relationship("Session", back_populates="results")
    driver = relationship("Driver", back_populates="results")


class TelemetryData(Base):
    """Telemetry data points (speed, throttle, brake, etc)"""
    __tablename__ = "telemetry_data"
    
    id = Column(Integer, primary_key=True, index=True)
    session_id = Column(Integer, ForeignKey("sessions.id"), nullable=False)
    driver_id = Column(Integer, ForeignKey("drivers.id"), nullable=False)
    lap_number = Column(Integer, nullable=False)
    distance = Column(Float)  # Distance along track (meters)
    speed = Column(Float)  # Speed (km/h)
    throttle = Column(Float)  # 0-100%
    brake = Column(Float)  # 0-100%
    gear = Column(Integer)  # Gear number
    rpm = Column(Integer)  # Engine RPM
    drs = Column(Boolean)  # DRS active
    created_at = Column(DateTime, default=datetime.utcnow)
    
    session = relationship("Session", back_populates="telemetry_data")
    driver = relationship("Driver", back_populates="telemetry_data")
    
    __table_args__ = (
        Index('idx_telemetry_session_driver_lap', 'session_id', 'driver_id', 'lap_number'),
    )


class DriverStanding(Base):
    """Driver Championship Standing"""
    __tablename__ = "driver_standings"
    
    id = Column(Integer, primary_key=True, index=True)
    year = Column(Integer, nullable=False)
    driver_id = Column(Integer, ForeignKey("drivers.id"), nullable=False)
    position = Column(Integer, nullable=False)
    points = Column(Float, nullable=False)
    wins = Column(Integer, default=0)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)
    
    __table_args__ = (
        Index('idx_driver_standing_year', 'year'),
    )


class ConstructorStanding(Base):
    """Constructor Championship Standing"""
    __tablename__ = "constructor_standings"
    
    id = Column(Integer, primary_key=True, index=True)
    year = Column(Integer, nullable=False)
    team_id = Column(Integer, ForeignKey("teams.id"), nullable=False)
    position = Column(Integer, nullable=False)
    points = Column(Float, nullable=False)
    wins = Column(Integer, default=0)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)
    
    __table_args__ = (
        Index('idx_constructor_standing_year', 'year'),
    )
