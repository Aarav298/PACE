import React, { useState, useEffect } from 'react';
import MapView from './components/MapView';
import StationSidebar from './components/StationSidebar';
import EVDurationCalc from './components/EVDurationCalc';
import { findOptimalStation, fetchRoadRoute } from './utils/routing';

const DEFAULT_CITIES = [
  { name: 'Chennai', lat: 13.0827, lng: 80.2707, state: 'Tamil Nadu' },
  { name: 'Coimbatore', lat: 11.0168, lng: 76.9558, state: 'Tamil Nadu' },
  { name: 'Madurai', lat: 9.9252, lng: 78.1198, state: 'Tamil Nadu' },
  { name: 'Tiruchirappalli', lat: 10.7905, lng: 78.7047, state: 'Tamil Nadu' },
  { name: 'Salem', lat: 11.6643, lng: 78.1460, state: 'Tamil Nadu' },
  { name: 'Bengaluru', lat: 12.9716, lng: 77.5946, state: 'Karnataka' }
];

export default function App() {
  const [cities, setCities] = useState(DEFAULT_CITIES);
  const [currentCity, setCurrentCity] = useState('Chennai');
  const [centerCoords, setCenterCoords] = useState({ lat: 13.0827, lng: 80.2707 });

  const [stations, setStations] = useState([]);
  const [selectedStation, setSelectedStation] = useState(null);
  // Default user location to current city center so it is immediately draggable
  const [userLocation, setUserLocation] = useState({ lat: 13.0827, lng: 80.2707 });
  const [metadata, setMetadata] = useState(null);

  // Active driving route state
  const [activeRoute, setActiveRoute] = useState(null);
  const [routingLoading, setRoutingLoading] = useState(false);

  // Calculator modal state
  const [isCalcOpen, setIsCalcOpen] = useState(false);
  const [calcStation, setCalcStation] = useState(null);

  // Fetch Cities and Metadata on initial mount
  useEffect(() => {
    fetch('/api/cities')
      .then(r => r.json())
      .then(data => {
        if (Array.isArray(data) && data.length > 0) setCities(data);
      })
      .catch(err => console.error("Could not fetch cities:", err));

    fetch('/api/metadata')
      .then(r => r.json())
      .then(data => setMetadata(data))
      .catch(err => console.error("Could not fetch metadata:", err));
  }, []);

  // Fetch stations whenever currentCity changes
  useEffect(() => {
    fetch(`/api/stations?city=${encodeURIComponent(currentCity)}`)
      .then(r => r.json())
      .then(data => {
        setStations(data.stations || []);
      })
      .catch(err => console.error("Could not fetch stations:", err));
  }, [currentCity]);

  // Handle City Change
  const handleCityChange = (cityName) => {
    setCurrentCity(cityName);
    setSelectedStation(null);
    setActiveRoute(null);
    const targetCity = cities.find(c => c.name.toLowerCase() === cityName.toLowerCase());
    if (targetCity) {
      setCenterCoords({ lat: targetCity.lat, lng: targetCity.lng });
      setUserLocation({ lat: targetCity.lat, lng: targetCity.lng });
    }
  };

  // Handle Geolocation
  const handleLocateUser = () => {
    if ('geolocation' in navigator) {
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          const coords = { lat: pos.coords.latitude, lng: pos.coords.longitude };
          setUserLocation(coords);
          setCenterCoords(coords);
          // If a route was already active, recalculate with fresh GPS
          if (activeRoute && activeRoute.station) {
            handleRouteToStation(activeRoute.station, coords);
          }
        },
        (err) => {
          console.warn("Geolocation permission denied, using city center:", err);
          const target = cities.find(c => c.name === currentCity);
          if (target) {
            const fallback = { lat: target.lat, lng: target.lng };
            setUserLocation(fallback);
            setCenterCoords(fallback);
          }
        }
      );
    }
  };

  // Draggable My EV pin update
  const handleUserLocationChange = async (newCoords) => {
    setUserLocation(newCoords);
    if (activeRoute && activeRoute.station) {
      handleRouteToStation(activeRoute.station, newCoords);
    }
  };

  // Find optimal station (Least Drive Time + Queue Delay)
  const handleFindBestStation = async () => {
    if (!stations || stations.length === 0) return;
    setRoutingLoading(true);

    const optimal = findOptimalStation(userLocation, stations);
    if (optimal && optimal.bestStation) {
      const roadData = await fetchRoadRoute(userLocation, optimal.bestStation);
      setActiveRoute({
        ...roadData,
        station: optimal.bestStation
      });
      setSelectedStation(optimal.bestStation);
    }
    setRoutingLoading(false);
  };

  // Route to a specific station
  const handleRouteToStation = async (station, origin = userLocation) => {
    if (!station) return;
    setRoutingLoading(true);

    const roadData = await fetchRoadRoute(origin, station);
    setActiveRoute({
      ...roadData,
      station
    });
    setSelectedStation(station);
    setRoutingLoading(false);
  };

  // Clear active route
  const handleClearRoute = () => {
    setActiveRoute(null);
  };

  // Open calculator modal
  const handleOpenCalculator = (station = null) => {
    setCalcStation(station);
    setIsCalcOpen(true);
  };

  // Aggregate stats
  const totalBays = stations.reduce((acc, s) => acc + s.total_chargers, 0);
  const freeBays = stations.reduce((acc, s) => acc + s.available_chargers, 0);
  const totalQueued = stations.reduce((acc, s) => acc + s.queue_count, 0);

  return (
    <div style={{ width: '100vw', height: '100vh', position: 'relative', overflow: 'hidden' }}>
      {/* Full-Screen Map Component */}
      <MapView
        stations={stations}
        selectedStation={selectedStation}
        onSelectStation={setSelectedStation}
        userLocation={userLocation}
        onUserLocationChange={handleUserLocationChange}
        centerCoords={centerCoords}
        activeRoute={activeRoute}
        onClearRoute={handleClearRoute}
      />

      {/* Floating Sidebar */}
      <StationSidebar
        stations={stations}
        selectedStation={selectedStation}
        onSelectStation={setSelectedStation}
        currentCity={currentCity}
        onCityChange={handleCityChange}
        cities={cities}
        onLocateUser={handleLocateUser}
        onOpenCalculator={handleOpenCalculator}
        onFindBestCharger={handleFindBestStation}
        onRouteToStation={handleRouteToStation}
      />

      {/* Top Right Live Telemetry Widget */}
      <div
        style={{
          position: 'absolute',
          top: 16,
          right: 16,
          zIndex: 10,
          display: 'flex',
          alignItems: 'center',
          gap: 8,
          pointerEvents: 'auto'
        }}
      >
        <div
          className="student-panel"
          style={{
            padding: '6px 12px',
            fontSize: 13,
            display: 'flex',
            alignItems: 'center',
            gap: 6
          }}
        >
          <span style={{ color: '#aaa' }}>Free Bays:</span>
          <strong style={{ color: '#3cc03c' }}>{freeBays}/{totalBays}</strong>
          <span style={{ color: '#666', margin: '0 4px' }}>|</span>
          <span style={{ color: '#aaa' }}>Queued:</span>
          <strong style={{ color: '#e08a00' }}>{totalQueued}</strong>
        </div>

        {/* Find Best Charger Quick Button */}
        <button
          onClick={handleFindBestStation}
          className="student-button"
          style={{
            background: '#3cc03c',
            color: '#000000',
            fontWeight: 'bold',
            border: '2px outset #55dd55'
          }}
          title="Find optimal station with shortest drive and queue"
        >
          {routingLoading ? 'Routing...' : 'Find Best Charger'}
        </button>

        {/* Simulate EV Button */}
        <button
          onClick={() => handleOpenCalculator(selectedStation)}
          className="student-button"
        >
          Simulate EV
        </button>
      </div>

      {/* ML Prediction Modal */}
      <EVDurationCalc
        isOpen={isCalcOpen}
        onClose={() => setIsCalcOpen(false)}
        station={calcStation}
        metadata={metadata}
      />
    </div>
  );
}
