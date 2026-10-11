import random
from typing import List, Dict, Optional
from backend.model import predict_session_duration

# Center coordinates for Tamil Nadu & South India Cities
CITY_COORDINATES = {
    "Chennai": {"lat": 13.0827, "lng": 80.2707, "state": "Tamil Nadu"},
    "Coimbatore": {"lat": 11.0168, "lng": 76.9558, "state": "Tamil Nadu"},
    "Madurai": {"lat": 9.9252, "lng": 78.1198, "state": "Tamil Nadu"},
    "Tiruchirappalli": {"lat": 10.7905, "lng": 78.7047, "state": "Tamil Nadu"},
    "Salem": {"lat": 11.6643, "lng": 78.1460, "state": "Tamil Nadu"},
    "Bengaluru": {"lat": 12.9716, "lng": 77.5946, "state": "Karnataka"}
}

INDIAN_EV_MODELS = [
    "Tata Nexon EV",
    "Tata Tiago EV",
    "Tata Punch EV",
    "MG ZS EV",
    "Mahindra XUV400",
    "Hyundai Ioniq 5",
    "BYD Atto 3",
    "Hyundai Kona EV"
]

STATION_BLUEPRINTS = [
    # CHENNAI (Core Metro & IT Hubs)
    {
        "id": "Station_CHE_01",
        "name": "Zeon Charging — Phoenix Marketcity",
        "city": "Chennai",
        "address": "Velachery Main Road, Velachery, Chennai, Tamil Nadu 600042",
        "lat": 12.9918,
        "lng": 80.2170,
        "operator": "Zeon Charging",
        "num_chargers": 6
    },
    {
        "id": "Station_CHE_02",
        "name": "Tata Power EZ Charge — Express Avenue",
        "city": "Chennai",
        "address": "Whites Road, Royapettah, Chennai, Tamil Nadu 600014",
        "lat": 13.0587,
        "lng": 80.2642,
        "operator": "Tata Power",
        "num_chargers": 6
    },
    {
        "id": "Station_CHE_03",
        "name": "Relux Electric — OMR IT Corridor Hub",
        "city": "Chennai",
        "address": "Sholinganallur Junction, Rajiv Gandhi Salai (OMR), Chennai, Tamil Nadu 600119",
        "lat": 12.9010,
        "lng": 80.2279,
        "operator": "Relux Electric",
        "num_chargers": 8
    },
    {
        "id": "Station_CHE_04",
        "name": "Jio-bp pulse — Olympia Tech Park",
        "city": "Chennai",
        "address": "Guindy Industrial Estate, Guindy, Chennai, Tamil Nadu 600032",
        "lat": 13.0097,
        "lng": 80.2078,
        "operator": "Jio-bp pulse",
        "num_chargers": 6
    },
    {
        "id": "Station_CHE_05",
        "name": "ChargeZone — Anna Nagar Central",
        "city": "Chennai",
        "address": "2nd Avenue, Near Roundtana, Anna Nagar, Chennai, Tamil Nadu 600040",
        "lat": 13.0850,
        "lng": 80.2120,
        "operator": "ChargeZone",
        "num_chargers": 4
    },
    {
        "id": "Station_CHE_06",
        "name": "Tata Power — T. Nagar Commercial Hub",
        "city": "Chennai",
        "address": "South Boag Road, T. Nagar, Chennai, Tamil Nadu 600017",
        "lat": 13.0418,
        "lng": 80.2341,
        "operator": "Tata Power",
        "num_chargers": 5
    },
    {
        "id": "Station_CHE_07",
        "name": "Zeon Charging — Chennai International Airport",
        "city": "Chennai",
        "address": "Multi-Level Car Parking, GST Road, Meenambakkam, Chennai, Tamil Nadu 600027",
        "lat": 12.9856,
        "lng": 80.1636,
        "operator": "Zeon Charging",
        "num_chargers": 6
    },
    {
        "id": "Station_CHE_08",
        "name": "Relux Supercharger — Koyambedu Metro",
        "city": "Chennai",
        "address": "Jawaharlal Nehru Road, Koyambedu, Chennai, Tamil Nadu 600107",
        "lat": 13.0694,
        "lng": 80.1948,
        "operator": "Relux Electric",
        "num_chargers": 6
    },
    {
        "id": "Station_CHE_09",
        "name": "Kazam EV — DLF Cybercity",
        "city": "Chennai",
        "address": "Mount Poonamallee High Road, Manapakkam, Porur, Chennai, Tamil Nadu 600089",
        "lat": 13.0334,
        "lng": 80.1610,
        "operator": "Kazam EV",
        "num_chargers": 5
    },
    {
        "id": "Station_CHE_10",
        "name": "Tata Power — Adyar Gandhinagar",
        "city": "Chennai",
        "address": "Sardar Patel Road, Adyar, Chennai, Tamil Nadu 600020",
        "lat": 13.0062,
        "lng": 80.2570,
        "operator": "Tata Power",
        "num_chargers": 4
    },
    {
        "id": "Station_CHE_11",
        "name": "ChargeZone — Tambaram GST Highway Hub",
        "city": "Chennai",
        "address": "GST Road, Tambaram Sanatorium, Chennai, Tamil Nadu 600047",
        "lat": 12.9290,
        "lng": 80.1180,
        "operator": "ChargeZone",
        "num_chargers": 6
    },
    {
        "id": "Station_CHE_12",
        "name": "Jio-bp pulse — ECR Coastal Expressway",
        "city": "Chennai",
        "address": "East Coast Road (ECR), Akkarai, Chennai, Tamil Nadu 600119",
        "lat": 12.8980,
        "lng": 80.2480,
        "operator": "Jio-bp pulse",
        "num_chargers": 4
    },
    {
        "id": "Station_CHE_13",
        "name": "Relux EV — Marina Promenade Hub",
        "city": "Chennai",
        "address": "Kamarajar Salai, Santhome, Mylapore, Chennai, Tamil Nadu 600004",
        "lat": 13.0336,
        "lng": 80.2785,
        "operator": "Relux Electric",
        "num_chargers": 4
    },
    {
        "id": "Station_CHE_14",
        "name": "Tata Power — Poonamallee Highway Terminal",
        "city": "Chennai",
        "address": "Bangalore Highway (NH48), Poonamallee, Chennai, Tamil Nadu 600056",
        "lat": 13.0489,
        "lng": 80.1118,
        "operator": "Tata Power",
        "num_chargers": 6
    },

    # COIMBATORE
    {
        "id": "Station_CBE_01",
        "name": "Zeon Charging — Prozone Mall",
        "city": "Coimbatore",
        "address": "Sathy Main Road, Saravanampatti, Coimbatore, Tamil Nadu 641035",
        "lat": 11.0545,
        "lng": 76.9930,
        "operator": "Zeon Charging",
        "num_chargers": 6
    },
    {
        "id": "Station_CBE_02",
        "name": "Tata Power EZ Charge — Fun Republic Mall",
        "city": "Coimbatore",
        "address": "Avinashi Road, Peelamedu, Coimbatore, Tamil Nadu 641004",
        "lat": 11.0280,
        "lng": 77.0010,
        "operator": "Tata Power",
        "num_chargers": 5
    },
    {
        "id": "Station_CBE_03",
        "name": "Relux Electric — Gandhipuram Central",
        "city": "Coimbatore",
        "address": "Cross Cut Road, Gandhipuram, Coimbatore, Tamil Nadu 641012",
        "lat": 11.0176,
        "lng": 76.9674,
        "operator": "Relux Electric",
        "num_chargers": 4
    },
    {
        "id": "Station_CBE_04",
        "name": "ChargeZone — RS Puram DB Road",
        "city": "Coimbatore",
        "address": "Diwan Bahadur Road, RS Puram, Coimbatore, Tamil Nadu 641002",
        "lat": 11.0090,
        "lng": 76.9482,
        "operator": "ChargeZone",
        "num_chargers": 4
    },
    {
        "id": "Station_CBE_05",
        "name": "Jio-bp pulse — Coimbatore Airport Avinashi NH",
        "city": "Coimbatore",
        "address": "Avinashi NH544, Near Airport Junction, Coimbatore, Tamil Nadu 641014",
        "lat": 11.0300,
        "lng": 77.0430,
        "operator": "Jio-bp pulse",
        "num_chargers": 6
    },

    # MADURAI
    {
        "id": "Station_MDU_01",
        "name": "Tata Power — Mattuthavani Bus Hub",
        "city": "Madurai",
        "address": "Integrated Bus Terminus, Mattuthavani, Madurai, Tamil Nadu 625007",
        "lat": 9.9482,
        "lng": 78.1565,
        "operator": "Tata Power",
        "num_chargers": 5
    },
    {
        "id": "Station_MDU_02",
        "name": "Zeon Charging — Milan'Em Mall",
        "city": "Madurai",
        "address": "80 Feet Road, KK Nagar, Madurai, Tamil Nadu 625020",
        "lat": 9.9320,
        "lng": 78.1460,
        "operator": "Zeon Charging",
        "num_chargers": 4
    },
    {
        "id": "Station_MDU_03",
        "name": "Relux Electric — Madurai Bypass Ring Road",
        "city": "Madurai",
        "address": "NH44 Kappalur Bypass, Madurai, Tamil Nadu 625008",
        "lat": 9.8720,
        "lng": 78.0450,
        "operator": "Relux Electric",
        "num_chargers": 6
    },

    # TIRUCHIRAPPALLI (TRICHY)
    {
        "id": "Station_TRY_01",
        "name": "Tata Power — Thillai Nagar Hub",
        "city": "Tiruchirappalli",
        "address": "Main Road, Thillai Nagar, Tiruchirappalli, Tamil Nadu 620018",
        "lat": 10.8250,
        "lng": 78.6870,
        "operator": "Tata Power",
        "num_chargers": 4
    },
    {
        "id": "Station_TRY_02",
        "name": "Relux Electric — Trichy Central Terminal",
        "city": "Tiruchirappalli",
        "address": "Rockins Road, Central Bus Stand, Cantonment, Tiruchirappalli, Tamil Nadu 620001",
        "lat": 10.8030,
        "lng": 78.6850,
        "operator": "Relux Electric",
        "num_chargers": 5
    },
    {
        "id": "Station_TRY_03",
        "name": "Zeon Charging — NH45 Highway Expressway",
        "city": "Tiruchirappalli",
        "address": "Samayapuram Tollway, NH45, Tiruchirappalli, Tamil Nadu 621112",
        "lat": 10.9200,
        "lng": 78.7400,
        "operator": "Zeon Charging",
        "num_chargers": 6
    },

    # SALEM
    {
        "id": "Station_SLM_01",
        "name": "Zeon Charging — Salem NH44 Junction",
        "city": "Salem",
        "address": "Bangalore-Salem Expressway (NH44), Omalur, Salem, Tamil Nadu 636388",
        "lat": 11.7300,
        "lng": 78.0700,
        "operator": "Zeon Charging",
        "num_chargers": 6
    },
    {
        "id": "Station_SLM_02",
        "name": "Tata Power — Fairlands Hub",
        "city": "Salem",
        "address": "Brindavan Road, Fairlands, Salem, Tamil Nadu 636016",
        "lat": 11.6810,
        "lng": 78.1450,
        "operator": "Tata Power",
        "num_chargers": 4
    },

    # BENGALURU (Highway Link to TN)
    {
        "id": "Station_BLR_01",
        "name": "Tata Power EZ Charge — Electronic City",
        "city": "Bengaluru",
        "address": "Hosur Road, Electronic City Phase 1, Bengaluru, Karnataka 560100",
        "lat": 12.8452,
        "lng": 77.6602,
        "operator": "Tata Power",
        "num_chargers": 8
    },
    {
        "id": "Station_BLR_02",
        "name": "Zeon Charging — Hosur Highway Tollway",
        "city": "Bengaluru",
        "address": "Attibele Toll Plaza, NH44 (TN Border), Bengaluru, Karnataka 562107",
        "lat": 12.7820,
        "lng": 77.7710,
        "operator": "Zeon Charging",
        "num_chargers": 6
    },
    {
        "id": "Station_BLR_03",
        "name": "ChargeZone — Koramangala Hub",
        "city": "Bengaluru",
        "address": "80 Feet Road, Koramangala 5th Block, Bengaluru, Karnataka 560095",
        "lat": 12.9352,
        "lng": 77.6245,
        "operator": "ChargeZone",
        "num_chargers": 6
    }
]

_stations_cache = []

def init_stations_from_dataset():
    global _stations_cache
    if _stations_cache:
        return _stations_cache

    # Deterministic seed for consistent simulation across reloads
    random.seed(108)

    stations = []
    for blueprint in STATION_BLUEPRINTS:
        station_id = blueprint["id"]
        city = blueprint["city"]
        num_chargers = blueprint["num_chargers"]

        chargers = []
        occupied_count = 0

        for bay_idx in range(1, num_chargers + 1):
            # Port type allocation tailored to Indian EV infrastructure
            if bay_idx <= 2:
                c_type = "CCS2 Dual Gun (120 kW)"
                power = "120 kW DC"
            elif bay_idx <= 4:
                c_type = "CCS2 Fast Charger (60 kW)"
                power = "60 kW DC"
            elif bay_idx == 5:
                c_type = "Type 2 AC (22 kW)"
                power = "22 kW AC"
            else:
                c_type = "Bharat DC-001 (15 kW)"
                power = "15 kW DC"

            # 60% chance port is actively charging
            is_charging = random.random() < 0.60
            if is_charging:
                occupied_count += 1
                vehicle = random.choice(INDIAN_EV_MODELS)
                start_soc = random.randint(12, 42)
                target_soc = random.choice([80, 85, 90, 100])

                pred = predict_session_duration({
                    "vehicle_model": vehicle,
                    "charger_type": c_type,
                    "location": city,
                    "start_soc": start_soc,
                    "temperature_c": 32.0
                })
                total_min = pred["predicted_minutes"]
                progress_pct = random.uniform(0.2, 0.82)
                rem_min = max(4, int(total_min * (1.0 - progress_pct)))
                current_soc = min(target_soc, int(start_soc + (target_soc - start_soc) * progress_pct))

                chargers.append({
                    "bay_number": bay_idx,
                    "charger_type": c_type,
                    "power": power,
                    "status": "CHARGING",
                    "current_vehicle": {
                        "model": vehicle,
                        "current_soc": current_soc,
                        "target_soc": target_soc
                    },
                    "remaining_minutes": rem_min,
                    "total_duration_minutes": total_min
                })
            else:
                chargers.append({
                    "bay_number": bay_idx,
                    "charger_type": c_type,
                    "power": power,
                    "status": "AVAILABLE",
                    "current_vehicle": None,
                    "remaining_minutes": 0,
                    "total_duration_minutes": 0
                })

        # Calculate Queue Wait Time
        available_count = num_chargers - occupied_count
        queue = []
        if available_count == 0:
            queue_length = random.choice([1, 2, 3, 4])
            sorted_finish = sorted([c["remaining_minutes"] for c in chargers if c["status"] == "CHARGING"])

            for q_idx in range(1, queue_length + 1):
                wait_time = sorted_finish[(q_idx - 1) % len(sorted_finish)] + (8 * ((q_idx - 1) // len(sorted_finish)))
                queue.append({
                    "position": q_idx,
                    "vehicle_model": random.choice(INDIAN_EV_MODELS),
                    "desired_type": random.choice(["CCS2 Fast Charger (60 kW)", "CCS2 Dual Gun (120 kW)"]),
                    "estimated_wait_minutes": wait_time
                })
            predicted_wait_time = queue[-1]["estimated_wait_minutes"] if queue else 0
        else:
            predicted_wait_time = 0

        # Status Badge
        if available_count > 0:
            status_badge = "AVAILABLE"  # Green
        elif predicted_wait_time <= 15:
            status_badge = "MODERATE_WAIT"  # Yellow
        else:
            status_badge = "HIGH_WAIT"  # Red

        station_obj = {
            "id": station_id,
            "name": blueprint["name"],
            "city": city,
            "operator": blueprint["operator"],
            "address": blueprint["address"],
            "lat": blueprint["lat"],
            "lng": blueprint["lng"],
            "total_chargers": num_chargers,
            "available_chargers": available_count,
            "chargers": chargers,
            "queue_count": len(queue),
            "queue": queue,
            "predicted_wait_minutes": predicted_wait_time,
            "status_badge": status_badge,
            "charger_types_supported": list(set(c["charger_type"] for c in chargers))
        }
        stations.append(station_obj)

    _stations_cache = stations
    return _stations_cache

def get_stations(city: Optional[str] = None, charger_type: Optional[str] = None, available_only: bool = False):
    stations = init_stations_from_dataset()
    results = stations

    if isinstance(city, str) and city.lower() != 'all':
        results = [s for s in results if s['city'].lower() == city.lower()]

    if isinstance(charger_type, str) and charger_type.strip():
        results = [s for s in results if any(charger_type.lower() in t.lower() for t in s['charger_types_supported'])]

    if available_only is True:
        results = [s for s in results if s['available_chargers'] > 0]

    return results


def get_station_by_id(station_id: str):
    stations = init_stations_from_dataset()
    for s in stations:
        if s["id"] == station_id:
            return s
    return None
