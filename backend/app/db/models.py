from sqlalchemy.ext.declarative import declarative_base
from sqlalchemy import Column, String, Integer, Float, DateTime, Boolean, ForeignKey
from datetime import datetime
import uuid

Base = declarative_base()

def generate_uuid():
    return str(uuid.uuid4())

class User(Base):
    __tablename__ = "users"
    
    id = Column(String, primary_key=True, default=generate_uuid)
    phone = Column(String, unique=True, index=True)
    password_hash = Column(String)  # Replaces weak/missing auth
    village_id = Column(String, index=True)
    voiceprint_b64 = Column(String, nullable=True)
    totp_secret = Column(String, nullable=True)
    trust_score = Column(Float, default=100.0)
    created_at = Column(DateTime, default=datetime.utcnow)

class Transaction(Base):
    __tablename__ = "transactions"
    
    id = Column(String, primary_key=True, default=generate_uuid)
    user_id = Column(String, ForeignKey("users.id"))
    amount = Column(Float)
    status = Column(String)
    risk_score = Column(Float)
    created_at = Column(DateTime, default=datetime.utcnow)

class Agent(Base):
    __tablename__ = "agents"
    
    id = Column(String, primary_key=True, default=generate_uuid)
    name = Column(String)
    village_id = Column(String, index=True)
    phone = Column(String, unique=True)
    created_at = Column(DateTime, default=datetime.utcnow)

class Alert(Base):
    __tablename__ = "alerts"
    
    id = Column(String, primary_key=True, default=generate_uuid)
    message = Column(String)
    alert_type = Column(String)
    district = Column(String, nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow)
