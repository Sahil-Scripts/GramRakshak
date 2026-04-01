# 🗄️ Database Architecture & Connection Flow

## Overview

Your plumber backend uses a **3-tier architecture**:

```
┌─────────────────────────────────────────────────────────────┐
│                     FastAPI Backend                         │
│                   (uvicorn at :8000)                        │
└──────────────┬──────────────────────────┬────────────────────┘
               │                          │
        ┌──────▼──────┐            ┌──────▼──────┐
        │  PostgreSQL │            │    Redis    │
        │  ORM Layer  │            │  Caching    │
        └──────┬──────┘            └──────┬──────┘
               │                          │
        ┌──────▼──────────────────────────▼───────┐
        │     Docker Containers                   │
        │  (localhost:5432 & localhost:6379)      │
        └─────────────────────────────────────────┘
```

---

## 1. PostgreSQL Connection (Primary Database)

### File: `app/db/postgres.py`
```python
DATABASE_URL = "postgresql+asyncpg://postgres:postgres@localhost:5432/ruralshield"
engine = create_async_engine(DATABASE_URL, echo=False)
AsyncSessionLocal = sessionmaker(engine, class_=AsyncSession, expire_on_commit=False)
```

**Connection Details:**
- **Host**: localhost
- **Port**: 5432
- **Username**: postgres
- **Password**: postgres
- **Database**: ruralshield
- **Driver**: asyncpg (async PostgreSQL driver)

### How It Works:
1. FastAPI startup calls `create_tables()` which auto-creates all tables
2. Each API endpoint gets a database session via `Depends(get_db)`
3. SQLAlchemy ORM translates Python objects to SQL queries
4. asyncpg handles async/await for non-blocking I/O

---

## 2. SQLAlchemy ORM Models

### File: `app/db/models.py`

**4 Main Tables:**

### Table 1: `users`
```
┌──────────────────────────────────────────┐
│ USERS TABLE                              │
├──────────────────────────────────────────┤
│ id (UUID Primary Key)                    │
│ phone (String, Unique, Index)            │  ← Login identifier
│ password_hash (String)                   │  ← bcrypt hash
│ village_id (String, Index)               │  ← Group/region
│ voiceprint_b64 (String)                  │  ← Biometric voice sample
│ totp_secret (String)                     │  ← 2FA secret
│ trust_score (Float, default=100.0)       │  ← Fraud prevention
│ created_at (DateTime)                    │
└──────────────────────────────────────────┘
```

**Usage in auth.py:**
```python
user = User(
    phone="+919876543210",
    password_hash=bcrypt_hash("password123"),     # hashed with passlib
    totp_secret=pyotp.random_base32(),            # for 2FA
)
db.add(user)
await db.commit()
```

---

### Table 2: `transactions`
```
┌──────────────────────────────────────────┐
│ TRANSACTIONS TABLE                       │
├──────────────────────────────────────────┤
│ id (UUID Primary Key)                    │
│ user_id (String, ForeignKey→users.id)    │  ← Links to user
│ amount (Float)                           │  ← Transaction amount
│ status (String)                          │  ← pending/completed/fraud
│ risk_score (Float)                       │  ← AI fraud score 0-1
│ created_at (DateTime)                    │
└──────────────────────────────────────────┘
```

**Workflow in fraud.py:**
```python
# 1. User makes transaction
tx = Transaction(
    user_id=user.id,
    amount=5000.0,
    status="pending"
)

# 2. ML model scores it
risk_score = isolation_forest_score(features)  # Returns 0.92 (HIGH RISK)
tx.risk_score = risk_score

# 3. If high risk, trigger alert
if risk_score > 0.85:
    await send_sms(user.phone, "Alert: Suspicious transaction")
    await redis_client.lpush("global_alerts", json.dumps(alert))
```

---

### Table 3: `agents`
```
┌──────────────────────────────────────────┐
│ AGENTS TABLE                             │
├──────────────────────────────────────────┤
│ id (UUID Primary Key)                    │
│ name (String)                            │  ← BC agent name
│ village_id (String, Index)               │  ← Assigned village
│ phone (String, Unique)                   │  ← Contact number
│ created_at (DateTime)                    │
└──────────────────────────────────────────┘
```

---

### Table 4: `alerts`
```
┌──────────────────────────────────────────┐
│ ALERTS TABLE                             │
├──────────────────────────────────────────┤
│ id (UUID Primary Key)                    │
│ message (String)                         │  ← Alert text in Kannada/English
│ alert_type (String)                      │  ← general/fraud/emergency
│ district (String, nullable)              │  ← Karnataka district
│ created_at (DateTime)                    │
└──────────────────────────────────────────┘
```

---

## 3. Redis Cache Layer

### File: `app/db/redis_cache.py`
```python
REDIS_URL = "redis://localhost:6379"
redis_client = aioredis.from_url(REDIS_URL, encode="utf-8", decode_responses=False)
```

**Usage Patterns:**

### Alert Queue
```python
# In fraud.py: Queue alert for SMS broadcasting
alert = {"message": "...", "user_id": "..."}
await redis_client.lpush("global_alerts", json.dumps(alert))

# In alerts.py: Get recent alerts
raw_alerts = await redis_client.lrange("global_alerts", 0, 9)  # Last 10
alerts = [json.loads(r) for r in raw_alerts]
```

### Per-User Alert Queue
```python
# Store alerts for specific user
await redis_client.lpush(f"alerts:{user_id}", json.dumps(alert))
alert_count = await redis_client.llen(f"alerts:{user_id}")
```

### SMS Queue
```python
# Queue SMS to be sent asynchronously
await redis_client.lpush("sms_queue", json.dumps({
    "phone": "+919876543210",
    "message": "RuralShield Alert: ..."
}))
```

**Why Redis?**
- ✓ Ultra-fast in-memory storage
- ✓ Built-in list/queue operations
- ✓ Pub/Sub for WebSocket feeds
- ✓ TTL (auto-expiry) for temporary alerts

---

## 4. Connection Flow: Request → Database

### Example: User Login

```
1. Frontend calls: POST /auth/login
   └─> FastAPI receives request
   
2. router receives: dependencies=[Depends(get_db)]
   └─> Triggers: async with AsyncSessionLocal() as session:
   └─> Gets: AsyncSession connected to PostgreSQL
   
3. Query database:
   result = await db.execute(select(User).where(User.phone == "+919876543210"))
   user = result.scalars().first()
   └─> SQL executes: SELECT * FROM users WHERE phone = '+919876543210'
   └─> Gets user object with password_hash
   
4. Verify password:
   if pwd_context.verify(password_input, user.password_hash):
       # bcrypt comparison happens
       
5. Generate JWT:
   token = create_access_token({"sub": user.id, "phone": user.phone})
   └─> Signed JWT token returned
   
6. Get alert count from Redis:
   alert_count = await redis_client.llen(f"alerts:{user.id}")
   └─> Redis returns count instantly
   
7. Response to frontend:
   {
       "jwt_token": "eyJhbGc...",
       "alert_count": 3,
       "trust_score": 98.5
   }
```

---

## 5. Data Flow: Fraud Detection

```
Mobile App / Frontend
    │
    ├─> POST /fraud/score
    │   {
    │     "amount": 5000,
    │     "payee_upi": "unknown@okhdfcbank",
    │     "hour": 23,
    │     "is_new_payee": true
    │   }
    │
    ├─> FastAPI calculate fraud score
    │   └─> Isolation Forest model (sklearn)
    │   └─> Returns: 0.92 (92% fraud probability)
    │
    ├─> Save to PostgreSQL
    │   INSERT INTO transactions (user_id, amount, risk_score, status)
    │   VALUES ('uuid_123', 5000.0, 0.92, 'pending')
    │
    ├─> If risk_score > 0.85:
    │   └─> Queue SMS alert in Redis
    │       redis.lpush("sms_queue", json.dumps(alert))
    │   └─> Queue alert for dashboard
    │       redis.lpush("global_alerts", json.dumps(alert))
    │
    ├─> Broadcast to WebSocket clients
    │   └─> All connected dashboards receive live alert
    │
    └─> Send actual SMS via MSG91 API
        └─> "RuralShield Alert: ₹5000 fraud suspected"
```

---

## 6. Async/Await Pattern

All database operations use Python async:

```python
# ✓ CORRECT - Non-blocking
async def login(req: LoginRequest, db: AsyncSession = Depends(get_db)):
    result = await db.execute(select(User).where(...))
    user = result.scalars().first()
    await db.commit()

# ✗ WRONG - Would block FastAPI
def login(req: LoginRequest, db: Session = Depends(get_db)):
    user = db.query(User).filter(...).first()  # BLOCKS!
```

**Why async matters:**
- 1 FastAPI worker can handle 1000+ simultaneous users
- Database queries don't block each other
- Redis operations complete in microseconds
- WebSocket connections stay alive without consuming threads

---

## 7. Database Initialization

### On Backend Startup:
```python
# From app/main.py
@app.on_event("startup")
async def startup():
    await create_tables()
```

### What `create_tables()` does:
```python
# From app/db/postgres.py
async def create_tables():
    try:
        async with engine.begin() as conn:
            await conn.run_sync(Base.metadata.create_all)
        print("Database connection configured.")
    except Exception as e:
        print(f"Failed to connect: {e}")
```

**First time startup:**
1. ✓ Connects to PostgreSQL
2. ✓ Creates `users` table
3. ✓ Creates `transactions` table
4. ✓ Creates `agents` table
5. ✓ Creates `alerts` table
6. ✓ Sets up indexes on phone, village_id
7. ✓ Ready to receive requests

---

## 8. Production Considerations

### What to Change:
```python
# app/routers/auth.py - Line 20
SECRET_KEY = "ruralshield-secret-key-change-in-production"  # ⚠️ Generate a strong random key

# docker-compose.yml
POSTGRES_PASSWORD: postgres  # ⚠️ Use strong password

# .env
DATABASE_URL=postgresql+asyncpg://postgres:STRONG_PASSWORD@production-host:5432/ruralshield
MSG91_AUTH_KEY=your_real_msg91_key  # ⚠️ Get from MSG91 dashboard
```

### Add Connection Pooling:
```python
# For high traffic, use pgBouncer or SQLAlchemy pool:
engine = create_async_engine(
    DATABASE_URL,
    poolclass=NullPool,  # Or use QueuePool with min_size/max_size
    echo=False
)
```

---

## 9. Testing Database Connection

```bash
# 1. Verify PostgreSQL is running
docker ps | grep ruralshield-postgres

# 2. Connect to database directly
docker exec -it ruralshield-postgres psql -U postgres -d ruralshield
# Inside psql:
\dt              # List tables
SELECT * FROM users;
\q              # Exit

# 3. Test from Python
python
>>> import asyncio
>>> from app.db.postgres import get_db
>>> # Test connection...
```

---

## Summary

| Component | URL | Purpose |
|-----------|-----|---------|
| **FastAPI** | localhost:8000 | API server |
| **PostgreSQL** | localhost:5432 | Primary DB (users, transactions, agents, alerts) |
| **Redis** | localhost:6379 | Cache (alerts, queues) |
| **Swagger UI** | localhost:8000/docs | Interactive API docs |

✅ **All three are interconnected and ready to run once Docker is installed!**
