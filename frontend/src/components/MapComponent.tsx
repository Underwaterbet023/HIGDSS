"use client";

import React, { useEffect, useRef } from "react";
import L from "leaflet";
import "leaflet/dist/leaflet.css";

interface Station {
  station_id: string;
  location: string;
  latitude: number;
  longitude: number;
  status: "Online" | "Warning" | "Critical" | "Offline";
  water_level?: number;
  ph?: number;
  tds?: number;
}

interface ActiveLayers {
  stations: boolean;
  boundaries: boolean;
  rivers: boolean;
  waterQuality: boolean;
  groundwaterIndex: boolean;
  heatmaps: boolean;
}

interface MapComponentProps {
  center: [number, number];
  zoom: number;
  stations?: Station[];
  selectedStationId?: string;
  onSelectStation?: (stationId: string) => void;
  overlayMode?: "temperature" | "rainfall" | "humidity" | "wind" | "solar" | "ndvi" | "soilMoisture" | "lst" | "surfaceWater" | "evapotranspiration" | "rechargePotential" | "vulnerability" | "watershed" | "none";
  overlayValue?: number; // Value to display on the searched location
  searchedLocationName?: string;
  mapStyle?: "satellite" | "dark" | "terrain" | "hybrid" | "osm";
  activeLayers?: ActiveLayers;
}

// Pre-coded District Risk Database for boundary & overlay simulation
const districtsData = [
  { name: "Jaisalmer, Rajasthan", lat: 26.9157, lon: 70.9083, risk: "Critical", score: 92 },
  { name: "Banaskantha, Gujarat", lat: 24.2384, lon: 72.4346, risk: "Critical", score: 88 },
  { name: "Delhi West, NCR", lat: 28.6139, lon: 77.2090, risk: "Critical", score: 85 },
  { name: "Ahmedabad, Gujarat", lat: 23.0225, lon: 72.5714, risk: "High", score: 78 },
  { name: "Lucknow, UP", lat: 26.8467, lon: 80.9462, risk: "Moderate", score: 55 },
  { name: "Hamirpur, HP", lat: 31.6862, lon: 76.5212, risk: "Low", score: 18 },
  { name: "Chennai South, TN", lat: 13.0827, lon: 80.2707, risk: "High", score: 72 },
  { name: "Bhopal, MP", lat: 23.2599, lon: 77.4126, risk: "Low", score: 24 }
];

// Helper to generate GEE-style irregular region polygon around a center point
const getDistrictPolygon = (lat: number, lon: number, scale = 1.0, seed = 0) => {
  const points: [number, number][] = [];
  const numSides = 10;
  const baseRadius = 0.45 * scale; // ~45 km base radius
  for (let i = 0; i < numSides; i++) {
    const angle = (i * 2 * Math.PI) / numSides;
    // Seeded noise for consistent shapes per location
    const noise = Math.sin(seed + i * 2.7) * 0.18 + Math.cos(seed * 0.5 + i * 1.3) * 0.12;
    const r = baseRadius * (0.75 + noise);
    points.push([
      lat + r * Math.sin(angle) * 0.8,
      lon + r * Math.cos(angle)
    ]);
  }
  return points;
};

// Major rivers coordinate paths flowing across Indian states
const riversData = [
  {
    name: "Ganges River Basin",
    path: [
      [28.6139, 77.2090], // Delhi area
      [27.1767, 78.0081], // Agra area
      [26.8467, 80.9462], // Lucknow area
      [25.5941, 85.1376], // Patna area
      [22.5726, 88.3639]  // Kolkata area
    ] as [number, number][],
    flowRate: "12,400 m³/s"
  },
  {
    name: "Narmada River Basin",
    path: [
      [23.2599, 77.4126], // Bhopal area
      [22.7196, 75.8577], // Indore area
      [21.7453, 72.9515]  // Bharuch outlet
    ] as [number, number][],
    flowRate: "2,800 m³/s"
  },
  {
    name: "Sabarmati River Basin",
    path: [
      [24.3411, 72.4333], // Banaskantha area
      [23.0225, 72.5714], // Ahmedabad area
      [22.2587, 72.2356]  // Gulf of Khambhat
    ] as [number, number][],
    flowRate: "350 m³/s"
  }
];

export default function MapComponent({
  center,
  zoom,
  stations = [],
  selectedStationId,
  onSelectStation,
  overlayMode = "none",
  overlayValue,
  searchedLocationName,
  mapStyle = "satellite",
  activeLayers
}: MapComponentProps) {
  const mapRef = useRef<HTMLDivElement>(null);
  const leafletMap = useRef<L.Map | null>(null);
  const markersGroup = useRef<L.LayerGroup | null>(null);
  const searchedMarker = useRef<L.CircleMarker | null>(null);
  const tileLayerRef = useRef<L.TileLayer | null>(null);
  const labelsLayerRef = useRef<L.TileLayer | null>(null);

  // Layer groups for each of the GIS interactive layer toggles
  const boundariesGroup = useRef<L.LayerGroup | null>(null);
  const riversGroup = useRef<L.LayerGroup | null>(null);
  const waterQualityGroup = useRef<L.LayerGroup | null>(null);
  const groundwaterGroup = useRef<L.LayerGroup | null>(null);
  const heatmapsGroup = useRef<L.LayerGroup | null>(null);
  const assetsGroup = useRef<L.LayerGroup | null>(null);


  useEffect(() => {
    if (!mapRef.current || leafletMap.current) return;

    // Initialize Leaflet Map
    const map = L.map(mapRef.current, {
      center: center,
      zoom: zoom,
      zoomControl: false,
      attributionControl: false
    });

    L.control.zoom({ position: "topright" }).addTo(map);

    leafletMap.current = map;
    
    // Add all layer groups to map
    markersGroup.current = L.layerGroup().addTo(map);
    boundariesGroup.current = L.layerGroup().addTo(map);
    riversGroup.current = L.layerGroup().addTo(map);
    waterQualityGroup.current = L.layerGroup().addTo(map);
    groundwaterGroup.current = L.layerGroup().addTo(map);
    heatmapsGroup.current = L.layerGroup().addTo(map);
    assetsGroup.current = L.layerGroup().addTo(map);


    return () => {
      if (leafletMap.current) {
        leafletMap.current.remove();
        leafletMap.current = null;
      }
    };
  }, []);

  // Dynamically update map tile base layer
  useEffect(() => {
    if (!leafletMap.current) return;

    // Remove existing tile layers
    if (tileLayerRef.current) {
      leafletMap.current.removeLayer(tileLayerRef.current);
      tileLayerRef.current = null;
    }
    if (labelsLayerRef.current) {
      leafletMap.current.removeLayer(labelsLayerRef.current);
      labelsLayerRef.current = null;
    }

    if (mapStyle === "satellite") {
      // Esri Satellite tiles
      tileLayerRef.current = L.tileLayer("https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}", {
        maxZoom: 19,
        attribution: "Tiles &copy; Esri &mdash; Source: Esri, i-cubed, USDA, USGS, AEX, GeoEye, Getmapping, Aerogrid, IGN, IGP, UPR-EGP, and the GIS User Community"
      }).addTo(leafletMap.current);

      // Esri Boundaries and Places labels overlay (so city names and borders show on top of satellite)
      labelsLayerRef.current = L.tileLayer("https://server.arcgisonline.com/ArcGIS/rest/services/Reference/World_Boundaries_and_Places/MapServer/tile/{z}/{y}/{x}", {
        maxZoom: 19,
        attribution: "Labels &copy; Esri"
      }).addTo(leafletMap.current);
    } else if (mapStyle === "terrain") {
      // Esri World Hillshade / Terrain tiles
      tileLayerRef.current = L.tileLayer("https://server.arcgisonline.com/ArcGIS/rest/services/World_Physical_Map/MapServer/tile/{z}/{y}/{x}", {
        maxZoom: 15,
        attribution: "Tiles &copy; Esri"
      }).addTo(leafletMap.current);
    } else if (mapStyle === "hybrid") {
      // Hybrid: Esri Satellite with Transportation/Places overlay
      tileLayerRef.current = L.tileLayer("https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}", {
        maxZoom: 19,
        attribution: "Tiles &copy; Esri"
      }).addTo(leafletMap.current);
      labelsLayerRef.current = L.tileLayer("https://server.arcgisonline.com/ArcGIS/rest/services/Reference/World_Boundaries_and_Places/MapServer/tile/{z}/{y}/{x}", {
        maxZoom: 19,
        attribution: "Labels &copy; Esri"
      }).addTo(leafletMap.current);
    } else if (mapStyle === "osm") {
      // OpenStreetMap Standard tiles
      tileLayerRef.current = L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
        maxZoom: 19,
        attribution: "&copy; OpenStreetMap contributors"
      }).addTo(leafletMap.current);
    } else {
      // Dark CartoDB tiles (default for "dark" or unspecified)
      tileLayerRef.current = L.tileLayer("https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png", {
        maxZoom: 19,
        attribution: "&copy; OpenStreetMap &copy; CartoDB"
      }).addTo(leafletMap.current);
    }
  }, [mapStyle]);

  // Update map center/zoom when props change (only when center actually changes)
  const prevCenterRef = useRef<[number, number] | null>(null);
  const userInteractedRef = useRef<boolean>(false);
  
  // Track user interaction to avoid resetting view
  useEffect(() => {
    if (!leafletMap.current) return;
    
    const map = leafletMap.current;
    
    const handleInteraction = () => {
      userInteractedRef.current = true;
    };
    
    map.on('zoomstart', handleInteraction);
    map.on('dragstart', handleInteraction);
    
    return () => {
      map.off('zoomstart', handleInteraction);
      map.off('dragstart', handleInteraction);
    };
  }, []);
  
  useEffect(() => {
    if (!leafletMap.current) return;
    
    const map = leafletMap.current;
    const currentMapCenter = map.getCenter();
    
    // Check if the center prop has actually changed from the last center prop we handled
    const centerPropChanged = !prevCenterRef.current || 
      prevCenterRef.current[0] !== center[0] || 
      prevCenterRef.current[1] !== center[1];
    
    const hasCenterChanged = !prevCenterRef.current || 
      Math.abs(currentMapCenter.lat - center[0]) > 0.1 || 
      Math.abs(currentMapCenter.lng - center[1]) > 0.1;
    
    // If the center prop changed (e.g. user selected new station or searched a city), we ALWAYS set the view
    // If center didn't change but hasCenterChanged is true (user dragged map), we only set if user hasn't interacted
    if (centerPropChanged || (hasCenterChanged && !userInteractedRef.current) || (!prevCenterRef.current)) {
      map.setView(center, zoom);
      prevCenterRef.current = center;
      userInteractedRef.current = false; // Reset interaction flag when manually setting center
    }
  }, [center, zoom]);

  // Update station markers (controlled by activeLayers.stations)
  useEffect(() => {
    if (!leafletMap.current || !markersGroup.current) return;

    markersGroup.current.clearLayers();

    // If activeLayers is provided and stations layer is unchecked, do not draw
    if (activeLayers && !activeLayers.stations) {
      return;
    }

    stations.forEach((station) => {
      const isSelected = station.station_id === selectedStationId;
      
      // Determine color based on status
      let color = "#10b981"; // Online (Green)
      if (station.status === "Warning") color = "#f59e0b"; // Warning (Amber)
      if (station.status === "Critical") color = "#ef4444"; // Critical (Red)
      if (station.status === "Offline") color = "#64748b"; // Offline (Slate)

      const marker = L.circleMarker([station.latitude, station.longitude], {
        radius: isSelected ? 12 : 7,
        fillColor: color,
        color: isSelected ? "#ffffff" : color,
        weight: isSelected ? 3 : 1,
        opacity: 0.9,
        fillOpacity: 0.75
      });

      // Bind premium popup with real-time station metrics
      const popupContent = `
        <div style="background-color: #020817; color: #f1f5f9; font-family: sans-serif; padding: 8px; border-radius: 8px; border: 1px solid rgba(255,255,255,0.1); min-width: 140px;">
          <h4 style="margin: 0 0 6px 0; font-size: 11px; font-weight: bold; color: #ffffff; text-transform: uppercase;">${station.location}</h4>
          <div style="font-size: 10px; display: grid; gap: 4px;">
            <div>ID: <strong style="color: #3b82f6;">${station.station_id}</strong></div>
            <div>Status: <strong style="color: ${color};">${station.status}</strong></div>
            ${station.water_level ? `<div>Water Level: <strong style="color: #60a5fa;">${station.water_level} m</strong></div>` : ""}
            ${station.ph ? `<div>pH: <strong style="color: #34d399;">${station.ph}</strong></div>` : ""}
            ${station.tds ? `<div>TDS: <strong style="color: #a78bfa;">${station.tds} ppm</strong></div>` : ""}
          </div>
        </div>
      `;

      marker.bindPopup(popupContent, {
        closeButton: false,
        className: "custom-leaflet-popup"
      });

      if (onSelectStation) {
        marker.on("click", () => {
          onSelectStation(station.station_id);
        });
      }

      markersGroup.current?.addLayer(marker);
    });
  }, [stations, selectedStationId, onSelectStation, activeLayers?.stations]);

  // Update district boundaries layer
  useEffect(() => {
    if (!leafletMap.current || !boundariesGroup.current) return;

    boundariesGroup.current.clearLayers();

    // Default to true if activeLayers is not passed to preserve existing styles
    const showBoundaries = activeLayers ? activeLayers.boundaries : true;

    if (showBoundaries) {
      districtsData.forEach((district) => {
        const polygonPoints = getDistrictPolygon(district.lat, district.lon);
        let color = "#3b82f6"; // default blue
        if (district.risk === "Critical") color = "#ef4444"; // red
        else if (district.risk === "High") color = "#f59e0b"; // orange
        else if (district.risk === "Moderate") color = "#eab308"; // yellow
        else if (district.risk === "Low") color = "#10b981"; // green

        const polygon = L.polygon(polygonPoints, {
          color: color,
          weight: 2,
          opacity: 0.8,
          dashArray: "5, 7",
          fillColor: color,
          fillOpacity: 0.15
        });

        polygon.bindPopup(`
          <div style="background-color: #020817; color: #f1f5f9; font-family: sans-serif; padding: 6px; border-radius: 6px; border: 1px solid rgba(255,255,255,0.1); min-width: 130px;">
            <h4 style="margin: 0 0 4px 0; font-size: 11px; font-weight: bold; color: #ffffff;">${district.name}</h4>
            <div style="font-size: 10px;">
              Drought Risk: <strong style="color: ${color};">${district.risk} (${district.score}/100)</strong>
            </div>
          </div>
        `, { closeButton: false });

        boundariesGroup.current?.addLayer(polygon);
      });
    }
  }, [activeLayers?.boundaries]);

  // Update rivers and streamflow lines layer
  useEffect(() => {
    if (!leafletMap.current || !riversGroup.current) return;

    riversGroup.current.clearLayers();

    if (activeLayers?.rivers) {
      riversData.forEach((river) => {
        const polyline = L.polyline(river.path, {
          color: "#0ea5e9", // beautiful deep sky-blue/cyan
          weight: 3.5,
          opacity: 0.85,
          lineJoin: "round"
        });

        polyline.bindPopup(`
          <div style="background-color: #020817; color: #f1f5f9; font-family: sans-serif; padding: 6px; border-radius: 6px; border: 1px solid rgba(255,255,255,0.1); min-width: 140px;">
            <h4 style="margin: 0 0 4px 0; font-size: 11px; font-weight: bold; color: #38bdf8;">${river.name}</h4>
            <div style="font-size: 10px;">
              Est. Flow Rate: <strong style="color: #60a5fa;">${river.flowRate}</strong>
            </div>
          </div>
        `, { closeButton: false });

        riversGroup.current?.addLayer(polyline);
      });
    }
  }, [activeLayers?.rivers]);

  // Update water quality heat-zones layer
  useEffect(() => {
    if (!leafletMap.current || !waterQualityGroup.current) return;

    waterQualityGroup.current.clearLayers();

    if (activeLayers?.waterQuality) {
      districtsData.forEach((district) => {
        let color = "#10b981"; // green (excellent)
        let label = "Excellent (pH 7.2, TDS 150)";
        
        if (district.name.includes("Jaisalmer")) {
          color = "#ef4444"; // red
          label = "Critical Salinity (TDS 820)";
        } else if (district.name.includes("Delhi")) {
          color = "#f59e0b"; // orange
          label = "Poor (Hard, TDS 680)";
        } else if (district.name.includes("Lucknow")) {
          color = "#f59e0b"; // orange
          label = "Moderate Acidic (pH 6.2)";
        } else if (district.name.includes("Chennai")) {
          color = "#eab308"; // yellow
          label = "Brackish (TDS 450)";
        } else if (district.name.includes("Banaskantha")) {
          color = "#ef4444"; // red
          label = "High Fluoride & TDS";
        }

        const circle = L.circle([district.lat, district.lon], {
          radius: 75000, // 75km area circle
          fillColor: color,
          color: color,
          weight: 1.5,
          opacity: 0.6,
          fillOpacity: 0.22
        });

        circle.bindPopup(`
          <div style="background-color: #020817; color: #f1f5f9; font-family: sans-serif; padding: 6px; border-radius: 6px; border: 1px solid rgba(255,255,255,0.1); min-width: 150px;">
            <h4 style="margin: 0 0 4px 0; font-size: 11px; font-weight: bold; color: #ffffff;">${district.name.split(",")[0]} Zone</h4>
            <div style="font-size: 10px;">
              Water Class: <strong style="color: ${color};">${label}</strong>
            </div>
          </div>
        `, { closeButton: false });

        waterQualityGroup.current?.addLayer(circle);
      });
    }
  }, [activeLayers?.waterQuality]);

  // Update groundwater/aquifer mass anomalies layer (NASA GRACE gravity modeling)
  useEffect(() => {
    if (!leafletMap.current || !groundwaterGroup.current) return;

    groundwaterGroup.current.clearLayers();

    // Default to true if activeLayers is not passed to keep original layout style
    const showGroundwater = activeLayers ? activeLayers.groundwaterIndex : true;

    if (showGroundwater) {
      // 1. Indo-Gangetic Basin deficit zone
      const gangeticCenter: [number, number] = [26.5, 81.0];
      const gangeticDeficit = L.circle(gangeticCenter, {
        radius: 260000, // 260km
        fillColor: "#ea580c", // Amber/orange
        color: "#ea580c",
        weight: 2,
        opacity: 0.7,
        dashArray: "10, 10",
        fillOpacity: 0.15
      });

      gangeticDeficit.bindPopup(`
        <div style="background-color: #020817; color: #f1f5f9; font-family: sans-serif; padding: 6px; border-radius: 6px; border: 1px solid rgba(255,255,255,0.1); min-width: 170px;">
          <h4 style="margin: 0 0 4px 0; font-size: 11px; font-weight: bold; color: #f97316;">Indo-Gangetic Basin</h4>
          <div style="font-size: 10px; display: grid; gap: 2px;">
            <div>Anomaly: <strong style="color: #f97316;">Severe Mass Deficit</strong></div>
            <div>Water Height: <strong style="color: #ef4444;">-12.4 cm equivalent</strong></div>
            <div>Source: <strong style="color: #60a5fa;">NASA GRACE Mission</strong></div>
          </div>
        </div>
      `, { closeButton: false });

      groundwaterGroup.current.addLayer(gangeticDeficit);

      // 2. Thar Desert Aquifer Stress zone
      const tharCenter: [number, number] = [26.5, 71.5];
      const tharDeficit = L.circle(tharCenter, {
        radius: 170000, // 170km
        fillColor: "#dc2626", // Red
        color: "#dc2626",
        weight: 2,
        opacity: 0.7,
        dashArray: "10, 10",
        fillOpacity: 0.18
      });

      tharDeficit.bindPopup(`
        <div style="background-color: #020817; color: #f1f5f9; font-family: sans-serif; padding: 6px; border-radius: 6px; border: 1px solid rgba(255,255,255,0.1); min-width: 170px;">
          <h4 style="margin: 0 0 4px 0; font-size: 11px; font-weight: bold; color: #ef4444;">Thar Aquifer Zone</h4>
          <div style="font-size: 10px; display: grid; gap: 2px;">
            <div>Anomaly: <strong style="color: #ef4444;">Critical Aquifer Depletion</strong></div>
            <div>Recharge Index: <strong style="color: #ef4444;">Extremely Low (&lt; 2%)</strong></div>
            <div>Telemetry: <strong style="color: #f59e0b;">NASA SMAP Soil Tracker</strong></div>
          </div>
        </div>
      `, { closeButton: false });

      groundwaterGroup.current.addLayer(tharDeficit);
    }
  }, [activeLayers?.groundwaterIndex]);

  // Update Interpolated Heatmaps layer (overlapping IDW simulation)
  useEffect(() => {
    if (!leafletMap.current || !heatmapsGroup.current) return;

    heatmapsGroup.current.clearLayers();

    if (activeLayers?.heatmaps) {
      districtsData.forEach((district) => {
        let color = "#3b82f6"; // Blue
        if (district.score > 85) color = "#dc2626"; // Red
        else if (district.score > 70) color = "#ea580c"; // Orange
        else if (district.score > 40) color = "#eab308"; // Yellow
        else color = "#10b981"; // Green

        // Render layered circles representing soft color heat gradients (simulates IDW surface interpolation)
        const radii = [140000, 85000, 35000];
        const opacities = [0.03, 0.06, 0.13];

        radii.forEach((radius, index) => {
          const heatCircle = L.circle([district.lat, district.lon], {
            radius: radius,
            fillColor: color,
            color: "transparent",
            fillOpacity: opacities[index],
            interactive: index === 2 // make only the center region clickable
          });

          if (index === 2) {
            heatCircle.bindPopup(`
              <div style="background-color: #020817; color: #f1f5f9; font-family: sans-serif; padding: 6px; border-radius: 6px; border: 1px solid rgba(255,255,255,0.1); min-width: 140px;">
                <h4 style="margin: 0 0 4px 0; font-size: 11px; font-weight: bold; color: #ffffff;">IDW Local Interpolation</h4>
                <div style="font-size: 10px;">
                  Calculated Hydrological Index: <strong style="color: ${color};">${(100 - district.score)} / 100</strong>
                </div>
              </div>
            `, { closeButton: false });
          }

          heatmapsGroup.current?.addLayer(heatCircle);
        });
      });
    }
  }, [activeLayers?.heatmaps]);

  // Extended spatial data points covering India for regional heatmap overlays
  const regionalDataPoints = [
    { name: "Jaisalmer, Rajasthan", lat: 26.9157, lon: 70.9083, gwStorage: -22.5, soilMoisture: 0.11, rainfall: 1.2, ndvi: 0.15, surfaceWater: 0.005, landUse: "Barren", recharge: "Very Low", score: 92 },
    { name: "Banaskantha, Gujarat", lat: 24.2384, lon: 72.4346, gwStorage: -18.3, soilMoisture: 0.16, rainfall: 3.5, ndvi: 0.22, surfaceWater: 0.012, landUse: "Cropland", recharge: "Low", score: 88 },
    { name: "Delhi NCR", lat: 28.6139, lon: 77.2090, gwStorage: -28.4, soilMoisture: 0.20, rainfall: 4.8, ndvi: 0.28, surfaceWater: 0.008, landUse: "Urban", recharge: "Very Low", score: 85 },
    { name: "Ahmedabad, Gujarat", lat: 23.0225, lon: 72.5714, gwStorage: -14.2, soilMoisture: 0.24, rainfall: 5.1, ndvi: 0.32, surfaceWater: 0.015, landUse: "Mixed", recharge: "Moderate", score: 78 },
    { name: "Lucknow, UP", lat: 26.8467, lon: 80.9462, gwStorage: -8.5, soilMoisture: 0.32, rainfall: 8.2, ndvi: 0.45, surfaceWater: 0.035, landUse: "Cropland", recharge: "High", score: 55 },
    { name: "Hamirpur, HP", lat: 31.6862, lon: 76.5212, gwStorage: -2.1, soilMoisture: 0.42, rainfall: 12.5, ndvi: 0.62, surfaceWater: 0.045, landUse: "Forest", recharge: "Very High", score: 18 },
    { name: "Chennai, TN", lat: 13.0827, lon: 80.2707, gwStorage: -16.8, soilMoisture: 0.19, rainfall: 6.4, ndvi: 0.30, surfaceWater: 0.022, landUse: "Urban", recharge: "Low", score: 72 },
    { name: "Bhopal, MP", lat: 23.2599, lon: 77.4126, gwStorage: -4.3, soilMoisture: 0.38, rainfall: 9.8, ndvi: 0.52, surfaceWater: 0.038, landUse: "Forest", recharge: "High", score: 24 },
    { name: "Mumbai, Maharashtra", lat: 19.0760, lon: 72.8777, gwStorage: -11.5, soilMoisture: 0.28, rainfall: 14.2, ndvi: 0.35, surfaceWater: 0.028, landUse: "Urban", recharge: "Moderate", score: 62 },
    { name: "Patna, Bihar", lat: 25.5941, lon: 85.1376, gwStorage: -6.2, soilMoisture: 0.36, rainfall: 10.5, ndvi: 0.48, surfaceWater: 0.042, landUse: "Cropland", recharge: "High", score: 35 },
    { name: "Guwahati, Assam", lat: 26.1445, lon: 91.7362, gwStorage: -1.8, soilMoisture: 0.52, rainfall: 18.6, ndvi: 0.68, surfaceWater: 0.065, landUse: "Forest", recharge: "Very High", score: 12 },
    { name: "Raipur, Chhattisgarh", lat: 21.2514, lon: 81.6296, gwStorage: -5.8, soilMoisture: 0.34, rainfall: 11.2, ndvi: 0.50, surfaceWater: 0.032, landUse: "Forest", recharge: "High", score: 30 },
    { name: "Roorkee, Uttarakhand", lat: 29.8543, lon: 77.8880, gwStorage: -7.4, soilMoisture: 0.30, rainfall: 9.1, ndvi: 0.44, surfaceWater: 0.025, landUse: "Mixed", recharge: "Moderate", score: 42 },
    { name: "Jodhpur, Rajasthan", lat: 26.2389, lon: 73.0243, gwStorage: -20.1, soilMoisture: 0.12, rainfall: 1.8, ndvi: 0.18, surfaceWater: 0.004, landUse: "Barren", recharge: "Very Low", score: 90 },
    { name: "Hyderabad, Telangana", lat: 17.3850, lon: 78.4867, gwStorage: -9.6, soilMoisture: 0.26, rainfall: 7.3, ndvi: 0.38, surfaceWater: 0.020, landUse: "Mixed", recharge: "Moderate", score: 58 },
    { name: "Bengaluru, Karnataka", lat: 12.9716, lon: 77.5946, gwStorage: -12.3, soilMoisture: 0.22, rainfall: 6.8, ndvi: 0.34, surfaceWater: 0.018, landUse: "Urban", recharge: "Low", score: 65 },
    { name: "Kolkata, West Bengal", lat: 22.5726, lon: 88.3639, gwStorage: -5.0, soilMoisture: 0.40, rainfall: 13.8, ndvi: 0.42, surfaceWater: 0.055, landUse: "Mixed", recharge: "High", score: 38 },
    { name: "Jaipur, Rajasthan", lat: 26.9124, lon: 75.7873, gwStorage: -15.8, soilMoisture: 0.18, rainfall: 3.2, ndvi: 0.25, surfaceWater: 0.010, landUse: "Cropland", recharge: "Low", score: 75 },
    { name: "Indore, MP", lat: 22.7196, lon: 75.8577, gwStorage: -6.5, soilMoisture: 0.33, rainfall: 8.5, ndvi: 0.46, surfaceWater: 0.028, landUse: "Cropland", recharge: "Moderate", score: 40 },
    { name: "Nagpur, Maharashtra", lat: 21.1458, lon: 79.0882, gwStorage: -7.8, soilMoisture: 0.30, rainfall: 7.6, ndvi: 0.40, surfaceWater: 0.024, landUse: "Mixed", recharge: "Moderate", score: 48 },
  ];

  // Helper: generate regional overlay layer data for a given overlay mode
  const getRegionalLayerInfo = (mode: string, pt: typeof regionalDataPoints[0]) => {
    switch (mode) {
      case "vulnerability": {
        const v = Math.abs(pt.gwStorage);
        const color = v > 20 ? "#dc2626" : v > 15 ? "#ea580c" : v > 8 ? "#f59e0b" : v > 4 ? "#3b82f6" : "#10b981";
        const label = v > 20 ? "Critical Depletion" : v > 15 ? "Severe Deficit" : v > 8 ? "Moderate Stress" : v > 4 ? "Mild Deficit" : "Healthy";
        return { color, value: `${pt.gwStorage.toFixed(1)} cm`, label, title: "GW Storage Anomaly", source: "NASA GRACE", radius: 80000 + v * 3000 };
      }
      case "soilMoisture": {
        const sm = pt.soilMoisture;
        const color = sm > 0.4 ? "#0369a1" : sm > 0.3 ? "#0ea5e9" : sm > 0.2 ? "#38bdf8" : sm > 0.15 ? "#f59e0b" : "#ef4444";
        const label = sm > 0.4 ? "Saturated" : sm > 0.3 ? "Moist" : sm > 0.2 ? "Moderate" : sm > 0.15 ? "Dry" : "Arid";
        return { color, value: `${(sm * 100).toFixed(0)}%`, label, title: "Soil Moisture", source: "NASA SMAP", radius: 75000 + sm * 100000 };
      }
      case "rainfall": {
        const r = pt.rainfall;
        const color = r > 12 ? "#1e3a8a" : r > 8 ? "#2563eb" : r > 5 ? "#3b82f6" : r > 2 ? "#93c5fd" : "#fbbf24";
        const label = r > 12 ? "Heavy" : r > 8 ? "Moderate-High" : r > 5 ? "Moderate" : r > 2 ? "Light" : "Scanty";
        return { color, value: `${r.toFixed(1)} mm/day`, label, title: "Avg. Rainfall", source: "CHIRPS / NASA POWER", radius: 70000 + r * 4000 };
      }
      case "ndvi": {
        const n = pt.ndvi;
        const color = n > 0.55 ? "#14532d" : n > 0.4 ? "#15803d" : n > 0.3 ? "#22c55e" : n > 0.2 ? "#86efac" : "#fde68a";
        const label = n > 0.55 ? "Dense Vegetation" : n > 0.4 ? "Moderate Vegetation" : n > 0.3 ? "Sparse Vegetation" : n > 0.2 ? "Low Vegetation" : "Barren / Urban";
        return { color, value: n.toFixed(3), label, title: "NDVI", source: "MODIS via GEE", radius: 70000 + n * 80000 };
      }
      case "surfaceWater": {
        const sw = pt.surfaceWater;
        const color = sw > 0.05 ? "#1e3a8a" : sw > 0.03 ? "#2563eb" : sw > 0.015 ? "#60a5fa" : sw > 0.008 ? "#bfdbfe" : "#fef3c7";
        const label = sw > 0.05 ? "Major Water Body" : sw > 0.03 ? "Significant Surface Water" : sw > 0.015 ? "Moderate" : sw > 0.008 ? "Minor" : "Negligible";
        return { color, value: `${(sw * 100).toFixed(1)}%`, label, title: "Surface Water Extent", source: "JRC Global Surface Water", radius: 65000 + sw * 800000 };
      }
      case "lst": {
        const lu = pt.landUse;
        const colorMap: Record<string, string> = { "Forest": "#15803d", "Cropland": "#84cc16", "Urban": "#a855f7", "Mixed": "#f59e0b", "Barren": "#dc2626" };
        return { color: colorMap[lu] || "#94a3b8", value: lu, label: lu, title: "Land Use / Land Cover", source: "MODIS Land Cover", radius: 75000 };
      }
      case "rechargePotential": {
        const rp = pt.recharge;
        const colorMap: Record<string, string> = { "Very High": "#15803d", "High": "#22c55e", "Moderate": "#eab308", "Low": "#f97316", "Very Low": "#dc2626" };
        return { color: colorMap[rp] || "#94a3b8", value: rp, label: rp, title: "Recharge Potential", source: "ML Model (SMAP + SRTM + MODIS)", radius: 80000 };
      }
      default:
        return { color: "#3b82f6", value: "--", label: "--", title: mode, source: "Unknown", radius: 70000 };
    }
  };

  // Invalidate map size on prop changes to prevent collapsed/black viewport sections
  useEffect(() => {
    if (!leafletMap.current) return;
    const timer = setTimeout(() => {
      if (leafletMap.current) {
        leafletMap.current.invalidateSize();
      }
    }, 250);
    return () => clearTimeout(timer);
  }, [center, zoom, mapStyle, overlayMode]);

  // Update overlay layers
  useEffect(() => {
    if (!leafletMap.current) return;

    // Clean up previous overlay
    if (searchedMarker.current) {
      leafletMap.current.removeLayer(searchedMarker.current);
      searchedMarker.current = null;
    }

    if (overlayMode === "none") return;

    // Dynamically add custom searched location to regional points list so its polygon gets drawn
    const finalPoints = [...regionalDataPoints];
    if (overlayValue !== undefined && searchedLocationName) {
      const customCityName = searchedLocationName.split(",")[0].trim();
      const exists = finalPoints.some(pt => pt.name.toLowerCase().includes(customCityName.toLowerCase()));
      if (!exists) {
        const gwStorage = overlayMode === "vulnerability" ? overlayValue : -8.5;
        const soilMoisture = overlayMode === "soilMoisture" ? overlayValue : 0.25;
        const rainfall = overlayMode === "rainfall" ? overlayValue : 5.0;
        const ndvi = overlayMode === "ndvi" ? overlayValue : 0.35;
        const surfaceWater = overlayMode === "surfaceWater" ? overlayValue : 0.02;
        const score = overlayMode === "vulnerability" ? Math.round(50 - overlayValue * 2) : 50;

        finalPoints.push({
          name: searchedLocationName,
          lat: center[0],
          lon: center[1],
          gwStorage,
          soilMoisture,
          rainfall,
          ndvi,
          surfaceWater,
          landUse: "Mixed",
          recharge: "Moderate",
          score
        });
      }
    }

    // ──────────────────────────────────────────────────────────
    // MODE A: Single-point overlay (GIS Analytics with overlayValue)
    // ──────────────────────────────────────────────────────────
    if (overlayValue !== undefined) {
      if (overlayMode === "watershed") {
        const lat = center[0];
        const lon = center[1];
        const polygonPoints: [number, number][] = [
          [lat + 0.05, lon - 0.03], [lat + 0.03, lon + 0.05],
          [lat - 0.03, lon + 0.06], [lat - 0.06, lon - 0.02],
          [lat - 0.02, lon - 0.06], [lat + 0.05, lon - 0.03]
        ];
        const boundary = L.polygon(polygonPoints, { color: "#60a5fa", weight: 2, dashArray: "4, 4", fillColor: "#3b82f6", fillOpacity: 0.1 });
        const stream1 = L.polyline([[lat, lon], [lat + 0.015, lon + 0.015], [lat + 0.025, lon + 0.035]] as [number, number][], { color: "#2563eb", weight: 3 });
        const stream2 = L.polyline([[lat, lon], [lat - 0.018, lon - 0.012], [lat - 0.035, lon - 0.03]] as [number, number][], { color: "#2563eb", weight: 2 });
        const layerGroup = L.layerGroup([boundary, stream1, stream2]).addTo(leafletMap.current);
        boundary.bindPopup(`<div style="background-color:#020817;color:#f1f5f9;font-family:sans-serif;padding:6px;border-radius:6px;border:1px solid rgba(255,255,255,0.1);"><h4 style="margin:0 0 4px 0;font-size:11px;font-weight:bold;color:#3b82f6;">Delineated Watershed Basin</h4><span style="font-size:9px;color:#94a3b8;">DEM Grid Cell resolution: 30m (SRTM)</span></div>`, { closeButton: false }).openPopup();
        searchedMarker.current = layerGroup as any;
        return;
      }

      let color = "#3b82f6", radius = 24, label: string = overlayMode, unit = "";
      if (overlayMode === "temperature") { color = overlayValue < 15 ? "#3b82f6" : overlayValue <= 25 ? "#10b981" : overlayValue <= 32 ? "#f59e0b" : "#ef4444"; label = "Temperature"; unit = "°C"; }
      else if (overlayMode === "rainfall") { color = overlayValue > 50 ? "#1e3a8a" : overlayValue > 20 ? "#3b82f6" : "#60a5fa"; radius = Math.min(45, Math.max(15, overlayValue * 1.5)); label = "Rainfall"; unit = " mm"; }
      else if (overlayMode === "humidity") { color = overlayValue > 75 ? "#047857" : overlayValue > 50 ? "#10b981" : "#34d399"; radius = Math.min(35, Math.max(15, overlayValue * 0.4)); label = "Humidity"; unit = "%"; }
      else if (overlayMode === "wind") { color = overlayValue > 40 ? "#0891b2" : overlayValue > 20 ? "#06b6d4" : "#22d3ee"; label = "Wind Speed"; unit = " km/h"; }
      else if (overlayMode === "solar") { color = overlayValue > 600 ? "#b45309" : overlayValue > 400 ? "#eab308" : "#fef08a"; label = "Solar Flux"; unit = " W/m²"; }
      else if (overlayMode === "ndvi") { color = overlayValue > 0.5 ? "#15803d" : overlayValue > 0.3 ? "#22c55e" : "#86efac"; radius = 28; label = "NDVI"; }
      else if (overlayMode === "soilMoisture") { color = overlayValue > 0.35 ? "#0369a1" : overlayValue > 0.2 ? "#0ea5e9" : "#bae6fd"; radius = 28; label = "Soil Moisture"; }
      else if (overlayMode === "lst") { color = overlayValue > 32 ? "#ef4444" : overlayValue > 25 ? "#f97316" : "#3b82f6"; radius = 28; label = "Land Surface Temp"; unit = "°C"; }
      else if (overlayMode === "surfaceWater") { color = overlayValue > 0.05 ? "#1e3a8a" : overlayValue > 0.02 ? "#2563eb" : "#93c5fd"; radius = 28; label = "Surface Water"; }
      else if (overlayMode === "evapotranspiration") { color = overlayValue > 4.5 ? "#7e22ce" : overlayValue > 3.0 ? "#a855f7" : "#e9d5ff"; radius = 28; label = "Evapotranspiration"; unit = " mm/day"; }
      else if (overlayMode === "rechargePotential") { color = overlayValue > 70 ? "#22c55e" : overlayValue > 40 ? "#eab308" : "#ef4444"; radius = 28; label = "Recharge Potential"; }
      else if (overlayMode === "vulnerability") {
        const absVal = Math.abs(overlayValue);
        color = absVal > 20 ? "#dc2626" : absVal > 15 ? "#ea580c" : absVal > 8 ? "#f59e0b" : absVal > 4 ? "#3b82f6" : "#10b981";
        radius = 28;
        label = "GW Storage Anomaly";
        unit = " cm";
      }

      const marker = L.circleMarker(center, { radius, fillColor: color, color, weight: 1.5, opacity: 0.8, fillOpacity: 0.35 }).addTo(leafletMap.current);
      const displayVal = overlayMode === "soilMoisture" ? `${Math.round(overlayValue * 100)}%` : (overlayMode === "ndvi" || overlayMode === "surfaceWater") ? `${Number(overlayValue).toFixed(3)}` : `${overlayValue}`;
      marker.bindPopup(`<div style="background-color:#020817;color:#f1f5f9;font-family:sans-serif;padding:6px;border-radius:6px;border:1px solid rgba(255,255,255,0.1);text-align:center;"><h4 style="margin:0 0 4px 0;font-size:10px;color:#94a3b8;text-transform:uppercase;">${searchedLocationName || "Queried Location"}</h4><span style="font-size:12px;font-weight:bold;color:${color};">${label}: ${displayVal}${unit}</span></div>`, { closeButton: false }).openPopup();
      searchedMarker.current = marker;
    }

    // ──────────────────────────────────────────────────────────
    // MODE B: GEE-style region polygons (professional area shading)
    // ──────────────────────────────────────────────────────────
    const layers: L.Layer[] = [];

    finalPoints.forEach((pt, idx) => {
      const info = getRegionalLayerInfo(overlayMode, pt);
      const seed = pt.lat * 7.3 + pt.lon * 3.1 + idx;

      // Outer haze polygon (soft gradient border)
      const outerPoly = L.polygon(getDistrictPolygon(pt.lat, pt.lon, 1.8, seed), {
        fillColor: info.color,
        color: "transparent",
        fillOpacity: 0.06,
        interactive: false
      });
      layers.push(outerPoly);

      // Mid fill polygon (GEE-style area shading)
      const midPoly = L.polygon(getDistrictPolygon(pt.lat, pt.lon, 1.0, seed), {
        fillColor: info.color,
        color: info.color,
        weight: 1.5,
        opacity: 0.3,
        fillOpacity: 0.18,
        dashArray: "6, 4",
        interactive: false
      });
      layers.push(midPoly);

      // Inner core polygon (interactive with popup)
      const innerPoly = L.polygon(getDistrictPolygon(pt.lat, pt.lon, 0.6, seed), {
        fillColor: info.color,
        color: info.color,
        weight: 2,
        opacity: 0.7,
        fillOpacity: 0.32,
      });

      innerPoly.bindPopup(`
        <div style="background-color:#020817;color:#f1f5f9;font-family:sans-serif;padding:10px;border-radius:8px;border:1px solid rgba(255,255,255,0.1);min-width:190px;">
          <h4 style="margin:0 0 6px 0;font-size:12px;font-weight:bold;color:#ffffff;">${pt.name}</h4>
          <div style="font-size:10px;display:grid;gap:3px;">
            <div>${info.title}: <strong style="color:${info.color};">${info.value}</strong></div>
            <div>Classification: <strong style="color:${info.color};">${info.label}</strong></div>
            <div style="color:#64748b;font-size:9px;margin-top:3px;border-top:1px solid rgba(255,255,255,0.05);padding-top:3px;">Source: ${info.source}</div>
          </div>
        </div>
      `, { closeButton: false });

      layers.push(innerPoly);
    });

    const overlayGroup = L.layerGroup(layers).addTo(leafletMap.current);
    searchedMarker.current = overlayGroup as any;

  }, [center, overlayMode, overlayValue, searchedLocationName]);

  // Draw Master Hydrological Assets GIS Layers (Monitoring Stations, Borewells, Observation Wells, Groundwater Stations, Aquifers, Watersheds, Rivers & Streams, Recharge Structures, IoT Sensors, Boundaries)
  useEffect(() => {
    if (!leafletMap.current || !assetsGroup.current) return;

    assetsGroup.current.clearLayers();

    const [lat, lon] = center;
    const seed = lat * 1000 + lon * 100;

    // A helper to generate pseudo-random points around the center for dynamic local asset simulation
    const getOffsetPoint = (dLat: number, dLon: number) => {
      return [lat + dLat, lon + dLon] as [number, number];
    };

    // 1. Administrative Boundaries (District Boundary)
    const adminBoundaryPts = getDistrictPolygon(lat, lon, 1.2, seed);
    const adminPoly = L.polygon(adminBoundaryPts, {
      color: "#3b82f6",
      weight: 3,
      opacity: 0.8,
      dashArray: "8, 6",
      fillColor: "#3b82f6",
      fillOpacity: 0.05,
      interactive: true
    }).bindPopup(`<div style="background-color:#020817;color:#f1f5f9;font-family:sans-serif;padding:6px;border-radius:6px;border:1px solid rgba(255,255,255,0.1);"><h4 style="margin:0;font-size:11px;font-weight:bold;color:#3b82f6;">Administrative Boundary</h4><span style="font-size:9px;color:#94a3b8;">District Limits</span></div>`, { closeButton: false });
    assetsGroup.current.addLayer(adminPoly);

    // 2. Watershed Boundary
    const watershedPts = getDistrictPolygon(lat, lon, 0.8, seed + 1);
    const watershedPoly = L.polygon(watershedPts, {
      color: "#a855f7",
      weight: 2,
      opacity: 0.7,
      dashArray: "4, 4",
      fillColor: "#a855f7",
      fillOpacity: 0.04,
      interactive: true
    }).bindPopup(`<div style="background-color:#020817;color:#f1f5f9;font-family:sans-serif;padding:6px;border-radius:6px;border:1px solid rgba(255,255,255,0.1);"><h4 style="margin:0;font-size:11px;font-weight:bold;color:#a855f7;">Catchment Watershed Boundary</h4><span style="font-size:9px;color:#94a3b8;">Delineated Catchment Zone</span></div>`, { closeButton: false });
    assetsGroup.current.addLayer(watershedPoly);

    // 3. Aquifer Layer (Basaltic / Alluvial Aquifer)
    const aquiferPts = getDistrictPolygon(lat, lon, 1.5, seed + 2);
    const aquiferPoly = L.polygon(aquiferPts, {
      color: "#14b8a6",
      weight: 1,
      opacity: 0.5,
      fillColor: "#14b8a6",
      fillOpacity: 0.03,
      interactive: true
    }).bindPopup(`<div style="background-color:#020817;color:#f1f5f9;font-family:sans-serif;padding:6px;border-radius:6px;border:1px solid rgba(255,255,255,0.1);"><h4 style="margin:0;font-size:11px;font-weight:bold;color:#14b8a6;">Regional Aquifer Boundary</h4><span style="font-size:9px;color:#94a3b8;">Hydrogeological Aquifer Unit</span></div>`, { closeButton: false });
    assetsGroup.current.addLayer(aquiferPoly);

    // 4. Rivers & Streams (Local drainage network)
    const riverPath = [
      getOffsetPoint(0.08, -0.09),
      getOffsetPoint(0.02, -0.03),
      getOffsetPoint(-0.01, 0.02),
      getOffsetPoint(-0.07, 0.08)
    ];
    const riverLine = L.polyline(riverPath, {
      color: "#0284c7",
      weight: 4,
      opacity: 0.8,
      interactive: true
    }).bindPopup(`<div style="background-color:#020817;color:#f1f5f9;font-family:sans-serif;padding:6px;border-radius:6px;border:1px solid rgba(255,255,255,0.1);"><h4 style="margin:0;font-size:11px;font-weight:bold;color:#0284c7;">Main River Stream</h4></div>`, { closeButton: false });
    assetsGroup.current.addLayer(riverLine);

    const streamPath1 = [
      getOffsetPoint(0.05, 0.05),
      getOffsetPoint(0.01, 0.01),
      getOffsetPoint(-0.01, 0.02)
    ];
    const streamLine1 = L.polyline(streamPath1, {
      color: "#38bdf8",
      weight: 2,
      opacity: 0.7
    });
    assetsGroup.current.addLayer(streamLine1);

    // 5. Assets Markers (Borewells, Observation Wells, Groundwater Stations, Recharge Structures, Future IoT Locations)
    const assetItems = [
      { type: "Borewell", offset: [0.012, -0.025], color: "#3b82f6", iconText: "💧", details: "Depth: 120m, Yield: 15 m³/hr" },
      { type: "Borewell", offset: [-0.018, 0.035], color: "#3b82f6", iconText: "💧", details: "Depth: 95m, Yield: 12 m³/hr" },
      { type: "Observation Well", offset: [0.035, -0.012], color: "#a855f7", iconText: "👁️", details: "Water Table: 18.2 mbgl" },
      { type: "Observation Well", offset: [-0.022, -0.038], color: "#a855f7", iconText: "👁️", details: "Water Table: 16.5 mbgl" },
      { type: "Groundwater Station", offset: [0.015, 0.042], color: "#06b6d4", iconText: "🚉", details: "CGWB National Network No. 423" },
      { type: "Recharge Structure", offset: [-0.005, -0.015], color: "#10b981", iconText: "🧱", details: "Check Dam (Capacity: 25,000 m³)" },
      { type: "Recharge Structure", offset: [0.025, 0.018], color: "#10b981", iconText: "🧱", details: "Percolation Tank (Infiltration Shaft)" },
      { type: "IoT Sensor Location (Future)", offset: [-0.035, 0.015], color: "#f59e0b", iconText: "📡", details: "Planned ESP32 GPRS Node (Water Level + pH + TDS)" },
      { type: "IoT Sensor Location (Future)", offset: [0.042, 0.031], color: "#f59e0b", iconText: "📡", details: "Planned MQTT Water Flow Sensor" }
    ];

    assetItems.forEach((item) => {
      const pos = getOffsetPoint(item.offset[0], item.offset[1]);
      
      const customIcon = L.divIcon({
        className: "custom-gis-icon",
        html: `<div style="background-color: ${item.color}; border: 1.5px solid #ffffff; width: 22px; height: 22px; border-radius: 50%; display: flex; align-items: center; justify-content: center; font-size: 11px; box-shadow: 0 0 5px rgba(0,0,0,0.5);">${item.iconText}</div>`,
        iconSize: [22, 22],
        iconAnchor: [11, 11]
      });

      const marker = L.marker(pos, { icon: customIcon });

      marker.bindPopup(`
        <div style="background-color: #020817; color: #f1f5f9; font-family: sans-serif; padding: 8px; border-radius: 8px; border: 1px solid rgba(255,255,255,0.1); min-width: 140px;">
          <h4 style="margin: 0 0 4px 0; font-size: 11px; font-weight: bold; color: ${item.color}; text-transform: uppercase;">${item.type}</h4>
          <p style="margin: 0; font-size: 10px; color: #cbd5e1;">${item.details}</p>
        </div>
      `, { closeButton: false });

      assetsGroup.current?.addLayer(marker);
    });

  }, [center]);


  return (
    <div className="w-full h-full relative rounded-lg overflow-hidden border border-white/5 bg-slate-950">
      <div ref={mapRef} className="w-full h-full" />
      {/* GIS Legend overlay */}
      <div className="absolute bottom-2 left-2 bg-slate-950/90 border border-white/10 p-3 rounded-lg text-[9px] text-slate-300 font-sans z-[1000] space-y-1 shadow-lg max-w-[170px] pointer-events-auto">
        <div className="font-bold text-white uppercase tracking-wider border-b border-white/10 pb-1 mb-1 text-[10px]">GIS Assets Legend</div>
        <div className="flex items-center gap-1.5"><span className="w-2 h-2 rounded-full bg-[#10b981] inline-block" /> 🟢 Monitoring Station</div>
        <div className="flex items-center gap-1.5"><span className="w-2 h-2 rounded-full bg-[#3b82f6] inline-block flex items-center justify-center font-bold text-[6px] text-white">💧</span> 🔵 Borewell</div>
        <div className="flex items-center gap-1.5"><span className="w-2 h-2 rounded-full bg-[#a855f7] inline-block flex items-center justify-center font-bold text-[6px] text-white">👁️</span> 🟣 Observation Well</div>
        <div className="flex items-center gap-1.5"><span className="w-2 h-2 rounded-full bg-[#06b6d4] inline-block flex items-center justify-center font-bold text-[6px] text-white">🚉</span> 🔵 Groundwater Station</div>
        <div className="flex items-center gap-1.5"><span className="w-2 h-2 rounded-full bg-[#10b981] inline-block flex items-center justify-center font-bold text-[6px] text-white">🧱</span> 🟢 Recharge Structure</div>
        <div className="flex items-center gap-1.5"><span className="w-2 h-2 rounded-full bg-[#f59e0b] inline-block flex items-center justify-center font-bold text-[6px] text-white">📡</span> 🟡 IoT Sensor (Future)</div>
        <div className="flex items-center gap-1.5"><span className="w-3.5 h-0.5 border-t-2 border-dashed border-[#3b82f6] inline-block" /> Admin Boundary</div>
        <div className="flex items-center gap-1.5"><span className="w-3.5 h-0.5 border-t-2 border-dashed border-[#a855f7] inline-block" /> Watershed Boundary</div>
        <div className="flex items-center gap-1.5"><span className="w-3.5 h-1.5 bg-[#14b8a6]/20 border border-[#14b8a6] inline-block" /> Aquifer Layer</div>
        <div className="flex items-center gap-1.5"><span className="w-3.5 h-0.5 bg-[#0284c7] inline-block" /> Rivers & Streams</div>
      </div>
      {/* Visual coordinates footer watermark */}
      <div className="absolute bottom-2 right-2 bg-slate-950/80 border border-white/10 px-2.5 py-0.5 rounded text-[8px] text-slate-500 font-mono z-[1000] pointer-events-none">
        Lat: {center[0].toFixed(4)} | Lon: {center[1].toFixed(4)}
      </div>
    </div>
  );

}
