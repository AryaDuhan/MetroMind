from fastapi import APIRouter, HTTPException
from app.services.prediction_service import prediction_service

router = APIRouter()

@router.get("/{station_name}")
def predict_station(station_name: str):
    result = prediction_service.predict_station(station_name)
    if "error" in result:
        raise HTTPException(status_code=404, detail=result["error"])
    return result
