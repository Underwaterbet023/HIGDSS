from sqlalchemy import Column, Integer, String, Float, DateTime, ForeignKey, Boolean
from sqlalchemy.orm import relationship
from datetime import datetime
from database import Base

class Station(Base):
    __tablename__ = "stations"

    id = Column(Integer, primary_key=True, index=True)
    station_id = Column(String, unique=True, index=True, nullable=False) # e.g. "GW001"
    location = Column(String, nullable=False) # e.g. "Ahmedabad, Gujarat"
    latitude = Column(Float, nullable=False)
    longitude = Column(Float, nullable=False)
    elevation = Column(Float, default=0.0)
    installation_date = Column(DateTime, default=datetime.utcnow)
    status = Column(String, default="Online") # "Online", "Warning", "Critical", "Offline"
    sensor_status = Column(String, default="All Sensors Operational")

    readings = relationship("SensorReading", back_populates="station", cascade="all, delete-orphan")
    predictions = relationship("Prediction", back_populates="station", cascade="all, delete-orphan")
    alerts = relationship("Alert", back_populates="station", cascade="all, delete-orphan")

class SensorReading(Base):
    __tablename__ = "sensor_readings"

    id = Column(Integer, primary_key=True, index=True)
    station_id = Column(String, ForeignKey("stations.station_id"), nullable=False)
    timestamp = Column(DateTime, default=datetime.utcnow, index=True)
    
    water_level = Column(Float, nullable=True) # m
    temperature = Column(Float, nullable=True) # °C
    humidity = Column(Float, nullable=True) # %
    rainfall = Column(Float, nullable=True) # mm
    flow_rate = Column(Float, nullable=True) # L/min
    ph = Column(Float, nullable=True)
    tds = Column(Float, nullable=True) # ppm
    battery = Column(Float, nullable=True) # %
    solar_output = Column(Float, nullable=True) # W
    signal_strength = Column(Float, nullable=True) # dBm

    station = relationship("Station", back_populates="readings")

class Alert(Base):
    __tablename__ = "alerts"

    id = Column(Integer, primary_key=True, index=True)
    station_id = Column(String, ForeignKey("stations.station_id"), nullable=True)
    timestamp = Column(DateTime, default=datetime.utcnow, index=True)
    alert_type = Column(String, nullable=False) # "Groundwater", "Rainfall", "Drought", "Water Quality", "Battery", "Sensor Offline"
    priority = Column(String, nullable=False) # "High", "Medium", "Low"
    message = Column(String, nullable=False)
    parameter = Column(String, nullable=True)
    value = Column(Float, nullable=True)
    status = Column(String, default="Active") # "Active", "Resolved"

    station = relationship("Station", back_populates="alerts")

class Prediction(Base):
    __tablename__ = "predictions"

    id = Column(Integer, primary_key=True, index=True)
    station_id = Column(String, ForeignKey("stations.station_id"), nullable=False)
    timestamp = Column(DateTime, default=datetime.utcnow) # date predictions were run
    target_date = Column(DateTime, nullable=False, index=True) # date predicted for
    
    predicted_water_level = Column(Float, nullable=False)
    lower_bound = Column(Float, nullable=True)
    upper_bound = Column(Float, nullable=True)
    confidence = Column(Float, default=95.0) # percentage

    station = relationship("Station", back_populates="predictions")

class GEEReading(Base):
    __tablename__ = "gee_readings"

    id = Column(Integer, primary_key=True, index=True)
    location = Column(String, index=True, nullable=False) # e.g. "Delhi" or station_id
    timestamp = Column(DateTime, default=datetime.utcnow, index=True)
    
    ndvi = Column(Float, nullable=True) # Vegetation Index
    soil_moisture = Column(Float, nullable=True) # % SMAP
    lst = Column(Float, nullable=True) # °C MODIS Land Surface Temp
    surface_water = Column(Float, nullable=True) # % Surface Water Area
    evapotranspiration = Column(Float, nullable=True) # mm/day MODIS ET
    grace_gw_storage = Column(Float, nullable=True) # cm liquid water equivalent
    elevation = Column(Float, default=0.0) # SRTM DEM

class GroundwaterReportData(Base):
    __tablename__ = "groundwater_report_data"

    id = Column(Integer, primary_key=True, index=True)
    date = Column(DateTime, default=datetime.utcnow, index=True)
    location = Column(String, index=True, nullable=False)
    rainfall = Column(Float, nullable=True)
    temperature = Column(Float, nullable=True)
    humidity = Column(Float, nullable=True)
    soil_moisture = Column(Float, nullable=True)
    groundwater_level = Column(Float, nullable=True)
    aquifer_health = Column(Float, nullable=True)
    recharge = Column(Float, nullable=True)
    ndvi = Column(Float, nullable=True)
    source = Column(String, default="Generated Report")


# =====================================================================
#  RIVER BASIN ATLAS SCHEMAS (GIS, HYDRO, GROUNDWATER, SATELLITE)
# =====================================================================

class GISRiverBasin(Base):
    __tablename__ = "gis_river_basins"

    id = Column(Integer, primary_key=True, index=True)
    hybas_id = Column(String, unique=True, index=True, nullable=False)
    basin_name = Column(String, index=True, nullable=False)
    area_km2 = Column(Float, nullable=False)
    states = Column(String, nullable=False)  # JSON-encoded list of states
    geometry = Column(String, nullable=False)  # GeoJSON Geometry string
    statistics = Column(String, nullable=False)  # JSON-encoded hydrologic/climate statistics


class GISSubBasin(Base):
    __tablename__ = "gis_sub_basins"

    id = Column(Integer, primary_key=True, index=True)
    hybas_id = Column(String, unique=True, index=True, nullable=False)
    parent_basin_id = Column(String, ForeignKey("gis_river_basins.hybas_id"), index=True, nullable=False)
    pfaf_id = Column(String, index=True, nullable=False)
    basin_name = Column(String, nullable=False)
    area_km2 = Column(Float, nullable=False)
    geometry = Column(String, nullable=False)  # GeoJSON Geometry string
    statistics = Column(String, nullable=True)  # JSON-encoded sub-basin statistics


class GISWatershed(Base):
    __tablename__ = "gis_watersheds"

    id = Column(Integer, primary_key=True, index=True)
    hybas_id = Column(String, unique=True, index=True, nullable=False)
    parent_sub_basin_id = Column(String, ForeignKey("gis_sub_basins.hybas_id"), index=True, nullable=False)
    pfaf_id = Column(String, index=True, nullable=False)
    area_km2 = Column(Float, nullable=False)
    geometry = Column(String, nullable=False)  # GeoJSON Geometry string


class HydroDischargeStation(Base):
    __tablename__ = "hydro_discharge_stations"

    id = Column(Integer, primary_key=True, index=True)
    station_id = Column(String, unique=True, index=True, nullable=False)
    name = Column(String, nullable=False)
    river = Column(String, nullable=True)
    basin_id = Column(String, ForeignKey("gis_river_basins.hybas_id"), index=True, nullable=False)
    latitude = Column(Float, nullable=False)
    longitude = Column(Float, nullable=False)
    discharge_value = Column(Float, nullable=False)  # m³/s
    last_updated = Column(DateTime, default=datetime.utcnow)


class HydroWaterLevelStation(Base):
    __tablename__ = "hydro_water_level_stations"

    id = Column(Integer, primary_key=True, index=True)
    station_id = Column(String, unique=True, index=True, nullable=False)
    name = Column(String, nullable=False)
    river = Column(String, nullable=True)
    basin_id = Column(String, ForeignKey("gis_river_basins.hybas_id"), index=True, nullable=False)
    latitude = Column(Float, nullable=False)
    longitude = Column(Float, nullable=False)
    water_level = Column(Float, nullable=False)  # meters
    last_updated = Column(DateTime, default=datetime.utcnow)


class HydroReservoir(Base):
    __tablename__ = "hydro_reservoirs"

    id = Column(Integer, primary_key=True, index=True)
    reservoir_id = Column(String, unique=True, index=True, nullable=False)
    name = Column(String, nullable=False)
    river = Column(String, nullable=True)
    basin_id = Column(String, ForeignKey("gis_river_basins.hybas_id"), index=True, nullable=False)
    latitude = Column(Float, nullable=False)
    longitude = Column(Float, nullable=False)
    capacity_mcm = Column(Float, nullable=False)  # Million Cubic Meters
    current_storage_mcm = Column(Float, nullable=False)
    last_updated = Column(DateTime, default=datetime.utcnow)


class GroundwaterCGWB(Base):
    __tablename__ = "groundwater_cgwb"

    id = Column(Integer, primary_key=True, index=True)
    well_id = Column(String, unique=True, index=True, nullable=False)
    name = Column(String, nullable=False)
    basin_id = Column(String, ForeignKey("gis_river_basins.hybas_id"), index=True, nullable=False)
    latitude = Column(Float, nullable=False)
    longitude = Column(Float, nullable=False)
    water_level_mbgl = Column(Float, nullable=False)  # meters below ground level
    aquifer_type = Column(String, nullable=True)
    trend = Column(String, default="Stable")  # "Rising", "Declining", "Stable"
    last_updated = Column(DateTime, default=datetime.utcnow)


class SatelliteSMAP(Base):
    __tablename__ = "satellite_smap"

    id = Column(Integer, primary_key=True, index=True)
    basin_id = Column(String, ForeignKey("gis_river_basins.hybas_id"), index=True, nullable=False)
    date = Column(DateTime, index=True, nullable=False)
    soil_moisture_pct = Column(Float, nullable=False)


class SatelliteGRACE(Base):
    __tablename__ = "satellite_grace"

    id = Column(Integer, primary_key=True, index=True)
    basin_id = Column(String, ForeignKey("gis_river_basins.hybas_id"), index=True, nullable=False)
    date = Column(DateTime, index=True, nullable=False)
    gw_storage_anomaly_cm = Column(Float, nullable=False)


class SatellitePOWER(Base):
    __tablename__ = "satellite_power"

    id = Column(Integer, primary_key=True, index=True)
    basin_id = Column(String, ForeignKey("gis_river_basins.hybas_id"), index=True, nullable=False)
    date = Column(DateTime, index=True, nullable=False)
    rainfall_mm = Column(Float, nullable=False)
    temperature_c = Column(Float, nullable=False)
    humidity_pct = Column(Float, nullable=False)


class MLModelRegistry(Base):
    __tablename__ = "ml_model_registry"

    id = Column(Integer, primary_key=True, index=True)
    model_name = Column(String, nullable=False)
    module_name = Column(String, nullable=False) # e.g. "groundwater", "rainfall", "wind", "drought", "recharge", "water_quality"
    location = Column(String, nullable=False)
    version = Column(String, nullable=False)
    dataset_version = Column(String, nullable=False)
    training_date = Column(DateTime, default=datetime.utcnow)
    hyperparameters = Column(String, nullable=False) # JSON-encoded dict
    metrics = Column(String, nullable=False) # JSON-encoded dict
    feature_set = Column(String, nullable=False) # JSON-encoded list
    deployment_status = Column(String, default="Active") # "Active", "Standby"
    artifact_path = Column(String, nullable=True)


class SatelliteRasterMetadata(Base):
    __tablename__ = "satellite_raster_metadata"

    id = Column(Integer, primary_key=True, index=True)
    dataset_name = Column(String, nullable=False, index=True) # e.g. ERA5, CHIRPS, GRACE, SMAP, Sentinel-2
    spatial_resolution = Column(String, nullable=False) # e.g. "1 km x 1 km"
    temporal_latency = Column(String, nullable=False) # e.g. "1 Day", "Real-Time"
    source_url = Column(String, nullable=False)
    timestamp = Column(DateTime, default=datetime.utcnow, index=True)
    provenance = Column(String, nullable=False) # JSON metadata string


class ModelMetricHistory(Base):
    __tablename__ = "model_metric_history"

    id = Column(Integer, primary_key=True, index=True)
    model_name = Column(String, nullable=False, index=True)
    date = Column(DateTime, default=datetime.utcnow, index=True)
    r2 = Column(Float, nullable=False)
    nse = Column(Float, nullable=False)
    rmse = Column(Float, nullable=False)
    mae = Column(Float, nullable=False)
    pbias = Column(Float, nullable=False)


class DroughtIndexRecord(Base):
    __tablename__ = "drought_index_records"

    id = Column(Integer, primary_key=True, index=True)
    location = Column(String, nullable=False, index=True)
    date = Column(DateTime, default=datetime.utcnow, index=True)
    spi_1 = Column(Float, nullable=False)
    spi_3 = Column(Float, nullable=False)
    spi_6 = Column(Float, nullable=False)
    spi_12 = Column(Float, nullable=False)
    spei = Column(Float, nullable=False)
    severity = Column(String, nullable=False)


class MarSiteEvaluation(Base):
    __tablename__ = "mar_site_evaluations"

    id = Column(Integer, primary_key=True, index=True)
    location = Column(String, nullable=False, index=True)
    latitude = Column(Float, nullable=False)
    longitude = Column(Float, nullable=False)
    s_mar = Column(Float, nullable=False)
    consistency_ratio = Column(Float, nullable=False)
    runoff_volume_mcm = Column(Float, nullable=False)
    recommended_structure = Column(String, nullable=False)
    timestamp = Column(DateTime, default=datetime.utcnow)




