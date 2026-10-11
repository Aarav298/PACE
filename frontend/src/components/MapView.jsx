import React, { useEffect, useRef } from 'react';
import L from 'leaflet';

export default function MapView({
  stations,
  selectedStation,
  onSelectStation,
  userLocation,
  onUserLocationChange,
  centerCoords,
  activeRoute,
  onClearRoute,
  zoomLevel = 13
}) {
  const mapContainerRef = useRef(null);
  const mapInstanceRef = useRef(null);
  const markersRef = useRef([]);
  const userMarkerRef = useRef(null);
  const routePolylineRef = useRef(null);

  // Initialize Map
  useEffect(() => {
    if (!mapContainerRef.current || mapInstanceRef.current) return;

    const map = L.map(mapContainerRef.current, {
      center: [centerCoords.lat, centerCoords.lng],
      zoom: zoomLevel,
      zoomControl: false,
      attributionControl: false
    });

    // CARTO Basemaps Integration (Dark Matter)
    const cartoApiKey = import.meta.env.VITE_MAP_API_KEY;
    const mapboxToken = import.meta.env.VITE_MAPBOX_ACCESS_TOKEN;
    const customTileUrl = import.meta.env.VITE_MAP_TILE_URL;

    let tileUrl = 'https://{s}.basemaps.cartocdn.com/rastertiles/dark_all/{z}/{x}/{y}{r}.png';
    let tileOptions = {
      maxZoom: 19,
      subdomains: 'abcd',
      attribution: '&copy; CARTO &copy; OpenStreetMap'
    };

    if (cartoApiKey && cartoApiKey !== 'your_map_api_key_here') {
      tileUrl = `https://{s}.basemaps.cartocdn.com/rastertiles/dark_all/{z}/{x}/{y}{r}.png?key=${cartoApiKey}`;
    }

    if (mapboxToken && mapboxToken !== 'pk.your_mapbox_token_here') {
      tileUrl = `https://api.mapbox.com/styles/v1/mapbox/navigation-night-v1/tiles/{z}/{x}/{y}?access_token=${mapboxToken}`;
      tileOptions = { maxZoom: 19, tileSize: 512, zoomOffset: -1 };
    } else if (customTileUrl) {
      tileUrl = customTileUrl;
    }

    L.tileLayer(tileUrl, tileOptions).addTo(map);

    L.control.zoom({ position: 'bottomright' }).addTo(map);

    mapInstanceRef.current = map;

    return () => {
      map.remove();
      mapInstanceRef.current = null;
    };
  }, []);

  // Update Center when city changes
  useEffect(() => {
    if (!mapInstanceRef.current || !centerCoords || activeRoute) return;
    mapInstanceRef.current.flyTo([centerCoords.lat, centerCoords.lng], zoomLevel, {
      duration: 1.0
    });
  }, [centerCoords, zoomLevel, activeRoute]);

  // Update Draggable User Location Pin
  useEffect(() => {
    if (!mapInstanceRef.current) return;

    if (userMarkerRef.current) {
      userMarkerRef.current.remove();
      userMarkerRef.current = null;
    }

    if (userLocation) {
      const userIcon = L.divIcon({
        className: 'user-pin-wrapper',
        html: `<div class="user-gps-dot" title="Drag to test route from another spot"></div>`,
        iconSize: [14, 14],
        iconAnchor: [7, 7]
      });

      const marker = L.marker([userLocation.lat, userLocation.lng], {
        icon: userIcon,
        draggable: true
      })
        .addTo(mapInstanceRef.current)
        .bindTooltip("My EV (Drag to move)", { direction: 'top', offset: [0, -8] });

      marker.on('dragend', (e) => {
        const pos = e.target.getLatLng();
        if (onUserLocationChange) {
          onUserLocationChange({ lat: pos.lat, lng: pos.lng });
        }
      });

      userMarkerRef.current = marker;
    }
  }, [userLocation]);

  // Render Station Markers
  useEffect(() => {
    if (!mapInstanceRef.current) return;

    // Clear old markers
    markersRef.current.forEach(m => m.remove());
    markersRef.current = [];

    stations.forEach(station => {
      const isSelected = selectedStation?.id === station.id;
      const displayVal = station.available_chargers > 0 ? station.available_chargers : `${station.predicted_wait_minutes}m`;

      const iconHtml = `
        <div class="custom-station-pin ${isSelected ? 'selected' : ''}">
          <div class="student-marker-circle ${station.available_chargers === 0 ? 'marker-wait' : ''}">
            <span>${displayVal}</span>
          </div>
        </div>
      `;

      const customIcon = L.divIcon({
        className: 'station-icon',
        html: iconHtml,
        iconSize: [32, 32],
        iconAnchor: [16, 16]
      });

      const marker = L.marker([station.lat, station.lng], { icon: customIcon })
        .addTo(mapInstanceRef.current)
        .on('click', () => {
          onSelectStation(station);
          if (!activeRoute) {
            mapInstanceRef.current.panTo([station.lat, station.lng], { animate: true, duration: 0.5 });
          }
        });

      marker.bindTooltip(`
        <div style="font-family: Arial, sans-serif; background: #1c1c1c; border: 1px solid #666; color: #ddd; padding: 4px 8px; font-size: 12px;">
          <div style="font-weight: bold;">${station.name}</div>
          <div style="font-size: 11px; margin-top: 2px;">
            ${station.available_chargers > 0 ? `<span style="color: #3cc03c;">${station.available_chargers} free bays</span>` : `<span style="color: #e08a00;">~${station.predicted_wait_minutes}m wait</span>`}
          </div>
        </div>
      `, { offset: [0, -12], direction: 'top' });

      markersRef.current.push(marker);
    });
  }, [stations, selectedStation, activeRoute]);

  // Draw Active Driving Route Polyline
  useEffect(() => {
    if (!mapInstanceRef.current) return;

    if (routePolylineRef.current) {
      routePolylineRef.current.remove();
      routePolylineRef.current = null;
    }

    if (activeRoute && activeRoute.coordinates && activeRoute.coordinates.length > 0) {
      const poly = L.polyline(activeRoute.coordinates, {
        color: '#3cc03c',
        weight: 4,
        opacity: 0.95
      }).addTo(mapInstanceRef.current);

      routePolylineRef.current = poly;
      mapInstanceRef.current.fitBounds(poly.getBounds(), { padding: [70, 70] });
    }
  }, [activeRoute]);

  return (
    <div style={{ width: '100vw', height: '100vh', position: 'absolute', top: 0, left: 0, zIndex: 1 }}>
      {/* Map Container */}
      <div ref={mapContainerRef} style={{ width: '100%', height: '100%' }} />

      {/* Route Info Box Banner (Crude Student Style) */}
      {activeRoute && (
        <div
          className="student-panel"
          style={{
            position: 'absolute',
            top: 16,
            left: '50%',
            transform: 'translateX(-50%)',
            zIndex: 10,
            padding: '8px 14px',
            display: 'flex',
            alignItems: 'center',
            gap: 16,
            maxWidth: 'calc(100vw - 32px)'
          }}
        >
          <div>
            <div style={{ fontSize: 13, fontWeight: 'bold', color: '#ddd' }}>
              ROUTE TO: {activeRoute.station.name}
            </div>
            <div style={{ fontSize: 12, color: '#aaa', marginTop: 2 }}>
              Distance: <strong style={{ color: '#ddd' }}>{activeRoute.distanceKm} km</strong> | Drive Time: <strong style={{ color: '#ddd' }}>{activeRoute.durationMin} min</strong> | Queue: <strong style={{ color: activeRoute.station.predicted_wait_minutes > 0 ? '#e08a00' : '#3cc03c' }}>{activeRoute.station.predicted_wait_minutes} min</strong> | Total: <strong style={{ color: '#3cc03c' }}>{Number(activeRoute.durationMin) + Number(activeRoute.station.predicted_wait_minutes)} min</strong>
            </div>
          </div>

          <button
            onClick={onClearRoute}
            className="student-button"
            style={{ padding: '3px 8px', fontSize: 11, flexShrink: 0 }}
          >
            Clear Route
          </button>
        </div>
      )}
    </div>
  );
}
