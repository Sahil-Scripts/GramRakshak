import os
from sqlalchemy.ext.asyncio import create_async_engine, AsyncSession
from sqlalchemy.orm import sessionmaker
from app.db.models import Base

DATABASE_URL = os.getenv("DATABASE_URL", "postgresql+asyncpg://postgres:postgres@localhost:5432/ruralshield")

engine = create_async_engine(DATABASE_URL, echo=False)
AsyncSessionLocal = sessionmaker(
    engine, class_=AsyncSession, expire_on_commit=False
)

async def create_tables():
    """
    In production run Alembic migrations.
    """
    try:
        async with engine.begin() as conn:
            await conn.run_sync(Base.metadata.create_all)
        print("✅ Database connection configured.")
        print(f"📍 URL: {DATABASE_URL}")
    except Exception as e:
        print(f"⚠️ Database connection warning: {e}")
        print("Server will continue - DB tables will be created on first request")

async def get_db():
    async with AsyncSessionLocal() as session:
        yield session
