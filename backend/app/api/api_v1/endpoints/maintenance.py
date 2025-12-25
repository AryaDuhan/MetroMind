from fastapi import APIRouter
from app.services.maintenance_service import maintenance_service

router = APIRouter()

@router.get("/survival-curves")
async def get_survival_curves():
    return await maintenance_service.get_survival_curves()

@router.get("/health-data-debug")
async def get_train_health():
    print("DEBUG: API Endpoint /health hit")
    return await maintenance_service.get_train_health()
