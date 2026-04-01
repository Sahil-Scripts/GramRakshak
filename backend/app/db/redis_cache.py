import os
import logging
import redis.asyncio as aioredis

REDIS_URL = os.getenv("REDIS_URL", "redis://localhost:6379")

redis_client = aioredis.from_url(REDIS_URL, encoding="utf-8", decode_responses=False)
