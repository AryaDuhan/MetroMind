import json
import numpy as np
import redis.asyncio as redis
from sqlalchemy import create_engine, text
from app.core.config import settings

class MaintenanceService:
    def __init__(self):
        self.engine = create_engine(settings.DATABASE_URL)
        self.redis_client = redis.from_url(f"redis://{settings.REDIS_HOST}:{settings.REDIS_PORT}", encoding="utf-8", decode_responses=True)

    async def get_survival_curves(self):
        print("DEBUG: FINAL ATTEMPT - Maintenance Service Loaded")
        cache_key = "survival_curves"
        
        # Try Cache
        cached = await self.redis_client.get(cache_key)
        if cached:
            return json.loads(cached)
            
        # Calculate
        curves = self._calculate_weibull()
        
        # Cache for 1 hour
        await self.redis_client.setex(cache_key, 3600, json.dumps(curves))
        
        return curves

    def _calculate_weibull(self):
        # Mocking Weibull calculation based on aggregate health data
        # In a real scenario, we'd fetch failure history from DB
        
        components = ['brakes', 'doors', 'hvac', 'motor', 'suspension', 'signaling']
        curves = {}
        
        # Fetch current health stats to influence the curve
        avg_healths = {c: 90 for c in components}
        try:
            with self.engine.connect() as conn:
                # Fetch all components data
                result = conn.execute(text("SELECT components FROM train_health")).fetchall()
                if result:
                    totals = {c: 0 for c in components}
                    counts = {c: 0 for c in components}
                    for row in result:
                        comps = row[0]
                        if isinstance(comps, str): comps = json.loads(comps)
                        for c, val in comps.items():
                            totals[c] += val
                            counts[c] += 1
                    avg_healths = {c: totals[c]/counts[c] for c in components if counts[c] > 0}
        except Exception as e:
            print(f"Error fetching health stats: {e}")

        for comp in components:
            # Shape (k) and Scale (lambda)
            # Lower health -> steeper drop (higher k or lower lambda)
            health = avg_healths.get(comp, 90)
            
            # Mock parameters
            k = 1.5 + (100 - health) / 50 # Shape
            lam = 1000 # Scale (cycles/hours)
            
            x = np.linspace(0, 2000, 50)
            # Weibull Survival Function: S(x) = exp(-(x/lambda)^k)
            y = np.exp(-((x / lam) ** k))
            
            curves[comp] = [{"time": int(t), "probability": round(p, 3)} for t, p in zip(x, y)]
            
        return curves

    async def get_train_health(self):
        # Fetch latest health status for all trains
        trains_data = {}
        print("DEBUG: get_train_health called")
        
        try:
            with self.engine.connect() as conn:
                # Fetch latest record for each train
                # Assuming train_health table has train_id, overall_score, components (json), last_updated
                query = text("""
                    SELECT DISTINCT ON (train_id) 
                        train_id, overall_health, components, last_updated 
                    FROM train_health 
                    ORDER BY train_id, last_updated DESC
                """)
                result = conn.execute(query).fetchall()
                print(f"DEBUG: DB query result count: {len(result)}")
                
                if not result:
                    # Fallback to mock data if DB is empty
                    print("DEBUG: DB empty, using mock data")
                    return self._generate_mock_health_data()
                    
                for row in result:
                    train_id = row[0]
                    components = row[2]
                    if isinstance(components, str):
                        components = json.loads(components)
                        
                    # Calculate survival curve for this train based on current component health
                    survival_curve = self._calculate_train_survival_curve(components)
                    
                    trains_data[train_id] = {
                        "train_id": train_id,
                        "current_status": {
                            "overall": row[1],
                            "components": components
                        },
                        "survival_curve": survival_curve
                    }
                print(f"DEBUG: Returning {len(trains_data)} trains data")
                    
        except Exception as e:
            print(f"Error fetching train health: {e}")
            return self._generate_mock_health_data()
            
        return trains_data

    def _calculate_train_survival_curve(self, components_health):
        # Generate 24h projection based on current health
        print(f"DEBUG: Calculating curve for components: {list(components_health.keys())}")
        curve = []
        for hour in range(25):
            point = {
                "time_offset_hours": hour,
                "components": {}
            }
            
            for comp, health in components_health.items():
                # Decay formula: H(t) = H_current * exp(-lambda * t)
                # lambda depends on current health (lower health = faster decay)
                decay_rate = 0.001 * (1 + (100 - health) / 20)
                projected = health * np.exp(-decay_rate * hour)
                point["components"][comp] = round(projected, 1)
                
            curve.append(point)
        return curve

    def _generate_mock_health_data(self):
        # Fallback mock data
        data = {}
        components = ['brakes', 'doors', 'hvac', 'motor', 'suspension', 'signaling']
        for i in range(1, 26):
            tid = f"KM-{i:03d}"
            comps = {c: np.random.uniform(80, 100) for c in components}
            data[tid] = {
                "train_id": tid,
                "current_status": {
                    "overall": sum(comps.values()) / len(comps),
                    "components": comps
                },
                "survival_curve": self._calculate_train_survival_curve(comps)
            }
        return data

maintenance_service = MaintenanceService()
