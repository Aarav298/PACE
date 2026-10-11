// Haversine formula to compute distance in km
export function getDistanceKm(lat1, lon1, lat2, lon2) {
  const R = 6371; // Earth's radius in km
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLon = ((lon2 - lon1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return Number((R * c).toFixed(2));
}

// Find the station that minimizes (Drive Time + Queue Delay)
export function findOptimalStation(userLocation, stations) {
  if (!userLocation || !stations || stations.length === 0) return null;

  let bestStation = null;
  let minTotalTime = Infinity;
  let bestMetrics = null;

  stations.forEach(st => {
    const distKm = getDistanceKm(userLocation.lat, userLocation.lng, st.lat, st.lng);
    // Average urban speed ~ 30 km/h -> ~ 2 min/km + 2 min buffer
    const estDriveMin = Math.max(3, Math.round((distKm / 30) * 60) + 2);
    const queueDelay = st.predicted_wait_minutes || 0;
    const totalTime = estDriveMin + queueDelay;

    if (totalTime < minTotalTime) {
      minTotalTime = totalTime;
      bestStation = st;
      bestMetrics = {
        distanceKm: distKm,
        estDriveMin,
        queueDelay,
        totalTime
      };
    }
  });

  return { bestStation, ...bestMetrics };
}

// Fetch real driving route from OSRM
export async function fetchRoadRoute(startCoords, destCoords) {
  const fallbackLine = [
    [startCoords.lat, startCoords.lng],
    [destCoords.lat, destCoords.lng]
  ];
  const directDist = getDistanceKm(startCoords.lat, startCoords.lng, destCoords.lat, destCoords.lng);
  const directDriveMin = Math.max(4, Math.round((directDist / 30) * 60) + 2);

  try {
    const url = `https://router.project-osrm.org/route/v1/driving/${startCoords.lng},${startCoords.lat};${destCoords.lng},${destCoords.lat}?overview=full&geometries=geojson`;
    const res = await fetch(url, { signal: AbortSignal.timeout(5000) });
    const data = await res.json();

    if (data.code === 'Ok' && data.routes && data.routes.length > 0) {
      const r = data.routes[0];
      // Convert [lng, lat] GeoJSON to [lat, lng] Leaflet format
      const latLngs = r.geometry.coordinates.map(([lng, lat]) => [lat, lng]);
      return {
        coordinates: latLngs,
        distanceKm: (r.distance / 1000).toFixed(1),
        durationMin: Math.max(3, Math.round(r.duration / 60))
      };
    }
  } catch (err) {
    console.warn("OSRM routing unavailable, using direct path fallback:", err);
  }

  // Graceful fallback
  return {
    coordinates: fallbackLine,
    distanceKm: directDist.toFixed(1),
    durationMin: directDriveMin
  };
}
