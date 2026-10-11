# PACE — EV Charging Duration & Live Queue Prediction Platform

**PACE** (Predictive Analytics & Charging Estimator) is a full-stack, AI-driven Electric Vehicle (EV) charging intelligence platform designed to eliminate EV queue anxiety and optimize charging station turnaround times.

The platform integrates a trained **Scikit-Learn Machine Learning Pipeline** for predicting charging durations with a **dynamic multi-charger station queue simulation engine**, an **interactive Leaflet map with CARTO Basemaps**, and a **smart road dispatch routing engine** powered by OSRM.

---

## 1. Executive Summary & Problem Statement

### The Problem
- **Unpredictable Wait Times**: EV drivers cannot accurately predict how long cars plugged in before them will take to charge, leading to congestion and delays.
- **Queue Invisibility**: Traditional charging apps only display whether a station is "busy" or "available", omitting crucial queue length and remaining session duration data.
- **Suboptimal Routing**: Drivers often navigate to the physically closest station only to find all bays occupied with long queues, whereas a slightly further station might have open bays or shorter wait times.

### The PACE Solution
1. **Machine Learning Duration Forecasting**: Predicts exact session completion times based on pre-session features (battery capacity, starting State of Charge [SoC], ambient temperature, vehicle model, and charger type).
2. **Multi-Bay Station & Queue Simulation**: Models stations with 4 to 8 bays (CCS2 Fast Chargers, Type 2 AC, Bharat DC-001) with live vehicle progress tracking and dynamic queue clearance countdowns.
3. **Smart Dispatch Highway & City Routing**: Dispatches drivers to the optimal station that minimizes the combined sum of driving travel time and queue delay:
   $$\text{Total Time to Plug In} = \text{Driving Travel Time} + \text{Predicted Station Queue Delay}$$

---

## 2. System Architecture

```mermaid
flowchart TD
    subgraph Frontend ["Frontend (React + Vite + Leaflet)"]
        UI["Map & Sidebar Dashboard"]
        Calc["EV Duration Predictor Modal"]
        Router["Smart Dispatch Engine (routing.js)"]
        Leaflet["Leaflet Interactive Map (CARTO Dark Matter)"]
    end

    subgraph External ["External Services"]
        CARTO["CARTO Basemaps Raster API"]
        OSRM["OSRM Public Driving Router API"]
    end

    subgraph Backend ["Backend (FastAPI + Python)"]
        API["FastAPI REST Endpoints (main.py)"]
        QueueEng["Queue & Multi-Bay Engine (queue_engine.py)"]
        MLEng["ML Prediction Model (model.py)"]
    end

    subgraph Storage ["Artifacts & Data"]
        CSV[("ev_charging_patterns.csv")]
        ModelFile[("pace_duration_model_v1.joblib")]
    end

    %% Connections
    UI <--> Leaflet
    Leaflet <--> CARTO
    Router <--> OSRM
    UI <--> API
    Calc <--> API
    API <--> QueueEng
    API <--> MLEng
    QueueEng <--> MLEng
    MLEng <--> ModelFile
    MLEng -.->|Train if missing| CSV
```

### Architectural Tiers

1. **Client Tier (`frontend/`)**:
   - Single Page Application built with **React** and bundled via **Vite**.
   - Custom unrefined, flat UI design (neutral greys `#1c1c1c`, `#2b2b2b`, flat green `#2e9e2e`, flat orange `#e08a00`, square corners, no glow or shadows).
   - **Leaflet.js** map container consuming **CARTO Dark Matter** tiles.
   - Client-side optimization and road routing using OSRM.

2. **API Tier (`backend/main.py`)**:
   - Asynchronous **FastAPI** application exposing REST endpoints.
   - CORS middleware configured for hot-reloading development.
   - Pydantic models for request validation and type safety.

3. **Simulation & Queue Engine (`backend/queue_engine.py`)**:
   - Manages charging hubs across Tamil Nadu and South India (Chennai, Coimbatore, Madurai, Tiruchirappalli, Salem, Bengaluru).
   - Simulates port-by-port bays with active vehicle states, current SoC %, and queue countdowns.

4. **Machine Learning Tier (`backend/model.py`)**:
   - Encapsulates Scikit-Learn `Pipeline` containing `ColumnTransformer` (StandardScaler + OneHotEncoder) and a `RandomForestRegressor`.
   - Serialized as `pace_duration_model_v1.joblib` for sub-millisecond inference.

---

## 3. Project Directory & File Structure

```
PACE/
├── backend/                                # Python FastAPI Backend
│   ├── __init__.py
│   ├── main.py                             # FastAPI server & route handlers
│   ├── model.py                            # ML model loader, trainer & inference pipeline
│   ├── queue_engine.py                     # Multi-bay stations & live queue simulation
│   ├── requirements.txt                    # Python package dependencies
│   └── pace_duration_model_v1.joblib       # Serialized Random Forest model artifact
│
├── frontend/                               # React + Vite Frontend
│   ├── src/
│   │   ├── components/
│   │   │   ├── MapView.jsx                 # Fullscreen Leaflet map, pins & route line
│   │   │   ├── StationSidebar.jsx          # Left panel with station list, bays & queues
│   │   │   └── EVDurationCalc.jsx          # "Simulate EV" calculation dialog
│   │   ├── utils/
│   │   │   └── routing.js                  # OSRM road router & dispatch optimizer
│   │   ├── App.jsx                         # Main application state & layout coordinator
│   │   ├── index.css                       # Neutral student design system styling
│   │   └── main.jsx                        # React root entry point
│   ├── index.html                          # HTML wrapper with fonts & Leaflet assets
│   ├── package.json                        # Frontend scripts & dependencies
│   └── vite.config.js                      # Vite config with /api proxy & envDir
│
├── .env                                    # Local environment variables (ports, API keys)
├── .env.example                            # Template environment file
├── env.example                             # Secondary template copy
├── .gitignore                              # Git exclusion rules (node_modules, .venv, caches)
├── package.json                            # Root scripts for unified "npm run dev"
├── package-lock.json                       # Root lockfile
├── ev_charging_patterns.csv                # Primary EV session training dataset
├── PACE_ML_Training.ipynb                  # Original Jupyter Notebook for research & EDA
└── README.md                               # Project documentation (this file)
```

---

## 4. How the Project Works Step-by-Step

### Step 1: Model Startup & Auto-Training
When the FastAPI backend starts up:
1. `backend/model.py` checks for the presence of `backend/pace_duration_model_v1.joblib`.
2. If the model file is not found, it automatically reads `ev_charging_patterns.csv`, extracts the pre-session features, fits the Scikit-Learn `RandomForestRegressor`, and dumps the trained pipeline to disk.
3. If already present, it loads the model into memory in under 50ms.

### Step 2: Station Hub & Bay Generation
1. `backend/queue_engine.py` initializes real charging station hubs across key locations in Tamil Nadu:
   - **Chennai (14 Hubs)**: Phoenix Marketcity (Velachery), Express Avenue (Royapettah), OMR IT Corridor (Sholinganallur), Olympia Tech Park (Guindy), Anna Nagar Central, T. Nagar, Airport Multi-Level, Koyambedu Metro, etc.
   - **Coimbatore (5 Hubs)**: Prozone Mall, Fun Republic Mall, Gandhipuram, RS Puram, Airport NH544.
   - **Madurai (3 Hubs)**: Mattuthavani Bus Hub, Milan'Em Mall, Ring Road Bypass.
   - **Trichy (3 Hubs)**: Thillai Nagar, Central Terminal, Samayapuram NH45 Toll.
   - **Salem (2 Hubs)**: Omalur NH44 Expressway, Fairlands Hub.
   - **Bengaluru (3 Hubs)**: Electronic City, Attibele Border Toll, Koramangala.
2. For each station, 4 to 8 bays are allocated with realistic Indian charger types:
   - `CCS2 Dual Gun (120 kW DC)`
   - `CCS2 Fast Charger (60 kW DC)`
   - `Type 2 AC (22 kW AC)`
   - `Type 2 AC (7.4 kW AC)`
   - `Bharat DC-001 (15 kW DC)`
3. For occupied bays, the ML model predicts session durations for active vehicles (**Tata Nexon EV**, **Tiago EV**, **Punch EV**, **MG ZS EV**, **Mahindra XUV400**, **Hyundai Ioniq 5**, **BYD Atto 3**).
4. For full stations, vehicles are assigned to a queue, and clearance wait times are calculated based on the earliest bay opening.

### Step 3: Frontend Map & Live Dashboard Rendering
1. On page load, `App.jsx` requests `/api/cities`, `/api/metadata`, and `/api/stations?city=Chennai`.
2. `MapView.jsx` renders the CARTO Dark Matter map centered on Chennai with custom flat markers:
   - **Flat Green Circles (`#2e9e2e`)**: Stations with free bays, displaying available port count.
   - **Flat Orange Circles (`#e08a00`)**: Fully occupied stations, displaying queue wait time in minutes (e.g. `12m`).
3. The user's **"My EV"** marker is initialized (defaults to current GPS or Central Chennai). The marker is **draggable**, allowing users to test routes from any neighborhood.

### Step 4: ML Duration Estimation ("Simulate EV")
1. The user clicks **Simulate EV** (from the top bar or inside any station).
2. The user selects their EV model, target charger type, ambient temperature, and adjusts the start/target SoC sliders (e.g. 20% to 80%).
3. The frontend sends a `POST` request to `/api/predict`.
4. The model returns:
   - Charging duration in hours and minutes.
   - Energy required in kWh.
   - Station queue delay (if linked to a specific station).
   - Total trip time (Queue delay + Charging time).

### Step 5: Smart Charger Dispatch & Road Routing
1. The user clicks **"Find Best Charger"** (or **"Route Here"** on any station).
2. The optimization algorithm (`frontend/src/utils/routing.js`) calculates the optimal station that minimizes:
   $$\text{Total Time} = \text{Driving Travel Time} + \text{Queue Delay}$$
3. The client calls the **OSRM** public routing engine to fetch the exact turn-by-turn road polyline between the user's EV and the target station.
4. The map automatically draws the road path line (`#3cc03c`) and displays a top summary banner with:
   - Destination name
   - Real road distance (e.g. `8.4 km`)
   - Travel time (e.g. `19 min`)
   - Queue wait time
   - Total time to plug in

---

## 5. Machine Learning Pipeline Details

### Features
| Feature | Type | Preprocessing | Description |
|---|---|---|---|
| `Battery Capacity (kWh)` | Numerical | `StandardScaler` | Total vehicle battery pack capacity |
| `State of Charge (Start %)` | Numerical | `StandardScaler` | Battery % at the start of the charging session |
| `Temperature (°C)` | Numerical | `StandardScaler` | Ambient temperature |
| `Vehicle Age (years)` | Numerical | `StandardScaler` | Age of vehicle / battery degradation factor |
| `Vehicle Model` | Categorical | `OneHotEncoder` | Vehicle make & model |
| `Charging Station Location` | Categorical | `OneHotEncoder` | City / regional market identifier |
| `Time of Day` | Categorical | `OneHotEncoder` | Morning, Afternoon, Evening, Night |
| `Day of Week` | Categorical | `OneHotEncoder` | Day of the week |
| `Charger Type` | Categorical | `OneHotEncoder` | DC Fast, Level 2, Level 1 |
| `User Type` | Categorical | `OneHotEncoder` | Commuter, Long-Distance Traveler, Casual |

### Target
- **`Charging Duration (hours)`**: Continuous regression target.

### Pipeline Architecture
```python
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
```

---

## 6. API Reference

### `GET /api/health`
Returns backend health status.
```json
{
  "status": "ok",
  "service": "PACE EV API"
}
```

### `GET /api/cities`
Returns supported cities and their central geographical coordinates.

### `GET /api/metadata`
Returns vehicle model battery capacities, supported charger types, and categorical presets.

### `GET /api/stations`
Query parameters:
- `city` (string, optional): Filter by city name (e.g. `Chennai`, `Coimbatore`).
- `charger_type` (string, optional): Filter by charger type (e.g. `CCS2`, `DC Fast`).
- `available_only` (boolean, optional): Return only stations with $\ge 1$ free bay.

### `GET /api/stations/{station_id}`
Returns port-by-port bay statuses and real-time waiting queue for a specific station.

### `POST /api/predict`
Calculates charging duration and queue ETA for a given EV.
**Request Body**:
```json
{
  "vehicle_model": "Tata Nexon EV",
  "start_soc": 15.0,
  "target_soc": 85.0,
  "charger_type": "CCS2 Dual Gun (120 kW)",
  "temperature_c": 32.0,
  "location": "Chennai",
  "station_id": "Station_CHE_01"
}
```
**Response**:
```json
{
  "vehicle_model": "Tata Nexon EV",
  "charger_type": "CCS2 Dual Gun (120 kW)",
  "start_soc": 15.0,
  "target_soc": 85.0,
  "energy_needed_kwh": 28.35,
  "predicted_charge_minutes": 117,
  "predicted_charge_hours": 1.95,
  "station_queue_wait_minutes": 0,
  "total_estimated_minutes": 117
}
```

---

## 7. Setup & Installation Guide

### Prerequisites
- **Node.js**: v18.0.0 or higher
- **npm**: v9.0.0 or higher
- **Python**: v3.10 or higher with `venv` support

### Installation

1. **Clone the repository**:
   ```bash
   git clone <repo-url>
   cd PACE
   ```

2. **Configure Environment Variables**:
   Copy the example environment file:
   ```bash
   cp env.example .env
   ```
   Add your CARTO Basemaps API key in `.env` if you have one:
   ```env
   VITE_MAP_API_KEY=your_carto_key_here
   ```

3. **Install Dependencies**:
   - Python Backend:
     ```bash
     python3 -m venv .venv
     source .venv/bin/activate
     pip install -r backend/requirements.txt
     ```
   - Frontend:
     ```bash
     cd frontend
     npm install
     cd ..
     ```
   - Root (Concurrently runner):
     ```bash
     npm install
     ```

### Running the Application

Start both the FastAPI backend and Vite frontend simultaneously:
```bash
npm run dev
```

- **Frontend Application**: `http://localhost:5173/`
- **FastAPI Documentation (Swagger UI)**: `http://localhost:8000/docs`
- **FastAPI OpenAPI JSON**: `http://localhost:8000/openapi.json`
