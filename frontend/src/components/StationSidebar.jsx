import React, { useState } from 'react';

export default function StationSidebar({
  stations,
  selectedStation,
  onSelectStation,
  currentCity,
  onCityChange,
  cities,
  onLocateUser,
  onOpenCalculator,
  onFindBestCharger,
  onRouteToStation
}) {
  const [collapsed, setCollapsed] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [filterType, setFilterType] = useState('ALL'); // ALL, DC_FAST, AVAILABLE_ONLY

  // Filter stations for the list
  const filteredStations = stations.filter(s => {
    const matchesSearch = s.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
                          s.address.toLowerCase().includes(searchQuery.toLowerCase());
    if (!matchesSearch) return false;

    if (filterType === 'DC_FAST') {
      return s.charger_types_supported.some(t => t.includes('CCS2') || t.includes('DC') || t.includes('Fast'));
    }
    if (filterType === 'AVAILABLE_ONLY') {
      return s.available_chargers > 0;
    }
    return true;
  });

  return (
    <div
      style={{
        position: 'absolute',
        top: 16,
        left: 16,
        bottom: 16,
        zIndex: 10,
        display: 'flex',
        alignItems: 'stretch',
        pointerEvents: 'none'
      }}
    >
      {/* Sidebar Panel */}
      <div
        className="student-panel"
        style={{
          width: collapsed ? 0 : 420,
          maxWidth: 'calc(100vw - 32px)',
          overflow: 'hidden',
          display: 'flex',
          flexDirection: 'column',
          pointerEvents: collapsed ? 'none' : 'auto',
          opacity: collapsed ? 0 : 1
        }}
      >
        {/* Header */}
        <div style={{ padding: '14px 16px', borderBottom: '1px solid #666' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <div style={{ display: 'flex', alignItems: 'baseline', gap: 8 }}>
              <span style={{ fontSize: 18, fontWeight: 'bold', color: '#ddd' }}>
                PACE
              </span>
              <span
                style={{
                  fontSize: 11,
                  border: '1px solid #666',
                  color: '#ddd',
                  padding: '1px 5px'
                }}
              >
                AI Queue
              </span>
            </div>

            <button
              onClick={onLocateUser}
              className="student-button"
            >
              Locate
            </button>
          </div>

          <p style={{ fontSize: 12, color: '#aaa', marginTop: 4 }}>
            EV charging stations and queue status
          </p>

          {/* Prominent Smart Dispatch Button */}
          <button
            onClick={onFindBestCharger}
            className="student-button"
            style={{
              width: '100%',
              marginTop: 10,
              padding: '7px 10px',
              background: '#3cc03c',
              color: '#000000',
              fontWeight: 'bold',
              border: '2px outset #55dd55'
            }}
          >
            Find Best Charger (Least Drive + Queue Time)
          </button>

          {/* City Tabs */}
          <div style={{ display: 'flex', gap: 4, marginTop: 12, overflowX: 'auto' }}>
            {cities.map(c => {
              const isSelected = currentCity === c.name;
              return (
                <button
                  key={c.name}
                  onClick={() => onCityChange(c.name)}
                  className={isSelected ? 'student-tab-active' : 'student-tab-default'}
                  style={{ flexShrink: 0 }}
                >
                  {c.name}
                </button>
              );
            })}
          </div>
        </div>

        {/* Content Area */}
        {selectedStation ? (
          /* Detailed Station View */
          <div style={{ flex: 1, overflowY: 'auto', padding: '14px 16px', display: 'flex', flexDirection: 'column', gap: 14 }}>
            <button
              onClick={() => onSelectStation(null)}
              style={{
                background: 'none',
                border: 'none',
                color: '#aaa',
                cursor: 'pointer',
                fontSize: 12,
                textAlign: 'left',
                padding: 0
              }}
            >
              &lt; All stations in {currentCity}
            </button>

            <div>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <span style={{ fontSize: 11, color: '#aaa' }}>
                  {selectedStation.operator || selectedStation.city}
                </span>

                {/* Flat badge */}
                {selectedStation.status_badge === 'AVAILABLE' ? (
                  <span className="badge-free">
                    {selectedStation.available_chargers} Free Bays
                  </span>
                ) : (
                  <span className="badge-busy">
                    {selectedStation.predicted_wait_minutes}m remaining
                  </span>
                )}
              </div>

              <h2 style={{ fontSize: 16, fontWeight: 'bold', marginTop: 4, color: '#ddd' }}>
                {selectedStation.name}
              </h2>
              <p style={{ fontSize: 12, color: '#aaa', marginTop: 2 }}>
                {selectedStation.address}
              </p>
            </div>

            {/* Stat Boxes */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 6 }}>
              <div className="student-card" style={{ padding: '8px 10px' }}>
                <div style={{ fontSize: 11, color: '#aaa' }}>Available</div>
                <div style={{ fontSize: 15, fontWeight: 'bold', color: '#3cc03c', marginTop: 2 }}>
                  {selectedStation.available_chargers}/{selectedStation.total_chargers}
                </div>
              </div>

              <div className="student-card" style={{ padding: '8px 10px' }}>
                <div style={{ fontSize: 11, color: '#aaa' }}>In Line</div>
                <div style={{ fontSize: 15, fontWeight: 'bold', color: selectedStation.queue_count > 0 ? '#e08a00' : '#ddd', marginTop: 2 }}>
                  {selectedStation.queue_count} EV
                </div>
              </div>

              <div className="student-card" style={{ padding: '8px 10px' }}>
                <div style={{ fontSize: 11, color: '#aaa' }}>Est. Wait</div>
                <div style={{ fontSize: 15, fontWeight: 'bold', color: selectedStation.predicted_wait_minutes > 0 ? '#e08a00' : '#3cc03c', marginTop: 2 }}>
                  {selectedStation.predicted_wait_minutes}m
                </div>
              </div>
            </div>

            {/* Charger Bays List */}
            <div>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 6 }}>
                <span style={{ fontSize: 11, fontWeight: 'bold', color: '#aaa' }}>
                  CHARGER BAYS ({selectedStation.chargers.length})
                </span>
                <span style={{ fontSize: 11, color: '#888' }}>
                  Auto-synced
                </span>
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                {selectedStation.chargers.map(charger => (
                  <div
                    key={charger.bay_number}
                    className="student-card"
                    style={{ padding: '8px 10px' }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                      <div style={{ fontSize: 12, color: '#ddd' }}>
                        <strong>Bay {charger.bay_number}</strong>: {charger.charger_type} ({charger.power})
                      </div>

                      {charger.status === 'AVAILABLE' ? (
                        <span className="badge-free">
                          Free
                        </span>
                      ) : (
                        <span className="badge-busy">
                          {charger.remaining_minutes}m remaining
                        </span>
                      )}
                    </div>

                    {charger.status === 'CHARGING' && charger.current_vehicle && (
                      <div style={{ marginTop: 6, paddingTop: 6, borderTop: '1px solid #444' }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11, color: '#aaa' }}>
                          <span>{charger.current_vehicle.model}</span>
                          <span>{charger.current_vehicle.current_soc}% to {charger.current_vehicle.target_soc}%</span>
                        </div>
                        <div className="student-progress-track" style={{ marginTop: 4 }}>
                          <div
                            className="student-progress-fill"
                            style={{ width: `${charger.current_vehicle.current_soc}%` }}
                          />
                        </div>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>

            {/* Waiting Queue List */}
            <div>
              <div style={{ fontSize: 11, fontWeight: 'bold', color: '#aaa', marginBottom: 6 }}>
                LIVE QUEUE ({selectedStation.queue.length})
              </div>

              {selectedStation.queue.length === 0 ? (
                <div className="student-card" style={{ padding: '8px 10px', fontSize: 12, color: '#3cc03c' }}>
                  No queue. Chargers available.
                </div>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                  {selectedStation.queue.map(q => (
                    <div
                      key={q.position}
                      className="student-card"
                      style={{ padding: '6px 10px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', fontSize: 12 }}
                    >
                      <div style={{ color: '#ddd' }}>
                        <span>#{q.position} </span>
                        <span>{q.vehicle_model} </span>
                        <span style={{ color: '#888' }}>({q.desired_type})</span>
                      </div>
                      <span style={{ color: '#e08a00', fontWeight: 'bold' }}>
                        ~{q.estimated_wait_minutes}m wait
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Bottom Action Buttons */}
            <div style={{ display: 'flex', gap: 6, marginTop: 'auto' }}>
              <button
                onClick={() => onRouteToStation(selectedStation)}
                className="student-button"
                style={{ flex: 1, padding: '8px', background: '#3cc03c', color: '#000', fontWeight: 'bold' }}
              >
                Route To Station
              </button>
              <button
                onClick={() => onOpenCalculator(selectedStation)}
                className="student-button"
                style={{ flex: 1, padding: '8px' }}
              >
                Simulate EV
              </button>
            </div>
          </div>
        ) : (
          /* Station List View */
          <div style={{ flex: 1, overflowY: 'auto', padding: '14px 16px', display: 'flex', flexDirection: 'column', gap: 10 }}>
            {/* Search Input */}
            <div>
              <input
                type="text"
                placeholder="Search station or locality..."
                value={searchQuery}
                onChange={e => setSearchQuery(e.target.value)}
                className="student-input"
                style={{ width: '100%' }}
              />
            </div>

            {/* Filter Tabs */}
            <div style={{ display: 'flex', gap: 4 }}>
              {[
                { id: 'ALL', label: 'All' },
                { id: 'DC_FAST', label: 'CCS2 Fast' },
                { id: 'AVAILABLE_ONLY', label: 'Free Now' }
              ].map(f => (
                <button
                  key={f.id}
                  onClick={() => setFilterType(f.id)}
                  className={filterType === f.id ? 'student-tab-active' : 'student-tab-default'}
                  style={{ flex: 1, textAlign: 'center' }}
                >
                  {f.label}
                </button>
              ))}
            </div>

            {/* Station List Cards */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
              {filteredStations.map(station => (
                <div
                  key={station.id}
                  className="student-card"
                  onClick={() => onSelectStation(station)}
                  style={{ padding: '10px 12px', cursor: 'pointer' }}
                >
                  <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between' }}>
                    <div>
                      <div style={{ fontSize: 13, fontWeight: 'bold', color: '#ddd' }}>
                        {station.name}
                      </div>
                      <div style={{ fontSize: 11, color: '#aaa', marginTop: 2 }}>
                        {station.address}
                      </div>
                    </div>

                    {station.status_badge === 'AVAILABLE' ? (
                      <span className="badge-free" style={{ flexShrink: 0, marginLeft: 6 }}>
                        Free
                      </span>
                    ) : (
                      <span className="badge-busy" style={{ flexShrink: 0, marginLeft: 6 }}>
                        ~{station.predicted_wait_minutes}m
                      </span>
                    )}
                  </div>

                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginTop: 6, paddingTop: 6, borderTop: '1px solid #444', fontSize: 11 }}>
                    <div style={{ color: '#aaa' }}>
                      {station.available_chargers}/{station.total_chargers} free | {station.queue_count} queued
                    </div>

                    <div style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          onRouteToStation(station);
                        }}
                        className="student-button"
                        style={{ padding: '2px 8px', fontSize: 11 }}
                      >
                        Route Here
                      </button>
                      <span style={{ color: '#ddd', fontWeight: 'bold' }}>
                        &gt;
                      </span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Collapse Handle */}
      <button
        onClick={() => setCollapsed(!collapsed)}
        style={{
          width: 20,
          height: 36,
          alignSelf: 'center',
          marginLeft: 4,
          background: '#1c1c1c',
          border: '1px solid #666',
          borderRadius: 0,
          color: '#aaa',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          cursor: 'pointer',
          pointerEvents: 'auto',
          fontSize: 12
        }}
        title={collapsed ? 'Expand' : 'Collapse'}
      >
        {collapsed ? '>' : '<'}
      </button>
    </div>
  );
}
