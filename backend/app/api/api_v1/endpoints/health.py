from fastapi import APIRouter
from app.services.health_service import health_service

router = APIRouter()

@router.get("/data")
def check_data_health():
    return health_service.check_data_freshness()
