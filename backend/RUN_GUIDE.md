# 🚀 Backend Setup & Run Guide

## 0. Install Docker (ONE-TIME SETUP)

**If you don't have Docker installed:**

1. Download [Docker Desktop for Windows](https://www.docker.com/products/docker-desktop)
2. Install it and restart your computer
3. Verify installation:
   ```powershell
   docker --version
   ```

---

## 1. Start Docker Containers (PostgreSQL + Redis)

```powershell
cd C:\Users\Aniruddha\Desktop\GramRakshak\GramRakshak\backend
docker compose up -d
```

**Verify containers are running:**
```powershell
docker ps
# You should see: ruralshield-postgres and ruralshield-redis
```

**Wait 20 seconds for PostgreSQL to be ready**, then check health:
```powershell
docker exec ruralshield-postgres pg_isready -U postgres
# Output: accepting connections
```

---

## 2. Install Python Dependencies

```powershell
cd C:\Users\Aniruddha\Desktop\GramRakshak\GramRakshak\backend

# Create virtual environment (if not already done)
python -m venv venv

# Activate it
.\venv\Scripts\Activate.ps1

# Install dependencies
pip install -r requirements.txt
```

---

## 3. Run the FastAPI Backend

```powershell
# Make sure you're in backend folder and venv is activated
uvicorn app.main:app --reload --host 0.0.0.0 --port 8000
```

**Expected output:**
```
INFO:     Uvicorn running on http://0.0.0.0:8000
INFO:     Database connection configured.
URL: postgresql+asyncpg://postgres:postgres@localhost:5432/ruralshield
```

---

## 4. Test the API

**In a NEW PowerShell WINDOW (keep FastAPI running in the first):**

```powershell
# Test health endpoint
curl http://localhost:8000/health

# Test API docs (open in browser)
http://localhost:8000/docs
```

---

## 5. Available Endpoints (Auto-documented)

Open [http://localhost:8000/docs](http://localhost:8000/docs) in your browser to see **Swagger UI** with all endpoints:

### Auth Endpoints
- `POST /auth/register` - Register user with phone, password, voice biometrics
- `POST /auth/login` - Login with password + TOTP/voice 2FA
- `POST /auth/verify-totp` - Verify TOTP code
- `POST /auth/refresh` - Refresh JWT token

### Alert Endpoints
- `WebSocket /alerts/ws/feed` - Real-time alert feed for dashboard
- `WebSocket /alerts/ws/risk-feed` - Village risk scores for heat map
- `POST /alerts/broadcast` - Send SMS to villages
- `GET /alerts/recent` - Get last 20 alerts

### Other Endpoints
- `GET /fraud` - Score a transaction for fraud risk
- `POST /sync` - Sync offline transactions
- `POST /agent` - BC Agent endpoints

---

## 6. Database Tables Auto-Created

When the backend starts, it automatically creates:
- **users** - Phone, password hash, village ID, voice biometrics, TOTP secret
- **transactions** - User transactions with fraud scores
- **agents** - BC agents database
- **alerts** - Alert history

---

## 7. Troubleshooting

### PostgreSQL Connection Error?
```powershell
# Check if containers are still running
docker ps

# View logs
docker logs ruralshield-postgres
docker logs ruralshield-redis

# Restart if needed
docker-compose restart
```

### Python venv not found?
```powershell
python -m venv venv
.\venv\Scripts\Activate.ps1
```

### Port 8000 already in use?
```powershell
# Change port
uvicorn app.main:app --reload --host 0.0.0.0 --port 8001
```

---

## 📊 What's Working Now

✅ PostgreSQL database with real ORM  
✅ Password hashing with bcrypt  
✅ JWT + TOTP 2FA authentication  
✅ Real-time WebSocket alerts  
✅ Fraud detection scoring  
✅ SMS broadcasting (MSG91 API ready)  
✅ Kannada multi-language support  

---

## 🔄 Next Steps (Post-Plumber)

1. **Frontend** will call API endpoints via http://localhost:8000
2. **ML Pipeline** will replace Isolation Forest with real trained model
3. **Mobile App** will integrate SMS alerts + offline TFLite model
