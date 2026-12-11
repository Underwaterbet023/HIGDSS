"use client";

import React, { useEffect, useRef } from "react";
import L from "leaflet";
import "leaflet/dist/leaflet.css";

interface HydroStation {
    station_id: string;
    name: string;
    river?: string;
    latitude: number;
    longitude: number;
    discharge_value?: number;
    water_level?: number;
}

interface Reservoir {
    reservoir_id: string;
    name: string;
    river?: string;
    latitude: number;
    longitude: number;
    capacity_mcm: number;
    current_storage_mcm: number;
}

interface CGWBWell {
    well_id: string;
    name: string;
    latitude: number;
    longitude: number;
    water_level_mbgl: number;
    aquifer_type?: string;
    trend?: string;
}

interface BasinMapProps {
    basinGeoJson: any;
    subBasinsGeoJson: any;
    watershedsGeoJson: any;
    selectedBasinId: string | null;
    selectedSubBasinId: string | null;
    selectedWatershedId: string | null;
    stations: {
        discharge_stations: HydroStation[];
        water_level_stations: HydroStation[];
        reservoirs: Reservoir[];
        cgwb_wells: CGWBWell[];
    } | null;
    onSelectSubBasin: (id: string) => void;
    onSelectWatershed: (id: string) => void;
    mapStyle?: "satellite" | "dark" | "terrain";
    isPickOutletActive?: boolean;
    onMapClickOutlet?: (lat: number, lng: number) => void;
    detectedBasinInfo?: any;
}

export default function BasinMap({
    basinGeoJson,
    subBasinsGeoJson,
    watershedsGeoJson,
    selectedBasinId,
    selectedSubBasinId,
    selectedWatershedId,
    stations,
    onSelectSubBasin,
    onSelectWatershed,
    mapStyle = "satellite",
    isPickOutletActive = false,
    onMapClickOutlet,
    detectedBasinInfo
}: BasinMapProps) {
    const containerRef = useRef<HTMLDivElement>(null);
    const mapRef = useRef<L.Map | null>(null);
    
    // Layers
    const baseLayerRef = useRef<L.TileLayer | null>(null);
    const labelsLayerRef = useRef<L.TileLayer | null>(null);
    
    const basinLayerGroup = useRef<L.LayerGroup | null>(null);
    const subBasinLayerGroup = useRef<L.LayerGroup | null>(null);
    const watershedLayerGroup = useRef<L.LayerGroup | null>(null);
    const markersLayerGroup = useRef<L.LayerGroup | null>(null);
    const outletMarkerGroup = useRef<L.LayerGroup | null>(null);

    // 1. Initialize Map
    useEffect(() => {
        if (!containerRef.current || mapRef.current) return;

        // Create map centered on India
        const map = L.map(containerRef.current, {
            center: [22.9734, 78.6568],
            zoom: 5,
            zoomControl: true,
            attributionControl: true
        });
        mapRef.current = map;

        // Initialize Layer Groups
        basinLayerGroup.current = L.layerGroup().addTo(map);
        subBasinLayerGroup.current = L.layerGroup().addTo(map);
        watershedLayerGroup.current = L.layerGroup().addTo(map);
        markersLayerGroup.current = L.layerGroup().addTo(map);
        outletMarkerGroup.current = L.layerGroup().addTo(map);

        // Standard CSS fix for Leaflet in Nextjs/React
        setTimeout(() => {
            map.invalidateSize();
        }, 200);

        return () => {
            map.remove();
            mapRef.current = null;
        };
    }, []);

    // Handle Map Clicks for Pick Outlet Mode
    useEffect(() => {
        if (!mapRef.current) return;
        const map = mapRef.current;

        const handleMapClick = (e: L.LeafletMouseEvent) => {
            if (onMapClickOutlet) {
                onMapClickOutlet(e.latlng.lat, e.latlng.lng);
            }
        };

        if (isPickOutletActive) {
            map.getContainer().style.cursor = "crosshair";
            map.on("click", handleMapClick);
        } else {
            map.getContainer().style.cursor = "";
            map.off("click", handleMapClick);
        }

        return () => {
            map.off("click", handleMapClick);
        };
    }, [isPickOutletActive, onMapClickOutlet]);

    // 2. Set Map Style (Default to Satellite)
    useEffect(() => {
        if (!mapRef.current) return;
        const map = mapRef.current;

        // Remove old layers
        if (baseLayerRef.current) map.removeLayer(baseLayerRef.current);
        if (labelsLayerRef.current) map.removeLayer(labelsLayerRef.current);

        if (mapStyle === "satellite") {
            baseLayerRef.current = L.tileLayer("https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}", {
                maxZoom: 19,
                attribution: "Tiles &copy; Esri &mdash; Source: Esri"
            }).addTo(map);

            labelsLayerRef.current = L.tileLayer("https://server.arcgisonline.com/ArcGIS/rest/services/Reference/World_Boundaries_and_Places/MapServer/tile/{z}/{y}/{x}", {
                maxZoom: 19
            }).addTo(map);
        } else if (mapStyle === "terrain") {
            baseLayerRef.current = L.tileLayer("https://server.arcgisonline.com/ArcGIS/rest/services/World_Physical_Map/MapServer/tile/{z}/{y}/{x}", {
                maxZoom: 15,
                attribution: "Tiles &copy; Esri"
            }).addTo(map);
        } else {
            // Dark Matter
            baseLayerRef.current = L.tileLayer("https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png", {
                maxZoom: 19,
                attribution: "&copy; OpenStreetMap &copy; CartoDB"
            }).addTo(map);
        }
    }, [mapStyle]);

    // 3. Render Main Basin Geometry
    useEffect(() => {
        if (!mapRef.current || !basinLayerGroup.current) return;
        basinLayerGroup.current.clearLayers();

        if (basinGeoJson) {
            const geoJsonLayer = L.geoJSON(basinGeoJson, {
                style: {
                    color: "#00f3ff", // Neon Cyan
                    weight: 3,
                    opacity: 0.9,
                    fillColor: "#00f3ff",
                    fillOpacity: 0.08
                }
            }).addTo(basinLayerGroup.current);

            // Fit map to bounds of main basin
            const bounds = geoJsonLayer.getBounds();
            if (bounds.isValid()) {
                mapRef.current.fitBounds(bounds, { padding: [30, 30] });
            }
        }
    }, [basinGeoJson, selectedBasinId]);

    // 4. Render Sub-Basins Geometries
    useEffect(() => {
        if (!mapRef.current || !subBasinLayerGroup.current) return;
        subBasinLayerGroup.current.clearLayers();

        if (subBasinsGeoJson) {
            L.geoJSON(subBasinsGeoJson, {
                style: (feature) => {
                    const isSelected = feature?.properties?.hybas_id === selectedSubBasinId;
                    return {
                        color: isSelected ? "#eab308" : "#38bdf8", // Yellow if selected, blue-sky otherwise
                        weight: isSelected ? 2.5 : 1.2,
                        opacity: 0.8,
                        fillColor: isSelected ? "#eab308" : "#38bdf8",
                        fillOpacity: isSelected ? 0.22 : 0.04,
                        dashArray: isSelected ? "" : "4 4"
                    };
                },
                onEachFeature: (feature, layer) => {
                    const name = feature?.properties?.basin_name || `Sub-basin ${feature?.properties?.pfaf_id}`;
                    layer.bindTooltip(`<b>${name}</b><br/>Area: ${feature?.properties?.area_km2.toLocaleString()} km²`, {
                        sticky: true,
                        className: "custom-leaflet-tooltip"
                    });
                    layer.on("click", () => {
                        if (feature?.properties?.hybas_id) {
                            onSelectSubBasin(feature.properties.hybas_id);
                        }
                    });
                }
            }).addTo(subBasinLayerGroup.current);
        }
    }, [subBasinsGeoJson, selectedSubBasinId]);

    // 5. Render Watersheds Geometries
    useEffect(() => {
        if (!mapRef.current || !watershedLayerGroup.current) return;
        watershedLayerGroup.current.clearLayers();

        if (watershedsGeoJson) {
            const geoJsonLayer = L.geoJSON(watershedsGeoJson, {
                style: (feature) => {
                    const isSelected = feature?.properties?.hybas_id === selectedWatershedId;
                    return {
                        color: isSelected ? "#22c55e" : "#fb7185", // Green if selected, rose otherwise
                        weight: isSelected ? 2 : 0.8,
                        opacity: 0.9,
                        fillColor: isSelected ? "#22c55e" : "#fb7185",
                        fillOpacity: isSelected ? 0.25 : 0.05
                    };
                },
                onEachFeature: (feature, layer) => {
                    layer.bindTooltip(`<b>Watershed ${feature?.properties?.pfaf_id}</b><br/>Area: ${feature?.properties?.area_km2.toFixed(1)} km²`, {
                        sticky: true,
                        className: "custom-leaflet-tooltip"
                    });
                    layer.on("click", () => {
                        if (feature?.properties?.hybas_id) {
                            onSelectWatershed(feature.properties.hybas_id);
                        }
                    });
                }
            }).addTo(watershedLayerGroup.current);

            // Fit map bounds to watersheds if we are viewing them
            const bounds = geoJsonLayer.getBounds();
            if (bounds.isValid() && selectedSubBasinId) {
                mapRef.current.fitBounds(bounds, { padding: [50, 50] });
            }
        }
    }, [watershedsGeoJson, selectedWatershedId]);

    // 6. Plot Telemetry Stations (Hydro, Reservoir, CGWB)
    useEffect(() => {
        if (!mapRef.current || !markersLayerGroup.current) return;
        markersLayerGroup.current.clearLayers();

        if (!stations) return;

        // Plot Discharge Stations
        stations.discharge_stations.forEach((s) => {
            const icon = L.divIcon({
                className: "custom-div-icon",
                html: `<div class="w-6 h-6 rounded-full bg-blue-500/20 border border-blue-400 flex items-center justify-center relative shadow-[0_0_10px_rgba(59,130,246,0.6)]">
                         <div class="absolute inset-0 rounded-full bg-blue-500 animate-ping opacity-45"></div>
                         <div class="w-2.5 h-2.5 rounded-full bg-blue-500"></div>
                       </div>`,
                iconSize: [24, 24],
                iconAnchor: [12, 12]
            });

            L.marker([s.latitude, s.longitude], { icon })
                .bindPopup(`
                    <div class="text-slate-800 p-1.5 space-y-1">
                        <div class="font-extrabold text-blue-600 text-xs border-b pb-0.5">${s.name}</div>
                        <div class="text-[10px]"><span class="font-bold">Station ID:</span> ${s.station_id}</div>
                        <div class="text-[10px]"><span class="font-bold">River:</span> ${s.river || "Unknown"}</div>
                        <div class="text-xs font-bold mt-1 bg-blue-50 text-blue-800 px-2 py-0.5 rounded flex justify-between">
                            <span>Live Discharge:</span> 
                            <span>${s.discharge_value?.toFixed(1)} m³/s</span>
                        </div>
                    </div>
                `)
                .addTo(markersLayerGroup.current!);
        });

        // Plot Water Level Stations
        stations.water_level_stations.forEach((s) => {
            const icon = L.divIcon({
                className: "custom-div-icon",
                html: `<div class="w-6 h-6 rounded-full bg-cyan-500/20 border border-cyan-400 flex items-center justify-center relative shadow-[0_0_10px_rgba(6,182,212,0.6)]">
                         <div class="absolute inset-0 rounded-full bg-cyan-400 animate-ping opacity-40"></div>
                         <div class="w-2.5 h-2.5 rounded-full bg-cyan-400"></div>
                       </div>`,
                iconSize: [24, 24],
                iconAnchor: [12, 12]
            });

            L.marker([s.latitude, s.longitude], { icon })
                .bindPopup(`
                    <div class="text-slate-800 p-1.5 space-y-1">
                        <div class="font-extrabold text-cyan-600 text-xs border-b pb-0.5">${s.name}</div>
                        <div class="text-[10px]"><span class="font-bold">Station ID:</span> ${s.station_id}</div>
                        <div class="text-[10px]"><span class="font-bold">River:</span> ${s.river || "Unknown"}</div>
                        <div class="text-xs font-bold mt-1 bg-cyan-50 text-cyan-800 px-2 py-0.5 rounded flex justify-between">
                            <span>Water Level:</span> 
                            <span>${s.water_level?.toFixed(2)} m</span>
                        </div>
                    </div>
                `)
                .addTo(markersLayerGroup.current!);
        });

        // Plot Reservoirs
        stations.reservoirs.forEach((r) => {
            const pct = (r.current_storage_mcm / r.capacity_mcm) * 100;
            const icon = L.divIcon({
                className: "custom-div-icon",
                html: `<div class="w-7 h-7 bg-slate-900 border border-blue-500 rounded flex items-center justify-center shadow-[0_0_12px_rgba(59,130,246,0.5)]">
                         <div class="w-5 h-5 bg-blue-600/30 text-[9px] font-bold text-blue-400 flex items-center justify-center rounded-sm">
                           ${Math.round(pct)}%
                         </div>
                       </div>`,
                iconSize: [28, 28],
                iconAnchor: [14, 14]
            });

            L.marker([r.latitude, r.longitude], { icon })
                .bindPopup(`
                    <div class="text-slate-800 p-1.5 space-y-1">
                        <div class="font-extrabold text-blue-800 text-xs border-b pb-0.5">Reservoir: ${r.name}</div>
                        <div class="text-[10px]"><span class="font-bold">Capacity:</span> ${r.capacity_mcm} MCM</div>
                        <div class="text-[10px]"><span class="font-bold">Storage:</span> ${r.current_storage_mcm} MCM</div>
                        <div class="w-full bg-slate-100 rounded-full h-2 mt-1 overflow-hidden">
                            <div class="bg-blue-600 h-full" style="width: ${pct}%"></div>
                        </div>
                    </div>
                `)
                .addTo(markersLayerGroup.current!);
        });

        // Plot CGWB Groundwater Wells
        stations.cgwb_wells.forEach((w) => {
            const isCritical = w.water_level_mbgl > 30;
            const markerColor = isCritical ? "bg-rose-500" : "bg-green-500";
            const borderCol = isCritical ? "border-rose-400" : "border-green-400";
            const glowCol = isCritical ? "rgba(244,63,94,0.6)" : "rgba(34,197,94,0.6)";

            const icon = L.divIcon({
                className: "custom-div-icon",
                html: `<div class="w-6 h-6 rounded-full bg-slate-950/40 border ${borderCol} flex items-center justify-center relative shadow-[0_0_10px_${glowCol}]">
                         <div class="w-2.5 h-2.5 rounded-full ${markerColor}"></div>
                       </div>`,
                iconSize: [24, 24],
                iconAnchor: [12, 12]
            });

            L.marker([w.latitude, w.longitude], { icon })
                .bindPopup(`
                    <div class="text-slate-800 p-1.5 space-y-1">
                        <div class="font-extrabold text-slate-800 text-xs border-b pb-0.5">${w.name} (CGWB)</div>
                        <div class="text-[10px]"><span class="font-bold">Well ID:</span> ${w.well_id}</div>
                        <div class="text-[10px]"><span class="font-bold">Aquifer:</span> ${w.aquifer_type || "N/A"}</div>
                        <div class="text-[10px]"><span class="font-bold">Trend:</span> 
                            <span class="${w.trend === 'Declining' ? 'text-rose-600 font-bold' : 'text-green-600 font-bold'}">${w.trend}</span>
                        </div>
                        <div class="text-xs font-bold mt-1 bg-slate-50 text-slate-800 px-2 py-0.5 rounded flex justify-between">
                            <span>Water Level:</span> 
                            <span>${w.water_level_mbgl.toFixed(2)} m BGL</span>
                        </div>
                    </div>
                `)
                .addTo(markersLayerGroup.current!);
        });

    }, [stations]);

    // Render Detected Basin Outlet & Google Earth FlyTo Animation
    useEffect(() => {
        if (!mapRef.current || !outletMarkerGroup.current) return;
        outletMarkerGroup.current.clearLayers();

        if (detectedBasinInfo) {
            const map = mapRef.current;
            const outletLat = detectedBasinInfo.outlet_lat || detectedBasinInfo.centroid?.[0];
            const outletLon = detectedBasinInfo.outlet_lon || detectedBasinInfo.centroid?.[1];

            if (detectedBasinInfo.bbox && Array.isArray(detectedBasinInfo.bbox) && detectedBasinInfo.bbox.length === 4) {
                const [minLon, minLat, maxLon, maxLat] = detectedBasinInfo.bbox;
                const bounds = L.latLngBounds([minLat, minLon], [maxLat, maxLon]);
                if (bounds.isValid()) {
                    map.flyToBounds(bounds, { padding: [50, 50], duration: 1.8 });
                }
            } else if (outletLat && outletLon) {
                map.flyTo([outletLat, outletLon], 11, {
                    animate: true,
                    duration: 1.8
                });
            }

            if (outletLat && outletLon) {
                const pulsingIcon = L.divIcon({
                    className: "custom-leaflet-outlet-pin",
                    html: `<div class="relative flex items-center justify-center">
                            <span class="animate-ping absolute inline-flex h-10 w-10 rounded-full bg-rose-500 opacity-75"></span>
                            <span class="relative inline-flex rounded-full h-6 w-6 bg-gradient-to-r from-rose-500 to-pink-500 border-2 border-white shadow-[0_0_15px_rgba(244,63,94,1)]"></span>
                           </div>`,
                    iconSize: [40, 40],
                    iconAnchor: [20, 20]
                });

                L.marker([outletLat, outletLon], { icon: pulsingIcon })
                    .bindPopup(`
                        <div class="p-2 space-y-1 text-xs">
                            <div class="font-extrabold text-rose-600 border-b pb-1">📍 DETECTED OUTLET POINT</div>
                            <div><span class="font-bold">Outlet Coords:</span> ${outletLat.toFixed(4)}° N, ${outletLon.toFixed(4)}° E</div>
                            <div><span class="font-bold">Nearest River:</span> ${detectedBasinInfo.nearest_river || "River Corridor"}</div>
                            <div><span class="font-bold">Watershed ID:</span> ${detectedBasinInfo.watershed_id}</div>
                            <div><span class="font-bold">Area:</span> ${detectedBasinInfo.area_km2} km²</div>
                        </div>
                    `)
                    .addTo(outletMarkerGroup.current)
                    .openPopup();
            }

            if (detectedBasinInfo.geometry) {
                L.geoJSON(detectedBasinInfo.geometry, {
                    style: {
                        color: "#ff007f",
                        weight: 4,
                        opacity: 0.9,
                        fillColor: "#ff007f",
                        fillOpacity: 0.35,
                        dashArray: "6, 6"
                    }
                }).addTo(outletMarkerGroup.current);
            }
        }
    }, [detectedBasinInfo]);

    return (
        <div className="relative w-full h-full rounded-xl overflow-hidden border border-white/10 bg-slate-950">
            <div ref={containerRef} className="w-full h-full z-0" />
            
            {/* Map Legends Overlay */}
            <div className="absolute bottom-4 left-4 z-[400] p-3 rounded-lg bg-slate-950/80 backdrop-blur-md border border-white/10 text-[9px] font-semibold space-y-2 select-none pointer-events-none text-slate-300">
                <div className="font-bold uppercase tracking-wider border-b border-white/5 pb-1 text-white">Hydrological Map Legend</div>
                <div className="flex items-center gap-2">
                    <span className="w-2.5 h-2.5 rounded-full bg-blue-500 animate-pulse"></span>
                    <span>NWIC Discharge Stations</span>
                </div>
                <div className="flex items-center gap-2">
                    <span className="w-2.5 h-2.5 rounded-full bg-cyan-400 animate-pulse"></span>
                    <span>NWIC Water Level Stations</span>
                </div>
                <div className="flex items-center gap-2">
                    <span className="w-4 h-4 bg-slate-900 border border-blue-500 rounded flex items-center justify-center"><span className="w-2.5 h-2.5 bg-blue-600 rounded-sm"></span></span>
                    <span>Dams & Reservoirs</span>
                </div>
                <div className="flex items-center gap-2">
                    <span className="w-2.5 h-2.5 rounded-full bg-green-500"></span>
                    <span>CGWB Monitoring Wells (Safe)</span>
                </div>
                <div className="flex items-center gap-2">
                    <span className="w-2.5 h-2.5 rounded-full bg-rose-500"></span>
                    <span>CGWB Wells (Critical Drawdown)</span>
                </div>
            </div>
            
            {/* Leaflet CSS Inject for markers */}
            <style jsx global>{`
                .custom-leaflet-tooltip {
                    background-color: #0f172a !important;
                    border: 1px solid rgba(255,255,255,0.15) !important;
                    border-radius: 0.375rem !important;
                    color: #f8fafc !important;
                    font-size: 10px !important;
                    font-family: inherit !important;
                    padding: 4px 8px !important;
                    box-shadow: 0 4px 6px -1px rgb(0 0 0 / 0.1), 0 2px 4px -2px rgb(0 0 0 / 0.1) !important;
                }
                .leaflet-popup-content-wrapper {
                    background-color: #ffffff !important;
                    border-radius: 0.5rem !important;
                    font-family: inherit !important;
                    box-shadow: 0 20px 25px -5px rgb(0 0 0 / 0.3) !important;
                }
                .leaflet-popup-tip {
                    background-color: #ffffff !important;
                }
            `}</style>
        </div>
    );
}
