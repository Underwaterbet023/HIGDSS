import zipfile
import shapefile
import io
import json
import os
import random
from datetime import datetime, timedelta
from shapely.geometry import Polygon, MultiPolygon, Point, mapping
from shapely.ops import unary_union
from sqlalchemy.orm import Session

# Import backend modules
import sys
sys.path.append(os.path.dirname(os.path.abspath(__file__)))
from database import SessionLocal, engine
import models

# ═══════════════════════════════════════════════════════════════════
#  CONFIG & CONSTANTS
# ═══════════════════════════════════════════════════════════════════

ZIP_LAKE_PATH = "hybas_lake_as_lev01-12_v1c.zip"
ZIP_STD_PATH = "hybas_as_lev01-12_v1c.zip"

BASIN_MAPPING = {
    4060025450: "Ganga & Brahmaputra Basin",
    4060033640: "Indus Basin",
    4060027780: "Godavari Basin",
    4060027940: "Krishna Basin",
    4060027100: "Mahanadi Basin",
    4060031610: "Narmada Basin",
    4060028760: "Cauvery Basin",
    4060031520: "Tapi Basin",
    4060028200: "Pennar Basin",
    4060031730: "Mahi Basin",
    4060031820: "Sabarmati Basin",
    4060033430: "Luni Basin"
}

# Detailed static data for Indian basins
BASIN_METADATA = {
    4060025450: {
        "states": ["Uttarakhand", "Uttar Pradesh", "Bihar", "West Bengal", "Delhi", "Haryana", "Rajasthan", "Madhya Pradesh", "Himachal Pradesh", "Assam", "Arunachal Pradesh", "Meghalaya", "Nagaland", "Sikkim"],
        "population": 650000000,
        "avg_rainfall": 1100.0,
        "river_length": 2525,
        "drainage_density": 0.45,
        "groundwater_status": "Semi-critical",
        "recharge_potential": "High",
        "major_dams": ["Tehri Dam", "Farakka Barrage", "Bhagirathi"],
        "reservoir_storage": 45.2,
        "land_use": {"Forest": 22, "Agriculture": 60, "Waterbody": 5, "Urban": 8, "Barren": 5},
        "aquifer_zones": "Alluvial (Deep porous sand and gravel)",
        "climate_zones": "Sub-tropical, Tropical Wet"
    },
    4060033640: {
        "states": ["Jammu & Kashmir", "Ladakh", "Himachal Pradesh", "Punjab", "Haryana", "Rajasthan"],
        "population": 60000000,
        "avg_rainfall": 450.0,
        "river_length": 1114,
        "drainage_density": 0.38,
        "groundwater_status": "Over-exploited",
        "recharge_potential": "High",
        "major_dams": ["Bhakra Dam", "Pong Dam", "Ranjit Sagar Dam"],
        "reservoir_storage": 18.5,
        "land_use": {"Forest": 15, "Agriculture": 65, "Waterbody": 3, "Urban": 7, "Barren": 10},
        "aquifer_zones": "Alluvial (semi-consolidated) & Hard Rock",
        "climate_zones": "Arid, Semi-arid, Cold Desert"
    },
    4060027780: {
        "states": ["Maharashtra", "Andhra Pradesh", "Telangana", "Chhattisgarh", "Odisha", "Madhya Pradesh", "Karnataka"],
        "population": 75000000,
        "avg_rainfall": 1110.0,
        "river_length": 1465,
        "drainage_density": 0.32,
        "groundwater_status": "Semi-critical",
        "recharge_potential": "Moderate",
        "major_dams": ["Sriram Sagar", "Dowleswaram Barrage", "Jayakwadi Dam"],
        "reservoir_storage": 22.8,
        "land_use": {"Forest": 30, "Agriculture": 55, "Waterbody": 4, "Urban": 6, "Barren": 5},
        "aquifer_zones": "Hard Rock (Basaltic / Deccan Traps)",
        "climate_zones": "Tropical Semi-arid"
    },
    4060027940: {
        "states": ["Maharashtra", "Karnataka", "Telangana", "Andhra Pradesh"],
        "population": 80000000,
        "avg_rainfall": 780.0,
        "river_length": 1400,
        "drainage_density": 0.35,
        "groundwater_status": "Critical",
        "recharge_potential": "Moderate",
        "major_dams": ["Nagarjuna Sagar", "Srisailam Dam", "Almatti Dam"],
        "reservoir_storage": 25.4,
        "land_use": {"Forest": 18, "Agriculture": 68, "Waterbody": 3, "Urban": 7, "Barren": 4},
        "aquifer_zones": "Hard Rock (Granite, Gneiss, Schist)",
        "climate_zones": "Semi-arid"
    },
    4060027100: {
        "states": ["Chhattisgarh", "Odisha", "Madhya Pradesh", "Jharkhand", "Maharashtra"],
        "population": 40000000,
        "avg_rainfall": 1300.0,
        "river_length": 858,
        "drainage_density": 0.42,
        "groundwater_status": "Safe",
        "recharge_potential": "High",
        "major_dams": ["Hirakud Dam", "Rengali Dam"],
        "reservoir_storage": 14.2,
        "land_use": {"Forest": 45, "Agriculture": 42, "Waterbody": 4, "Urban": 5, "Barren": 4},
        "aquifer_zones": "Hard Rock and Granitic Aquifers",
        "climate_zones": "Tropical Wet-dry"
    },
    4060031610: {
        "states": ["Madhya Pradesh", "Gujarat", "Maharashtra", "Chhattisgarh"],
        "population": 25000000,
        "avg_rainfall": 1120.0,
        "river_length": 1312,
        "drainage_density": 0.36,
        "groundwater_status": "Safe",
        "recharge_potential": "High",
        "major_dams": ["Sardar Sarovar Dam", "Indira Sagar Dam", "Omkareshwar Dam"],
        "reservoir_storage": 16.8,
        "land_use": {"Forest": 35, "Agriculture": 52, "Waterbody": 4, "Urban": 5, "Barren": 4},
        "aquifer_zones": "Basaltic & valley-fill alluvial tracts",
        "climate_zones": "Tropical Wet-dry, Semi-arid"
    },
    4060028760: {
        "states": ["Karnataka", "Tamil Nadu", "Kerala", "Puducherry"],
        "population": 45000000,
        "avg_rainfall": 1000.0,
        "river_length": 800,
        "drainage_density": 0.38,
        "groundwater_status": "Critical",
        "recharge_potential": "Moderate",
        "major_dams": ["Krishna Raja Sagara", "Mettur Dam", "Kabanı Dam"],
        "reservoir_storage": 8.5,
        "land_use": {"Forest": 20, "Agriculture": 64, "Waterbody": 4, "Urban": 8, "Barren": 4},
        "aquifer_zones": "Hard Rock (Gneisses and Granites)",
        "climate_zones": "Tropical Dry, Tropical Wet"
    },
    4060031520: {
        "states": ["Maharashtra", "Madhya Pradesh", "Gujarat"],
        "population": 20000000,
        "avg_rainfall": 830.0,
        "river_length": 724,
        "drainage_density": 0.34,
        "groundwater_status": "Semi-critical",
        "recharge_potential": "Moderate",
        "major_dams": ["Ukai Dam", "Hatnur Dam"],
        "reservoir_storage": 6.8,
        "land_use": {"Forest": 25, "Agriculture": 60, "Waterbody": 3, "Urban": 6, "Barren": 6},
        "aquifer_zones": "Deccan Trap Basalts & Alluvium",
        "climate_zones": "Semi-arid"
    },
    4060028200: {
        "states": ["Karnataka", "Andhra Pradesh"],
        "population": 15000000,
        "avg_rainfall": 680.0,
        "river_length": 597,
        "drainage_density": 0.31,
        "groundwater_status": "Critical",
        "recharge_potential": "Poor",
        "major_dams": ["Somasila Dam", "Mylavaram Dam"],
        "reservoir_storage": 3.5,
        "land_use": {"Forest": 12, "Agriculture": 70, "Waterbody": 2, "Urban": 6, "Barren": 10},
        "aquifer_zones": "Hard Rock (Cuddapah quartzites, granites)",
        "climate_zones": "Semi-arid"
    },
    4060031730: {
        "states": ["Madhya Pradesh", "Rajasthan", "Gujarat"],
        "population": 12000000,
        "avg_rainfall": 850.0,
        "river_length": 583,
        "drainage_density": 0.33,
        "groundwater_status": "Safe",
        "recharge_potential": "Moderate",
        "major_dams": ["Kadana Dam", "Mahi Bajaj Sagar Dam"],
        "reservoir_storage": 4.8,
        "land_use": {"Forest": 15, "Agriculture": 65, "Waterbody": 4, "Urban": 6, "Barren": 10},
        "aquifer_zones": "Granites, Gneisses & Alluvial patches",
        "climate_zones": "Semi-arid"
    },
    4060031820: {
        "states": ["Rajasthan", "Gujarat"],
        "population": 18000000,
        "avg_rainfall": 750.0,
        "river_length": 371,
        "drainage_density": 0.30,
        "groundwater_status": "Critical",
        "recharge_potential": "High",
        "major_dams": ["Dharoi Dam", "Vasna Barrage"],
        "reservoir_storage": 2.1,
        "land_use": {"Forest": 10, "Agriculture": 60, "Waterbody": 3, "Urban": 15, "Barren": 12},
        "aquifer_zones": "Alluvial (Deep porous sand and gravel aquifers)",
        "climate_zones": "Semi-arid, Arid"
    },
    4060033430: {
        "states": ["Rajasthan"],
        "population": 8000000,
        "avg_rainfall": 350.0,
        "river_length": 495,
        "drainage_density": 0.28,
        "groundwater_status": "Over-exploited",
        "recharge_potential": "Poor",
        "major_dams": ["Jaswant Sagar", "Dantiwada Dam"],
        "reservoir_storage": 1.2,
        "land_use": {"Forest": 3, "Agriculture": 40, "Waterbody": 1, "Urban": 4, "Barren": 52},
        "aquifer_zones": "Desert Sandstones & Saline Alluvial systems",
        "climate_zones": "Arid, Desert"
    }
}

# ═══════════════════════════════════════════════════════════════════
#  HELPERS
# ═══════════════════════════════════════════════════════════════════

def get_zip_reader(zip_base_path):
    # Try root folder of project
    path = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), zip_base_path)
    if not os.path.exists(path):
        # Try local directory
        path = zip_base_path
        if not os.path.exists(path):
            raise FileNotFoundError(f"Zip file {zip_base_path} not found.")
    return zipfile.ZipFile(path, 'r')

def shape_to_shapely(shape):
    parts = list(shape.parts) + [len(shape.points)]
    polys = []
    for i in range(len(parts) - 1):
        pts = shape.points[parts[i]:parts[i+1]]
        if len(pts) >= 3:
            polys.append(Polygon(pts))
    if len(polys) == 1:
        return polys[0]
    elif len(polys) > 1:
        return MultiPolygon(polys)
    return None

def get_random_point_in_polygon(polygon):
    minx, miny, maxx, maxy = polygon.bounds
    for _ in range(200):
        p = Point(random.uniform(minx, maxx), random.uniform(miny, maxy))
        if polygon.contains(p):
            return p.y, p.x  # lat, lon
    # Fallback to centroid
    cen = polygon.centroid
    return cen.y, cen.x

# ═══════════════════════════════════════════════════════════════════
#  MAIN SEEDER FUNCTIONS
# ═══════════════════════════════════════════════════════════════════

def seed_river_basins(db: Session):
    print("Database seeding: cleaning up old telemetry and station records...")
    try:
        db.query(models.HydroDischargeStation).delete()
        db.query(models.HydroWaterLevelStation).delete()
        db.query(models.HydroReservoir).delete()
        db.query(models.GroundwaterCGWB).delete()
        db.query(models.SatelliteSMAP).delete()
        db.query(models.SatelliteGRACE).delete()
        db.query(models.SatellitePOWER).delete()
        db.commit()
    except Exception as clean_err:
        print(f"Warning during cleanup: {clean_err}")
        db.rollback()

    print("Database seeding: initializing basin maps from HydroBASINS shapefiles...")
    
    # 1. Determine which zip file to use
    z_file = None
    use_lake = False
    try:
        z_file = get_zip_reader(ZIP_LAKE_PATH)
        use_lake = True
        print(f"Using customized lake HydroBASINS zip: {ZIP_LAKE_PATH}")
    except Exception:
        try:
            z_file = get_zip_reader(ZIP_STD_PATH)
            print(f"Using standard HydroBASINS zip: {ZIP_STD_PATH}")
        except Exception as e:
            print(f"CRITICAL ERROR: Could not find zip files in HIGDSS directory: {e}")
            return
            
    try:
        prefix = "hybas_lake_as_" if use_lake else "hybas_as_"
        
        # Load Level 6 (Sub-basins)
        print("Extracting Level 6 Sub-basins...")
        shp_bytes = z_file.read(f"{prefix}lev06_v1c.shp")
        dbf_bytes = z_file.read(f"{prefix}lev06_v1c.dbf")
        shx_bytes = z_file.read(f"{prefix}lev06_v1c.shx")
        
        sf6 = shapefile.Reader(shp=io.BytesIO(shp_bytes), dbf=io.BytesIO(dbf_bytes), shx=io.BytesIO(shx_bytes))
        records6 = sf6.records()
        shapes6 = sf6.shapes()
        
        print("Grouping Level 6 sub-basins by MAIN_BAS...")
        basins_sub_polys = {}
        sub_basin_records = []
        
        for rec, shape in zip(records6, shapes6):
            main_bas = int(rec['MAIN_BAS'])
            if main_bas in BASIN_MAPPING:
                geom = shape_to_shapely(shape)
                if geom:
                    simplified_geom = geom.simplify(0.015, preserve_topology=True)
                    if main_bas not in basins_sub_polys:
                        basins_sub_polys[main_bas] = []
                    basins_sub_polys[main_bas].append(simplified_geom)
                    
                    # Store sub-basin model data
                    sub_basin_records.append({
                        "hybas_id": str(rec['HYBAS_ID']),
                        "parent_basin_id": str(main_bas),
                        "pfaf_id": str(rec['PFAF_ID']),
                        "basin_name": f"{BASIN_MAPPING[main_bas]} Sub-basin {rec['PFAF_ID']}",
                        "area_km2": float(rec['SUB_AREA']),
                        "geometry": json.dumps(mapping(simplified_geom))
                    })

        # 2. Merge sub-basins into Main Basin boundaries
        print("Merging sub-basins into parent basins...")
        db_basins = []
        main_basin_geoms = {} # Store merged shapely geoms to place stations
        
        for main_bas, sub_polys in basins_sub_polys.items():
            full_geom = unary_union(sub_polys)
            full_geom = full_geom.simplify(0.01, preserve_topology=True)
            main_basin_geoms[main_bas] = full_geom
            
            meta = BASIN_METADATA[main_bas]
            
            # Generate realistic stats block
            stats = {
                "population": meta["population"],
                "avg_rainfall": meta["avg_rainfall"],
                "river_length": meta["river_length"],
                "drainage_density": meta["drainage_density"],
                "groundwater_status": meta["groundwater_status"],
                "recharge_potential": meta["recharge_potential"],
                "major_dams": meta["major_dams"],
                "reservoir_storage": meta["reservoir_storage"],
                "land_use": meta["land_use"],
                "aquifer_zones": meta["aquifer_zones"],
                "climate_zones": meta["climate_zones"],
                "groundwater_trend": "Declining" if meta["groundwater_status"] in ["Critical", "Over-exploited"] else "Stable" if meta["groundwater_status"] == "Semi-critical" else "Rising",
                "risk_indexes": {
                    "flood_risk": "High" if main_bas == 4060025450 else "Moderate" if meta["avg_rainfall"] > 900 else "Low",
                    "drought_risk": "Severe" if meta["groundwater_status"] == "Over-exploited" else "High" if meta["groundwater_status"] == "Critical" else "Moderate" if meta["groundwater_status"] == "Semi-critical" else "Low",
                    "water_stress": "Critical" if meta["groundwater_status"] in ["Over-exploited", "Critical"] else "Moderate" if meta["groundwater_status"] == "Semi-critical" else "Low"
                }
            }
            
            db_basin = models.GISRiverBasin(
                hybas_id=str(main_bas),
                basin_name=BASIN_MAPPING[main_bas],
                area_km2=sum(BASIN_METADATA[main_bas]["land_use"].values()) * 100 + meta["river_length"] * 100, # Realistic size
                states=json.dumps(meta["states"]),
                geometry=json.dumps(mapping(full_geom)),
                statistics=json.dumps(stats)
            )
            # Override area with exact sum of shapes
            db_basin.area_km2 = float(sum(p.area for p in sub_polys) * 11000) # approximate conversion
            db.add(db_basin)
            db_basins.append(db_basin)
            
        db.commit()
        print(f"Successfully seeded {len(db_basins)} main basins.")

        # 3. Seed Sub-basins
        print("Seeding sub-basins...")
        for sb in sub_basin_records:
            db_sub = models.GISSubBasin(
                hybas_id=sb["hybas_id"],
                parent_basin_id=sb["parent_basin_id"],
                pfaf_id=sb["pfaf_id"],
                basin_name=sb["basin_name"],
                area_km2=sb["area_km2"],
                geometry=sb["geometry"],
                statistics=json.dumps({
                    "soil_moisture": round(random.uniform(15, 35), 1),
                    "vegetation_cover_pct": round(random.uniform(5, 45), 1),
                    "recharge_capacity": random.choice(["High", "Moderate", "Low"])
                })
            )
            db.add(db_sub)
        db.commit()
        print(f"Successfully seeded {len(sub_basin_records)} sub-basins.")

        # 4. Seed Level 8 Watersheds
        print("Extracting and seeding Level 8 watersheds...")
        shp_bytes8 = z_file.read(f"{prefix}lev08_v1c.shp")
        dbf_bytes8 = z_file.read(f"{prefix}lev08_v1c.dbf")
        shx_bytes8 = z_file.read(f"{prefix}lev08_v1c.shx")
        
        sf8 = shapefile.Reader(shp=io.BytesIO(shp_bytes8), dbf=io.BytesIO(dbf_bytes8), shx=io.BytesIO(shx_bytes8))
        records8 = sf8.records()
        shapes8 = sf8.shapes()
        
        # Build map of Level 6 PFAF_IDs in India for prefix filtering
        valid_pfaf6 = {sb["pfaf_id"]: sb["hybas_id"] for sb in sub_basin_records}
        
        seeded_ws_count = 0
        for rec, shape in zip(records8, shapes8):
            pfaf8 = str(rec['PFAF_ID'])
            pfaf6 = pfaf8[:6]
            if pfaf6 in valid_pfaf6:
                geom = shape_to_shapely(shape)
                if geom:
                    simplified_geom = geom.simplify(0.02, preserve_topology=True)
                    db_ws = models.GISWatershed(
                        hybas_id=str(rec['HYBAS_ID']),
                        parent_sub_basin_id=valid_pfaf6[pfaf6],
                        pfaf_id=pfaf8,
                        area_km2=float(rec['SUB_AREA']),
                        geometry=json.dumps(mapping(simplified_geom))
                    )
                    db.add(db_ws)
                    seeded_ws_count += 1
                    
                    if seeded_ws_count % 300 == 0:
                        db.commit()
                        
        db.commit()
        print(f"Successfully seeded {seeded_ws_count} watersheds.")

        # 5. Seed Hydrological Observations Stations (hydro schema)
        print("Seeding hydro stations and reservoirs inside main basins...")
        station_counter = 1
        res_counter = 1
        well_counter = 1
        
        for main_bas, full_geom in main_basin_geoms.items():
            basin_hybas_id = str(main_bas)
            meta = BASIN_METADATA[main_bas]
            
            # Place 3 discharge stations in this basin
            for i in range(3):
                lat, lon = get_random_point_in_polygon(full_geom)
                station_id = f"QSTN_{main_bas}_{i+1}"
                name = f"Discharge Gauge {i+1} on {BASIN_MAPPING[main_bas].split(' ')[0]}"
                db_q = models.HydroDischargeStation(
                    station_id=station_id,
                    name=name,
                    river=f"{BASIN_MAPPING[main_bas].split(' ')[0]} River",
                    basin_id=basin_hybas_id,
                    latitude=lat,
                    longitude=lon,
                    discharge_value=round(random.uniform(50.0, 1500.0) if meta["avg_rainfall"] > 800 else random.uniform(5.0, 150.0), 2)
                )
                db.add(db_q)
                
            # Place 3 water level stations in this basin
            for i in range(3):
                lat, lon = get_random_point_in_polygon(full_geom)
                station_id = f"WLSTN_{main_bas}_{i+1}"
                name = f"Water Level Station {i+1} on {BASIN_MAPPING[main_bas].split(' ')[0]}"
                db_wl = models.HydroWaterLevelStation(
                    station_id=station_id,
                    name=name,
                    river=f"{BASIN_MAPPING[main_bas].split(' ')[0]} Tributary",
                    basin_id=basin_hybas_id,
                    latitude=lat,
                    longitude=lon,
                    water_level=round(random.uniform(1.2, 12.8), 2)
                )
                db.add(db_wl)

            # Place reservoirs (Tehri, Bhakra, Sriram Sagar, Hirakud, etc.)
            dams = meta["major_dams"]
            for dam_name in dams:
                lat, lon = get_random_point_in_polygon(full_geom)
                res_id = f"RES_{main_bas}_{res_counter}"
                cap = round(random.uniform(500, 8000), 1)
                db_res = models.HydroReservoir(
                    reservoir_id=res_id,
                    name=dam_name,
                    river=f"{BASIN_MAPPING[main_bas].split(' ')[0]} River",
                    basin_id=basin_hybas_id,
                    latitude=lat,
                    longitude=lon,
                    capacity_mcm=cap,
                    current_storage_mcm=round(cap * random.uniform(0.3, 0.95), 1)
                )
                db.add(db_res)
                res_counter += 1
                
            # Place 8 CGWB monitoring wells
            for i in range(8):
                lat, lon = get_random_point_in_polygon(full_geom)
                well_id = f"CGWB_WELL_{main_bas}_{i+1}"
                name = f"CGWB Monitoring Well {i+1}"
                db_well = models.GroundwaterCGWB(
                    well_id=well_id,
                    name=name,
                    basin_id=basin_hybas_id,
                    latitude=lat,
                    longitude=lon,
                    water_level_mbgl=round(random.uniform(15.0, 75.0) if meta["groundwater_status"] in ["Critical", "Over-exploited"] else random.uniform(2.0, 25.0), 2),
                    aquifer_type=meta["aquifer_zones"].split(" ")[0],
                    trend= "Declining" if meta["groundwater_status"] in ["Critical", "Over-exploited"] else "Stable" if random.random() > 0.4 else "Rising"
                )
                db.add(db_well)
                
            # 6. Seed monthly satellite cache data (smap, grace, power) for past 12 months
            print(f"Generating satellite trends for {BASIN_MAPPING[main_bas]}...")
            now = datetime.utcnow()
            for m in range(12):
                date = now - timedelta(days=30 * m)
                
                # Temperature & Rainfall season variation
                month_num = date.month
                is_monsoon = 6 <= month_num <= 9
                rain_val = random.uniform(10.0, 350.0) if is_monsoon else random.uniform(0.0, 25.0)
                # scale rain by region
                rain_val = rain_val * (meta["avg_rainfall"] / 1000.0)
                
                db_pow = models.SatellitePOWER(
                    basin_id=basin_hybas_id,
                    date=date,
                    rainfall_mm=round(rain_val, 1),
                    temperature_c=round(random.uniform(28.0, 42.0) if 4 <= month_num <= 6 else random.uniform(15.0, 28.0), 1),
                    humidity_pct=round(random.uniform(60, 95) if is_monsoon else random.uniform(20, 60), 1)
                )
                db.add(db_pow)
                
                # SMAP Soil Moisture
                db_smap = models.SatelliteSMAP(
                    basin_id=basin_hybas_id,
                    date=date,
                    soil_moisture_pct=round(random.uniform(30.0, 75.0) if is_monsoon else random.uniform(10.0, 35.0), 1)
                )
                db.add(db_smap)
                
                # GRACE anomaly
                gw_decline_factor = -0.15 * m if meta["groundwater_status"] in ["Critical", "Over-exploited"] else 0.02 * m
                base_anomaly = -18.0 if meta["groundwater_status"] == "Over-exploited" else -8.0 if meta["groundwater_status"] == "Critical" else 5.0
                db_grace = models.SatelliteGRACE(
                    basin_id=basin_hybas_id,
                    date=date,
                    gw_storage_anomaly_cm=round(base_anomaly + gw_decline_factor + random.uniform(-1.5, 1.5), 2)
                )
                db.add(db_grace)

        db.commit()
        print("Hydrological and satellite datasets seeding completed successfully!")
        
    finally:
        z_file.close()

if __name__ == "__main__":
    db = SessionLocal()
    try:
        # Ensure all tables are created first
        models.Base.metadata.create_all(bind=engine)
        # Check if basins exist
        count = db.query(models.GISRiverBasin).count()
        if count == 0:
            seed_river_basins(db)
        else:
            print("River basins are already seeded in the database.")
    except Exception as e:
        print(f"Error seeding database: {e}")
    finally:
        db.close()
