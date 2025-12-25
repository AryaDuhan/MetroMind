from sqlalchemy import create_engine, text
from app.core.config import settings
from datetime import datetime, timedelta

class HealthService:
    def __init__(self):
        self.engine = create_engine(settings.DATABASE_URL)

    def check_data_freshness(self):
        status = {
            "passenger_demand": "unknown",
            "esg_metrics": "unknown",
            "system_status": "healthy"
        }
        
        try:
            with self.engine.connect() as conn:
                # Check Passenger Demand
                result = conn.execute(text("SELECT timestamp FROM passenger_demand ORDER BY timestamp DESC LIMIT 1")).fetchone()
                if result:
                    last_update = result[0]
                    if isinstance(last_update, str):
                        last_update = datetime.fromisoformat(last_update)
                    
                    diff = datetime.now() - last_update
                    status["passenger_demand"] = "fresh" if diff.total_seconds() < 15 else f"stale ({diff.total_seconds()}s ago)"
                else:
                    status["passenger_demand"] = "missing"

                # Check ESG Metrics
                result = conn.execute(text("SELECT generated_at FROM esg_metrics ORDER BY generated_at DESC LIMIT 1")).fetchone()
                if result:
                    last_update = result[0]
                    if isinstance(last_update, str):
                        last_update = datetime.fromisoformat(last_update)
                    
                    diff = datetime.now() - last_update
                    status["esg_metrics"] = "fresh" if diff.total_seconds() < 15 else f"stale ({diff.total_seconds()}s ago)"
                else:
                    status["esg_metrics"] = "missing"
                    
                if "stale" in status["passenger_demand"] or "stale" in status["esg_metrics"]:
                    status["system_status"] = "degraded"
                if status["passenger_demand"] == "missing" or status["esg_metrics"] == "missing":
                    status["system_status"] = "critical"

        except Exception as e:
            status["system_status"] = f"unhealthy: {str(e)}"
            
        return status

health_service = HealthService()
