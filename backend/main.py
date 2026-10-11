import os
from fastapi import FastAPI, HTTPException, Query
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field
from typing import Optional, List

from backend.model import predict_session_duration, get_metadata, get_model
from backend.queue_engine import get_stations, get_station_by_id, CITY_COORDINATES

app = FastAPI(
    title="PACE EV Charging & Queue Prediction API",
    description="Full-stack AI-driven charging duration & queue prediction platform",
    version="1.0.0"
)

# Enable CORS for development
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

class PredictionRequest(BaseModel):
    vehicle_model: str = Field(default="Tesla Model 3")
    start_soc: float = Field(default=20.0, ge=0.0, le=100.0)
    target_soc: float = Field(default=80.0, ge=0.0, le=100.0)
    battery_capacity_kwh: Optional[float] = Field(default=None)
    charger_type: str = Field(default="DC Fast Charger")
    location: str = Field(default="San Francisco")
    temperature_c: float = Field(default=22.0)
    vehicle_age_years: float = Field(default=2.0)
    time_of_day: str = Field(default="Morning")
    day_of_week: str = Field(default="Monday")
    user_type: str = Field(default="Commuter")
    station_id: Optional[str] = Field(default=None)

@app.on_event("startup")
async def startup_event():
    print("[PACE API] Initializing Model & Data Engine...")
    get_model()
    get_metadata()
    print("[PACE API] Initialization Complete.")

@app.get("/api/health")
def health():
    return {"status": "ok", "service": "PACE EV API"}

@app.get("/api/cities")
def list_cities():
    return [{"name": city, **coords} for city, coords in CITY_COORDINATES.items()]

@app.get("/api/metadata")
def metadata():
    return get_metadata()

@app.get("/api/stations")
def list_stations(
    city: Optional[str] = Query(None, description="City filter (e.g. San Francisco)"),
    charger_type: Optional[str] = Query(None, description="Charger type filter"),
    available_only: bool = Query(False, description="Filter for stations with free chargers")
):
    stations = get_stations(city=city, charger_type=charger_type, available_only=available_only)
    return {
        "count": len(stations),
        "stations": stations
    }

@app.get("/api/stations/{station_id}")
def station_detail(station_id: str):
    station = get_station_by_id(station_id)
    if not station:
        raise HTTPException(status_code=404, detail="Station not found")
    return station

@app.post("/api/predict")
def predict(req: PredictionRequest):
    meta = get_metadata()
    battery_cap = req.battery_capacity_kwh
    if battery_cap is None:
        battery_cap = meta["avg_battery_capacity"].get(req.vehicle_model, 65.0)

    # Scale charging duration proportionally if target_soc is not 100%
    # The ML model was trained on session duration from start_soc to full/end SoC
    raw_pred = predict_session_duration({
        "vehicle_model": req.vehicle_model,
        "battery_capacity_kwh": battery_cap,
        "start_soc": req.start_soc,
        "temperature_c": req.temperature_c,
        "vehicle_age_years": req.vehicle_age_years,
        "location": req.location,
        "time_of_day": req.time_of_day,
        "day_of_week": req.day_of_week,
        "charger_type": req.charger_type,
        "user_type": req.user_type
    })

    soc_diff = max(5.0, req.target_soc - req.start_soc)
    # Baseline ratio assuming average session in dataset charged ~50-60% SoC
    soc_scale_factor = soc_diff / 55.0
    adjusted_minutes = max(8, round(raw_pred["predicted_minutes"] * soc_scale_factor))
    adjusted_hours = round(adjusted_minutes / 60.0, 2)

    # Energy needed estimate (kWh)
    energy_kwh = round((soc_diff / 100.0) * battery_cap, 2)

    # If linked to a specific station, add station queue wait time
    station_wait = 0
    if req.station_id:
        station = get_station_by_id(req.station_id)
        if station:
            station_wait = station.get("predicted_wait_minutes", 0)

    total_trip_minutes = station_wait + adjusted_minutes

    return {
        "vehicle_model": req.vehicle_model,
        "charger_type": req.charger_type,
        "start_soc": req.start_soc,
        "target_soc": req.target_soc,
        "energy_needed_kwh": energy_kwh,
        "predicted_charge_minutes": adjusted_minutes,
        "predicted_charge_hours": adjusted_hours,
        "station_queue_wait_minutes": station_wait,
        "total_estimated_minutes": total_trip_minutes
    }
