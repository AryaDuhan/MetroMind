import asyncio
import json
from fastapi import APIRouter, Request
from sse_starlette.sse import EventSourceResponse
import redis.asyncio as redis
from app.core.config import settings

router = APIRouter()

async def event_generator(request: Request):
    redis_client = redis.from_url(f"redis://{settings.REDIS_HOST}:{settings.REDIS_PORT}", encoding="utf-8", decode_responses=True)
    pubsub = redis_client.pubsub()
    await pubsub.subscribe("train_updates", "alerts", "station_updates")
    
    try:
        async for message in pubsub.listen():
            if await request.is_disconnected():
                break
                
            if message["type"] == "message":
                channel = message["channel"]
                event_type = "update"
                
                if channel == "alerts":
                    event_type = "alert"
                elif channel == "station_updates":
                    event_type = "station_update"
                
                yield {
                    "event": event_type,
                    "data": message["data"]
                }
    except asyncio.CancelledError:
        pass
    finally:
        await pubsub.unsubscribe("train_updates", "alerts", "station_updates")
        await redis_client.close()

@router.get("/trains")
async def stream_trains(request: Request):
    return EventSourceResponse(event_generator(request))
