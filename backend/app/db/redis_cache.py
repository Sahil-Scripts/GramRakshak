import os
import logging
import redis.asyncio as aioredis

REDIS_URL = os.getenv("REDIS_URL", "redis://localhost:6379")

class MockRedis:
    def __init__(self):
        self.lists = {}
        self.kv = {}
        
    async def lpush(self, key: str, *values):
        if key not in self.lists:
            self.lists[key] = []
        for v in values:
            self.lists[key].insert(0, v)
            
    async def lrange(self, key: str, start: int, end: int):
        if end == -1: end = None
        else: end = end + 1
        return self.lists.get(key, [])[start:end]
        
    async def ltrim(self, key: str, start: int, end: int):
        if key in self.lists:
            if end == -1: end = None
            else: end = end + 1
            self.lists[key] = self.lists[key][start:end]
            
    async def expire(self, key: str, time: int):
        pass

class FallbackRedis:
    def __init__(self, url):
        self.real_client = aioredis.from_url(url, encoding="utf-8", decode_responses=False)
        self.mock = MockRedis()
        self.use_mock = False
        
    async def _try_real(self, method, *args, **kwargs):
        if self.use_mock:
            return await getattr(self.mock, method)(*args, **kwargs)
        try:
            return await getattr(self.real_client, method)(*args, **kwargs)
        except Exception as e:
            logging.error(f"Redis connection failed: {e}. Falling back to MockRedis.")
            self.use_mock = True
            return await getattr(self.mock, method)(*args, **kwargs)

    async def lpush(self, key, *values): return await self._try_real("lpush", key, *values)
    async def lrange(self, key, start, end): return await self._try_real("lrange", key, start, end)
    async def ltrim(self, key, start, end): return await self._try_real("ltrim", key, start, end)
    async def expire(self, key, time): return await self._try_real("expire", key, time)

redis_client = FallbackRedis(REDIS_URL)
