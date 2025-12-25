import redis.asyncio as redis
from fastapi import HTTPException, Request, status
from app.core.config import settings
import time

redis_client = redis.from_url(f"redis://{settings.REDIS_HOST}:{settings.REDIS_PORT}", encoding="utf-8", decode_responses=True)

async def rate_limiter(request: Request):
    # Simple IP-based rate limiting
    client_ip = request.client.host
    key = f"rate_limit:{client_ip}"
    
    # Allow 60 requests per minute
    limit = 60
    window = 60
    
    current = await redis_client.incr(key)
    if current == 1:
        await redis_client.expire(key, window)
    
    if current > limit:
        raise HTTPException(
            status_code=status.HTTP_429_TOO_MANY_REQUESTS,
            detail="Too many requests",
        )
