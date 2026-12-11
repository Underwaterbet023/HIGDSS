import { create } from "zustand";

export type CameraMode = "orbit" | "drone" | "ground" | "underground" | "well";

export type LayerId =
  | "satellite"
  | "terrain"
  | "dem"
  | "watershed"
  | "rivers"
  | "streams"
  | "roads"
  | "villages"
  | "buildings"
  | "landuse"
  | "forest"
  | "soil"
  | "geology"
  | "aquifer"
  | "wells"
  | "sensors"
  | "recharge"
  | "rainfallRadar"
  | "soilMoisture"
  | "groundwater"
  | "prediction"
  | "aiHeatmap"
  | "floodZone"
  | "droughtZone"
  | "landslide"
  | "waterQuality";

export const ALL_LAYERS: { id: LayerId; label: string; group: string }[] = [
  { id: "satellite", label: "Satellite Imagery", group: "Base" },
  { id: "terrain", label: "Terrain", group: "Base" },
  { id: "dem", label: "DEM Contours", group: "Base" },
  { id: "watershed", label: "Watershed", group: "Hydrology" },
  { id: "rivers", label: "Rivers", group: "Hydrology" },
  { id: "streams", label: "Streams", group: "Hydrology" },
  { id: "roads", label: "Roads", group: "Infra" },
  { id: "villages", label: "Villages", group: "Infra" },
  { id: "buildings", label: "Buildings", group: "Infra" },
  { id: "landuse", label: "Land Use", group: "Environment" },
  { id: "forest", label: "Forest", group: "Environment" },
  { id: "soil", label: "Soil", group: "Environment" },
  { id: "geology", label: "Geology", group: "Environment" },
  { id: "aquifer", label: "Aquifer", group: "Groundwater" },
  { id: "wells", label: "Monitoring Wells", group: "Groundwater" },
  { id: "sensors", label: "Sensor Network", group: "IoT" },
  { id: "recharge", label: "Recharge Flow", group: "Groundwater" },
  { id: "rainfallRadar", label: "Rainfall Radar", group: "Weather" },
  { id: "soilMoisture", label: "Soil Moisture", group: "Environment" },
  { id: "groundwater", label: "Groundwater Level", group: "Groundwater" },
  { id: "prediction", label: "AI Prediction", group: "AI" },
  { id: "aiHeatmap", label: "AI Heatmap", group: "AI" },
  { id: "floodZone", label: "Flood Zone", group: "Risk" },
  { id: "droughtZone", label: "Drought Zone", group: "Risk" },
  { id: "landslide", label: "Landslide Risk", group: "Risk" },
  { id: "waterQuality", label: "Water Quality", group: "AI" },
];

const defaultLayers = Object.fromEntries(
  ALL_LAYERS.map((l) => [
    l.id,
    ["terrain", "rivers", "roads", "villages", "forest", "wells", "sensors", "recharge", "groundwater", "prediction"].includes(l.id),
  ]),
) as Record<LayerId, boolean>;

export type TimeMode = "live" | "manual" | "simulation";
export type SimSpeed = 0.25 | 0.5 | 1 | 2 | 5 | 10 | 30 | 60 | 1440; // 1440 = 1 Day/min

interface TwinState {
  // Time & environment
  timeOfDay: number; // 0..1 (0 = midnight, 0.5 = noon, 1 = midnight)
  timeMode: TimeMode;
  simSpeed: SimSpeed;
  year: number; // 2020..2030
  rainfallMm: number; // 0..80
  // Camera
  cameraMode: CameraMode;
  // Layers
  layers: Record<LayerId, boolean>;
  // Actions
  setTimeOfDay: (v: number | ((prev: number) => number)) => void;
  setTimeMode: (m: TimeMode) => void;
  setSimSpeed: (s: SimSpeed) => void;
  setYear: (v: number) => void;
  setRainfall: (v: number) => void;
  setCameraMode: (m: CameraMode) => void;
  toggleLayer: (id: LayerId) => void;
}

export const useTwinStore = create<TwinState>((set) => ({
  timeOfDay: 0.42,
  timeMode: "live",
  simSpeed: 1,
  year: 2025,
  rainfallMm: 35,
  cameraMode: "orbit",
  layers: defaultLayers,
  setTimeOfDay: (v) =>
    set((state) => ({
      timeOfDay: typeof v === "function" ? v(state.timeOfDay) : v,
    })),
  setTimeMode: (m) => set({ timeMode: m }),
  setSimSpeed: (s) => set({ simSpeed: s }),
  setYear: (v) => set({ year: v }),
  setRainfall: (v) => set({ rainfallMm: v }),
  setCameraMode: (m) => set({ cameraMode: m }),
  toggleLayer: (id) =>
    set((s) => ({ layers: { ...s.layers, [id]: !s.layers[id] } })),
}));

// Derived metrics
export function deriveMetrics(rainfallMm: number, year: number) {
  const yearNorm = (year - 2020) / 10;
  const groundwaterLevel = 12.42 - rainfallMm * 0.015 + yearNorm * 0.6;
  const rechargeRate = 1.2 + rainfallMm * 0.04;
  const soilMoisture = Math.min(60, 18 + rainfallMm * 0.4);
  const aquiferHealth = Math.max(40, Math.min(99, 95 - yearNorm * 20 + rainfallMm * 0.2));
  const droughtRisk = Math.max(5, Math.min(95, 60 - rainfallMm * 0.8 + yearNorm * 30));
  const rechargeProb = Math.max(10, Math.min(95, 30 + rainfallMm * 1.1));
  return {
    groundwaterLevel,
    rechargeRate,
    soilMoisture,
    aquiferHealth: Math.round(aquiferHealth),
    droughtRisk: Math.round(droughtRisk),
    rechargeProb: Math.round(rechargeProb),
  };
}
