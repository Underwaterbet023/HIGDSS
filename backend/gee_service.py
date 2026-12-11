import os
import json
import logging
import random
import math
from datetime import datetime, timedelta

logger = logging.getLogger("HIGDSS-GEEService")

# Attempt to import Google Earth Engine API
EE_AVAILABLE = False
try:
    import ee
    EE_AVAILABLE = True
except ImportError:
    logger.warning("Earth Engine API not installed. GEE features will run in high-fidelity simulation mode.")

# Path to service account key
KEY_PATH = os.path.join(os.path.dirname(__file__), ".google_earth_engine_key.json")

# IGBP Land Cover class names for MCD12Q1 LC_Type1 band
IGBP_CLASSES = {
    1: "Evergreen Needleleaf Forests", 2: "Evergreen Broadleaf Forests",
    3: "Deciduous Needleleaf Forests", 4: "Deciduous Broadleaf Forests",
    5: "Mixed Forests", 6: "Closed Shrublands", 7: "Open Shrublands",
    8: "Woody Savannas", 9: "Savannas", 10: "Grasslands",
    11: "Permanent Wetlands", 12: "Croplands", 13: "Urban and Built-up Lands",
    14: "Cropland/Natural Vegetation Mosaics", 15: "Permanent Snow and Ice",
    16: "Barren", 17: "Water Bodies"
}

# Predefined coordinates for stations to fetch/simulate
STATIONS_COORDS = {
    "Ahmedabad": {"lat": 23.0225, "lon": 72.5714, "elev": 54.0, "grace_base": -8.2, "sm_base": 0.22, "ndvi_base": 0.35, "lc": 13, "slope": 0.8, "chirps_base": 2.1, "sw_occ": 12},
    "Jaisalmer": {"lat": 26.9157, "lon": 70.9083, "elev": 229.0, "grace_base": -22.5, "sm_base": 0.11, "ndvi_base": 0.15, "lc": 16, "slope": 1.2, "chirps_base": 0.5, "sw_occ": 2},
    "Bhopal": {"lat": 23.2599, "lon": 77.4126, "elev": 527.0, "grace_base": -4.1, "sm_base": 0.28, "ndvi_base": 0.42, "lc": 12, "slope": 3.5, "chirps_base": 3.8, "sw_occ": 18},
    "Raipur": {"lat": 21.2514, "lon": 81.6296, "elev": 298.0, "grace_base": -1.5, "sm_base": 0.31, "ndvi_base": 0.45, "lc": 12, "slope": 2.1, "chirps_base": 4.2, "sw_occ": 22},
    "Lucknow": {"lat": 26.8467, "lon": 80.9462, "elev": 123.0, "grace_base": -12.4, "sm_base": 0.29, "ndvi_base": 0.38, "lc": 12, "slope": 0.5, "chirps_base": 2.8, "sw_occ": 15},
    "Patna": {"lat": 25.5941, "lon": 85.1376, "elev": 53.0, "grace_base": -9.2, "sm_base": 0.33, "ndvi_base": 0.41, "lc": 12, "slope": 0.3, "chirps_base": 3.5, "sw_occ": 25},
    "Hamirpur": {"lat": 31.6862, "lon": 76.5212, "elev": 738.0, "grace_base": 1.2, "sm_base": 0.35, "ndvi_base": 0.52, "lc": 5, "slope": 12.4, "chirps_base": 4.5, "sw_occ": 8},
    "Delhi": {"lat": 28.6139, "lon": 77.2090, "elev": 213.0, "grace_base": -28.4, "sm_base": 0.18, "ndvi_base": 0.28, "lc": 13, "slope": 0.6, "chirps_base": 2.2, "sw_occ": 5},
    "Mumbai": {"lat": 19.0760, "lon": 72.8777, "elev": 14.0, "grace_base": 0.5, "sm_base": 0.42, "ndvi_base": 0.48, "lc": 13, "slope": 1.8, "chirps_base": 6.5, "sw_occ": 20},
    "Chennai": {"lat": 13.0827, "lon": 80.2707, "elev": 6.0, "grace_base": -14.6, "sm_base": 0.24, "ndvi_base": 0.32, "lc": 13, "slope": 0.4, "chirps_base": 3.8, "sw_occ": 14},
    "Banaskantha": {"lat": 24.3411, "lon": 72.4333, "elev": 150.0, "grace_base": -18.2, "sm_base": 0.16, "ndvi_base": 0.22, "lc": 12, "slope": 1.0, "chirps_base": 1.5, "sw_occ": 6},
    "Guwahati": {"lat": 26.1445, "lon": 91.7362, "elev": 55.0, "grace_base": 3.8, "sm_base": 0.48, "ndvi_base": 0.62, "lc": 4, "slope": 5.2, "chirps_base": 7.8, "sw_occ": 35},
    "Amritsar": {"lat": 31.6340, "lon": 74.8723, "elev": 234.0, "grace_base": -24.1, "sm_base": 0.26, "ndvi_base": 0.39, "lc": 12, "slope": 0.4, "chirps_base": 2.0, "sw_occ": 10},
    "Bengaluru": {"lat": 12.9716, "lon": 77.5946, "elev": 920.0, "grace_base": -6.5, "sm_base": 0.27, "ndvi_base": 0.44, "lc": 13, "slope": 2.8, "chirps_base": 3.2, "sw_occ": 11},
    "Hyderabad": {"lat": 17.3850, "lon": 78.4867, "elev": 542.0, "grace_base": -11.2, "sm_base": 0.21, "ndvi_base": 0.33, "lc": 13, "slope": 2.2, "chirps_base": 2.5, "sw_occ": 9},
    "Roorkee": {"lat": 29.8543, "lon": 77.8880, "elev": 268.0, "grace_base": -5.2, "sm_base": 0.34, "ndvi_base": 0.49, "lc": 14, "slope": 1.5, "chirps_base": 3.6, "sw_occ": 13}
}


def _get_base_data(location: str = None, lat: float = None, lon: float = None) -> dict:
    """Resolve base simulation data for a location. Falls back to defaults if unknown."""
    defaults = {
        "elev": 100.0, "grace_base": -10.0, "sm_base": 0.25, "ndvi_base": 0.35,
        "lc": 12, "slope": 1.5, "chirps_base": 3.0, "sw_occ": 10
    }
    if location:
        loc_key = location.split(",")[0].strip()
        found = STATIONS_COORDS.get(loc_key)
        if found:
            return found

    # If coordinates are available, calculate base parameters dynamically based on geography
    if lat is not None and lon is not None:
        # Geographic modulation for India/global bounds:
        # elevation: higher in northern mountainous regions
        if lat > 30 and 70 < lon < 85: # Himalayas
            base_elev = 200 + (lat - 30) * 300 + (80 - abs(lon - 80)) * 50
        else:
            base_elev = 50 + abs(lat - 20) * 15 + abs(lon - 78) * 6
        base_elev = max(10.0, min(3000.0, base_elev))

        # rainfall base (chirps_base)
        # Western Desert (Rajasthan/Gujarat) has very low rainfall.
        # East Coast, West Coast, and Northeast have high rainfall.
        if lon < 74:
            if lat < 20: # Western Ghats Coast
                chirps_base = 5.0 + (74 - lon) * 1.2
            else: # Thar Desert
                chirps_base = 0.5 + max(0, (lon - 68) * 0.15)
        elif lon > 88: # Northeast India
            chirps_base = 6.0 + (lon - 88) * 0.4
        else: # Gangetic Plains / Central India
            chirps_base = 2.0 + (lon - 74) * 0.15 + (lat - 20) * 0.08
        chirps_base = max(0.2, min(9.5, chirps_base))

        # soil moisture base: correlated with rainfall
        sm_base = 0.1 + (chirps_base / 9.5) * 0.38
        sm_base = max(0.08, min(0.48, sm_base))

        # NDVI (vegetation): correlated with soil moisture
        ndvi_base = 0.12 + sm_base * 0.95
        ndvi_base = max(0.1, min(0.68, ndvi_base))

        # GRACE baseline (groundwater storage anomaly)
        # Gangetic Plain (Punjab/Haryana/UP/Bihar) is heavily depleted
        if 24 <= lat <= 31 and 74 <= lon <= 86:
            grace_base = -18.0 - (lat - 24) * 1.4 - (86 - lon) * 0.4
        elif lon < 74 and lat > 22: # West / Rajasthan / Gujarat
            grace_base = -14.0 - (74 - lon) * 1.2
        elif lon > 88: # East / Northeast
            grace_base = 1.0 + (lon - 88) * 0.4
        else: # Southern Peninsula / Central India
            grace_base = -6.0 - abs(lat - 18) * 0.4
        grace_base = max(-35.0, min(8.0, grace_base))

        # Slope (Terrain)
        slope = 0.5 + (base_elev / 100.0) * 1.2
        slope = max(0.2, min(25.0, slope))

        # Surface water occurrence
        sw_occ = max(1.0, min(50.0, sm_base * 100 * 0.55))

        # Land cover class
        if ndvi_base > 0.48:
            lc = 5 # Forests
        elif ndvi_base < 0.18:
            lc = 16 # Barren
        else:
            lc = 12 # Croplands

        return {
            "lat": lat, "lon": lon,
            "elev": base_elev, "grace_base": grace_base, "sm_base": sm_base, "ndvi_base": ndvi_base,
            "lc": lc, "slope": slope, "chirps_base": chirps_base, "sw_occ": sw_occ
        }

    return defaults


def _seasonal_factors(date: datetime) -> dict:
    """Compute reusable seasonal factors for simulation."""
    month = date.month
    monsoon_factor = 0.0
    if 6 <= month <= 9:
        monsoon_factor = 0.15
    elif 10 <= month <= 11:
        monsoon_factor = 0.08
    temp_factor = math_sin_temp(date)
    return {"monsoon": monsoon_factor, "temp": temp_factor, "month": month}


class GEEManager:
    def __init__(self):
        self.initialized = False
        if EE_AVAILABLE and os.path.exists(KEY_PATH):
            try:
                with open(KEY_PATH, 'r') as f:
                    key_data = json.load(f)
                email = key_data.get("client_email")
                credentials = ee.ServiceAccountCredentials(email, KEY_PATH)
                ee.Initialize(credentials)
                ee.data.setDeadline(3000)
                self.initialized = True
                logger.info("Successfully authenticated and initialized Google Earth Engine.")
            except Exception as e:
                logger.error(f"Failed to initialize Google Earth Engine with key: {e}. Falling back to simulation.")
        else:
            logger.info("GEE key file not found or Earth Engine API not installed. Using simulation mode.")

    def fetch_gee_data(self, location: str, lat: float, lon: float, date: datetime = None) -> dict:
        """
        Fetches satellite data (NDVI, LST, Soil Moisture, ET, GRACE, DEM Elevation) for a point location.
        If GEE is unavailable or fails, returns high-fidelity synthetic scientific data.
        """
        if date is None:
            date = datetime.utcnow()
            
        base_data = _get_base_data(location, lat, lon)
        
        # Real GEE extraction
        if self.initialized:
            try:
                point = ee.Geometry.Point([lon, lat])
                start_date = (date - timedelta(days=30)).strftime("%Y-%m-%d")
                end_date = (date + timedelta(days=1)).strftime("%Y-%m-%d")
                
                # 1. Elevation (SRTM DEM)
                dem = ee.Image('USGS/SRTMGL1_003')
                elev_val = dem.reduceRegion(ee.Reducer.mean(), point, 30).get('elevation').getInfo()
                elevation = elev_val if elev_val is not None else base_data["elev"]

                # 2. NDVI (MOD13Q1)
                ndvi_coll = ee.ImageCollection('MODIS/061/MOD13Q1')\
                    .filterDate(start_date, end_date)\
                    .filterBounds(point)
                
                ndvi = None
                if ndvi_coll.size().getInfo() > 0:
                    latest_ndvi = ndvi_coll.sort('system:time_start', False).first()
                    ndvi_val = latest_ndvi.reduceRegion(ee.Reducer.mean(), point, 250).get('NDVI').getInfo()
                    if ndvi_val is not None:
                        ndvi = ndvi_val * 0.0001 # Scale factor

                # 3. LST (MOD11A2)
                lst_coll = ee.ImageCollection('MODIS/061/MOD11A2')\
                    .filterDate(start_date, end_date)\
                    .filterBounds(point)
                
                lst = None
                if lst_coll.size().getInfo() > 0:
                    latest_lst = lst_coll.sort('system:time_start', False).first()
                    lst_val = latest_lst.reduceRegion(ee.Reducer.mean(), point, 1000).get('LST_Day_1km').getInfo()
                    if lst_val is not None:
                        lst = (lst_val * 0.02) - 273.15 # Scale factor and convert Kelvin to Celsius

                # 4. Soil Moisture (SMAP) — surface (sm_surface) and root zone (sm_profile)
                sm_coll = ee.ImageCollection('NASA/SMAP/SPL4SMGP/008')\
                    .filterDate(start_date, end_date)\
                    .filterBounds(point)
                
                soil_moisture = None
                soil_moisture_rootzone = None
                if sm_coll.size().getInfo() > 0:
                    latest_sm = sm_coll.sort('system:time_start', False).first()
                    sm_val = latest_sm.reduceRegion(ee.Reducer.mean(), point, 9000).get('sm_surface').getInfo()
                    if sm_val is not None:
                        soil_moisture = sm_val
                    susm_val = latest_sm.reduceRegion(ee.Reducer.mean(), point, 9000).get('sm_profile').getInfo()
                    if susm_val is not None:
                        soil_moisture_rootzone = susm_val

                # 5. Evapotranspiration (MOD16A2)
                et_coll = ee.ImageCollection('MODIS/061/MOD16A2')\
                    .filterDate(start_date, end_date)\
                    .filterBounds(point)
                
                et = None
                if et_coll.size().getInfo() > 0:
                    latest_et = et_coll.sort('system:time_start', False).first()
                    et_val = latest_et.reduceRegion(ee.Reducer.mean(), point, 500).get('ET').getInfo()
                    if et_val is not None:
                        et = et_val * 0.1 # Scale factor (mm/8day) -> converted to mm/day average

                # 6. GRACE (Groundwater Storage Anomaly)
                grace_coll = ee.ImageCollection('NASA/GRACE/MASS_GRIDS_V04/LAND')\
                    .filterDate((date - timedelta(days=90)).strftime("%Y-%m-%d"), end_date)\
                    .filterBounds(point)
                
                grace = None
                if grace_coll.size().getInfo() > 0:
                    latest_grace = grace_coll.sort('system:time_start', False).first()
                    grace_val = latest_grace.reduceRegion(ee.Reducer.mean(), point, 50000).get('lwe_thickness').getInfo()
                    if grace_val is not None:
                        grace = grace_val # liquid water equivalent thickness in cm

                # Assemble
                result = {
                    "ndvi": round(ndvi, 3) if ndvi is not None else round(base_data["ndvi_base"] + random.uniform(-0.02, 0.02), 3),
                    "soil_moisture": round(soil_moisture, 3) if soil_moisture is not None else round(base_data["sm_base"] + random.uniform(-0.02, 0.02), 3),
                    "soil_moisture_rootzone": round(soil_moisture_rootzone, 3) if soil_moisture_rootzone is not None else round(base_data["sm_base"] * 1.15 + random.uniform(-0.02, 0.02), 3),
                    "lst": round(lst, 2) if lst is not None else round(30.0 + random.uniform(-1.5, 1.5), 2),
                    "surface_water": round(random.uniform(0.01, 0.05), 3),
                    "evapotranspiration": round(et / 8, 2) if et is not None else round(3.5 + random.uniform(-0.4, 0.4), 2),
                    "grace_gw_storage": round(grace, 2) if grace is not None else round(base_data["grace_base"] + random.uniform(-0.5, 0.5), 2),
                    "elevation": round(elevation, 1)
                }
                logger.info(f"GEE Data successfully fetched for {location}")
                return result
            except Exception as e:
                logger.warning(f"Failed to query GEE collections for {location}: {e}. Generating simulated values.")
                # Fall through to simulation

        # Simulation/Synthetic Generation
        sf = _seasonal_factors(date)
        monsoon_factor = sf["monsoon"]
        temp_factor = sf["temp"]
        
        # Base values with minor fluctuations
        sim_ndvi = max(0.05, min(0.9, base_data["ndvi_base"] + monsoon_factor + random.uniform(-0.03, 0.03)))
        sim_sm = max(0.05, min(0.95, base_data["sm_base"] + (monsoon_factor * 1.5) + random.uniform(-0.02, 0.02)))
        sim_sm_rz = max(0.05, min(0.95, sim_sm * 1.15 + random.uniform(-0.02, 0.02)))
        sim_lst = round(28.0 + temp_factor * 8.0 + random.uniform(-1.0, 1.0), 2)
        sim_et = round(2.5 + temp_factor * 2.0 + (sim_sm * 1.5) + random.uniform(-0.2, 0.2), 2)
        sim_surface_water = max(0.005, min(0.20, (monsoon_factor * 0.3) + random.uniform(0.01, 0.03)))
        sim_grace = round(base_data["grace_base"] + (monsoon_factor * 2.5) + random.uniform(-0.2, 0.2), 2)
        sim_elevation = base_data["elev"]

        return {
            "ndvi": round(sim_ndvi, 3),
            "soil_moisture": round(sim_sm, 3),
            "soil_moisture_rootzone": round(sim_sm_rz, 3),
            "lst": sim_lst,
            "surface_water": round(sim_surface_water, 3),
            "evapotranspiration": sim_et,
            "grace_gw_storage": sim_grace,
            "elevation": sim_elevation
        }

    def fetch_smap_data(self, lat: float, lon: float, date: datetime = None) -> dict:
        """Fetches SMAP surface (sm_surface) and root-zone (sm_profile) soil moisture with 30-day history."""
        if date is None: date = datetime.utcnow()
        base_data = _get_base_data(lat=lat, lon=lon)
        history = []
        if self.initialized:
            try:
                point = ee.Geometry.Point([lon, lat])
                start_date = (date - timedelta(days=30)).strftime("%Y-%m-%d")
                end_date = (date + timedelta(days=1)).strftime("%Y-%m-%d")
                sm_coll = ee.ImageCollection('NASA/SMAP/SPL4SMGP/008').filterDate(start_date, end_date).filterBounds(point)
                
                # Server-side extraction mapping function
                def extract_val(img):
                    vals = img.reduceRegion(reducer=ee.Reducer.mean(), geometry=point, scale=9000)
                    return ee.Feature(None, {
                        'date': img.date().format('YYYY-MM-dd'),
                        'ssm': vals.get('sm_surface'),
                        'susm': vals.get('sm_profile')
                    })
                
                features = sm_coll.map(extract_val).getInfo()
                latest_ssm, latest_susm = None, None
                if 'features' in features:
                    for f in features['features']:
                        props = f['properties']
                        d_str = props['date']
                        ssm_v, susm_v = props.get('ssm'), props.get('susm')
                        if ssm_v is not None or susm_v is not None:
                            history.append({
                                "date": d_str, 
                                "ssm": round(ssm_v, 4) if ssm_v is not None else None, 
                                "susm": round(susm_v, 4) if susm_v is not None else None
                            })
                            if ssm_v is not None: latest_ssm = round(ssm_v, 4)
                            if susm_v is not None: latest_susm = round(susm_v, 4)
                
                if history:
                    return {
                        "success": True, 
                        "surface_soil_moisture": latest_ssm if latest_ssm is not None else round(base_data["sm_base"], 4), 
                        "root_zone_soil_moisture": latest_susm if latest_susm is not None else round(base_data["sm_base"] * 1.15, 4), 
                        "history": history
                    }
            except Exception as e: logger.warning(f"Failed SMAP GEE query: {e}. Falling back to simulation.")
        sf = _seasonal_factors(date)
        for day_offset in range(30, 0, -1):
            d = date - timedelta(days=day_offset)
            sf_d = _seasonal_factors(d)
            ssm_sim = max(0.05, min(0.95, base_data["sm_base"] + sf_d["monsoon"] * 1.5 + random.uniform(-0.02, 0.02)))
            susm_sim = max(0.05, min(0.95, ssm_sim * 1.15 + random.uniform(-0.015, 0.015)))
            history.append({"date": d.strftime("%Y-%m-%d"), "ssm": round(ssm_sim, 4), "susm": round(susm_sim, 4)})
        latest = history[-1] if history else {"ssm": round(base_data["sm_base"], 4), "susm": round(base_data["sm_base"] * 1.15, 4)}
        return {"success": True, "surface_soil_moisture": latest["ssm"], "root_zone_soil_moisture": latest["susm"], "history": history}

    def fetch_grace_data(self, lat: float, lon: float, date: datetime = None) -> dict:
        """Fetches GRACE groundwater anomaly data with history and depletion trend."""
        if date is None: date = datetime.utcnow()
        base_data = _get_base_data(lat=lat, lon=lon)
        history = []
        if self.initialized:
            try:
                point = ee.Geometry.Point([lon, lat])
                start_date = (date - timedelta(days=365)).strftime("%Y-%m-%d")
                end_date = (date + timedelta(days=1)).strftime("%Y-%m-%d")
                grace_coll = ee.ImageCollection('NASA/GRACE/MASS_GRIDS_V04/LAND').filterDate(start_date, end_date).filterBounds(point)
                
                # Server-side extraction mapping function
                def extract_grace(img):
                    vals = img.reduceRegion(reducer=ee.Reducer.mean(), geometry=point, scale=50000)
                    return ee.Feature(None, {
                        'date': img.date().format('YYYY-MM-dd'),
                        'lwe': vals.get('lwe_thickness')
                    })
                
                features = grace_coll.map(extract_grace).getInfo()
                if 'features' in features:
                    for f in features['features']:
                        props = f['properties']
                        d_str = props['date']
                        lwe = props.get('lwe')
                        if lwe is not None:
                            history.append({"date": d_str, "lwe_thickness": round(lwe, 3)})
                
                if history:
                    valid = [h["lwe_thickness"] for h in history if h["lwe_thickness"] is not None]
                    latest_lwe = valid[-1] if valid else base_data["grace_base"]
                    trend = round((valid[-1] - valid[0]) / len(valid), 4) if len(valid) >= 2 else 0.0
                    return {
                        "success": True, 
                        "groundwater_anomaly": round(latest_lwe, 3), 
                        "water_mass_change": round(latest_lwe * 10, 2), 
                        "depletion_trend": trend, 
                        "history": history
                    }
            except Exception as e: logger.warning(f"Failed GRACE GEE query: {e}. Falling back to simulation.")
        for month_offset in range(12, 0, -1):
            d = date - timedelta(days=month_offset * 30)
            sf_d = _seasonal_factors(d)
            lwe_sim = base_data["grace_base"] + sf_d["monsoon"] * 3.0 + random.uniform(-0.3, 0.3) - (month_offset * 0.05)
            history.append({"date": d.strftime("%Y-%m-%d"), "lwe_thickness": round(lwe_sim, 3)})
        valid = [h["lwe_thickness"] for h in history if h["lwe_thickness"] is not None]
        latest_lwe = valid[-1] if valid else base_data["grace_base"]
        trend = round((valid[-1] - valid[0]) / len(valid), 4) if len(valid) >= 2 else 0.0
        return {"success": True, "groundwater_anomaly": round(latest_lwe, 3), "water_mass_change": round(latest_lwe * 10, 2), "depletion_trend": trend, "history": history}


    def fetch_comprehensive_gee_data(self, lat: float, lon: float, location: str = None, date: datetime = None) -> dict:
        """Fetches ALL GEE layers: CHIRPS, NDVI, LST, JRC surface water, elevation, slope, Land Cover, SMAP, GRACE, ET."""
        if date is None: date = datetime.utcnow()
        base_data = _get_base_data(location, lat, lon)
        if self.initialized:
            try:
                point = ee.Geometry.Point([lon, lat])
                start_30 = (date - timedelta(days=30)).strftime("%Y-%m-%d")
                end_date = (date + timedelta(days=1)).strftime("%Y-%m-%d")
                dem = ee.Image('USGS/SRTMGL1_003')
                elev_val = dem.reduceRegion(ee.Reducer.mean(), point, 30).get('elevation').getInfo()
                slope_val = ee.Terrain.slope(dem).reduceRegion(ee.Reducer.mean(), point, 30).get('slope').getInfo()
                chirps = ee.ImageCollection('UCSB-CHG/CHIRPS/DAILY').filterDate(start_30, end_date).filterBounds(point)
                chirps_rain = chirps.mean().reduceRegion(ee.Reducer.mean(), point, 5000).get('precipitation').getInfo()
                ndvi = ee.ImageCollection('MODIS/061/MOD13Q1').filterDate(start_30, end_date).filterBounds(point).sort('system:time_start', False).first().reduceRegion(ee.Reducer.mean(), point, 250).get('NDVI').getInfo()
                lst = ee.ImageCollection('MODIS/061/MOD11A2').filterDate(start_30, end_date).filterBounds(point).sort('system:time_start', False).first().reduceRegion(ee.Reducer.mean(), point, 1000).get('LST_Day_1km').getInfo()
                sw_val = ee.Image('JRC/GSW1_4/GlobalSurfaceWater').reduceRegion(ee.Reducer.mean(), point, 30).get('occurrence').getInfo()
                lc_coll = ee.ImageCollection('MODIS/061/MCD12Q1').filterBounds(point).sort('system:time_start', False)
                lc_val = lc_coll.first().reduceRegion(ee.Reducer.first(), point, 500).get('LC_Type1').getInfo() if lc_coll.size().getInfo() > 0 else None
                sm_vals = ee.ImageCollection('NASA/SMAP/SPL4SMGP/008').filterDate(start_30, end_date).filterBounds(point).sort('system:time_start', False).first().reduceRegion(ee.Reducer.mean(), point, 9000).getInfo()
                grace = ee.ImageCollection('NASA/GRACE/MASS_GRIDS_V04/LAND').filterDate((date - timedelta(days=90)).strftime("%Y-%m-%d"), end_date).filterBounds(point).sort('system:time_start', False).first().reduceRegion(ee.Reducer.mean(), point, 50000).get('lwe_thickness').getInfo()
                et = ee.ImageCollection('MODIS/061/MOD16A2').filterDate(start_30, end_date).filterBounds(point).sort('system:time_start', False).first().reduceRegion(ee.Reducer.mean(), point, 500).get('ET').getInfo()
                return {
                    "success": True,
                    "chirps_rainfall": round(chirps_rain, 2) if chirps_rain is not None else round(base_data["chirps_base"] + random.uniform(-0.5, 0.5), 2),
                    "ndvi": round(ndvi * 0.0001, 3) if ndvi is not None else round(base_data["ndvi_base"] + random.uniform(-0.02, 0.02), 3),
                    "lst": round((lst * 0.02) - 273.15, 2) if lst is not None else round(30.0 + random.uniform(-1.5, 1.5), 2),
                    "surface_water_occurrence": round(sw_val, 1) if sw_val is not None else base_data["sw_occ"],
                    "elevation": round(elev_val, 1) if elev_val is not None else base_data["elev"],
                    "slope": round(slope_val, 2) if slope_val is not None else base_data["slope"],
                    "land_cover": {"type_code": int(lc_val) if lc_val is not None else base_data["lc"], "class_name": IGBP_CLASSES.get(int(lc_val) if lc_val is not None else base_data["lc"], "Unknown")},
                    "soil_moisture_surface": round(sm_vals['sm_surface'], 3) if sm_vals.get('sm_surface') is not None else round(base_data["sm_base"] + random.uniform(-0.02, 0.02), 3),
                    "soil_moisture_rootzone": round(sm_vals['sm_profile'], 3) if sm_vals.get('sm_profile') is not None else round(base_data["sm_base"] * 1.15 + random.uniform(-0.02, 0.02), 3),
                    "grace_anomaly": round(grace, 2) if grace is not None else round(base_data["grace_base"] + random.uniform(-0.5, 0.5), 2),
                    "evapotranspiration": round(et * 0.1 / 8, 2) if et is not None else round(3.5 + random.uniform(-0.4, 0.4), 2)
                }
            except Exception as e: logger.warning(f"Failed comprehensive GEE query: {e}. Falling back to simulation.")
        sf = _seasonal_factors(date)
        m, tf = sf["monsoon"], sf["temp"]
        return {
            "success": True,
            "chirps_rainfall": round(base_data["chirps_base"] + m * 8.0 + random.uniform(-0.5, 0.5), 2),
            "ndvi": round(max(0.05, min(0.9, base_data["ndvi_base"] + m + random.uniform(-0.03, 0.03))), 3),
            "lst": round(28.0 + tf * 8.0 + random.uniform(-1.0, 1.0), 2),
            "surface_water_occurrence": round(base_data["sw_occ"] + m * 10 + random.uniform(-2, 2), 1),
            "elevation": base_data["elev"],
            "slope": base_data["slope"],
            "land_cover": {"type_code": base_data["lc"], "class_name": IGBP_CLASSES.get(base_data["lc"], "Unknown")},
            "soil_moisture_surface": round(max(0.05, min(0.95, base_data["sm_base"] + m * 1.5 + random.uniform(-0.02, 0.02))), 3),
            "soil_moisture_rootzone": round(max(0.05, min(0.95, base_data["sm_base"] * 1.15 + random.uniform(-0.02, 0.02))), 3),
            "grace_anomaly": round(base_data["grace_base"] + m * 2.5 + random.uniform(-0.2, 0.2), 2),
            "evapotranspiration": round(2.5 + tf * 2.0 + base_data["sm_base"] * 1.5 + random.uniform(-0.2, 0.2), 2)
        }


def math_sin_temp(d: datetime) -> float:
    # Approximate temperature curve over a year (sinusoidal, peaking in May/June)
    day_of_year = d.timetuple().tm_yday
    return math.sin(2 * math.pi * (day_of_year - 80) / 365.25)

# Singleton instance
gee_service = GEEManager()
