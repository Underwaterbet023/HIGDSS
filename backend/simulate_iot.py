import time
import requests
import random
from datetime import datetime

API_URL = "http://localhost:8000/api/telemetry"

stations = ["GW001", "GW002", "GW003", "GW004", "GW005", "GW006", "GW007", "GW008", "GW009", "GW010"]

# Base values to fluctuate around
station_bases = {
    "GW001": {"wl": 14.36, "temp": 32.1, "ph": 7.2, "tds": 320},
    "GW002": {"wl": 10.12, "temp": 35.6, "ph": 7.1, "tds": 450}, # Critical low water
    "GW003": {"wl": 14.12, "temp": 28.9, "ph": 7.0, "tds": 310},
    "GW004": {"wl": 13.75, "temp": 30.2, "ph": 7.3, "tds": 280},
    "GW005": {"wl": 13.91, "temp": 29.1, "ph": 7.4, "tds": 260},
    "GW006": {"wl": 15.33, "temp": 27.4, "ph": 7.1, "tds": 270},
    "GW007": {"wl": 18.45, "temp": 21.2, "ph": 7.5, "tds": 150}, # Mountain region (Hamirpur)
    "GW008": {"wl": 9.22,  "temp": 33.4, "ph": 6.8, "tds": 820}, # Delhi (Critical, high TDS)
    "GW009": {"wl": 16.78, "temp": 29.8, "ph": 7.8, "tds": 520},
    "GW010": {"wl": 12.05, "temp": 30.5, "ph": 7.2, "tds": 380}
}

print("Starting ESP32 IoT Station Simulator...")
print("Target API: " + API_URL)
print("Press Ctrl+C to stop.\n")

try:
    while True:
        # Choose a random station to report
        station_id = random.choice(stations)
        base = station_bases[station_id]
        
        # Calculate fluctuating readings
        wl = round(base["wl"] + random.uniform(-0.05, 0.05), 2)
        # Update base slightly so it wanders over time (Random Walk)
        base["wl"] = wl
        
        temp = round(base["temp"] + random.uniform(-0.2, 0.2), 1)
        ph = round(base["ph"] + random.uniform(-0.02, 0.02), 2)
        tds = int(base["tds"] + random.randint(-2, 2))
        
        # Environmental conditions
        humidity = round(45.0 + random.uniform(-5, 5) + (5.0 if temp < 28 else -5.0), 1)
        # Occasional rain spikes
        rainfall = round(random.uniform(0.5, 4.0) if random.random() > 0.95 else 0.0, 1)
        flow_rate = round(7.0 + random.uniform(-0.5, 1.5), 1) if wl > 10 else 0.0
        
        # Solar / Battery stats
        now = datetime.now()
        is_daylight = 6 <= now.hour <= 18
        solar_output = round(max(0.0, 12.5 + random.uniform(-2.5, 3.5)) if is_daylight else 0.0, 1)
        battery = max(10, min(100, int(80 + (5 if is_daylight else -3) + random.randint(-1, 1))))
        
        payload = {
            "station_id": station_id,
            "water_level": wl,
            "temperature": temp,
            "humidity": humidity,
            "rainfall": rainfall,
            "flow_rate": flow_rate,
            "ph": ph,
            "tds": tds,
            "battery": float(battery),
            "solar_output": solar_output,
            "signal_strength": float(random.randint(-75, -55))
        }
        
        try:
            r = requests.post(API_URL, json=payload, timeout=3)
            if r.status_code == 200:
                print(f"[{datetime.now().strftime('%H:%M:%S')}] Telemetry SENT for {station_id}: WL={wl}m, Temp={temp}°C, pH={ph}, TDS={tds}ppm, Bat={battery}%")
            else:
                print(f"Error sending telemetry: HTTP {r.status_code}")
        except requests.exceptions.RequestException as e:
            print(f"Connection error to backend server: {e}. Check if FastAPI is running on port 8000.")
            
        # Wait between transmissions
        time.sleep(random.uniform(1.0, 3.0))

except KeyboardInterrupt:
    print("\nSimulator stopped.")
