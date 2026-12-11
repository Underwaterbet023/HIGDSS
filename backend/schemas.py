from pydantic import BaseModel, ConfigDict
from datetime import datetime
from typing import Optional, List

# Station schemas
class StationBase(BaseModel):
    station_id: str
    location: str
    latitude: float
    longitude: float
    elevation: Optional[float] = 0.0
    status: Optional[str] = "Online"
    sensor_status: Optional[str] = "All Sensors Operational"

class StationCreate(StationBase):
    pass

class StationResponse(StationBase):
    model_config = ConfigDict(from_attributes=True)
    id: int
    installation_date: datetime

# Sensor Reading schemas
class SensorReadingBase(BaseModel):
    station_id: str
    water_level: Optional[float] = None
    temperature: Optional[float] = None
    humidity: Optional[float] = None
    rainfall: Optional[float] = None
    flow_rate: Optional[float] = None
    ph: Optional[float] = None
    tds: Optional[float] = None
    battery: Optional[float] = None
    solar_output: Optional[float] = None
    signal_strength: Optional[float] = None

class SensorReadingCreate(SensorReadingBase):
    timestamp: Optional[datetime] = None

class SensorReadingResponse(SensorReadingBase):
    model_config = ConfigDict(from_attributes=True)
    id: int
    timestamp: datetime

# Alert schemas
class AlertBase(BaseModel):
    station_id: Optional[str] = None
    alert_type: str
    priority: str
    message: str
    parameter: Optional[str] = None
    value: Optional[float] = None
    status: Optional[str] = "Active"

class AlertCreate(AlertBase):
    pass

class AlertResponse(AlertBase):
    model_config = ConfigDict(from_attributes=True)
    id: int
    timestamp: datetime

# Prediction schemas
class PredictionBase(BaseModel):
    station_id: str
    target_date: datetime
    predicted_water_level: float
    lower_bound: Optional[float] = None
    upper_bound: Optional[float] = None
    confidence: Optional[float] = 95.0

class PredictionCreate(PredictionBase):
    pass

class PredictionResponse(PredictionBase):
    model_config = ConfigDict(from_attributes=True)
    id: int
    timestamp: datetime

# Executive Overview response schema
class ExecutiveSummary(BaseModel):
    total_stations: int
    online_stations: int
    avg_groundwater_level: float
    active_alerts: int
    data_quality_pct: float
    active_ml_models: int
