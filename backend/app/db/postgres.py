import os

DATABASE_URL = os.getenv("DATABASE_URL", "postgresql+asyncpg://postgres:postgres@localhost:5432/ruralshield")

async def create_tables():
    """
    In production run Alembic migrations.
    For demo, this is a no-op — we use Redis as primary store.
    """
    print("Database connection configured.")
    print(f"URL: {DATABASE_URL}")


async def get_db():
    """Yield a DB session (stub for demo — swap in SQLAlchemy AsyncSession in production)"""
    yield None
