from pydantic import BaseModel
from datetime import datetime, date
from typing import Optional, List

# Driver
class DriverBase(BaseModel):
    driver_number: Optional[int]
    abbreviation: str
    first_name: str
    last_name: str
    headshot_url: Optional[str] = None

class DriverCreate(DriverBase):
    pass

class DriverRead(DriverBase):
    id: int
    team_id: Optional[int]
    created_at: datetime
    updated_at: datetime
    
    class Config:
        from_attributes = True

# Team
class TeamBase(BaseModel):
    name: str
    abbreviation: str
    color: Optional[str] = None

class TeamCreate(TeamBase):
    pass

class TeamRead(TeamBase):
    id: int
    created_at: datetime
    updated_at: datetime
    
    class Config:
        from_attributes = True

# Event
class EventBase(BaseModel):
    year: int
    round_number: int
    name: str
    location: str
    country: str
    circuit_id: Optional[str] = None
    event_date: date

class EventCreate(EventBase):
    pass

class EventRead(EventBase):
    id: int
    created_at: datetime
    updated_at: datetime
    
    class Config:
        from_attributes = True

# Session
class SessionBase(BaseModel):
    event_id: int
    session_type: str
    session_start: Optional[datetime] = None
    session_end: Optional[datetime] = None

class SessionCreate(SessionBase):
    pass

class SessionRead(SessionBase):
    id: int
    data_loaded: bool
    created_at: datetime
    updated_at: datetime
    
    class Config:
        from_attributes = True

# Session Result
class SessionResultBase(BaseModel):
    position: Optional[int]
    grid_position: Optional[int]
    points: float
    status: Optional[str]
    gaps: Optional[str]
    intervals: Optional[str]
    fastest_lap: bool = False
    poles: bool = False
    best_lap_time: Optional[str]
    laps_completed: Optional[int]

class SessionResultCreate(BaseModel):
    session_id: int
    driver_id: int

class SessionResultRead(SessionResultBase):
    id: int
    session_id: int
    driver_id: int
    created_at: datetime
    
    class Config:
        from_attributes = True

# Telemetry Data Point
class TelemetryDataPoint(BaseModel):
    lap_number: int
    distance: Optional[float]
    speed: Optional[float]
    throttle: Optional[float]
    brake: Optional[float]
    gear: Optional[int]
    rpm: Optional[int]
    drs: Optional[bool]

class TelemetryDataCreate(TelemetryDataPoint):
    session_id: int
    driver_id: int

class TelemetryDataRead(TelemetryDataCreate):
    id: int
    created_at: datetime
    
    class Config:
        from_attributes = True

# Driver Standing
class DriverStandingBase(BaseModel):
    year: int
    position: int
    points: float
    wins: int = 0

class DriverStandingRead(DriverStandingBase):
    id: int
    driver_id: int
    updated_at: datetime
    
    class Config:
        from_attributes = True

# Constructor Standing
class ConstructorStandingBase(BaseModel):
    year: int
    position: int
    points: float
    wins: int = 0

class ConstructorStandingRead(ConstructorStandingBase):
    id: int
    team_id: int
    updated_at: datetime
    
    class Config:
        from_attributes = True

# Combined responses
class CalendarEvent(BaseModel):
    round: int
    name: str
    location: str
    date: str
    status: str
    event_id: Optional[int] = None

class DriverStandingDetail(BaseModel):
    position: int
    driver_id: int
    abbreviation: str
    first_name: str
    last_name: str
    points: float
    wins: int
    team_name: str

class ConstructorStandingDetail(BaseModel):
    position: int
    team_id: int
    team_name: str
    points: float
    wins: int
