from database import SessionLocal
from f1_client_db import F1Client

db = SessionLocal()
client = F1Client(db)
session = client.get_most_recent_session()
print("Session:", session)
if session:
    print("Event:", session.event.name, session.event.year)
    print("Session type:", session.session_type)
    
