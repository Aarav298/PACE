import os
import joblib
import pandas as pd
import numpy as np
from sklearn.model_selection import train_test_split
from sklearn.preprocessing import OneHotEncoder, StandardScaler
from sklearn.compose import ColumnTransformer
from sklearn.pipeline import Pipeline
from sklearn.ensemble import RandomForestRegressor

BASE_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
MODEL_PATH = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'pace_duration_model_v1.joblib')
CSV_PATH = os.path.join(BASE_DIR, 'ev_charging_patterns.csv')

NUM_FEATURES = [
    'Battery Capacity (kWh)',
    'State of Charge (Start %)',
    'Temperature (°C)',
    'Vehicle Age (years)'
]

CAT_FEATURES = [
    'Vehicle Model',
    'Charging Station Location',
    'Time of Day',
    'Day of Week',
    'Charger Type',
    'User Type'
]

TARGET = 'Charging Duration (hours)'

# Prominent Indian EV Market Vehicle Battery Capacities (kWh)
INDIAN_VEHICLES_BATTERY = {
    "Tata Nexon EV": 40.5,
    "Tata Tiago EV": 24.0,
    "Tata Punch EV": 35.0,
    "MG ZS EV": 50.3,
    "Mahindra XUV400": 39.4,
    "Hyundai Ioniq 5": 72.6,
    "BYD Atto 3": 60.5,
    "Hyundai Kona EV": 39.2,
    "Tesla Model 3": 60.0,
    "BMW i3": 42.2
}

_cached_model = None
_cached_metadata = None

def get_dataset():
    if not os.path.exists(CSV_PATH):
        raise FileNotFoundError(f"Dataset not found at {CSV_PATH}")
    return pd.read_csv(CSV_PATH)

def train_model():
    print(f"[PACE ML] Training model using dataset from {CSV_PATH}...")
    df = get_dataset()
    df_clean = df.dropna(subset=[TARGET]).copy()

    for col in NUM_FEATURES:
        if df_clean[col].isnull().sum() > 0:
            df_clean[col] = df_clean[col].fillna(df_clean[col].median())

    X = df_clean[NUM_FEATURES + CAT_FEATURES]
    y = df_clean[TARGET]

    preprocessor = ColumnTransformer(
        transformers=[
            ('num', StandardScaler(), NUM_FEATURES),
            ('cat', OneHotEncoder(handle_unknown='ignore', sparse_output=False), CAT_FEATURES)
        ]
    )

    pipeline = Pipeline(steps=[
        ('preprocessor', preprocessor),
        ('regressor', RandomForestRegressor(n_estimators=100, random_state=42, n_jobs=-1))
    ])

    pipeline.fit(X, y)
    joblib.dump(pipeline, MODEL_PATH)
    print(f"[PACE ML] Model successfully trained and saved to {MODEL_PATH}")
    return pipeline

def get_model():
    global _cached_model
    if _cached_model is not None:
        return _cached_model

    if os.path.exists(MODEL_PATH):
        try:
            print(f"[PACE ML] Loading existing model from {MODEL_PATH}")
            _cached_model = joblib.load(MODEL_PATH)
            return _cached_model
        except Exception as e:
            print(f"[PACE ML] Error loading model ({e}), retraining...")

    _cached_model = train_model()
    return _cached_model

def get_metadata():
    global _cached_metadata
    if _cached_metadata is not None:
        return _cached_metadata

    df = get_dataset()
    models = list(INDIAN_VEHICLES_BATTERY.keys())
    _cached_metadata = {
        "vehicle_models": models,
        "charger_types": ["CCS2 Dual Gun (120 kW)", "CCS2 Fast Charger (60 kW)", "Type 2 AC (22 kW)", "Type 2 AC (7.4 kW)", "Bharat DC-001 (15 kW)"],
        "locations": ["Chennai", "Coimbatore", "Madurai", "Tiruchirappalli", "Salem", "Bengaluru"],
        "times_of_day": sorted(df['Time of Day'].dropna().unique().tolist()),
        "days_of_week": sorted(df['Day of Week'].dropna().unique().tolist()),
        "user_types": ["Daily Commuter", "Highway Long-Distance", "Fleet Operator", "Casual Driver"],
        "avg_battery_capacity": INDIAN_VEHICLES_BATTERY
    }
    return _cached_metadata

def map_model_feature(vehicle_name: str) -> str:
    # Map Indian vehicles to trained surrogate category for one-hot stability
    if "Nexon" in vehicle_name or "Punch" in vehicle_name:
        return "Hyundai Kona"
    elif "Tiago" in vehicle_name:
        return "BMW i3"
    elif "Ioniq" in vehicle_name or "BYD" in vehicle_name:
        return "Tesla Model 3"
    elif "Mahindra" in vehicle_name or "MG" in vehicle_name:
        return "Chevy Bolt"
    return "Hyundai Kona"

def map_charger_feature(charger_name: str) -> str:
    if "CCS2" in charger_name or "Fast" in charger_name or "120 kW" in charger_name or "60 kW" in charger_name:
        return "DC Fast Charger"
    elif "22 kW" in charger_name or "Level 2" in charger_name or "Type 2" in charger_name:
        return "Level 2"
    return "Level 1"

def predict_session_duration(payload: dict) -> dict:
    model = get_model()
    vehicle = payload.get('vehicle_model', 'Tata Nexon EV')
    charger = payload.get('charger_type', 'CCS2 Fast Charger (60 kW)')
    
    battery_kwh = float(payload.get('battery_capacity_kwh') or INDIAN_VEHICLES_BATTERY.get(vehicle, 40.5))

    row = {
        'Battery Capacity (kWh)': battery_kwh,
        'State of Charge (Start %)': float(payload.get('start_soc', 20.0)),
        'Temperature (°C)': float(payload.get('temperature_c', 31.0)), # India ambient average
        'Vehicle Age (years)': float(payload.get('vehicle_age_years', 2.0)),
        'Vehicle Model': map_model_feature(vehicle),
        'Charging Station Location': 'San Francisco', # Normalized reference location for the model
        'Time of Day': str(payload.get('time_of_day', 'Morning')),
        'Day of Week': str(payload.get('day_of_week', 'Monday')),
        'Charger Type': map_charger_feature(charger),
        'User Type': 'Commuter'
    }

    input_df = pd.DataFrame([row])
    predicted_hours = float(model.predict(input_df)[0])
    
    # Fast 120kW adjustment if dual gun high capacity
    if "120 kW" in charger:
        predicted_hours = predicted_hours * 0.72
    elif "15 kW" in charger:
        predicted_hours = predicted_hours * 1.6

    predicted_hours = max(0.12, predicted_hours)
    total_minutes = round(predicted_hours * 60)

    return {
        "predicted_hours": round(predicted_hours, 2),
        "predicted_minutes": total_minutes,
        "input_features": row
    }
