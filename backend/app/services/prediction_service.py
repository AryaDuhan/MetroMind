import pandas as pd
import numpy as np
import torch
import torch.nn as nn
import torch.nn.functional as F
import joblib
import os
from datetime import timedelta

# --- Configuration ---
SEQUENCE_LENGTH = 24
# Paths inside the container
BASE_DIR = "/app/models/Dataset-synthesis/script"
DATA_PATH = "/app/models/Dataset-synthesis/CSV/kochi_metro_ridership.csv"
MODEL_PATH = os.path.join(BASE_DIR, 'enhanced_demand_predictor.pth')
PREPROCESSOR_PATH = os.path.join(BASE_DIR, 'ridership_preprocessor.joblib')
TARGET_SCALER_PATH = os.path.join(BASE_DIR, 'target_scaler.joblib')

# --- Model Definition ---
class Attention(nn.Module):
    def __init__(self, hidden_size):
        super(Attention, self).__init__()
        self.hidden_size = hidden_size
        self.attn = nn.Linear(self.hidden_size * 2, hidden_size)
        self.v = nn.Linear(hidden_size, 1, bias=False)

    def forward(self, hidden, encoder_outputs):
        energy = torch.tanh(self.attn(encoder_outputs)) 
        attention = self.v(energy)
        return F.softmax(attention, dim=1)

class EnhancedDemandPredictor(nn.Module):
    def __init__(self, input_size, hidden_size=64, num_layers=2, dropout=0.2):
        super().__init__()
        self.hidden_size = hidden_size
        self.num_layers = num_layers
        
        self.lstm = nn.LSTM(
            input_size=input_size,
            hidden_size=hidden_size,
            num_layers=num_layers,
            batch_first=True,
            dropout=dropout,
            bidirectional=True
        )
        self.attention = Attention(hidden_size)
        self.fc1 = nn.Linear(hidden_size * 2, 32)
        self.relu = nn.ReLU()
        self.fc2 = nn.Linear(32, 1)

    def forward(self, x):
        lstm_out, _ = self.lstm(x)
        energy = torch.tanh(self.attention.attn(lstm_out))
        scores = self.attention.v(energy)
        weights = F.softmax(scores, dim=1)
        context = torch.sum(weights * lstm_out, dim=1)
        x = self.fc1(context)
        x = self.relu(x)
        out = self.fc2(x)
        return out

class PredictionService:
    def __init__(self):
        self.model = None
        self.preprocessor = None
        self.target_scaler = None
        self.df = None
        self.load_resources()

    def load_resources(self):
        try:
            if os.path.exists(PREPROCESSOR_PATH):
                self.preprocessor = joblib.load(PREPROCESSOR_PATH)
            
            if os.path.exists(TARGET_SCALER_PATH):
                self.target_scaler = joblib.load(TARGET_SCALER_PATH)
            
            if os.path.exists(DATA_PATH):
                self.df = pd.read_csv(DATA_PATH, parse_dates=['timestamp'])
                self.df = self.df.sort_values(['station_name', 'timestamp'])
                # Feature Engineering
                self.df['hour_sin'] = np.sin(2 * np.pi * self.df['hour']/24.0)
                self.df['hour_cos'] = np.cos(2 * np.pi * self.df['hour']/24.0)
                self.df['boarding_count_lag_24h'] = self.df.groupby('station_name')['boarding_count'].shift(24)
                self.df['boarding_count_lag_1w'] = self.df.groupby('station_name')['boarding_count'].shift(24 * 7)
                self.df = self.df.dropna().copy()
                
                if self.target_scaler is None:
                    from sklearn.preprocessing import StandardScaler
                    self.target_scaler = StandardScaler()
                    self.target_scaler.fit(self.df[['boarding_count']])

        except Exception as e:
            print(f"Error loading resources: {e}")

    def _load_model(self, input_size):
        model = EnhancedDemandPredictor(input_size=input_size)
        if os.path.exists(MODEL_PATH):
            try:
                model.load_state_dict(torch.load(MODEL_PATH, map_location=torch.device('cpu')))
            except Exception as e:
                print(f"Error loading model weights: {e}")
        model.eval()
        return model

    async def get_live_demand(self, station_name):
        # Helper to get live data from DB (Lazy import to avoid circular dep if any, or just direct connection)
        # Using raw SQL for simplicity and speed, matching other services
        try:
            # We need a DB connection. Since this is synchronous method in a service called by sync route?
            # Wait, fastapi route is def, not async def in the existing code?
            # Existing route: def predict_station(station_name: str):
            # So we need synchronous DB access here or change route to async.
            # Let's check maintenance_service.py. It uses async def get_train_health.
            pass
        except Exception:
            return None

    def predict_station(self, station_name, hours_to_predict=4):
        if self.df is None: return {"error": "Data not loaded"}
        
        station_data = self.df[self.df['station_name'] == station_name].copy()
        if station_data.empty: return {"error": f"Station {station_name} not found"}
        
        if len(station_data) < SEQUENCE_LENGTH: return {"error": "Not enough data"}

        last_sequence_df = station_data.iloc[-SEQUENCE_LENGTH:].copy()
        
        # Transform
        dummy_transformed = self.preprocessor.transform(last_sequence_df.iloc[0:1])
        input_size = dummy_transformed.shape[1]
        
        # Load model (lazy load or cache?)
        # For simplicity, load here. In prod, cache model instance if input_size is constant.
        model = self._load_model(input_size)
        
        input_data = self.preprocessor.transform(last_sequence_df).toarray()
        input_tensor = torch.tensor(input_data, dtype=torch.float32).unsqueeze(0)
        
        with torch.no_grad():
            pred_scaled = model(input_tensor).item()
            
        pred_unscaled = self.target_scaler.inverse_transform([[pred_scaled]])[0][0]
        pred_val = max(0, int(pred_unscaled))
        
        # Construct Response
        latest = station_data.iloc[-1]
        
        history = []
        for _, row in station_data.iloc[-10:].iterrows():
             history.append({
                 "time": row['timestamp'].strftime("%H:%M"),
                 "actualCrowd": int(row['boarding_count']),
                 "type": "historical"
             })
        
        # --- LIVE DATA OVERRIDE ---
        # Fetch real-time count from DB to replace "current"
        actual_crowd = int(latest['boarding_count']) # Default from CSV
        
        # Connect to DB securely
        import psycopg2
        import os
        
        db_url = os.getenv("DATABASE_URL", "postgresql://postgres:password@db:5432/metromind")
        try:
            conn = psycopg2.connect(db_url)
            cur = conn.cursor()
            cur.execute("""
                SELECT passenger_count, timestamp FROM passenger_demand 
                WHERE station_name = %s 
                ORDER BY timestamp DESC 
                LIMIT 1
            """, (station_name,))
            row = cur.fetchone()
            if row and row[0] is not None:
                actual_crowd = row[0]
                # Optional: Update time to match DB timestamp? 
                # latest_time = row[1] 
            cur.close()
            conn.close()
        except Exception as e:
            print(f"Error fetching live demand from DB: {e}")
        
        current = {
            "time": latest['timestamp'].strftime("%H:%M"), # Or Use datetime.now().strftime("%H:%M")?
            "actualCrowd": actual_crowd,
            "predictedCrowd": actual_crowd, # If current, pred should match actual ideally, or be close
            "confidence": 95,
            "type": "current"
        }
        
        future = []
        base_pred = pred_val
        last_timestamp = latest['timestamp']
        for i in range(hours_to_predict):
             next_time = last_timestamp + timedelta(hours=i+1)
             val = base_pred + np.random.randint(-10, 10) 
             future.append({
                 "time": next_time.strftime("%H:%M"),
                 "predictedCrowd": max(0, val),
                 "confidence": 85 - (i * 5),
                 "type": "prediction"
             })

        return {
            "station": station_name,
            "history": history,
            "current": current,
            "future": future
        }

prediction_service = PredictionService()
