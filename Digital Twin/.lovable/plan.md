# HIGDSS Digital Twin — Phase 1 Build Plan

Your feedback is right: the current concept is an infographic. To make it feel like a real digital twin, we need to replace the 2D canvas with a proper 3D scene rendered with React Three Fiber (R3F) + Three.js. Full Cesium/MapLibre streaming of real Uttarakhand DEM + Sentinel-2 imagery is a Phase 2+ effort (requires API keys, tiling, licensing, and heavy tuning). Phase 1 gives you a **believable, animated, procedurally-generated Himalayan watershed** that looks real, runs smoothly in the browser, and has the full HUD wired to it.

## What Phase 1 will deliver

**A single-page HIGDSS digital twin** with:

### 3D Scene (R3F + Three.js + drei + postprocessing)
- **Procedural DEM terrain** — heightmap generated with layered simplex noise shaped like the Upper Ganga foothills (valleys carved by river path, ridgelines, floodplain). Real triangle mesh, not polygons.
- **PBR terrain shader** — blends grass, rock, forest, snow, agricultural, and riverbed textures based on elevation + slope + moisture, so the ground actually reads as landscape.
- **River carved into terrain** — path follows the valley low-line; uses `three-stdlib` Water with reflection, flow map, foam. Width/velocity/turbidity bound to the rainfall state.
- **Instanced forests** — ~8k low-poly trees placed on slopes below snowline using instancedMesh, with wind sway shader. Bushes, rocks, grass tufts as separate instanced layers.
- **Villages + agriculture** — cluster of low-poly GLB-style houses (built in code), terraced fields as textured patches, dirt roads extruded along a spline through the valley.
- **Recharge pond** — reflective water body with animated recharge particles descending into the aquifer.
- **HIGDSS IoT station (hero object)** — built from primitives: tower, solar panel, weather station, tipping-bucket rain gauge, rotating anemometer, LoRa antenna, camera, battery cabinet, gateway with blinking LEDs. Animated telemetry pulses travel up the antenna.
- **Observation wells** — glass casings penetrating the terrain into the aquifer, with live water-level indicator.

### Underground cross-section
- Front half of the terrain "cutaway" reveals stratified geology: Top Soil, Clayey Layer, Sandy Layer, Weathered Zone, **Aquifer** (animated blue GPU particles flowing left→right), Fractured Rock, Bedrock. Each layer uses a distinct textured material with slight transparency.
- Recharge particles flow visibly: rainfall → pond → percolation arrows → aquifer → wells → river.

### Sky + Weather
- `<Sky>` from drei with sun position driven by time-of-day slider (morning gold → noon blue → sunset orange → night stars via `<Stars>`).
- Volumetric-style cloud sprites drifting with wind.
- Rain: GPU particle system with splash decals when active. Fog density increases with humidity. Occasional lightning flash (directional light pulse + bloom spike).
- Wet-ground look via roughness modulation on terrain shader when rainfall > threshold.

### Post-processing
- Bloom, SSAO, vignette, tone mapping — the single biggest visual upgrade.

### Cameras
- Orbit (default), Drone (auto-fly path), Ground, Underground (dives below surface), Well Cross-Section. Smooth GSAP transitions between them.

### HUD (glassmorphism, matches your reference)
- Top nav: Digital Twin / Monitoring / Prediction / Analytics / Simulation / Alerts / Data Hub
- Left panel: Live Monitoring, Aquifer Health Index gauge (92/100), System Status
- Right panel: 30/90/180/1yr predictions, Rainfall Forecast chart, Recharge Probability gauge, Drought Risk gauge, AI Insights card
- Bottom: Camera Controls, Time Controller (2020 → 2030 prediction), Layer Controls with ~24 GIS toggles

### Interactivity
- Timeline slider (2020–2030) drives rainfall, vegetation density, groundwater level, river width.
- Rainfall slider drives clouds, rain particles, river swell, recharge particle rate, groundwater rise.
- Layer toggles show/hide: Satellite tint, Terrain, DEM contours, Watershed outline, Rivers, Roads, Buildings, Forest, Wells, Sensor Network, Groundwater plane, Recharge flow, Rainfall radar, AI Heatmap, Flood Zone, Drought Zone, etc.
- AI groundwater prediction shown as translucent blue planes at current + 30/90/180-day levels.

## What is deliberately *not* in Phase 1

- Real Cesium/MapLibre streaming of Sentinel-2 tiles and SRTM DEM of Roorkee-Haridwar (Phase 2 — needs Cesium ion token + tile server setup).
- FastAPI/WebSocket/TensorFlow backend (Phase 3 — currently all data is realistic mock).
- Downloaded external GLB models (we build meshes in-code so nothing 404s; can swap to real GLBs later).
- Multiplayer inspection mode, VR.

Phase 2 hookup points are left clean: the terrain material accepts a satellite texture drop-in, the terrain geometry accepts a Terrain-RGB heightmap drop-in, and the data store is a single Zustand store easy to swap for a WebSocket feed.

## Technical section

**Stack additions**
```
three
@react-three/fiber
@react-three/drei
@react-three/postprocessing
three-stdlib
gsap
zustand
simplex-noise
```

**File layout**
```
src/routes/index.tsx                     → mounts <HIGDSSApp />
src/components/higdss/
  HIGDSSApp.tsx                          → layout: HUD + <Canvas>
  scene/Scene.tsx                        → lights, sky, fog, postFX, camera rig
  scene/Terrain.tsx                      → procedural DEM mesh + PBR shader
  scene/River.tsx                        → Water with flow map, bound to state
  scene/Forest.tsx                       → instanced trees / bushes / rocks
  scene/Village.tsx                      → houses, fields, roads
  scene/IoTStation.tsx                   → hero sensor tower + animations
  scene/Wells.tsx                        → observation + recharge wells
  scene/Underground.tsx                  → stratified layers + GPU particles
  scene/Weather.tsx                      → clouds, rain, lightning, fog
  scene/Sky.tsx                          → day/night cycle
  scene/AILayers.tsx                     → heatmap, prediction planes, zones
  scene/CameraRig.tsx                    → mode switching + GSAP tweens
  hud/TopNav.tsx
  hud/LeftPanel.tsx
  hud/RightPanel.tsx
  hud/CameraControls.tsx
  hud/TimeController.tsx
  hud/LayerControls.tsx
  state/useTwinStore.ts                  → zustand: time, rainfall, layers, camera, live metrics
  shaders/terrain.frag.glsl
  shaders/terrain.vert.glsl
  data/terrainConfig.ts                  → seed, valley spline, snowline, biome bands
```

**Terrain generation**
- 256×256 PlaneGeometry, displaced per-vertex using 4 octaves of simplex noise; a valley mask (distance from a cubic Bézier path through the plane) subtracts height to carve the river channel; ridgeline mask raises the far side into the "Himalayan" backdrop.
- Vertex colors carry biome id (rock/forest/grass/snow/farm/riverbed); fragment shader blends 6 tileable PBR textures accordingly. Textures are procedural (canvas-generated noise) so no external asset dependencies.

**Underground**
- Second stacked slab geometry beneath the terrain, cut away on the camera-facing half so layers are visible. Each stratum is a thin box with its own material (color + normal-noise) and clip plane. GPU particle system (`BufferGeometry` + custom shader) advects points along a flow field inside the aquifer stratum.

**Performance**
- Instanced meshes for all vegetation.
- Frustum culling + LOD via drei `<Detailed>` for the sensor station and wells.
- Postprocessing kept to Bloom + SSAO on desktop, disabled on low-DPR devices.
- Target: 55–60 fps on a modern laptop at 1080p.

**Client-only concern (TanStack Start SSR)**
- The whole R3F canvas is wrapped in `<ClientOnly>` from `@tanstack/react-router` with a skeleton fallback (three.js touches WebGL at import time via shader modules).

**State**
- Zustand store: `{ timeOfDay, year, rainfallMm, layers: Record<LayerId, boolean>, cameraMode, metrics }`. Scene components subscribe with selectors so slider changes don't re-render the whole graph.

## Scope check before I build

This is a large single-turn build (~15 files, several hundred lines of shader/scene code). I'll ship it in one pass and then we iterate on visuals. If you'd rather I split it (e.g. land the R3F terrain + IoT station + HUD first, then underground + weather + AI layers in a follow-up), say so — otherwise I'll go end-to-end.

Ready to build Phase 1 as scoped?