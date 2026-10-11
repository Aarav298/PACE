import React, { useState, useEffect } from 'react';

export default function EVDurationCalc({
  isOpen,
  onClose,
  station,
  metadata
}) {
  const [vehicleModel, setVehicleModel] = useState('Tata Nexon EV');
  const [chargerType, setChargerType] = useState('CCS2 Fast Charger (60 kW)');
  const [startSoc, setStartSoc] = useState(20);
  const [targetSoc, setTargetSoc] = useState(80);
  const [temperature, setTemperature] = useState(32);
  const [loading, setLoading] = useState(false);
  const [prediction, setPrediction] = useState(null);

  // Sync charger type with station defaults if available
  useEffect(() => {
    if (station && station.charger_types_supported?.length > 0) {
      setChargerType(station.charger_types_supported[0]);
    }
  }, [station]);

  // Run prediction whenever inputs change
  useEffect(() => {
    if (!isOpen) return;

    const runPredict = async () => {
      setLoading(true);
      try {
        const res = await fetch('/api/predict', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            vehicle_model: vehicleModel,
            start_soc: Number(startSoc),
            target_soc: Number(targetSoc),
            charger_type: chargerType,
            temperature_c: Number(temperature),
            location: station ? station.city : 'Chennai',
            station_id: station ? station.id : null
          })
        });
        const data = await res.json();
        setPrediction(data);
      } catch (err) {
        console.error("Prediction API error:", err);
      } finally {
        setLoading(false);
      }
    };

    const timer = setTimeout(runPredict, 200);
    return () => clearTimeout(timer);
  }, [isOpen, vehicleModel, chargerType, startSoc, targetSoc, temperature, station]);

  if (!isOpen) return null;

  const vehicleModels = metadata?.vehicle_models || [
    'Tata Nexon EV', 'Tata Tiago EV', 'Tata Punch EV', 'MG ZS EV', 'Mahindra XUV400', 'Hyundai Ioniq 5', 'BYD Atto 3', 'Hyundai Kona EV'
  ];

  return (
    <div
      style={{
        position: 'fixed',
        top: 0,
        left: 0,
        width: '100vw',
        height: '100vh',
        zIndex: 50,
        background: 'rgba(0, 0, 0, 0.7)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: 20
      }}
    >
      <div
        className="student-panel"
        style={{
          width: 480,
          maxWidth: '100%',
          display: 'flex',
          flexDirection: 'column',
          maxHeight: '90vh'
        }}
      >
        {/* Header */}
        <div style={{ padding: '12px 16px', borderBottom: '1px solid #666', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <div>
            <h2 style={{ fontSize: 15, fontWeight: 'bold', color: '#ddd' }}>
              EV Duration Simulator
            </h2>
            <p style={{ fontSize: 11, color: '#aaa', marginTop: 2 }}>
              {station ? station.name : 'Charging session calculation'}
            </p>
          </div>

          <button
            onClick={onClose}
            className="student-button"
            style={{ padding: '2px 8px', fontSize: 12 }}
          >
            X
          </button>
        </div>

        {/* Body */}
        <div style={{ padding: '16px', overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: 14 }}>
          {/* Inputs Grid */}
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
            <div>
              <label style={{ fontSize: 11, color: '#aaa', display: 'block', marginBottom: 4 }}>
                Vehicle Model:
              </label>
              <select
                value={vehicleModel}
                onChange={e => setVehicleModel(e.target.value)}
                className="student-input"
                style={{ width: '100%' }}
              >
                {vehicleModels.map(m => (
                  <option key={m} value={m} style={{ background: '#222', color: '#ddd' }}>
                    {m}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label style={{ fontSize: 11, color: '#aaa', display: 'block', marginBottom: 4 }}>
                Charger Port:
              </label>
              <select
                value={chargerType}
                onChange={e => setChargerType(e.target.value)}
                className="student-input"
                style={{ width: '100%' }}
              >
                <option value="CCS2 Dual Gun (120 kW)" style={{ background: '#222', color: '#ddd' }}>CCS2 Dual Gun (120 kW)</option>
                <option value="CCS2 Fast Charger (60 kW)" style={{ background: '#222', color: '#ddd' }}>CCS2 Fast Charger (60 kW)</option>
                <option value="Type 2 AC (22 kW)" style={{ background: '#222', color: '#ddd' }}>Type 2 AC (22 kW)</option>
                <option value="Type 2 AC (7.4 kW)" style={{ background: '#222', color: '#ddd' }}>Type 2 AC (7.4 kW)</option>
                <option value="Bharat DC-001 (15 kW)" style={{ background: '#222', color: '#ddd' }}>Bharat DC-001 (15 kW)</option>
              </select>
            </div>
          </div>

          {/* Battery State of Charge Box */}
          <div className="student-card" style={{ padding: '12px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: 12 }}>
              <span style={{ color: '#ddd', fontWeight: 'bold' }}>Battery State of Charge</span>
              <span style={{ color: '#3cc03c', fontWeight: 'bold' }}>
                {startSoc}% to {targetSoc}% (+{targetSoc - startSoc}%)
              </span>
            </div>

            {/* Flat Progress Bar */}
            <div className="student-progress-track" style={{ margin: '10px 0' }}>
              <div
                className="student-progress-fill"
                style={{ width: `${Math.max(0, targetSoc - startSoc)}%`, marginLeft: `${startSoc}%` }}
              />
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
              <div>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11, color: '#aaa' }}>
                  <span>Start SoC:</span>
                  <strong>{startSoc}%</strong>
                </div>
                <input
                  type="range"
                  min="5"
                  max="80"
                  value={startSoc}
                  onChange={e => {
                    const val = Number(e.target.value);
                    setStartSoc(val);
                    if (val >= targetSoc) setTargetSoc(val + 10);
                  }}
                  style={{ width: '100%', marginTop: 4 }}
                />
              </div>

              <div>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11, color: '#aaa' }}>
                  <span>Target SoC:</span>
                  <strong>{targetSoc}%</strong>
                </div>
                <input
                  type="range"
                  min="20"
                  max="100"
                  value={targetSoc}
                  onChange={e => {
                    const val = Number(e.target.value);
                    setTargetSoc(val);
                    if (val <= startSoc) setStartSoc(val - 10);
                  }}
                  style={{ width: '100%', marginTop: 4 }}
                />
              </div>
            </div>
          </div>

          {/* Temperature Setting */}
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', fontSize: 12 }}>
            <span style={{ color: '#aaa' }}>Ambient Temperature: <strong style={{ color: '#ddd' }}>{temperature}°C</strong></span>
            <input
              type="range"
              min="15"
              max="45"
              value={temperature}
              onChange={e => setTemperature(e.target.value)}
              style={{ width: 120 }}
            />
          </div>

          {/* Prediction Result Box */}
          {prediction && (
            <div
              className="student-card"
              style={{ padding: '12px' }}
            >
              <div style={{ fontSize: 11, fontWeight: 'bold', color: '#aaa' }}>
                ESTIMATED TIME
              </div>

              <div style={{ fontSize: 24, fontWeight: 'bold', color: '#ddd', marginTop: 4 }}>
                {prediction.total_estimated_minutes} <span style={{ fontSize: 13, fontWeight: 'normal', color: '#aaa' }}>minutes total</span>
              </div>

              {/* Breakdown */}
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 8, marginTop: 10, paddingTop: 8, borderTop: '1px solid #444' }}>
                <div>
                  <div style={{ fontSize: 11, color: '#aaa' }}>Queue Wait</div>
                  <div style={{ fontSize: 13, fontWeight: 'bold', color: prediction.station_queue_wait_minutes > 0 ? '#e08a00' : '#3cc03c', marginTop: 2 }}>
                    +{prediction.station_queue_wait_minutes}m
                  </div>
                </div>
                <div>
                  <div style={{ fontSize: 11, color: '#aaa' }}>Charging Time</div>
                  <div style={{ fontSize: 13, fontWeight: 'bold', color: '#ddd', marginTop: 2 }}>
                    {prediction.predicted_charge_minutes}m
                  </div>
                </div>
                <div>
                  <div style={{ fontSize: 11, color: '#aaa' }}>Energy Added</div>
                  <div style={{ fontSize: 13, fontWeight: 'bold', color: '#ddd', marginTop: 2 }}>
                    {prediction.energy_needed_kwh} kWh
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
