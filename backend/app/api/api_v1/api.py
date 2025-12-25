from fastapi import APIRouter
from app.api.api_v1.endpoints import predict, health, stream, maintenance

api_router = APIRouter()

api_router.include_router(predict.router, prefix="/predict", tags=["predict"])
api_router.include_router(health.router, prefix="/health", tags=["health"])
api_router.include_router(stream.router, prefix="/stream", tags=["stream"])
api_router.include_router(maintenance.router, prefix="/maintenance", tags=["maintenance"])

