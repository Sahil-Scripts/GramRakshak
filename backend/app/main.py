from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from app.routers import auth, fraud, sync, alerts, bc_agent
from app.db.postgres import create_tables

app = FastAPI(
    title="RuralShield API",
    description="Rural Banking Fraud Detection & Prevention System",
    version="1.0.0"
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

@app.on_event("startup")
async def startup():
    await create_tables()

app.include_router(auth.router, prefix="/auth", tags=["Auth"])
app.include_router(fraud.router, prefix="/fraud", tags=["Fraud"])
app.include_router(sync.router, prefix="/sync", tags=["Sync"])
app.include_router(alerts.router, prefix="/alerts", tags=["Alerts"])
app.include_router(bc_agent.router, prefix="/agent", tags=["BC Agent"])

@app.get("/")
async def root():
    return {"status": "RuralShield API running", "version": "1.0.0"}

@app.get("/health")
async def health():
    return {"status": "healthy"}
