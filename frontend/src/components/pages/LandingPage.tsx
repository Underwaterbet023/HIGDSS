"use client";

import React, { useState, useEffect, useRef, useCallback } from "react";
import {
  Droplets, Cloud, Thermometer, Wind, Sun, Waves, Leaf,
  Brain, Cpu, Globe, Satellite, Database, Activity, BarChart2,
  TrendingUp, Eye, Zap, Radio, Shield, Map, Layers,
  ChevronRight, Play, ArrowRight, ExternalLink,
  Menu, X, FileText, CheckCircle2, Award,
  BookOpen, Code2, Users, HelpCircle, MonitorDot,
  Radar, Network, Server, CircuitBoard, Workflow,
  ChevronLeft, PlayCircle, RefreshCw, AlertTriangle, Pause,
  VolumeX, Volume2, Maximize, Lightbulb
} from "lucide-react";
import dynamic from "next/dynamic";
import { motion, AnimatePresence, Variants } from "framer-motion";
import Lenis from "lenis";

// Dynamic loading of heavy 3D Earth component
const HeroGlobe = dynamic(() => import("@/components/landing/HeroGlobe"), {
  ssr: false,
  loading: () => (
    <div className="w-full h-full flex items-center justify-center">
      <div className="relative">
        <div className="w-48 h-48 rounded-full bg-gradient-to-br from-blue-900/40 to-cyan-900/20 animate-pulse" />
        <div className="absolute inset-0 rounded-full bg-blue-500/5 blur-3xl" />
      </div>
    </div>
  ),
});

const ParticleBackground = dynamic(() => import("@/components/landing/ParticleBackground"), {
  ssr: false,
});

import AnimatedCounter from "@/components/landing/AnimatedCounter";
import StreamingDemoCarousel from "@/components/landing/StreamingDemoCarousel";
import Footer from "@/components/Footer";

interface LandingPageProps {
  theme: "light" | "dark";
  onSignIn: () => void;
  onToggleTheme: (theme: "light" | "dark") => void;
}

// ─── Animation Presets ──────────────────────────────────────
const fadeInUp: Variants = {
  hidden: { opacity: 0, y: 35 },
  visible: { 
    opacity: 1, 
    y: 0,
    transition: { duration: 0.7, ease: "easeOut" }
  }
};

const fadeInLeft: Variants = {
  hidden: { opacity: 0, x: -40 },
  visible: {
    opacity: 1,
    x: 0,
    transition: { duration: 0.7, ease: "easeOut" }
  }
};

const fadeInRight: Variants = {
  hidden: { opacity: 0, x: 40 },
  visible: {
    opacity: 1,
    x: 0,
    transition: { duration: 0.7, ease: "easeOut" }
  }
};

const staggerContainer: Variants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: {
      staggerChildren: 0.06
    }
  }
};

// ─── Section 1: 12 specialized modules ────────────────────────
const FEATURES = [
  { icon: Cloud, title: "Climate Intelligence", desc: "Real-time weather monitoring, historical climate analytics and trend forecasting using satellite data and AI models.", color: "from-blue-500 to-cyan-500", model: "Ensemble CNN", source: "NASA POWER", status: "Online" },
  { icon: Droplets, title: "Groundwater Intelligence", desc: "Aquifer monitoring, water level analysis and recharge estimation using IoT sensors, GIS and ML models.", color: "from-cyan-500 to-teal-500", model: "LSTM Network", source: "IoT Sensors", status: "Online" },
  { icon: BarChart2, title: "Rainfall Intelligence", desc: "Precision rainfall prediction using NASA POWER, IMD data and advanced LSTM neural network models.", color: "from-indigo-500 to-blue-500", model: "GRU Recurrent", source: "IMD Grids", status: "Online" },
  { icon: Waves, title: "Flood Intelligence", desc: "Flood forecasting, risk mapping and early warning systems for disaster preparedness and emergency planning.", color: "from-blue-600 to-indigo-600", model: "HEC-RAS / RF", source: "Sentinel-1", status: "Online" },
  { icon: Sun, title: "Drought Intelligence", desc: "Drought assessment, severity analysis and water scarcity forecasting to support proactive planning.", color: "from-amber-500 to-orange-500", model: "SPI Classifier", source: "SMAP Soil", status: "Online" },
  { icon: Shield, title: "Water Quality", desc: "Water quality monitoring, contaminant detection and safety assessment for drinking water sources.", color: "from-emerald-500 to-green-500", model: "SVM Classifier", source: "IoT Probes", status: "Online" },
  { icon: Wind, title: "Wind Intelligence", desc: "Wind pattern analysis, speed prediction and climate correlation for environmental impact assessment.", color: "from-slate-400 to-blue-400", model: "XGBoost Regressor", source: "IMD Station", status: "Online" },
  { icon: TrendingUp, title: "Forecast Intelligence", desc: "Multi-parameter weather forecasting with ensemble models and confidence interval analysis.", color: "from-violet-500 to-purple-500", model: "Bayesian Neural", source: "GEE Raster", status: "Online" },
  { icon: Radio, title: "IoT Intelligence", desc: "Real-time IoT sensor data collection, edge computing and smart sensor automation.", color: "from-rose-500 to-pink-500", model: "Edge Filter", source: "LoraWAN Nodes", status: "Online" },
  { icon: Eye, title: "Digital Twin", desc: "3D hydrological digital twin simulation for real-time monitoring and scenario analysis.", color: "from-purple-500 to-indigo-500", model: "3D Mesh Engine", source: "GIS Shapefiles", status: "Online" },
  { icon: Leaf, title: "Recharge Intelligence", desc: "Groundwater recharge zone identification and managed aquifer recharge optimization.", color: "from-green-500 to-emerald-500", model: "Random Forest", source: "GRACE Gravity", status: "Online" },
  { icon: Brain, title: "Machine Learning", desc: "Advanced ML models including LSTM, XGBoost, Random Forest and deep learning for hydrological predictions.", color: "from-pink-500 to-rose-500", model: "Stacking Regressor", source: "Multi-Source", status: "Online" },
];

// ─── Section 2: AI ML Pipelines & Metrics ─────────────────────
const ML_MODELS = [
  "LSTM", "GRU", "CNN-LSTM", "Random Forest", "CatBoost", "Cubist", 
  "M5", "XGBoost", "LightGBM", "Extra Trees", "Stacking", "Voting", 
  "Blend", "Weighted Ensemble"
];

const AI_METRICS = [
  { value: 0.96, suffix: "", label: "R² Score (Accuracy)", desc: "Prediction correlation index" },
  { value: 1.2, suffix: "m", label: "RMSE (Error)", desc: "Root Mean Square Error rate", decimals: 1 },
  { value: 0.8, suffix: "m", label: "MAE (Deviation)", desc: "Mean Absolute Error margins", decimals: 1 },
  { value: 4.8, suffix: "%", label: "MAPE", desc: "Mean Absolute Percentage Error", decimals: 1 },
  { value: 0.92, suffix: "", label: "Nash-Sutcliffe (NSE)", desc: "Model efficiency coefficient", decimals: 2 },
  { value: 0.94, suffix: "", label: "Kling-Gupta (KGE)", desc: "Hydrological fit quality", decimals: 2 },
];

// ─── Section 4: Real Impact Stats ─────────────────────────────
const STATS = [
  { value: 500, suffix: "+", label: "Monitoring Stations", icon: Radio, context: "Continuous telemetry grids tracking deep aquifer fluctuations." },
  { value: 50, suffix: "+", label: "Satellite Layers", icon: Satellite, context: "High-frequency GEE raster layers mapping climate variables." },
  { value: 100, suffix: "+", label: "Datasets Integrated", icon: Database, context: "Unified water data repository from ISRO, NASA, and CGWB." },
  { value: 250, suffix: "K+", label: "Daily Predictions", icon: Brain, context: "Real-time edge predictions generated by active AI models." },
  { value: 12, suffix: "+", label: "Indian Basins Mapped", icon: Map, context: "Complete hydrological mapping of major interstate river basins." },
  { value: 30, suffix: "+", label: "ML Model Configs", icon: Cpu, context: "Dynamic tuning pipeline optimizing RMSE and R² indices." },
  { value: 150, suffix: "+", label: "Technical Reports", icon: FileText, context: "Automated scientific briefings generated for public policy." },
  { value: 99.9, suffix: "%", label: "System Availability", icon: Shield, context: "High-availability cloud nodes ensuring continuous telemetry sync.", decimals: 1 },
];

// ─── Section 5: Technology Ecosystem ──────────────────────────
const TECH_ECOSYSTEM = {
  satellite: [
    { name: "NASA POWER", desc: "Meteorological API" },
    { name: "SMAP", desc: "Soil Moisture Data" },
    { name: "GRACE", desc: "Gravity Anomaly Fields" }
  ],
  government: [
    { name: "CGWB", desc: "National Telemetry Logs" },
    { name: "IMD", desc: "Weather Forecast Grids" },
    { name: "NWIC", desc: "Water Resource Database" }
  ],
  backend: [
    { name: "FastAPI", desc: "REST Gateway API" },
    { name: "PostgreSQL", desc: "PostGIS Geospatial DB" },
    { name: "Redis", desc: "Data Stream Caching" }
  ],
  ml: [
    { name: "TensorFlow", desc: "LSTM Neural Networks" },
    { name: "XGBoost", desc: "Gradient Boosted Trees" },
    { name: "MLflow", desc: "Model Registry Log" }
  ]
};

// ─── Section 6: Research & publications ────────────────────────
const RESEARCH_CARDS = [
  { category: "Research Paper", title: "LSTM Networks for Multi-Aquifer Water Level Forecasting", journal: "Journal of Hydrology (2025)", desc: "A novel architecture combining physical groundwater dynamics with deep recurrent neural networks." },
  { category: "Technical Report", title: "NASA GRACE Assimilation in Indo-Gangetic Basin", journal: "NIH Scientific Reports", desc: "Methodology report on integrating gravity anomaly feeds to calibrate local aquifer depleting rates." },
  { category: "Case Study", title: "Managed Aquifer Recharge Optimization in Banaskantha", journal: "Gujarat Water Management Projects", desc: "Real-world study utilizing HIGDSS to recommend optimal recharge zones, raising water level by 1.8m." },
  { category: "Developer Docs", title: "Hydrological Prediction REST APIs & Webhooks", journal: "API Docs v1.2", desc: "Integration protocols for government planners and developers to query predictive hydrological grids." },
];

// ─── Navigation links ────────────────────────────────────────
const NAV_ITEMS = [
  "Home", "Experience", "Intelligence", "AI Pipeline", "Digital Twin", "Impact", "Ecosystem", "Research"
];

// ─── India GIS Map Telemetry Mock Data ───────────────────────
const INDIA_REGIONS = [
  { id: "IN-DL", name: "Delhi Region", x: 260, y: 170, water: "19.4m", rain: "610mm", recharge: "1.2mm/yr", status: "Critical", confidence: "97.4%", sync: "1.2s ago" },
  { id: "IN-GJ", name: "Gujarat Plains", x: 120, y: 280, water: "15.8m", rain: "840mm", recharge: "3.4mm/yr", status: "Warning", confidence: "96.8%", sync: "2.4s ago" },
  { id: "IN-MH", name: "Maharashtra (Deccan)", x: 200, y: 380, water: "22.1m", rain: "1150mm", recharge: "2.8mm/yr", status: "Normal", confidence: "95.9%", sync: "0.8s ago" },
  { id: "IN-KA", name: "Karnataka Plateau", x: 210, y: 490, water: "18.3m", rain: "1350mm", recharge: "3.1mm/yr", status: "Normal", confidence: "96.1%", sync: "3.1s ago" },
  { id: "IN-TN", name: "Tamil Nadu Plains", x: 250, y: 560, water: "24.5m", rain: "980mm", recharge: "1.8mm/yr", status: "Warning", confidence: "94.8%", sync: "1.5s ago" },
  { id: "IN-UP", name: "Uttar Pradesh (Ganges)", x: 330, y: 200, water: "11.2m", rain: "920mm", recharge: "4.5mm/yr", status: "Normal", confidence: "98.2%", sync: "1.1s ago" },
  { id: "IN-WB", name: "West Bengal Delta", x: 450, y: 270, water: "8.4m", rain: "1680mm", recharge: "5.2mm/yr", status: "Safe", confidence: "97.1%", sync: "0.5s ago" },
  { id: "IN-AS", name: "Assam Valley", x: 540, y: 210, water: "6.9m", rain: "2250mm", recharge: "6.0mm/yr", status: "Safe", confidence: "96.5%", sync: "4.0s ago" },
  { id: "IN-MP", name: "Madhya Pradesh Core", x: 280, y: 310, water: "16.7m", rain: "1050mm", recharge: "3.0mm/yr", status: "Normal", confidence: "97.0%", sync: "2.0s ago" },
];

const MODAL_CHAPTERS = [
  {
    id: 0,
    label: "Demo 1",
    youtubeId: "zsoCRXbq80w",
    durationLabel: "2:43",
    title: "OPERATIONAL DIGITAL TWIN",
    desc: "3D Aquifer Physics Simulation"
  },
  {
    id: 1,
    label: "Demo 2",
    youtubeId: "RzlkxgpuNeg",
    durationLabel: "0:10",
    title: "AI PREDICTION PIPELINE",
    desc: "LSTM Spatiotemporal Forecasting"
  },
  {
    id: 2,
    label: "Demo 3",
    youtubeId: "U16ig5ExxHk",
    durationLabel: "3:48",
    title: "IOT & TELEMETRY ANALYTICS",
    desc: "Live Ground Sensor Relays"
  },
  {
    id: 3,
    label: "Demo 4",
    youtubeId: "rfpfSEB7ci0",
    durationLabel: "4:46",
    title: "DROUGHT SUPPORT SYSTEM",
    desc: "MAR & Vulnerability Intelligence"
  },
];

const AI_INSIGHTS_ROTATION = [
  "Deep learning predictions validate 1.2m recovery in northern basins.",
  "GRACE gravity anomalies show aquifer stabilizer index rising by 1.8%.",
  "Spatiotemporal forecasting maps out 24 early warning hotspots.",
];

// ─── Water Flow Separator Component ─────────────────────────────
function WaterFlowDivider() {
  return (
    <div className="w-full overflow-hidden pointer-events-none opacity-20 py-2 select-none relative z-10">
      <svg className="w-full h-8" viewBox="0 0 1440 24" fill="none" preserveAspectRatio="none">
        <path
          d="M0 12 Q 360 -6, 720 12 T 1440 12"
          stroke="url(#riverGradient)"
          strokeWidth="1.5"
          fill="none"
          strokeDasharray="6 8"
          className="animate-flow-dash"
        />
        <defs>
          <linearGradient id="riverGradient" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor="#2563eb" />
            <stop offset="50%" stopColor="#06b6d4" />
            <stop offset="100%" stopColor="#2563eb" />
          </linearGradient>
        </defs>
      </svg>
    </div>
  );
}

// ─── Ocean Wave Divider above Footer ─────────────────────────────
function OceanWaveDivider() {
  return (
    <div className="relative w-full h-[120px] sm:h-[180px] md:h-[240px] overflow-hidden -mb-[1px] z-10 pointer-events-none select-none">
      <svg
        width="100%"
        height="100%"
        id="svg"
        viewBox="0 0 1440 390"
        xmlns="http://www.w3.org/2000/svg"
        className="transition duration-300 ease-in-out delay-150 w-full h-full"
        preserveAspectRatio="none"
      >
        <style>{`
          .path-0{
            animation:pathAnim-0 4s;
            animation-timing-function: linear;
            animation-iteration-count: infinite;
          }
          @keyframes pathAnim-0{
            0%{
              d: path("M 0,400 L 0,75 C 84.45413947097217,48.418069391961524 168.90827894194433,21.836138783923047 237,37 C 305.09172105805567,52.16386121607695 356.82102370319484,109.07351425626932 425,109 C 493.17897629680516,108.92648574373068 577.8076262452765,51.86980419099965 644,44 C 710.1923737547235,36.13019580900035 757.9484713156991,77.44726897973206 829,94 C 900.0515286843009,110.55273102026794 994.3984884919273,102.34111989007214 1065,94 C 1135.6015115080727,85.65888010992786 1182.4575747165923,77.18825145997938 1241,74 C 1299.5424252834077,70.81174854002062 1369.7712126417039,72.90587427001032 1440,75 L 1440,400 L 0,400 Z");
            }
            25%{
              d: path("M 0,400 L 0,75 C 76.03847475094469,98.08485056681553 152.07694950188937,121.16970113363105 228,111 C 303.9230504981106,100.83029886636895 379.7306767433872,57.406046032291314 442,53 C 504.2693232566128,48.593953967708686 553.0003435245619,83.2061147372037 621,86 C 688.9996564754381,88.7938852627963 776.2679491583649,59.769495018893856 850,52 C 923.7320508416351,44.230504981106144 983.9278598419787,57.71590518722088 1046,64 C 1108.0721401580213,70.28409481277912 1172.0206114737205,69.3668842322226 1238,70 C 1303.9793885262795,70.6331157677774 1371.9896942631399,72.81655788388869 1440,75 L 1440,400 L 0,400 Z");
            }
            50%{
              d: path("M 0,400 L 0,75 C 47.165922363448985,81.23565784953624 94.33184472689797,87.47131569907249 170,93 C 245.66815527310203,98.52868430092751 349.8385434558571,103.3503950532463 420,94 C 490.1614565441429,84.6496049467537 526.3139814496737,61.1271040879423 598,63 C 669.6860185503263,64.8728959120577 776.9055307454481,92.14118859498453 844,86 C 911.0944692545519,79.85881140501547 938.0638955685333,40.308141532119556 1007,41 C 1075.9361044314667,41.691858467880444 1186.838886980419,82.62624527653726 1266,95 C 1345.161113019581,107.37375472346274 1392.5805565097905,91.18687736173138 1440,75 L 1440,400 L 0,400 Z");
            }
            75%{
              d: path("M 0,400 L 0,75 C 85.18035039505324,69.15802129852284 170.36070079010648,63.316042597045694 230,65 C 289.6392992098935,66.6839574029543 323.7375472346273,75.89385091034009 380,70 C 436.2624527653727,64.10614908965991 514.6891102713843,43.108553761593946 586,49 C 657.3108897286157,54.891446238406054 721.5060116798353,87.6719340432841 788,87 C 854.4939883201647,86.3280659567159 923.2868430092749,52.20371006526966 1005,50 C 1086.713156990725,47.79628993473034 1181.3466162830643,77.51322569563723 1256,87 C 1330.6533837169357,96.48677430436277 1385.3266918584677,85.74338715218138 1440,75 L 1440,400 L 0,400 Z");
            }
            100%{
              d: path("M 0,400 L 0,75 C 84.45413947097217,48.418069391961524 168.90827894194433,21.836138783923047 237,37 C 305.09172105805567,52.16386121607695 356.82102370319484,109.07351425626932 425,109 C 493.17897629680516,108.92648574373068 577.8076262452765,51.86980419099965 644,44 C 710.1923737547235,36.13019580900035 757.9484713156991,77.44726897973206 829,94 C 900.0515286843009,110.55273102026794 994.3984884919273,102.34111989007214 1065,94 C 1135.6015115080727,85.65888010992786 1182.4575747165923,77.18825145997938 1241,74 C 1299.5424252834077,70.81174854002062 1369.7712126417039,72.90587427001032 1440,75 L 1440,400 L 0,400 Z");
            }
          }

          .path-1{
            animation:pathAnim-1 4s;
            animation-timing-function: linear;
            animation-iteration-count: infinite;
          }
          @keyframes pathAnim-1{
            0%{
              d: path("M 0,400 L 0,175 C 61.25249055307455,190.1212641703882 122.5049811061491,205.24252834077637 194,210 C 265.4950188938509,214.75747165922363 347.2325661284782,209.1511508072827 422,205 C 496.7674338715218,200.8488491927173 564.5647543799382,198.15286843009275 635,202 C 705.4352456200618,205.84713156990725 778.5084163517691,216.23737547234626 845,211 C 911.4915836482309,205.76262452765374 971.4015802129852,184.89762968052213 1031,172 C 1090.5984197870148,159.10237031947787 1149.8852627962901,154.1721058055651 1218,156 C 1286.1147372037099,157.8278941944349 1363.057368601855,166.41394709721743 1440,175 L 1440,400 L 0,400 Z");
            }
            25%{
              d: path("M 0,400 L 0,175 C 86.70972174510479,193.30917210580557 173.41944349020957,211.61834421161115 234,209 C 294.5805565097904,206.38165578838885 329.0319477842666,182.83579525936105 384,174 C 438.9680522157334,165.16420474063895 514.4527653727242,171.03847475094472 599,162 C 683.5472346272758,152.96152524905528 777.1569907248369,129.01030573686018 844,138 C 910.8430092751631,146.98969426313982 950.9192717279284,188.92030230161458 1004,197 C 1057.0807282720716,205.07969769838542 1123.165922363449,179.30848505668158 1198,170 C 1272.834077636551,160.69151494331842 1356.4170388182756,167.84575747165923 1440,175 L 1440,400 L 0,400 Z");
            }
            50%{
              d: path("M 0,400 L 0,175 C 69.65304019237377,166.53555479216766 139.30608038474753,158.0711095843353 214,152 C 288.69391961525247,145.9288904156647 368.4287186533836,142.2511164548265 444,150 C 519.5712813466164,157.7488835451735 590.9790450017176,176.92442459635865 651,187 C 711.0209549982824,197.07557540364135 759.6551013397458,198.0511851597389 825,187 C 890.3448986602542,175.9488148402611 972.400549639299,152.8708347646857 1047,148 C 1121.599450360701,143.1291652353143 1188.7427001030574,156.46547578151836 1253,164 C 1317.2572998969426,171.53452421848164 1378.6286499484713,173.26726210924082 1440,175 L 1440,400 L 0,400 Z");
            }
            75%{
              d: path("M 0,400 L 0,175 C 48.02885606320851,180.01477155616624 96.05771212641702,185.0295431123325 178,187 C 259.942287873583,188.9704568876675 375.7980075575403,187.89659910683616 440,193 C 504.2019924424597,198.10340089316384 516.7502576434216,209.3840604603229 581,210 C 645.2497423565784,210.6159395396771 761.2009618687736,200.5671590518722 848,190 C 934.7990381312264,179.4328409481278 992.445894881484,168.34730333218823 1043,161 C 1093.554105118516,153.65269666781177 1137.0154586052904,150.0436276193748 1202,153 C 1266.9845413947096,155.9563723806252 1353.4922706973548,165.4781861903126 1440,175 L 1440,400 L 0,400 Z");
            }
            100%{
              d: path("M 0,400 L 0,175 C 61.25249055307455,190.1212641703882 122.5049811061491,205.24252834077637 194,210 C 265.4950188938509,214.75747165922363 347.2325661284782,209.1511508072827 422,205 C 496.7674338715218,200.8488491927173 564.5647543799382,198.15286843009275 635,202 C 705.4352456200618,205.84713156990725 778.5084163517691,216.23737547234626 845,211 C 911.4915836482309,205.76262452765374 971.4015802129852,184.89762968052213 1031,172 C 1090.5984197870148,159.10237031947787 1149.8852627962901,154.1721058055651 1218,156 C 1286.1147372037099,157.8278941944349 1363.057368601855,166.41394709721743 1440,175 L 1440,400 L 0,400 Z");
            }
          }

          .path-2{
            animation:pathAnim-2 4s;
            animation-timing-function: linear;
            animation-iteration-count: infinite;
          }
          @keyframes pathAnim-2{
            0%{
              d: path("M 0,400 L 0,275 C 69.77602198557199,270.54242528340774 139.55204397114397,266.08485056681553 207,262 C 274.447956028856,257.91514943318447 339.5678461009962,254.20302301614566 398,259 C 456.4321538990038,263.79697698385434 508.17657162487126,277.10305736860187 589,275 C 669.8234283751287,272.89694263139813 779.7258673995191,255.38474750944695 853,245 C 926.2741326004809,234.61525249055305 962.9199587770527,231.35795259361043 1024,239 C 1085.0800412229473,246.64204740638957 1170.5942974922705,265.1834421161113 1244,273 C 1317.4057025077295,280.8165578838887 1378.7028512538648,277.90827894194433 1440,275 L 1440,400 L 0,400 Z");
            }
            25%{
              d: path("M 0,400 L 0,275 C 88.10099622122985,270.00309172105807 176.2019924424597,265.00618344211614 238,273 C 299.7980075575403,280.99381655788386 335.29302645139126,301.97835795259357 386,295 C 436.70697354860874,288.02164204740643 502.62590175197533,253.08038474750944 583,244 C 663.3740982480247,234.91961525249056 758.2033665407076,251.7001030573686 837,254 C 915.7966334592924,256.2998969426314 978.5606320851941,244.11920302301615 1038,254 C 1097.4393679148059,263.88079697698385 1153.554105118516,295.82308485056683 1220,303 C 1286.445894881484,310.17691514943317 1363.222947440742,292.5884575747166 1440,275 L 1440,400 L 0,400 Z");
            }
            50%{
              d: path("M 0,400 L 0,275 C 53.87633115767777,282.46616283064236 107.75266231535554,289.9323256612848 178,290 C 248.24733768464446,290.0676743387152 334.8656818962556,282.7368601855033 399,274 C 463.1343181037444,265.2631398144967 504.7846100996222,255.12023359670218 578,254 C 651.2153899003778,252.87976640329782 755.9958777052559,260.78220542768804 841,267 C 926.0041222947441,273.21779457231196 991.231879079354,277.75094469254554 1051,285 C 1110.768120920646,292.24905530745446 1165.0766059773275,302.2140158021299 1229,301 C 1292.9233940226725,299.7859841978701 1366.4616970113361,287.39299209893505 1440,275 L 1440,400 L 0,400 Z");
            }
            75%{
              d: path("M 0,400 L 0,275 C 74.13122638268638,263.9323256612848 148.26245276537276,252.86465132256956 224,257 C 299.73754723462724,261.13534867743044 377.0814153211955,280.4737203710065 434,286 C 490.9185846788045,291.5262796289935 527.4118859498454,283.24046719340436 584,286 C 640.5881140501546,288.75953280659564 717.2710408794228,302.56441085537614 798,306 C 878.7289591205772,309.43558914462386 963.5039505324628,302.50188938509103 1036,297 C 1108.4960494675372,291.49811061490897 1168.7131569907249,287.4280316042597 1234,284 C 1299.2868430092751,280.5719683957403 1369.6434215046374,277.78598419787016 1440,275 L 1440,400 L 0,400 Z");
            }
            100%{
              d: path("M 0,400 L 0,275 C 69.77602198557199,270.54242528340774 139.55204397114397,266.08485056681553 207,262 C 274.447956028856,257.91514943318447 339.5678461009962,254.20302301614566 398,259 C 456.4321538990038,263.79697698385434 508.17657162487126,277.10305736860187 589,275 C 669.8234283751287,272.89694263139813 779.7258673995191,255.38474750944695 853,245 C 926.2741326004809,234.61525249055305 962.9199587770527,231.35795259361043 1024,239 C 1085.0800412229473,246.64204740638957 1170.5942974922705,265.1834421161113 1244,273 C 1317.4057025077295,280.8165578838887 1378.7028512538648,277.90827894194433 1440,275 L 1440,400 L 0,400 Z");
            }
          }
        `}</style>
        <defs>
          <linearGradient id="ocean-wave-gradient" x1="38%" y1="1%" x2="62%" y2="99%">
            <stop offset="5%" stopColor="#19579e" />
            <stop offset="95%" stopColor="#03002e" />
          </linearGradient>
        </defs>
        <path
          d="M 0,400 L 0,75 C 84.45413947097217,48.418069391961524 168.90827894194433,21.836138783923047 237,37 C 305.09172105805567,52.16386121607695 356.82102370319484,109.07351425626932 425,109 C 493.17897629680516,108.92648574373068 577.8076262452765,51.86980419099965 644,44 C 710.1923737547235,36.13019580900035 757.9484713156991,77.44726897973206 829,94 C 900.0515286843009,110.55273102026794 994.3984884919273,102.34111989007214 1065,94 C 1135.6015115080727,85.65888010992786 1182.4575747165923,77.18825145997938 1241,74 C 1299.5424252834077,70.81174854002062 1369.7712126417039,72.90587427001032 1440,75 L 1440,400 L 0,400 Z"
          stroke="none"
          strokeWidth="0"
          fill="url(#ocean-wave-gradient)"
          fillOpacity="0.4"
          className="transition-all duration-300 ease-in-out delay-150 path-0"
        />
        <path
          d="M 0,400 L 0,175 C 61.25249055307455,190.1212641703882 122.5049811061491,205.24252834077637 194,210 C 265.4950188938509,214.75747165922363 347.2325661284782,209.1511508072827 422,205 C 496.7674338715218,200.8488491927173 564.5647543799382,198.15286843009275 635,202 C 705.4352456200618,205.84713156990725 778.5084163517691,216.23737547234626 845,211 C 911.4915836482309,205.76262452765374 971.4015802129852,184.89762968052213 1031,172 C 1090.5984197870148,159.10237031947787 1149.8852627962901,154.1721058055651 1218,156 C 1286.1147372037099,157.8278941944349 1363.057368601855,166.41394709721743 1440,175 L 1440,400 L 0,400 Z"
          stroke="none"
          strokeWidth="0"
          fill="url(#ocean-wave-gradient)"
          fillOpacity="0.53"
          className="transition-all duration-300 ease-in-out delay-150 path-1"
        />
        <path
          d="M 0,400 L 0,275 C 69.77602198557199,270.54242528340774 139.55204397114397,266.08485056681553 207,262 C 274.447956028856,257.91514943318447 339.5678461009962,254.20302301614566 398,259 C 456.4321538990038,263.79697698385434 508.17657162487126,277.10305736860187 589,275 C 669.8234283751287,272.89694263139813 779.7258673995191,255.38474750944695 853,245 C 926.2741326004809,234.61525249055305 962.9199587770527,231.35795259361043 1024,239 C 1085.0800412229473,246.64204740638957 1170.5942974922705,265.1834421161113 1244,273 C 1317.4057025077295,280.8165578838887 1378.7028512538648,277.90827894194433 1440,275 L 1440,400 L 0,400 Z"
          stroke="none"
          strokeWidth="0"
          fill="url(#ocean-wave-gradient)"
          fillOpacity="1"
          className="transition-all duration-300 ease-in-out delay-150 path-2"
        />
      </svg>
    </div>
  );
}

// Helper Component for Landing Page Demo Video Cards
function ExperienceCard({ card, onClick }: { card: { title: string; desc: string; video: string; duration: string; tags: string[] }; onClick: () => void }) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [isHovered, setIsHovered] = useState(false);
  const [playTimeout, setPlayTimeout] = useState<NodeJS.Timeout | null>(null);

  const handleMouseEnter = () => {
    setIsHovered(true);
    if (videoRef.current) {
      videoRef.current.currentTime = 0;
      const playPromise = videoRef.current.play();
      if (playPromise !== undefined) {
        playPromise.catch(() => {});
      }
      
      // Limit autoplay to 5 seconds
      const timeout = setTimeout(() => {
        if (videoRef.current) {
          videoRef.current.pause();
          videoRef.current.currentTime = 0;
        }
      }, 5000);
      setPlayTimeout(timeout);
    }
  };

  const handleMouseLeave = () => {
    setIsHovered(false);
    if (playTimeout) {
      clearTimeout(playTimeout);
      setPlayTimeout(null);
    }
    if (videoRef.current) {
      videoRef.current.pause();
      videoRef.current.currentTime = 0;
    }
  };

  useEffect(() => {
    return () => {
      if (playTimeout) {
        clearTimeout(playTimeout);
      }
    };
  }, [playTimeout]);

  return (
    <div
      onMouseEnter={handleMouseEnter}
      onMouseLeave={handleMouseLeave}
      onClick={onClick}
      className="group relative rounded-[24px] overflow-hidden border border-white/5 bg-slate-950/40 hover:border-blue-500/40 transition-all duration-500 cursor-pointer shadow-2xl hover:shadow-[0_20px_60px_rgba(0,100,255,0.15)] flex flex-col justify-between w-full max-w-[560px]"
      style={{
        height: "350px",
      }}
    >
      {/* Soft blue radial glow behind card */}
      <div className="absolute -inset-10 bg-blue-500/5 rounded-full blur-[100px] opacity-0 group-hover:opacity-100 transition-opacity duration-700 pointer-events-none z-0" />

      {/* Video Container (60% height) */}
      <div className="relative w-full h-[210px] overflow-hidden bg-slate-950 z-10 shrink-0">
        <video
          ref={videoRef}
          src={card.video}
          muted
          playsInline
          loop={false}
          className="w-full h-full object-cover opacity-80 group-hover:opacity-100 transition-all duration-700"
          style={{ transform: isHovered ? "scale(1.03)" : "scale(1)", transition: "transform 0.5s ease-out" }}
        />
        {/* Center Play Button Overlay (80px Glass effect) */}
        <div className="absolute inset-0 flex items-center justify-center bg-black/10 group-hover:bg-black/5 transition-all duration-300">
          <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-full bg-white/10 backdrop-blur-md border border-white/20 flex items-center justify-center shadow-2xl group-hover:scale-110 transition-all duration-500">
            <Play className="w-6 h-6 text-white fill-white ml-1 group-hover:text-blue-400 group-hover:fill-blue-400 transition-colors" />
          </div>
        </div>
        
        {/* Bottom video stats metadata overlay (e.g. Duration / Quality) */}
        <div className="absolute bottom-3 left-4 z-20 flex items-center gap-2">
          <span className="bg-slate-950/80 backdrop-blur-sm border border-white/10 px-2 py-0.5 rounded text-[8px] font-bold text-slate-350 uppercase tracking-widest">
            {card.duration}
          </span>
          <span className="bg-blue-600/20 backdrop-blur-sm border border-blue-500/30 px-2 py-0.5 rounded text-[8px] font-black text-blue-400 uppercase tracking-wider">
            4K HDR
          </span>
        </div>
      </div>

      {/* Metadata & Title/Description details (40% height) */}
      <div className="p-5 flex flex-col justify-between flex-1 border-t border-white/5 bg-slate-950/60 backdrop-blur-sm z-10">
        <div className="space-y-1.5">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-black font-outfit text-white tracking-wide group-hover:text-blue-400 transition-colors uppercase">
              {card.title}
            </h3>
            <span className="text-[10px] text-blue-500 font-bold group-hover:translate-x-1 transition-transform flex items-center gap-0.5 whitespace-nowrap">
              Watch Experience <ArrowRight className="w-3 h-3" />
            </span>
          </div>
          <p className="text-[11px] leading-relaxed text-slate-400 text-left line-clamp-2 font-semibold">
            {card.desc}
          </p>
        </div>

        {/* Tiny pills Tags */}
        <div className="flex flex-wrap gap-1 mt-3">
          {card.tags.map((tag) => (
            <span key={tag} className="px-2 py-0.5 rounded bg-slate-900/60 border border-white/5 text-[8.5px] font-bold text-slate-500 uppercase tracking-wider">
              {tag}
            </span>
          ))}
        </div>
      </div>
    </div>
  );
}

function VideoDemoModal({ isOpen, onClose, initialChapterIndex = 0 }: { isOpen: boolean; onClose: () => void; initialChapterIndex?: number }) {
  const [currentIndex, setCurrentIndex] = useState(0);

  const handleNext = useCallback(() => {
    setCurrentIndex((prev) => (prev + 1) % MODAL_CHAPTERS.length);
  }, []);

  const handlePrev = useCallback(() => {
    setCurrentIndex((prev) => (prev - 1 + MODAL_CHAPTERS.length) % MODAL_CHAPTERS.length);
  }, []);

  // Sync initial chapter index on open
  useEffect(() => {
    if (isOpen) {
      setCurrentIndex(initialChapterIndex);
    }
  }, [isOpen, initialChapterIndex]);

  // Keyboard navigation
  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
      else if (e.key === "ArrowRight") handleNext();
      else if (e.key === "ArrowLeft") handlePrev();
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, currentIndex, handleNext, handlePrev, onClose]);

  // Listen to postMessage & YT.Player events for video completion to auto-advance continuous playlist
  useEffect(() => {
    if (!isOpen) return;

    // Listen for YouTube postMessage events (State 0 = Ended)
    const handleMessage = (event: MessageEvent) => {
      try {
        const data = typeof event.data === "string" ? JSON.parse(event.data) : event.data;
        if (data && data.event === "infoDelivery" && data.info && data.info.playerState === 0) {
          handleNext();
        }
      } catch (e) {
        // ignore non-json postMessages
      }
    };

    window.addEventListener("message", handleMessage);

    // Initialize YouTube Iframe API if available
    let ytPlayer: any = null;
    const initYT = () => {
      if ((window as any).YT && (window as any).YT.Player) {
        ytPlayer = new (window as any).YT.Player("youtube-modal-player", {
          events: {
            onStateChange: (event: any) => {
              if (event.data === 0) { // 0 = YT.PlayerState.ENDED
                handleNext();
              }
            },
          },
        });
      }
    };

    if ((window as any).YT && (window as any).YT.Player) {
      initYT();
    } else {
      if (!document.getElementById("yt-iframe-api-script")) {
        const tag = document.createElement("script");
        tag.id = "yt-iframe-api-script";
        tag.src = "https://www.youtube.com/iframe_api";
        const firstScriptTag = document.getElementsByTagName("script")[0];
        firstScriptTag?.parentNode?.insertBefore(tag, firstScriptTag);
      }
      (window as any).onYouTubeIframeAPIReady = initYT;
    }

    return () => {
      window.removeEventListener("message", handleMessage);
      if (ytPlayer && typeof ytPlayer.destroy === "function") {
        ytPlayer.destroy();
      }
    };
  }, [isOpen, currentIndex, handleNext]);

  if (!isOpen) return null;

  const currentChapter = MODAL_CHAPTERS[currentIndex];

  // Construct playlist order starting from current chapter for continuous auto-looping
  const playlistIds = [
    ...MODAL_CHAPTERS.slice(currentIndex).map((c) => c.youtubeId),
    ...MODAL_CHAPTERS.slice(0, currentIndex).map((c) => c.youtubeId),
  ].join(",");

  const descriptions = [
    "See how HIGDSS combines NASA satellite data, AI prediction models, IoT well telemetry, 3D Digital Twin simulation, and decision support algorithms for unified spatiotemporal groundwater management.",
    "Inspect the integration of NASA SMAP soil moisture grids, GRACE gravity anomaly maps, and Sentinel-1 SAR inputs processed directly inside the Google Earth Engine (GEE) cloud pipeline.",
    "Track live hardware sensor relays, telemetry data integration, deep aquifer monitoring routines, and multi-parameter spatiotemporal predictive analysis across basins.",
    "Interact with the 3D spatiotemporal Digital Twin simulation engine, drought vulnerability assessment, and managed aquifer recharge (MAR) site recommendation modules."
  ];

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-[100] h-screen w-screen flex flex-col items-center justify-between p-3 sm:p-4 bg-[#020817] text-white overflow-hidden select-none"
          onClick={onClose}
        >
          {/* Custom Levitating Float Animations */}
          <style dangerouslySetInnerHTML={{ __html: `
            @keyframes shadowScale {
              0%, 100% { transform: translateX(-50%) scale(1); opacity: 0.8; filter: blur(12px); }
              50% { transform: translateX(-50%) scale(0.9); opacity: 0.4; filter: blur(16px); }
            }
            .animate-laptop-shadow {
              animation: shadowScale 6s ease-in-out infinite;
            }
            @keyframes floatSlow {
              0%, 100% { transform: translateY(0px); }
              50% { transform: translateY(-6px); }
            }
            .animate-float-slow {
              animation: floatSlow 7s ease-in-out infinite;
            }
            @keyframes starTwinkle {
              0%, 100% { opacity: 0.3; transform: scale(0.9); }
              50% { opacity: 1; transform: scale(1.2); }
            }
            .animate-star {
              animation: starTwinkle 3s ease-in-out infinite;
            }
          `}} />

          {/* 🌌 Deep Space & Stars Background Layer */}
          <div className="absolute inset-0 bg-gradient-to-b from-[#020817] via-[#051126] to-[#071A33] pointer-events-none -z-20" />

          {/* Twinkling Starfield */}
          <svg className="absolute inset-0 w-full h-full pointer-events-none opacity-60 z-[-18]" viewBox="0 0 1440 900" fill="none">
            {[...Array(60)].map((_, i) => (
              <circle
                key={i}
                cx={(i * 97) % 1440}
                cy={(i * 53) % 900}
                r={(i % 3 === 0) ? 1.5 : 1}
                fill="#ffffff"
                className="animate-star"
                style={{ animationDelay: `${(i % 5) * 0.7}s`, opacity: 0.4 + (i % 5) * 0.12 }}
              />
            ))}
          </svg>

          {/* Soft Blue Nebula Atmospheric Glow */}
          <div className="absolute top-[20%] left-1/2 -translate-x-1/2 w-[800px] h-[450px] rounded-full bg-blue-600/15 blur-[140px] pointer-events-none -z-15" />

          {/* 🌍 Curved Earth Horizon Emerging at Bottom Corners */}
          <div className="absolute bottom-0 inset-x-0 h-[220px] sm:h-[280px] pointer-events-none z-[-10] overflow-hidden select-none">
            <div className="absolute bottom-[-150px] left-1/2 -translate-x-1/2 w-[145%] max-w-[1900px] h-[380px] rounded-[50%] bg-gradient-to-t from-blue-600/35 via-cyan-500/15 to-transparent blur-[60px]" />
            <svg className="w-full h-full text-blue-500" viewBox="0 0 1440 360" fill="none" preserveAspectRatio="none">
              <defs>
                <radialGradient id="earthSurfaceDark" cx="50%" cy="130%" r="90%">
                  <stop offset="0%" stopColor="#1e3a8a" stopOpacity="0.9" />
                  <stop offset="45%" stopColor="#0f172a" stopOpacity="0.95" />
                  <stop offset="100%" stopColor="#020817" stopOpacity="1" />
                </radialGradient>
                <filter id="limbGlowFilter" x="-20%" y="-20%" width="140%" height="140%">
                  <feGaussianBlur stdDeviation="10" result="blur" />
                  <feComposite in="SourceGraphic" in2="blur" operator="over" />
                </filter>
              </defs>
              <path d="M -200 380 Q 720 120 1640 380 L 1640 460 L -200 460 Z" fill="url(#earthSurfaceDark)" />
              <path d="M -200 380 Q 720 120 1640 380" stroke="#60a5fa" strokeWidth="4" filter="url(#limbGlowFilter)" opacity="0.85" />
              <path d="M -200 380 Q 720 120 1640 380" stroke="#38bdf8" strokeWidth="1.5" opacity="0.95" />
            </svg>
          </div>

          {/* 💫 Animated Orbit Rings Backdrop */}
          <svg className="absolute inset-0 w-full h-full pointer-events-none select-none z-[-5]" viewBox="0 0 1440 900" fill="none">
            <ellipse cx="720" cy="450" rx="540" ry="260" stroke="rgba(59,130,246,0.22)" strokeWidth="1.2" strokeDasharray="6 10" className="animate-[spin_160s_linear_infinite]" />
            <ellipse cx="720" cy="450" rx="420" ry="200" stroke="rgba(6,182,212,0.18)" strokeWidth="1" strokeDasharray="4 8" className="animate-[spin_110s_linear_infinite_reverse]" />
            {/* Constellation lines pointing to tech cards */}
            <path d="M 240 220 L 390 280" stroke="rgba(96,165,250,0.22)" strokeWidth="1" strokeDasharray="3 4" />
            <path d="M 210 430 L 380 400" stroke="rgba(96,165,250,0.22)" strokeWidth="1" strokeDasharray="3 4" />
            <path d="M 1200 220 L 1050 280" stroke="rgba(96,165,250,0.22)" strokeWidth="1" strokeDasharray="3 4" />
            <path d="M 1230 430 L 1060 400" stroke="rgba(96,165,250,0.22)" strokeWidth="1" strokeDasharray="3 4" />
          </svg>

          {/* 🛰 Top Left Orbiting Satellite */}
          <div className="absolute top-[8%] left-[6%] lg:left-[10%] hidden md:flex items-center gap-2 pointer-events-none z-10 animate-float-slow">
            <svg className="w-12 h-12 text-cyan-400 drop-shadow-[0_0_12px_rgba(6,182,212,0.8)]" viewBox="0 0 64 64" fill="none">
              <rect x="4" y="26" width="16" height="12" rx="1" fill="#1e293b" stroke="#38bdf8" strokeWidth="1" />
              <line x1="8" y1="26" x2="8" y2="38" stroke="#0284c7" strokeWidth="0.5" />
              <line x1="12" y1="26" x2="12" y2="38" stroke="#0284c7" strokeWidth="0.5" />
              <line x1="16" y1="26" x2="16" y2="38" stroke="#0284c7" strokeWidth="0.5" />
              <rect x="44" y="26" width="16" height="12" rx="1" fill="#1e293b" stroke="#38bdf8" strokeWidth="1" />
              <line x1="48" y1="26" x2="48" y2="38" stroke="#0284c7" strokeWidth="0.5" />
              <line x1="52" y1="26" x2="52" y2="38" stroke="#0284c7" strokeWidth="0.5" />
              <line x1="56" y1="26" x2="56" y2="38" stroke="#0284c7" strokeWidth="0.5" />
              <rect x="22" y="22" width="20" height="20" rx="3" fill="#0f172a" stroke="#60a5fa" strokeWidth="1.5" />
              <circle cx="32" cy="32" r="4" fill="#38bdf8" />
              <path d="M 32 22 L 32 12 M 26 12 Q 32 6 38 12" stroke="#38bdf8" strokeWidth="1.2" fill="none" />
              <circle cx="32" cy="44" r="2.5" fill="#38bdf8" className="animate-pulse" />
            </svg>
          </div>

          {/* 🛰 Top Right Orbiting Satellite */}
          <div className="absolute top-[10%] right-[6%] lg:right-[10%] hidden md:flex items-center gap-2 pointer-events-none z-10 animate-float-slow" style={{ animationDelay: "1.5s" }}>
            <svg className="w-12 h-12 text-blue-400 drop-shadow-[0_0_12px_rgba(59,130,246,0.8)]" viewBox="0 0 64 64" fill="none">
              <g transform="rotate(-20 32 32)">
                <rect x="4" y="26" width="16" height="12" rx="1" fill="#1e293b" stroke="#60a5fa" strokeWidth="1" />
                <line x1="8" y1="26" x2="8" y2="38" stroke="#2563eb" strokeWidth="0.5" />
                <line x1="12" y1="26" x2="12" y2="38" stroke="#2563eb" strokeWidth="0.5" />
                <line x1="16" y1="26" x2="16" y2="38" stroke="#2563eb" strokeWidth="0.5" />
                <rect x="44" y="26" width="16" height="12" rx="1" fill="#1e293b" stroke="#60a5fa" strokeWidth="1" />
                <line x1="48" y1="26" x2="48" y2="38" stroke="#2563eb" strokeWidth="0.5" />
                <line x1="52" y1="26" x2="52" y2="38" stroke="#2563eb" strokeWidth="0.5" />
                <line x1="56" y1="26" x2="56" y2="38" stroke="#2563eb" strokeWidth="0.5" />
                <rect x="22" y="22" width="20" height="20" rx="3" fill="#0f172a" stroke="#93c5fd" strokeWidth="1.5" />
                <circle cx="32" cy="32" r="4" fill="#2563eb" />
                <circle cx="26" cy="26" r="1.5" fill="#ef4444" className="animate-ping" />
              </g>
            </svg>
          </div>

          {/* ✖ Top Right Close Button */}
          <button
            onClick={onClose}
            className="fixed top-4 right-5 sm:top-5 sm:right-7 w-9 h-9 rounded-full border border-white/20 bg-slate-900/80 backdrop-blur-xl flex items-center justify-center transition-all text-slate-300 hover:text-white hover:bg-white/20 z-[120] shadow-[0_0_18px_rgba(0,0,0,0.8)] hover:scale-110"
            title="Close Demonstration Modal"
          >
            <X className="w-4 h-4" />
          </button>

          {/* 🌟 Main Content Wrapper (Max Width 1500px, 100vh Fit) */}
          <div
            onClick={(e) => e.stopPropagation()}
            className="relative w-full max-w-[1400px] h-full mx-auto flex flex-col justify-between items-center z-10 text-center py-1"
          >

            {/* 🏷 Heading Header (Compact Top) */}
            <div className="mb-1 space-y-0.5 z-20 shrink-0">
              <span className="text-[9px] uppercase tracking-[0.35em] font-black text-blue-400 block drop-shadow-[0_0_8px_rgba(59,130,246,0.6)]">
                PRODUCT DEMONSTRATION
              </span>
              <h2 className="text-xl sm:text-2xl lg:text-3xl font-black font-outfit text-white leading-tight tracking-tight">
                Experience the complete <span className="text-blue-400">HIGDSS</span> workflow
              </h2>
              <p className="text-[11px] sm:text-xs text-slate-400 max-w-xl mx-auto font-medium leading-normal">
                Explore how satellite data, AI intelligence, IoT telemetry, and Digital Twins work together
                to deliver real-time groundwater insights and decision support.
              </p>
            </div>

            {/* 💻 Center Showcase: Space Black Laptop (Fixed & Perfectly Proportioned) */}
            <div className="relative w-full flex-1 min-h-0 flex items-center justify-center my-1 py-1 overflow-visible">

              {/* Dynamic Depth Shadow underneath Laptop */}
              <div className="absolute bottom-1 left-1/2 w-[70%] max-w-[650px] h-[12px] bg-black/90 rounded-full pointer-events-none -z-20 animate-laptop-shadow" />

              {/* 🎴 Left Top Card: NASA POWER */}
              <div className="absolute left-[0%] lg:left-[3%] xl:left-[5%] top-[14%] hidden lg:flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl border border-blue-400/30 bg-slate-950/80 backdrop-blur-xl shadow-[0_0_20px_rgba(59,130,246,0.2)] animate-float-slow z-20 hover:scale-105 transition-all">
                <div className="w-8 h-8 rounded-lg bg-blue-600/20 border border-blue-400/30 flex items-center justify-center text-blue-400 font-bold shadow-inner">
                  <Satellite className="w-4 h-4 text-blue-400" />
                </div>
                <div className="text-left select-none">
                  <span className="text-[8.5px] font-black text-slate-400 uppercase tracking-widest block">NASA POWER</span>
                  <span className="text-[11px] font-extrabold text-white flex items-center gap-1.5 mt-0.5">
                    Online <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 shadow-[0_0_8px_#34d399] animate-pulse" />
                  </span>
                </div>
              </div>

              {/* 🎴 Left Bottom Card: SMAP FEEDS */}
              <div className="absolute left-[-1%] lg:left-[1%] xl:left-[3%] bottom-[20%] hidden lg:flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl border border-blue-400/30 bg-slate-950/80 backdrop-blur-xl shadow-[0_0_20px_rgba(59,130,246,0.2)] animate-float-slow z-20 hover:scale-105 transition-all" style={{ animationDelay: "1.8s" }}>
                <div className="w-8 h-8 rounded-lg bg-cyan-600/20 border border-cyan-400/30 flex items-center justify-center text-cyan-400 font-bold shadow-inner">
                  <Radio className="w-4 h-4 text-cyan-400" />
                </div>
                <div className="text-left select-none">
                  <span className="text-[8.5px] font-black text-slate-400 uppercase tracking-widest block">SMAP FEEDS</span>
                  <span className="text-[11px] font-extrabold text-white flex items-center gap-1.5 mt-0.5">
                    Receiving <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 shadow-[0_0_8px_#34d399] animate-pulse" />
                  </span>
                </div>
              </div>

              {/* 🎴 Right Top Card: AI PIPELINE */}
              <div className="absolute right-[0%] lg:right-[3%] xl:right-[5%] top-[14%] hidden lg:flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl border border-blue-400/30 bg-slate-950/80 backdrop-blur-xl shadow-[0_0_20px_rgba(59,130,246,0.2)] animate-float-slow z-20 hover:scale-105 transition-all" style={{ animationDelay: "0.9s" }}>
                <div className="w-8 h-8 rounded-lg bg-indigo-600/20 border border-indigo-400/30 flex items-center justify-center text-indigo-400 font-bold shadow-inner">
                  <Brain className="w-4 h-4 text-indigo-400" />
                </div>
                <div className="text-left select-none">
                  <span className="text-[8.5px] font-black text-slate-400 uppercase tracking-widest block">AI PIPELINE</span>
                  <span className="text-[11px] font-extrabold text-white flex items-center gap-1.5 mt-0.5">
                    Running <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 shadow-[0_0_8px_#34d399] animate-pulse" />
                  </span>
                </div>
              </div>

              {/* 🎴 Right Bottom Card: DIGITAL TWIN */}
              <div className="absolute right-[-1%] lg:right-[1%] xl:right-[3%] bottom-[20%] hidden lg:flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl border border-blue-400/30 bg-slate-950/80 backdrop-blur-xl shadow-[0_0_20px_rgba(59,130,246,0.2)] animate-float-slow z-20 hover:scale-105 transition-all" style={{ animationDelay: "2.4s" }}>
                <div className="w-8 h-8 rounded-lg bg-teal-600/20 border border-teal-400/30 flex items-center justify-center text-teal-400 font-bold shadow-inner">
                  <Eye className="w-4 h-4 text-teal-400" />
                </div>
                <div className="text-left select-none">
                  <span className="text-[8.5px] font-black text-slate-400 uppercase tracking-widest block">DIGITAL TWIN</span>
                  <span className="text-[11px] font-extrabold text-white flex items-center gap-1.5 mt-0.5">
                    Live <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 shadow-[0_0_8px_#34d399] animate-pulse" />
                  </span>
                </div>
              </div>

              {/* 💻 Fixed Space Black MacBook Pro Mockup (Taller Screen & Uncropped 16:9 Video Fit) */}
              <div
                className="relative h-[52vh] sm:h-[56vh] max-h-[58vh] aspect-video group/laptop flex flex-col items-center justify-center max-w-[90vw] sm:max-w-[85vw] lg:max-w-[880px]"
                style={{
                  transform: "perspective(1200px) rotateX(-1.5deg)",
                }}
              >
                {/* Blue Radial Backlight Bloom */}
                <div className="absolute top-[5%] left-1/2 -translate-x-1/2 w-[85%] h-[75%] rounded-full bg-blue-600/20 blur-[80px] pointer-events-none -z-10 group-hover/laptop:bg-blue-500/25 transition-colors duration-500" />

                {/* Display Bezel Outer Frame with 8px Padding to Contain Inner Screen */}
                <div
                  className="relative w-full h-full bg-[#18181b] rounded-[16px] p-[6px] sm:p-[8px] bg-gradient-to-b from-[#27272a] via-[#18181b] to-[#09090b] shadow-[0_25px_70px_rgba(0,0,0,0.95),0_0_35px_rgba(59,130,246,0.25)] overflow-hidden z-10 select-none group/screen border border-white/10"
                >
                  {/* Inner Display Glass Screen - 100% Clipped & Contained */}
                  <div className="relative w-full h-full rounded-[10px] sm:rounded-[12px] bg-black overflow-hidden flex items-center justify-center">
                    
                    {/* YouTube Embed Player inside MacBook Frame */}
                    <iframe
                      id="youtube-modal-player"
                      key={currentChapter.youtubeId}
                      src={`https://www.youtube-nocookie.com/embed/${currentChapter.youtubeId}?autoplay=1&rel=0&modestbranding=1&enablejsapi=1&playlist=${playlistIds}&loop=1`}
                      title={currentChapter.label}
                      allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                      allowFullScreen
                      className="w-full h-full rounded-[10px] sm:rounded-[12px] border-0"
                    />
                  </div>
                </div>

                {/* MacBook Hinge & Metal Lip */}
                <div className="w-[95.2%] h-[3px] bg-[#27272a] border-t border-white/10 z-20" />
                <div
                  className="relative w-[100%] h-[12px] bg-gradient-to-b from-[#2d2d30] via-[#1f1f22] to-[#141416] rounded-b-[10px] border-t border-white/20 z-10 shadow-[0_15px_30px_rgba(0,0,0,0.8)] flex items-center justify-center"
                  style={{ transform: "perspective(1200px) rotateX(24deg) translateY(-2px)" }}
                >
                  <div className="absolute top-0 w-20 h-1 bg-[#0f0f10] rounded-b-[3px] border-x border-white/10" />
                </div>
              </div>
            </div>

            {/* 🔘 Four Demo Pill Navigation Buttons */}
            <div className="flex flex-wrap items-center justify-center gap-2.5 sm:gap-3 my-1.5 z-20 shrink-0">
              {MODAL_CHAPTERS.map((ch, idx) => {
                const isActive = currentIndex === idx;
                return (
                  <button
                    key={ch.label}
                    onClick={() => {
                      setCurrentIndex(idx);
                    }}
                    className={`px-5 py-2 rounded-full text-xs font-black uppercase tracking-wider transition-all duration-300 flex items-center gap-2 border shadow-md ${
                      isActive
                        ? "bg-gradient-to-r from-blue-600 to-blue-500 border-blue-400 text-white shadow-[0_0_25px_rgba(59,130,246,0.6)] scale-105"
                        : "border-blue-400/25 bg-slate-950/70 backdrop-blur-md text-slate-300 hover:text-white hover:border-blue-400/50 hover:bg-slate-900/80"
                    }`}
                  >
                    {isActive ? (
                      <Play className="w-3.5 h-3.5 fill-white text-white" />
                    ) : (
                      <Play className="w-3.5 h-3.5 text-slate-300 stroke-[2]" fill="none" />
                    )}
                    <span>{ch.label}</span>
                    <span className="text-[10px] opacity-80 font-mono font-bold">({ch.durationLabel})</span>
                  </button>
                );
              })}
            </div>

            {/* 💡 Chapter Insight Information Panel */}
            <div className="w-full max-w-2xl mx-auto my-1 bg-slate-950/75 backdrop-blur-xl border border-blue-500/25 rounded-xl p-3 text-left shadow-[0_10px_30px_rgba(0,0,0,0.6)] flex items-center gap-3.5 z-20 shrink-0">
              <div className="w-9 h-9 rounded-xl bg-blue-600/20 border border-blue-400/40 flex items-center justify-center text-blue-400 shrink-0 shadow-[0_0_15px_rgba(59,130,246,0.3)]">
                <Lightbulb className="w-4.5 h-4.5 text-blue-400" />
              </div>
              <div className="space-y-0.5 flex-1">
                <span className="text-[9.5px] font-black text-blue-400 uppercase tracking-[0.25em] block">
                  CHAPTER INSIGHT
                </span>
                <p className="text-[11px] sm:text-xs text-slate-200 leading-normal font-semibold font-outfit line-clamp-2">
                  {descriptions[currentIndex]}
                </p>
              </div>
            </div>

          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

// ─── MAIN LANDING PAGE COMPONENT ────────────────────────────────────────────────
export default function LandingPage({ theme, onSignIn, onToggleTheme }: LandingPageProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [activeNavItem, setActiveNavItem] = useState("Home");
  const [mounted, setMounted] = useState(false);
  const [videoDemoOpen, setVideoDemoOpen] = useState(false);
  const [selectedChapterIndex, setSelectedChapterIndex] = useState(0);

  // Digital Twin specific states
  const [activeRegion, setActiveRegion] = useState<typeof INDIA_REGIONS[0] | null>(null);
  const [timelineYear, setTimelineYear] = useState<"2022" | "2023" | "2024" | "2025" | "Forecast">("Forecast");
  const [selectedHorizon, setSelectedHorizon] = useState<"7d" | "30d" | "90d" | "1y">("30d");
  const [activeInsightIndex, setActiveInsightIndex] = useState(0);
  const [mapLayer, setMapLayer] = useState<"rainfall" | "soil" | "aquifer" | "hotspots">("aquifer");
  const [mapZoomLevel, setMapZoomLevel] = useState<"Earth" | "India" | "State" | "District" | "Aquifer" | "Well">("India");
  const [timelinePlaying, setTimelinePlaying] = useState(false);
  const [activeLayers, setActiveLayers] = useState<string[]>(["aquifer", "wells", "rivers", "iot"]);
  const [mapTilted, setMapTilted] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [hoveredRegionId, setHoveredRegionId] = useState<string | null>(null);
  const [legendOpen, setLegendOpen] = useState(false);

  // Research Filtering State
  const [activeResearchFilter, setActiveResearchFilter] = useState("All");

  // Floating Live Cards Stateful Fluctuation (Refreshes/Animates every 6s)
  const [liveCards, setLiveCards] = useState([
    { label: "Groundwater Level", value: 12.45, suffix: " m", trend: "▲ +2.3%", time: "3s ago", icon: Droplets, x: -8, y: 8 },
    { label: "Rainfall Index", value: 24.8, suffix: " mm", trend: "↑18%", time: "Today", icon: Cloud, x: 72, y: 8 },
    { label: "Temperature", value: 31, suffix: "°C", trend: "Realtime", time: "Live", icon: Thermometer, x: 82, y: 32 },
    { label: "Basin Humidity", value: 72, suffix: "%", trend: "Normal", time: "Live", icon: Waves, x: 78, y: 76 },
    { label: "Recharge Volume", value: 3.2, suffix: "mm/yr", trend: "▲ +1.5%", time: "Updated 5s ago", icon: Leaf, x: -10, y: 76 },
    { label: "Drought Severity", value: 0, suffix: " Low", trend: "Normal", time: "Stable", icon: Sun, x: -18, y: 54 },
    { label: "Wind Velocity", value: 12, suffix: "km/h", trend: "Normal", time: "Live", icon: Wind, x: 88, y: 54 },
    { label: "Soil Moisture", value: 34, suffix: "%", trend: "Optimal", time: "Synced", icon: Layers, x: -15, y: 32 }
  ]);

  // Live Mission Control Recent Events Feed
  const [events, setEvents] = useState([
    { id: 1, time: "10:14:22", type: "RAIN", msg: "Heavy Rainfall anomaly detected in Assam Valley segments.", level: "Warning" },
    { id: 2, time: "10:12:05", type: "RECHARGE", msg: "Managed Aquifer Recharge (MAR) calibrations synced for 124 zones.", level: "Healthy" },
    { id: 3, time: "10:09:41", type: "SENSOR", msg: "IoT Telemetry well node #402 synchronized successfully.", level: "Healthy" },
    { id: 4, time: "10:05:19", type: "ALERT", msg: "Flood risk alert active for Gangetic basin segments.", level: "Critical" },
    { id: 5, time: "09:58:33", type: "AI", msg: "LSTM prediction engine hyperparameter tuning calibration complete.", level: "Healthy" }
  ]);

  // Section refs for scroll-into-view
  const heroRef = useRef<HTMLDivElement>(null);
  const trustRef = useRef<HTMLDivElement>(null);
  const missionControlRef = useRef<HTMLDivElement>(null);
  const overviewRef = useRef<HTMLDivElement>(null);
  const worksRef = useRef<HTMLDivElement>(null);
  const experienceRef = useRef<HTMLDivElement>(null);
  const featuresRef = useRef<HTMLDivElement>(null);
  const dashboardRef = useRef<HTMLDivElement>(null);
  const aiRef = useRef<HTMLDivElement>(null);
  const statsRef = useRef<HTMLDivElement>(null);
  const ecosystemRef = useRef<HTMLDivElement>(null);
  const researchRef = useRef<HTMLDivElement>(null);
  const ctaRef = useRef<HTMLDivElement>(null);

  useEffect(() => { 
    setMounted(true); 
    
    // Initialize Lenis smooth scroll
    const lenis = new Lenis({
      duration: 1.2,
      easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
      smoothWheel: true,
    });

    function raf(time: number) {
      lenis.raf(time);
      requestAnimationFrame(raf);
    }
    requestAnimationFrame(raf);

    // AI Insight card auto-rotation timer
    const insightTimer = setInterval(() => {
      setActiveInsightIndex((prev) => (prev + 1) % AI_INSIGHTS_ROTATION.length);
    }, 10000);

    // Fluctuate floating live cards
    const cardTimer = setInterval(() => {
      setLiveCards(prev => prev.map(card => {
        const nowStr = "Just now";
        if (card.label === "Groundwater Level") {
          const nextVal = Math.max(10, Math.min(15, card.value + (Math.random() - 0.5) * 0.05));
          return { ...card, value: parseFloat(nextVal.toFixed(2)), time: nowStr };
        }
        if (card.label === "Rainfall Index") {
          const nextVal = Math.max(20, Math.min(30, card.value + (Math.random() - 0.5) * 0.15));
          return { ...card, value: parseFloat(nextVal.toFixed(1)), time: nowStr };
        }
        if (card.label === "Temperature") {
          const nextVal = Math.max(29, Math.min(33, card.value + (Math.random() - 0.5) * 0.4));
          return { ...card, value: parseFloat(nextVal.toFixed(1)), time: nowStr };
        }
        if (card.label === "Basin Humidity") {
          const nextVal = Math.max(68, Math.min(78, card.value + (Math.random() > 0.5 ? 1 : -1)));
          return { ...card, value: nextVal, time: nowStr };
        }
        if (card.label === "Recharge Volume") {
          const nextVal = Math.max(2.8, Math.min(3.8, card.value + (Math.random() - 0.5) * 0.04));
          return { ...card, value: parseFloat(nextVal.toFixed(2)), time: nowStr };
        }
        if (card.label === "Wind Velocity") {
          const nextVal = Math.max(10, Math.min(16, card.value + (Math.random() > 0.5 ? 1 : -1)));
          return { ...card, value: nextVal, time: nowStr };
        }
        return card;
      }));
    }, 6000);

    // Populate dynamic events feed
    const messages = [
      { type: "SATELLITE", msg: "NASA SMAP soil moisture raster feed ingested successfully.", level: "Healthy" },
      { type: "GEE", msg: "GEE spatiotemporal re-gridding script completed.", level: "Healthy" },
      { type: "RAIN", msg: "IMD weather forecast grids loaded for next 7 days.", level: "Healthy" },
      { type: "SENSOR", msg: "Battery level sync on IoT station #185 (Gujarat).", level: "Warning" },
      { type: "AI", msg: "Recharge projection model completed training (R² = 0.968).", level: "Healthy" },
      { type: "ALERT", msg: "Critical water level drawdown recorded in Banaskantha.", level: "Critical" }
    ];

    const eventTimer = setInterval(() => {
      const randomMsg = messages[Math.floor(Math.random() * messages.length)];
      const now = new Date();
      const timeStr = now.toTimeString().split(" ")[0];
      setEvents(prev => {
        const next = [...prev.slice(1), { id: Date.now(), time: timeStr, ...randomMsg }];
        return next;
      });
    }, 4500);

    return () => {
      lenis.destroy();
      clearInterval(insightTimer);
      clearInterval(cardTimer);
      clearInterval(eventTimer);
    };
  }, []);

  useEffect(() => {
    if (!timelinePlaying) return;
    const interval = setInterval(() => {
      setTimelineYear((current) => {
        const years: ("2022" | "2023" | "2024" | "2025" | "Forecast")[] = ["2022", "2023", "2024", "2025", "Forecast"];
        const currentIndex = years.indexOf(current);
        const nextIndex = (currentIndex + 1) % years.length;
        return years[nextIndex];
      });
    }, 2000);
    return () => clearInterval(interval);
  }, [timelinePlaying]);

  const scrollToSection = (section: string) => {
    const refs: Record<string, React.RefObject<HTMLDivElement | null>> = {
      Home: heroRef, 
      Trust: trustRef,
      "Mission Control": missionControlRef,
      Overview: overviewRef,
      "How It Works": worksRef,
      Experience: experienceRef,
      Intelligence: featuresRef, 
      "Digital Twin": dashboardRef, 
      "AI Pipeline": aiRef,
      Impact: statsRef, 
      Ecosystem: ecosystemRef,
      Research: researchRef,
    };
    const target = refs[section];
    if (target?.current) {
      target.current.scrollIntoView({ behavior: "smooth", block: "start" });
    }
    setActiveNavItem(section);
    setMobileMenuOpen(false);
  };

  const getTimelineModifier = () => {
    switch (timelineYear) {
      case "2022": return 0.78;
      case "2023": return 0.85;
      case "2024": return 0.92;
      case "2025": return 0.97;
      default: return 1.0;
    }
  };

  const getZoomViewBox = () => {
    switch (mapZoomLevel) {
      case "Earth": return "-50 -50 700 750";
      case "State": return "100 150 400 400";
      case "District": return "140 220 200 200";
      case "Aquifer": return "150 240 150 150";
      case "Well": return "160 260 100 100";
      default: return "0 0 600 650"; // India Zoom
    }
  };

  const getMapBackgroundStyle = () => {
    switch (mapZoomLevel) {
      case "Earth": return { backgroundSize: "100% 100%", backgroundPosition: "center center" };
      case "State": return { backgroundSize: "180% 180%", backgroundPosition: "45% 42%" };
      case "District": return { backgroundSize: "280% 280%", backgroundPosition: "46% 40%" };
      case "Aquifer": return { backgroundSize: "360% 360%", backgroundPosition: "47% 41%" };
      case "Well": return { backgroundSize: "450% 450%", backgroundPosition: "48% 41%" };
      default: return { backgroundSize: "125% 125%", backgroundPosition: "40% 35%" }; // India Zoom
    }
  };

  const handleZoomIn = () => {
    const levels: ("Earth" | "India" | "State" | "District" | "Well")[] = ["Earth", "India", "State", "District", "Well"];
    const currentIdx = levels.includes(mapZoomLevel as any) ? levels.indexOf(mapZoomLevel as any) : 1;
    if (currentIdx < levels.length - 1) {
      setMapZoomLevel(levels[currentIdx + 1]);
    }
  };

  const handleZoomOut = () => {
    const levels: ("Earth" | "India" | "State" | "District" | "Well")[] = ["Earth", "India", "State", "District", "Well"];
    const currentIdx = levels.includes(mapZoomLevel as any) ? levels.indexOf(mapZoomLevel as any) : 1;
    if (currentIdx > 0) {
      setMapZoomLevel(levels[currentIdx - 1]);
    }
  };

  const handleRecenter = () => {
    setMapZoomLevel("India");
    setActiveRegion(null);
    setSearchQuery("");
  };

  // Filter research cards
  const filteredResearch = RESEARCH_CARDS.filter(card => {
    if (activeResearchFilter === "All") return true;
    return card.category === activeResearchFilter;
  });

  if (!mounted) return null;

  return (
    <div className="landing-page min-h-screen landing-bg overflow-x-hidden relative">
      
      {/* Dynamic styles for animations */}
      <style>{`
        @keyframes border-glow-move {
          0% { background-position: 0% 50%; }
          50% { background-position: 100% 50%; }
          100% { background-position: 0% 50%; }
        }
        .animated-border-bg {
          background: linear-gradient(90deg, rgba(59,130,246,0.15) 0%, rgba(6,182,212,0.85) 50%, rgba(59,130,246,0.15) 100%);
          background-size: 200% 100%;
          animation: border-glow-move 6s linear infinite;
        }
        @keyframes flow-dash {
          to {
            stroke-dashoffset: -40;
          }
        }
        .animate-flow-dash {
          animation: flow-dash 10s linear infinite;
        }
        @keyframes scan-line {
          0% { top: 0%; opacity: 0; }
          5% { opacity: 0.8; }
          95% { opacity: 0.8; }
          100% { top: 100%; opacity: 0; }
        }
        .animate-scan-line {
          animation: scan-line 5s linear infinite;
        }
        @keyframes text-pulse {
          0%, 100% { opacity: 0.4; }
          50% { opacity: 1; }
        }
        .animate-text-pulse {
          animation: text-pulse 2s ease-in-out infinite;
        }
        @keyframes spin {
          from { transform: rotate(0deg); }
          to { transform: rotate(360deg); }
        }
        @keyframes float {
          0%, 100% { transform: translateY(0); }
          50% { transform: translateY(-5px); }
        }
        .animate-float {
          animation: float 4s ease-in-out infinite;
        }
        @keyframes cloud-drift-1 {
          0% { transform: translateX(-100%); }
          100% { transform: translateX(1200px); }
        }
        @keyframes cloud-drift-2 {
          0% { transform: translateX(-100%); }
          100% { transform: translateX(1400px); }
        }
        .animate-cloud-drift-1 {
          animation: cloud-drift-1 90s linear infinite;
        }
        .animate-cloud-drift-2 {
          animation: cloud-drift-2 130s linear infinite;
        }
      `}</style>
      
      {/* ─── CONTINUOUS PARTICLE BACKGROUND ───────────────────── */}
      <ParticleBackground theme="dark" />

      {/* ─── VIDEO DEMO MODAL ─────────────────────────────────── */}
      <VideoDemoModal isOpen={videoDemoOpen} onClose={() => setVideoDemoOpen(false)} initialChapterIndex={selectedChapterIndex} />

      {/* ─── FIXED NAVIGATION BAR ─────────────────────────────── */}
      <nav className="landing-nav fixed top-0 left-0 right-0 z-50 h-16 flex items-center justify-between px-6 lg:px-10 bg-slate-950/80 backdrop-blur-md border-b border-white/5">
        
        {/* Left: Logo */}
        <div className="flex items-center gap-3 shrink-0">
          <div className="relative">
            <div className="absolute inset-[-4px] bg-blue-500/20 rounded-full blur-md animate-pulse" />
            <div className="w-9 h-9 rounded-full overflow-hidden border border-blue-500/30 bg-slate-950 shadow-[0_0_10px_rgba(59,130,246,0.25)]">
              <img src="/logo.png" alt="HIGDSS" className="w-full h-full object-cover" />
            </div>
          </div>
          <div>
            <h1 className="text-sm font-extrabold tracking-widest font-outfit text-white">HIGDSS</h1>
            <p className="text-[7.5px] uppercase tracking-[0.2em] font-semibold text-slate-500">
              Hydrological Decision Support
            </p>
          </div>
        </div>

        {/* Center: Nav Links */}
        <div className="hidden lg:flex items-center gap-1">
          {NAV_ITEMS.map((item) => (
            <button
              key={item}
              onClick={() => scrollToSection(item)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold tracking-wide transition-all duration-300 ${
                activeNavItem === item
                  ? "bg-blue-600/20 text-blue-400 border border-blue-500/20"
                  : "text-slate-400 hover:text-white hover:bg-white/5"
              }`}
            >
              {item}
            </button>
          ))}
        </div>

        {/* Right: Sign In */}
        <div className="flex items-center gap-3">
          <button
            onClick={onSignIn}
            className="hidden sm:flex items-center gap-2 px-5 py-2 rounded-lg text-xs font-bold tracking-wide transition-all duration-300 bg-blue-600 hover:bg-blue-500 text-white shadow-lg hover:shadow-blue-500/25 hover:-translate-y-0.5"
          >
            Sign In
            <ArrowRight className="w-3.5 h-3.5" />
          </button>

          <button
            className="lg:hidden p-2 text-white"
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
          >
            {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </nav>

      {/* ─── MOBILE MENU ──────────────────────────────────────── */}
      <AnimatePresence>
        {mobileMenuOpen && (
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-40 lg:hidden"
          >
            <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={() => setMobileMenuOpen(false)} />
            <motion.div 
              initial={{ x: "100%" }}
              animate={{ x: 0 }}
              exit={{ x: "100%" }}
              transition={{ type: "spring", damping: 25, stiffness: 200 }}
              className="absolute top-16 right-0 w-64 rounded-bl-2xl shadow-2xl border-l border-b bg-slate-950 border-white/5 p-4 space-y-1"
            >
              {NAV_ITEMS.map((item) => (
                <button
                  key={item}
                  onClick={() => scrollToSection(item)}
                  className="w-full text-left px-4 py-2.5 rounded-lg text-sm font-semibold transition-all text-slate-300 hover:bg-white/5 hover:text-white"
                >
                  {item}
                </button>
              ))}
              <hr className="my-2 border-white/5" />
              <button
                onClick={onSignIn}
                className="w-full px-4 py-2.5 rounded-lg text-sm font-bold bg-blue-600 text-white hover:bg-blue-500 transition-all"
              >
                Sign In
              </button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* ═══════════════════════════════════════════════════════
          SECTION 1: HERO SECTION
          ═══════════════════════════════════════════════════════ */}
      <section ref={heroRef} className="relative min-h-screen flex items-center pt-24 pb-12 bg-transparent z-10">
        <div className="w-full max-w-[1440px] mx-auto px-6 lg:px-10 grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
          
          {/* LEFT: Text Content - 5 columns */}
          <motion.div 
            initial="hidden"
            animate="visible"
            variants={staggerContainer}
            className="lg:col-span-5 space-y-6 lg:space-y-8 text-left"
          >
            {/* Badge */}
            <motion.div variants={fadeInUp} className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full border border-blue-500/20 bg-blue-500/10">
              <div className="w-1.5 h-1.5 rounded-full bg-blue-500 pulse-dot" />
              <span className="text-[10px] font-bold uppercase tracking-[0.2em] text-blue-400">
                Government & Enterprise Decision Support
              </span>
            </motion.div>

            {/* Title */}
            <motion.h1 variants={fadeInUp}>
              <span className="block text-4xl sm:text-5xl lg:text-5xl xl:text-6xl font-black leading-[1.15] font-outfit tracking-tight">
                <span className="text-white">Hydrological</span>
                <br />
                <span className="gradient-text">Intelligence &</span>
                <br />
                <span className="text-slate-100 text-3xl sm:text-4xl lg:text-4xl xl:text-5xl font-extrabold block mt-2">
                  Groundwater Decision
                </span>
                <span className="gradient-text text-3xl sm:text-4xl lg:text-4xl xl:text-5xl font-extrabold block">
                  Support System
                </span>
              </span>
            </motion.h1>

            {/* Description */}
            <motion.p variants={fadeInUp} className="text-sm sm:text-base leading-relaxed text-slate-400">
              A comprehensive decision intelligence platform integrating NASA/ISRO remote sensing feeds, real-time IoT groundwater monitoring networks, and advanced spatiotemporal AI models.
            </motion.p>

            {/* CTA Buttons */}
            <motion.div variants={fadeInUp} className="flex flex-wrap gap-4">
              <button
                onClick={onSignIn}
                className="glow-btn group flex items-center gap-2 px-7 py-3.5 rounded-xl text-sm font-bold bg-blue-600 hover:bg-blue-500 text-white shadow-lg shadow-blue-600/20 transition-all"
              >
                <Globe className="w-4 h-4" />
                Explore Platform
                <ChevronRight className="w-4 h-4 transition-transform group-hover:translate-x-1" />
              </button>
              <button
                onClick={() => setVideoDemoOpen(true)}
                className="group flex items-center gap-2 px-7 py-3.5 rounded-xl text-sm font-bold transition-all border"
                style={{
                  background: "rgba(255,255,255,0.03)",
                  borderColor: "rgba(255,255,255,0.1)",
                  color: "#e2e8f0",
                }}
              >
                <Play className="w-4 h-4" />
                Watch Demo
              </button>
            </motion.div>
          </motion.div>

          {/* RIGHT: 3D Globe + Floating Live Cards - 7 columns */}
          <div className="lg:col-span-7 relative w-full flex items-center justify-center min-h-[500px] lg:min-h-[600px]">
            
            {/* 3D Globe Canvas Container - 1:1 aspect ratio, max 650px */}
            <div
              className="relative z-10"
              style={{
                width: "100%",
                maxWidth: "580px",
                aspectRatio: "1 / 1",
              }}
            >
              <HeroGlobe />
            </div>

            {/* Floating Live Data Cards (Stateful fluctuation) */}
            {liveCards.map((card, i) => {
              const Icon = card.icon;
              const animations = ["float-card", "float-card-alt", "float-card-slow"];
              return (
                <div
                  key={card.label}
                  className="absolute z-20 hidden lg:flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl border backdrop-blur-xl transition-all duration-500 hover:scale-105"
                  style={{
                    left: `${card.x}%`,
                    top: `${card.y}%`,
                    background: "rgba(2, 8, 23, 0.75)",
                    borderColor: "rgba(59, 130, 246, 0.18)",
                    animation: `${animations[i % 3]} ${8 + (i % 4)}s ease-in-out infinite`,
                    animationDelay: `${(i * 0.4)}s`,
                    boxShadow: "0 8px 30px rgba(0, 100, 255, 0.08)",
                  }}
                >
                  <div className="w-8 h-8 rounded-lg flex items-center justify-center shrink-0" style={{ background: "rgba(59, 130, 246, 0.15)" }}>
                    <Icon className="w-4 h-4 text-blue-400" />
                  </div>
                  <div className="text-left select-none">
                    <div className="flex items-center gap-1.5">
                      <span className="text-[8px] uppercase tracking-wider font-extrabold text-slate-500">{card.label}</span>
                      <span className="text-[7.5px] px-1 py-0.2 rounded bg-blue-500/10 text-blue-400 font-mono font-bold">{card.trend}</span>
                    </div>
                    <p className="text-xs font-black text-slate-100 mt-0.5 font-outfit">
                      {card.value}
                      <span className="text-[9px] font-bold text-slate-400 ml-0.5">{card.suffix}</span>
                    </p>
                    <span className="text-[7px] text-slate-500 block leading-none font-bold uppercase mt-0.5">{card.time}</span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      <WaterFlowDivider />

      {/* ═══════════════════════════════════════════════════════
          SECTION 2: GOVERNMENT TRUST SECTION
          ═══════════════════════════════════════════════════════ */}
      <section ref={trustRef} className="relative py-12 bg-transparent z-10 border-y border-white/5 bg-slate-950/20">
        <div className="max-w-[1440px] mx-auto px-6 lg:px-10 text-center">
          <p className="text-[9px] uppercase tracking-[0.25em] font-extrabold text-slate-600 mb-6">
            Authoritative Science & Data Partners
          </p>
          <div className="flex flex-wrap items-center justify-center gap-x-12 gap-y-6 opacity-60 hover:opacity-85 transition-opacity duration-300">
            {["NASA", "ISRO", "CGWB", "NIH", "NWIC", "Google Earth Engine", "IMD", "HydroSHEDS"].map((partner) => (
              <span 
                key={partner} 
                className="text-base font-black font-outfit tracking-widest text-slate-400 cursor-default hover:text-blue-400 transition-colors"
              >
                {partner}
              </span>
            ))}
          </div>
        </div>
      </section>

      <WaterFlowDivider />

      {/* ═══════════════════════════════════════════════════════
          SECTION 3: LIVE MISSION CONTROL
          ═══════════════════════════════════════════════════════ */}
      <section ref={missionControlRef} className="relative py-24 bg-transparent z-10">
        <div className="max-w-[1440px] mx-auto px-6 lg:px-10">
          
          <motion.div 
            initial="hidden" whileInView="visible" viewport={{ once: true }} variants={fadeInUp}
            className="text-center mb-16 space-y-4"
          >
            <p className="text-[10px] uppercase tracking-[0.3em] font-bold text-blue-500">
              Operations Center Telemetry
            </p>
            <h2 className="text-3xl sm:text-4xl lg:text-5xl font-black font-outfit text-white">
              Live Mission Control Console
            </h2>
            <p className="text-sm max-w-2xl mx-auto text-slate-500">
              Real-time events logging pipeline and network hardware node connectivity statuses synced directly from telemetry relays.
            </p>
          </motion.div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
            
            {/* Left: Recent Events Feed (Slow scrolling logs) - 7 cols */}
            <motion.div 
              initial="hidden" whileInView="visible" viewport={{ once: true }} variants={fadeInLeft}
              className="lg:col-span-7 glass-card p-6 border border-white/10 bg-slate-950/80 shadow-[0_0_40px_rgba(59,130,246,0.05)] text-left flex flex-col justify-between"
            >
              <div className="flex items-center justify-between mb-4 border-b border-white/5 pb-3">
                <div className="flex items-center gap-2">
                  <Activity className="w-4 h-4 text-blue-500" />
                  <span className="text-[10px] uppercase tracking-widest font-black text-slate-300">Live Operation Events Stream</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-ping" />
                  <span className="text-[8px] text-slate-500 font-mono tracking-widest uppercase">Stream Active</span>
                </div>
              </div>

              {/* Live Events Logs Container */}
              <div className="space-y-3 min-h-[220px] overflow-hidden relative">
                <AnimatePresence initial={false}>
                  {events.map((ev, i) => (
                    <motion.div
                      key={ev.id}
                      initial={{ opacity: 0, x: -10, y: 10 }}
                      animate={{ opacity: 1, x: 0, y: 0 }}
                      exit={{ opacity: 0, y: -15, scale: 0.95 }}
                      transition={{ duration: 0.4 }}
                      className="flex items-start gap-3 p-3 rounded-lg border border-white/5 bg-slate-900/30 text-xs font-mono"
                    >
                      <span className="text-[9px] text-slate-600 font-semibold">{ev.time}</span>
                      <span className={`text-[8.5px] px-1.5 py-0.2 rounded font-black shrink-0 ${
                        ev.level === "Critical" ? "bg-red-500/10 text-red-400" :
                        ev.level === "Warning" ? "bg-amber-500/10 text-amber-400" :
                        "bg-emerald-500/10 text-emerald-400"
                      }`}>
                        {ev.type}
                      </span>
                      <p className="text-slate-400 flex-1">{ev.msg}</p>
                    </motion.div>
                  ))}
                </AnimatePresence>
              </div>
            </motion.div>

            {/* Right: System Status - 5 cols */}
            <motion.div 
              initial="hidden" whileInView="visible" viewport={{ once: true }} variants={fadeInRight}
              className="lg:col-span-5 glass-card p-6 border border-white/10 bg-slate-950/80 shadow-[0_0_40px_rgba(59,130,246,0.05)] text-left flex flex-col justify-between"
            >
              <div className="flex items-center gap-2 mb-4 border-b border-white/5 pb-3">
                <Server className="w-4 h-4 text-blue-500" />
                <span className="text-[10px] uppercase tracking-widest font-black text-slate-300">Operational System Integrity</span>
              </div>

              <div className="space-y-4 flex-1 flex flex-col justify-center">
                {[
                  { name: "NASA POWER Telemetry", val: "Online", status: "emerald" },
                  { name: "ISRO Bhuvan Raster Feed", val: "Online", status: "emerald" },
                  { name: "IoT Well Sensors Connected", val: "487 Active Nodes", status: "blue" },
                  { name: "ML Forecasting Core", val: "14 Models Running", status: "emerald" },
                  { name: "Spatio Cloud Database", val: "Healthy (1.2s Sync)", status: "emerald" }
                ].map((item) => (
                  <div key={item.name} className="flex items-center justify-between p-2.5 rounded-lg border border-white/5 bg-slate-900/10 hover:bg-slate-900/20 transition-all duration-300">
                    <span className="text-xs font-semibold text-slate-400">{item.name}</span>
                    <div className="flex items-center gap-2">
                      <span className={`w-1.5 h-1.5 rounded-full ${
                        item.status === "emerald" ? "bg-emerald-500" : "bg-blue-500"
                      }`} />
                      <span className="text-[10px] font-bold text-slate-200 font-mono">{item.val}</span>
                    </div>
                  </div>
                ))}
              </div>
            </motion.div>

          </div>
        </div>
      </section>

      <WaterFlowDivider />

      {/* ═══════════════════════════════════════════════════════
          SECTION 4: PLATFORM OVERVIEW
          ═══════════════════════════════════════════════════════ */}
      <section ref={overviewRef} className="relative py-24 bg-transparent z-10">
        <div className="max-w-[1440px] mx-auto px-6 lg:px-10">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 items-center">
            
            {/* Left: Narrative */}
            <motion.div 
              initial="hidden" whileInView="visible" viewport={{ once: true }} variants={fadeInLeft}
              className="space-y-6 text-left"
            >
              <p className="text-[10px] uppercase tracking-[0.3em] font-bold text-blue-500">
                Hydrological Decision Support
              </p>
              <h2 className="text-3xl sm:text-4xl lg:text-5xl font-black font-outfit text-white">
                Next-Generation National Water Intelligence
              </h2>
              <p className="text-sm leading-relaxed text-slate-400">
                HIGDSS provides policymakers, researchers, and government agencies with a unified, interactive hydrological dashboard. By combining spatiotemporal deep learning (LSTM) and satellite observations, HIGDSS enables precise tracking and forecasting of water levels, rainfall index, and managed aquifer recharge parameters across the Indian subcontinent.
              </p>
              
              <div className="grid grid-cols-2 gap-4 pt-4">
                <div className="p-4 rounded-xl border border-white/5 bg-slate-900/30">
                  <span className="text-lg font-black font-outfit text-blue-500 block">500+</span>
                  <span className="text-[9px] text-slate-500 font-bold uppercase tracking-wider block mt-1">IoT Monitoring Wells</span>
                </div>
                <div className="p-4 rounded-xl border border-white/5 bg-slate-900/30">
                  <span className="text-lg font-black font-outfit text-cyan-400 block">96.8%</span>
                  <span className="text-[9px] text-slate-500 font-bold uppercase tracking-wider block mt-1">Forecast R² Accuracy</span>
                </div>
              </div>
            </motion.div>

            {/* Right: Technical Card Grid */}
            <motion.div 
              initial="hidden" whileInView="visible" viewport={{ once: true }} variants={fadeInRight}
              className="grid grid-cols-1 sm:grid-cols-2 gap-4"
            >
              {[
                { icon: Brain, title: "AI/ML Forecasting", desc: "LSTM and XGBoost models project future aquifer water tables." },
                { icon: Satellite, title: "Remote Sensing", desc: "Integrates NASA SMAP soil moisture and GRACE gravity feeds." },
                { icon: Map, title: "Geospatial GIS Map", desc: "Layered terrain mapping matching ArcGIS and Palantir." },
                { icon: Shield, title: "Risk Safeguards", desc: "Early warning alerts for critical groundwater drawdowns." }
              ].map((card) => (
                <div key={card.title} className="p-5 rounded-xl border border-white/5 bg-slate-900/20 text-left hover:border-blue-500/25 transition-all duration-300">
                  <card.icon className="w-5 h-5 text-blue-500 mb-3" />
                  <h3 className="text-xs font-bold text-slate-200 uppercase tracking-wider mb-1">{card.title}</h3>
                  <p className="text-[11px] leading-relaxed text-slate-400">{card.desc}</p>
                </div>
              ))}
            </motion.div>

          </div>
        </div>
      </section>

      <WaterFlowDivider />

      {/* ═══════════════════════════════════════════════════════
          SECTION 5: "HOW HIGDSS WORKS" (Pipeline stages)
          ═══════════════════════════════════════════════════════ */}
      <section ref={worksRef} className="relative py-24 bg-transparent z-10">
        <div className="max-w-[1440px] mx-auto px-6 lg:px-10">
          
          <motion.div 
            initial="hidden" whileInView="visible" viewport={{ once: true }} variants={fadeInUp}
            className="text-center mb-16 space-y-4"
          >
            <p className="text-[10px] uppercase tracking-[0.3em] font-bold text-blue-500">
              End-to-End Operational Loop
            </p>
            <h2 className="text-3xl sm:text-4xl lg:text-5xl font-black font-outfit text-white">
              How the HIGDSS Engine Works
            </h2>
            <p className="text-sm max-w-2xl mx-auto text-slate-500">
              Follow the data flow from physical satellite orbit down to predictive spatiotemporal decision metrics.
            </p>
          </motion.div>

          {/* Connected horizontal flow steps */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-6 gap-6 relative">
            {[
              { step: "01", title: "Satellite Observation", desc: "Collects rainfall, temperature, soil moisture, and gravity anomaly data from NASA & ISRO satellites." },
              { step: "02", title: "Climate Integration", desc: "Pulls meteorological grids from NASA POWER, IMD datasets, and physical weather stations." },
              { step: "03", title: "IoT Monitoring", desc: "Streams raw water levels, pH, TDS, and sensor telemetry from deep well networks." },
              { step: "04", title: "Data Processing", desc: "Cleans, interpolates, and synchronizes telemetry data across space and time grids." },
              { step: "05", title: "AI Modeling", desc: "Runs predictive forecasting, anomaly detection, and recharge estimation ML models." },
              { step: "06", title: "Decision Intelligence", desc: "Generates interactive GIS maps, risk alerts, and policy reports for planners." }
            ].map((node, idx) => (
              <div key={node.title} className="relative flex flex-col justify-between p-5 rounded-2xl border border-white/5 bg-slate-900/10 hover:border-blue-500/20 transition-all duration-300 group text-left">
                <div>
                  <div className="flex items-center justify-between mb-4">
                    <span className="text-xl font-black font-outfit text-blue-500/40 group-hover:text-blue-500 transition-colors">{node.step}</span>
                    <span className="w-1.5 h-1.5 rounded-full bg-blue-500/20 group-hover:bg-blue-400 group-hover:animate-ping" />
                  </div>
                  <h3 className="text-[11.5px] uppercase tracking-wider font-extrabold text-slate-200 mb-2">{node.title}</h3>
                  <p className="text-[11px] leading-relaxed text-slate-400">{node.desc}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      <WaterFlowDivider />

      {/* ═══════════════════════════════════════════════════════
          SECTION 5.5: PRODUCT EXPERIENCE (REDESIGNED STREAMING CAROUSEL)
          ═══════════════════════════════════════════════════════ */}
      <div ref={experienceRef}>
        <StreamingDemoCarousel 
          onOpenVideoModal={(chapterIndex) => {
            setSelectedChapterIndex(chapterIndex);
            setVideoDemoOpen(true);
          }} 
          onExploreAll={onSignIn} 
        />
      </div>

      <WaterFlowDivider />

      {/* ═══════════════════════════════════════════════════════
          SECTION 6: INTELLIGENCE MODULES
          ═══════════════════════════════════════════════════════ */}
      <section ref={featuresRef} className="relative py-24 lg:py-32 bg-transparent z-10">
        <div className="max-w-[1440px] mx-auto px-6 lg:px-10">
          
          {/* Section Header */}
          <motion.div 
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true, amount: 0.3 }}
            variants={fadeInUp}
            className="text-center mb-16 space-y-4"
          >
            <p className="text-[10px] uppercase tracking-[0.3em] font-bold text-blue-500">
              Comprehensive Intelligence Suite
            </p>
            <h2 className="text-3xl sm:text-4xl lg:text-5xl font-black font-outfit text-white">
              Intelligence for Every <span className="gradient-text">Water Challenge</span>
            </h2>
            <p className="text-sm max-w-2xl mx-auto text-slate-500">
              12 specialized intelligence modules powered by satellite data, AI/ML models, and IoT sensors working together for comprehensive hydrological decision support.
            </p>
          </motion.div>

          {/* Feature Cards Grid */}
          <motion.div 
            variants={staggerContainer}
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true, amount: 0.05 }}
            className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5"
          >
            {FEATURES.map((feature) => {
              const Icon = feature.icon;
return (
                <motion.div
                  key={feature.title}
                  variants={fadeInUp}
                  whileHover={{ y: -6, borderColor: "rgba(59, 130, 246, 0.25)" }}
                  className="glass-card p-6 flex flex-col justify-between border border-white/5 bg-slate-900/20 relative group overflow-hidden"
                  style={{ minHeight: "260px" }}
                >
                  <div className="absolute top-0 right-0 w-24 h-24 rounded-full bg-blue-500/5 blur-3xl pointer-events-none group-hover:bg-blue-500/10 transition-all duration-500" />
                  
                  <div className="space-y-4 text-left">
                    <div className="w-10 h-10 rounded-xl flex items-center justify-center transition-transform group-hover:scale-110"
                      style={{ background: "rgba(59, 130, 246, 0.1)" }}>
                      <Icon className="w-5 h-5 text-blue-500" />
                    </div>
                    <h3 className="text-sm font-bold text-slate-200 font-outfit">
                      {feature.title}
                    </h3>
                    <p className="text-xs leading-relaxed text-slate-400">
                      {feature.desc}
                    </p>
                  </div>

                  {/* Operational Footer Details */}
                  <div className="mt-6 pt-4 border-t border-white/5 flex items-center justify-between text-[9px] font-mono text-slate-500 uppercase tracking-widest font-bold">
                    <div className="flex flex-col">
                      <span className="text-[7.5px] text-slate-600 block">MODEL:</span>
                      <span className="text-slate-400">{feature.model}</span>
                    </div>
                    <div className="flex flex-col text-right">
                      <span className="text-[7.5px] text-slate-600 block">SOURCE:</span>
                      <span className="text-slate-400">{feature.source}</span>
                    </div>
                    <div className="flex items-center gap-1 bg-emerald-500/10 text-emerald-400 px-1.5 py-0.5 rounded text-[8px] font-black">
                      <span className="w-1 h-1 rounded-full bg-emerald-500 animate-ping" />
                      <span>{feature.status}</span>
                    </div>
                  </div>
                </motion.div>
              );
            })}
          </motion.div>
        </div>
      </section>

      <WaterFlowDivider />

      <section ref={dashboardRef} className="relative py-24 bg-transparent z-10">
        {/* Latitude/Longitude geospatial background lines grid mesh */}
        <div className="absolute inset-0 bg-[radial-gradient(#1e293b_1.2px,transparent_1.2px)] [background-size:24px_24px] opacity-15 pointer-events-none z-0" />

        <div className="max-w-[1440px] mx-auto px-6 lg:px-10 relative z-10">
          
          <motion.div 
            initial="hidden" whileInView="visible" viewport={{ once: true }} variants={fadeInUp}
            className="text-center mb-6 space-y-4"
          >
            <p className="text-[10px] uppercase tracking-[0.3em] font-bold text-blue-500 animate-text-pulse">
              Interactive Spatiotemporal Simulator
            </p>
            <h2 className="text-3xl sm:text-4xl lg:text-5xl font-black font-outfit text-white">
              HIGDSS Operational Digital Twin Engine
            </h2>
            <p className="text-sm max-w-2xl mx-auto text-slate-500">
              Explore national groundwater aquifer dynamics and run forecasting models across regional watersheds.
            </p>
          </motion.div>

          {/* ArcGIS-Style Layers Chips Bar */}
          <div className="flex flex-wrap items-center justify-center gap-2 mb-8 relative z-20">
            <span className="text-[9.5px] font-black uppercase tracking-widest text-slate-500 mr-2">Layers:</span>
            {[
              { id: "aquifer", label: "Aquifer", icon: "💧" },
              { id: "wells", label: "Wells", icon: "◎" },
              { id: "rainfall", label: "Rainfall", icon: "🌧" },
              { id: "rivers", label: "River", icon: "〰" },
              { id: "grace", label: "GRACE", icon: "🛰" },
              { id: "smap", label: "SMAP", icon: "📡" },
              { id: "hotspots", label: "Hotspots", icon: "⚡" }
            ].map((layer) => {
              const isActive = activeLayers.includes(layer.id);
              return (
                <button
                  key={layer.id}
                  onClick={() => {
                    if (isActive) {
                      setActiveLayers(activeLayers.filter(l => l !== layer.id));
                    } else {
                      setActiveLayers([...activeLayers, layer.id]);
                    }
                  }}
                  className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-[9px] font-bold uppercase tracking-wider transition-all duration-300 border ${
                    isActive
                      ? "bg-blue-600/10 border-blue-500/35 text-blue-400 shadow-[0_0_12px_rgba(59,130,246,0.15)]"
                      : "bg-slate-900/40 border-white/5 text-slate-500 hover:text-slate-300"
                  }`}
                >
                  <span>{layer.icon}</span>
                  <span>{layer.label}</span>
                </button>
              );
            })}
          </div>

          {/* 12-Column Grid Layout */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
            
            {/* GIS Interactive India Subcontinent Map - 8 Columns */}
            <div className="lg:col-span-8 border border-white/5 rounded-xl p-4 flex flex-col justify-between relative overflow-hidden bg-slate-950/80 backdrop-blur-md">
              
              {/* Map Canvas backdrop with dynamic SVG Zoom viewbox transition */}
              <div
                className="relative w-full h-[500px] border border-white/5 rounded-xl overflow-hidden flex items-center justify-center bg-cover bg-center transition-all duration-700"
                style={{
                  backgroundImage: "url('/Images/india_satellite_gis.png')",
                  backgroundBlendMode: "normal",
                  ...getMapBackgroundStyle(),
                  transform: mapTilted ? "perspective(1000px) rotateX(22deg) scale(0.97)" : "none",
                  transition: "transform 0.6s cubic-bezier(0.16, 1, 0.3, 1), background-size 0.7s ease, background-position 0.7s ease",
                }}
              >
                {/* Conic Radar Sweep rotating overlay */}
                <div 
                  className="absolute inset-0 z-10 pointer-events-none" 
                  style={{
                    background: "conic-gradient(from 0deg at 50% 50%, rgba(59,130,246,0.05) 0deg, rgba(59,130,246,0) 80deg, rgba(59,130,246,0) 360deg)",
                    animation: "spin 15s linear infinite"
                  }}
                />

                {/* Digital Sweep scanning line overlay */}
                <div className="absolute left-0 right-0 h-[1.5px] bg-gradient-to-r from-transparent via-blue-500 to-transparent opacity-30 z-20 pointer-events-none animate-scan-line" style={{ top: "0%" }} />
                
                {/* Slowly Moving Clouds */}
                <div className="absolute inset-0 pointer-events-none overflow-hidden z-15">
                  <div className="absolute w-[220px] h-[70px] bg-white/5 rounded-full blur-xl animate-cloud-drift-1 opacity-20" style={{ top: "12%" }} />
                  <div className="absolute w-[280px] h-[80px] bg-white/5 rounded-full blur-2xl animate-cloud-drift-2 opacity-20" style={{ top: "42%" }} />
                </div>

                {/* Apple Weather-like AI Confidence badge */}
                <div className="absolute top-3 right-3 z-30">
                  <div className="bg-slate-950/80 border border-white/5 rounded-full px-3 py-1.5 flex items-center gap-2 backdrop-blur-md">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                    <span className="text-[9px] font-black uppercase text-slate-300 tracking-wider">AI Confidence</span>
                    <span className="text-[9px] font-extrabold text-emerald-400 font-mono">97.4%</span>
                  </div>
                </div>

                {/* Minimalist Search Bar Overlay */}
                <div className="absolute top-3 left-3 z-30">
                  <div className="relative bg-slate-950/80 border border-white/5 rounded-xl px-3 flex items-center gap-2 backdrop-blur-md w-[280px] h-[42px] transition-all">
                    <span className="text-slate-400 text-xs">🔍</span>
                    <input
                      type="text"
                      placeholder="Search Location..."
                      value={searchQuery}
                      onChange={(e) => {
                        setSearchQuery(e.target.value);
                        const found = INDIA_REGIONS.find(r => r.name.toLowerCase().includes(e.target.value.toLowerCase()));
                        if (found) {
                          setActiveRegion(found);
                          setMapZoomLevel("District");
                        }
                      }}
                      className="bg-transparent border-none outline-none text-xs text-white placeholder-slate-500 w-full"
                    />
                    {searchQuery && (
                      <button onClick={() => setSearchQuery("")} className="text-slate-400 hover:text-white text-xs">✕</button>
                    )}
                  </div>
                </div>

                {/* Floating Zoom Controls */}
                <div className="absolute right-3 top-1/2 -translate-y-1/2 flex flex-col gap-1.5 z-30">
                  <button
                    onClick={handleZoomIn}
                    className="w-8 h-8 rounded-full border border-white/5 bg-slate-950/80 hover:bg-slate-900 text-slate-305 hover:text-white flex items-center justify-center text-sm font-black transition-all shadow-md backdrop-blur-md"
                    title="Zoom In"
                  >
                    +
                  </button>
                  <button
                    onClick={handleZoomOut}
                    className="w-8 h-8 rounded-full border border-white/5 bg-slate-950/80 hover:bg-slate-900 text-slate-305 hover:text-white flex items-center justify-center text-sm font-black transition-all shadow-md backdrop-blur-md"
                    title="Zoom Out"
                  >
                    −
                  </button>
                  <button
                    onClick={handleRecenter}
                    className="w-8 h-8 rounded-full border border-white/5 bg-slate-950/80 hover:bg-slate-900 text-slate-305 hover:text-white flex items-center justify-center text-xs transition-all shadow-md backdrop-blur-md"
                    title="Recenter Map"
                  >
                    ⌖
                  </button>
                </div>

                {/* Interactive SVG Vector hydrographic overlay */}
                <svg
                  className="w-full h-full relative z-10 transition-all duration-700 ease-in-out"
                  viewBox={getZoomViewBox()}
                  style={{ filter: "drop-shadow(0 10px 20px rgba(0,0,0,0.5))" }}
                >
                  <defs>
                    <radialGradient id="glow" cx="50%" cy="50%" r="50%">
                      <stop offset="0%" stopColor="#2563eb" stopOpacity="0.4" />
                      <stop offset="100%" stopColor="#2563eb" stopOpacity="0" />
                    </radialGradient>
                    <linearGradient id="gradient-well" x1="0" y1="0" x2="1" y2="1">
                      <stop offset="0%" stopColor="#22c55e" />
                      <stop offset="100%" stopColor="#15803d" />
                    </linearGradient>
                    <linearGradient id="satScanGlow" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#06b6d4" stopOpacity="0.4" />
                      <stop offset="100%" stopColor="#06b6d4" stopOpacity="0" />
                    </linearGradient>
                  </defs>

                  {/* Latitude/Longitude geospatial coordinate grid lines overlay */}
                  <g stroke="#ffffff" strokeOpacity="0.05" strokeWidth="0.5" fill="none">
                    {/* Latitudes */}
                    <line x1="0" y1="100" x2="600" y2="100" />
                    <line x1="0" y1="200" x2="600" y2="200" />
                    <line x1="0" y1="300" x2="600" y2="300" />
                    <line x1="0" y1="400" x2="600" y2="400" />
                    <line x1="0" y1="500" x2="600" y2="500" />
                    {/* Longitudes */}
                    <line x1="100" y1="0" x2="100" y2="650" />
                    <line x1="200" y1="0" x2="200" y2="650" />
                    <line x1="300" y1="0" x2="300" y2="650" />
                    <line x1="400" y1="0" x2="400" y2="650" />
                    <line x1="500" y1="0" x2="500" y2="650" />
                  </g>

                  {/* Satellite Orbit Path & Beams (NASA feeling) */}
                  <g>
                    <path id="satelliteOrbit" d="M 80,140 Q 300,50, 520,140" fill="none" stroke="#0ea5e9" strokeWidth="0.75" strokeDasharray="3 4" opacity="0.35" />
                    <g>
                      <animateMotion dur="18s" repeatCount="indefinite">
                        <mpath href="#satelliteOrbit" />
                      </animateMotion>
                      {/* Satellite Core Marker */}
                      <circle r="4" fill="#22d3ee" filter="drop-shadow(0 0 3px #06b6d4)" />
                      {/* Scan Cone of Light pointing down */}
                      <polygon points="0,0 -40,320 40,320" fill="url(#satScanGlow)" opacity="0.12" pointerEvents="none" />
                    </g>
                  </g>

                  {/* Rivers Paths & Animated flowing water particles */}
                  {activeLayers.includes("rivers") && (
                    <g stroke="#0ea5e9" strokeOpacity="0.7" fill="none" strokeLinecap="round">
                      {/* Indus System */}
                      <path id="indusPath" d="M 240 80 Q 220 120, 200 130 T 150 160" strokeWidth="1.2" />
                      <circle r="2" fill="#38bdf8" filter="drop-shadow(0 0 2px #0ea5e9)">
                        <animateMotion dur="5s" repeatCount="indefinite">
                          <mpath href="#indusPath" />
                        </animateMotion>
                      </circle>
                      <circle r="2" fill="#38bdf8" filter="drop-shadow(0 0 2px #0ea5e9)">
                        <animateMotion dur="5s" begin="2.5s" repeatCount="indefinite">
                          <mpath href="#indusPath" />
                        </animateMotion>
                      </circle>

                      {/* Ganges River System */}
                      <path id="gangesPath" d="M 280 180 Q 340 220, 390 230 T 450 260" strokeWidth="1.8" />
                      <circle r="2.2" fill="#38bdf8" filter="drop-shadow(0 0 3px #0ea5e9)">
                        <animateMotion dur="6s" repeatCount="indefinite">
                          <mpath href="#gangesPath" />
                        </animateMotion>
                      </circle>
                      <circle r="2.2" fill="#38bdf8" filter="drop-shadow(0 0 3px #0ea5e9)">
                        <animateMotion dur="6s" begin="3s" repeatCount="indefinite">
                          <mpath href="#gangesPath" />
                        </animateMotion>
                      </circle>

                      {/* Brahmaputra */}
                      <path id="brahmaputraPath" d="M 440 180 Q 480 190, 520 200 T 550 230" strokeWidth="1.5" />
                      <circle r="2" fill="#38bdf8" filter="drop-shadow(0 0 2px #0ea5e9)">
                        <animateMotion dur="4.5s" repeatCount="indefinite">
                          <mpath href="#brahmaputraPath" />
                        </animateMotion>
                      </circle>

                      {/* Godavari */}
                      <path id="godavariPath" d="M 210 400 Q 280 410, 340 430 T 360 450" strokeWidth="1.2" />
                      <circle r="2" fill="#38bdf8" filter="drop-shadow(0 0 2px #0ea5e9)">
                        <animateMotion dur="7s" repeatCount="indefinite">
                          <mpath href="#godavariPath" />
                        </animateMotion>
                      </circle>
                    </g>
                  )}

                  {/* Recharge Basin Outline Circles */}
                  {activeLayers.includes("watersheds") && (
                    <g fill="none" stroke="#22c55e" strokeOpacity="0.3" strokeWidth="1">
                      <circle cx="280" cy="310" r="45" strokeDasharray="3 4" className="animate-pulse" style={{ animationDuration: "4s" }} />
                      <circle cx="120" cy="280" r="30" strokeDasharray="2 3" className="animate-pulse" style={{ animationDuration: "5s" }} />
                      <circle cx="200" cy="480" r="35" strokeDasharray="3 3" className="animate-pulse" style={{ animationDuration: "6s" }} />
                    </g>
                  )}

                  {/* GRACE Gravity Anomaly Overlay */}
                  {activeLayers.includes("grace") && (
                    <g fill="none" stroke="#10b981" strokeWidth="0.8" opacity="0.25">
                      <circle cx="280" cy="310" r="85" />
                      <circle cx="280" cy="310" r="135" />
                      <circle cx="200" cy="480" r="95" />
                    </g>
                  )}

                  {/* SMAP Soil Moisture Overlay */}
                  {activeLayers.includes("smap") && (
                    <g fill="none" stroke="#f97316" strokeWidth="0.5" opacity="0.18" strokeDasharray="1 5">
                      <path d="M 0,100 L 600,100 M 0,200 L 600,200 M 0,300 L 600,300 M 0,400 L 600,400 M 0,500 L 600,500" />
                      <path d="M 100,0 L 100,650 M 200,0 L 200,650 M 300,0 L 300,650 M 400,0 L 400,650 M 500,0 L 500,650" />
                    </g>
                  )}

                  {/* Aquifer Basin Polygons Overlay */}
                  {activeLayers.includes("aquifer") && (
                    <g fill="#3b82f6" fillOpacity="0.12" stroke="#2563eb" strokeWidth="1" strokeDasharray="3 3">
                      {/* Indo-Gangetic Aquifer Basin */}
                      <path d="M 220 160 Q 320 180, 420 220 T 480 270 L 460 300 Q 320 240, 200 210 Z" />
                      {/* Narmada Basin Aquifer */}
                      <path d="M 140 320 Q 220 330, 290 350 L 280 370 Q 200 350, 130 330 Z" fill="#3b82f6" fillOpacity="0.1" stroke="#2563eb" />
                    </g>
                  )}

                  {/* Dynamic Hotspots Layer Overlay */}
                  {activeLayers.includes("hotspots") && (
                    <g fill="#ef4444" fillOpacity="0.18">
                      <circle cx="280" cy="180" r="50" className="animate-pulse" />
                      <circle cx="250" cy="560" r="30" className="animate-pulse" />
                    </g>
                  )}

                  {/* Regions IoT Nodes (Pulsing concentric map markers ◎) */}
                  {activeLayers.includes("wells") && INDIA_REGIONS.map((region) => {
                    const isHovered = hoveredRegionId === region.id;
                    const isSelected = activeRegion?.id === region.id;
                    const isSearched = searchQuery && region.name.toLowerCase().includes(searchQuery.toLowerCase());
                    const statusColor = 
                      region.status === "Critical" ? "#ef4444" : 
                      region.status === "Warning" ? "#f97316" : 
                      region.status === "Normal" ? "#3b82f6" : 
                      "#22c55e"; // Healthy
                    
                    return (
                      <g
                        key={region.id}
                        className="cursor-pointer"
                        onClick={() => setActiveRegion(region)}
                        onMouseEnter={() => setHoveredRegionId(region.id)}
                        onMouseLeave={() => setHoveredRegionId(null)}
                      >
                        {/* Outer concentric glowing ring */}
                        <circle
                          cx={region.x}
                          cy={region.y}
                          r={isSelected || isSearched || isHovered ? 10 : 6}
                          fill="none"
                          stroke={isSearched ? "#facc15" : statusColor}
                          strokeWidth={isSelected || isHovered ? "1.5" : "1"}
                          opacity="0.85"
                          className="transition-all duration-300"
                        />
                        {/* Center core point */}
                        <circle
                          cx={region.x}
                          cy={region.y}
                          r={isSelected || isHovered ? 3 : 1.5}
                          fill={isSearched ? "#facc15" : statusColor}
                          className="transition-all duration-300"
                        />
                        {/* Pulsing ring */}
                        <circle
                          cx={region.x}
                          cy={region.y}
                          r={isSelected || isHovered ? 16 : 10}
                          fill="none"
                          stroke={isSearched ? "#facc15" : statusColor}
                          strokeWidth="0.75"
                          opacity="0.25"
                          className="animate-ping"
                        />
                      </g>
                    );
                  })}

                  {/* Hover/Active label overlays */}
                  {activeLayers.includes("wells") && INDIA_REGIONS.map((region) => {
                    const isHovered = hoveredRegionId === region.id;
                    const isSelected = activeRegion?.id === region.id;
                    const isSearched = searchQuery && region.name.toLowerCase().includes(searchQuery.toLowerCase());
                    const showLabel = isHovered || isSelected || isSearched;
                    if (!showLabel) return null;
                    
                    return (
                      <g key={`label-${region.id}`} className="pointer-events-none select-none z-30">
                        {/* Semi-transparent tooltip background */}
                        <rect
                          x={region.x - 45}
                          y={region.y - 22}
                          width="90"
                          height="14"
                          rx="3"
                          fill="rgba(10, 15, 30, 0.9)"
                          stroke="rgba(255, 255, 255, 0.1)"
                          strokeWidth="0.5"
                        />
                        <text
                          x={region.x}
                          y={region.y - 12}
                          fill="#ffffff"
                          fontSize="7"
                          fontWeight="bold"
                          textAnchor="middle"
                          fontFamily="sans-serif"
                        >
                          {region.name}
                        </text>
                      </g>
                    );
                  })}
                </svg>

                {/* Popover card for active region (bottom-left sheet) */}
                {activeRegion && (
                  <motion.div
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="absolute bottom-3 left-3 bg-slate-950/85 border border-white/5 p-3 rounded-xl max-w-[240px] w-[240px] z-20 backdrop-blur-md text-left"
                  >
                    <div className="flex items-center justify-between mb-1.5">
                      <span className="font-extrabold text-white font-outfit uppercase text-[10px] tracking-wide">{activeRegion.name}</span>
                      <span className={`text-[7px] font-black uppercase px-1.5 py-0.5 rounded ${
                        activeRegion.status === "Critical" ? "bg-red-500/10 text-red-400" :
                        activeRegion.status === "Warning" ? "bg-orange-500/10 text-orange-400" :
                        activeRegion.status === "Normal" ? "bg-blue-500/10 text-blue-400" :
                        "bg-emerald-500/10 text-emerald-400"
                      }`}>{activeRegion.status}</span>
                    </div>
                    <div className="space-y-1 text-[9.5px] text-slate-400 font-medium border-t border-white/5 pt-1.5">
                      <div className="flex justify-between"><span>Groundwater:</span> <span className="text-white font-mono font-bold">{activeRegion.water}</span></div>
                      <div className="flex justify-between"><span>Recharge:</span> <span className="text-white font-mono font-bold">{activeRegion.recharge}</span></div>
                      <div className="flex justify-between"><span>AI Confidence:</span> <span className="text-emerald-400 font-mono font-extrabold">{activeRegion.confidence}</span></div>
                    </div>
                  </motion.div>
                )}

                {/* 2D/3D and Legend bottom-right panel */}
                <div className="absolute bottom-3 right-3 z-30 flex items-center gap-1.5">
                  <button
                    onClick={() => setMapTilted(!mapTilted)}
                    className={`px-2.5 py-1.5 rounded-lg text-[8.5px] font-black uppercase tracking-wider border transition-all duration-300 shadow-md backdrop-blur-md ${
                      mapTilted
                        ? "bg-blue-600 border-blue-500 text-white shadow-blue-500/20"
                        : "bg-slate-950/80 border-white/5 text-slate-400 hover:text-white"
                    }`}
                  >
                    {mapTilted ? "3D" : "2D"}
                  </button>
                  
                  {/* Collapsible Legend */}
                  <div className="relative flex flex-col items-end">
                    {legendOpen && (
                      <motion.div
                        initial={{ opacity: 0, scale: 0.95 }}
                        animate={{ opacity: 1, scale: 1 }}
                        className="absolute bottom-10 right-0 bg-slate-950/95 border border-white/10 p-2.5 rounded-xl mb-1 text-left flex flex-col gap-1.5 text-[8.5px] font-bold text-slate-400 backdrop-blur-md shadow-lg w-[140px]"
                      >
                        <span className="text-[7.5px] uppercase tracking-wider text-slate-500 block border-b border-white/5 pb-1 font-black">Map Legend</span>
                        <div className="flex items-center gap-1.5">
                          <span className="w-1.5 h-1.5 rounded-full bg-blue-500" />
                          <span>Groundwater</span>
                        </div>
                        <div className="flex items-center gap-1.5">
                          <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                          <span>Recharge Zone</span>
                        </div>
                        <div className="flex items-center gap-1.5">
                          <span className="w-1.5 h-1.5 rounded-full bg-orange-500" />
                          <span>Warning</span>
                        </div>
                        <div className="flex items-center gap-1.5">
                          <span className="w-1.5 h-1.5 rounded-full bg-red-500" />
                          <span>Critical</span>
                        </div>
                      </motion.div>
                    )}
                    <button
                      onClick={() => setLegendOpen(!legendOpen)}
                      className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-[8.5px] font-black uppercase tracking-wider border border-white/5 bg-slate-950/80 hover:bg-slate-900 text-slate-400 hover:text-white transition-all shadow-md backdrop-blur-md"
                    >
                      <span>Legend</span>
                      <span className="text-[7px]">{legendOpen ? "▲" : "▼"}</span>
                    </button>
                  </div>
                </div>

              </div>

              {/* Dynamic Interactive Timeline Playback Scrubber */}
              <div className="relative z-10 w-full mt-4 bg-slate-900/40 p-3.5 rounded-xl border border-white/5 flex flex-col sm:flex-row items-center gap-4">
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    onClick={() => setTimelinePlaying(!timelinePlaying)}
                    className="p-2 rounded-lg bg-blue-600 hover:bg-blue-500 text-white transition-colors"
                  >
                    {timelinePlaying ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
                  </button>
                  <span className="text-[9.5px] uppercase tracking-widest font-black text-slate-400">Timeline Scrubber</span>
                </div>
                <div className="flex-1 flex items-center gap-4 w-full">
                  <span className="text-[10px] font-bold text-slate-500 font-mono">2022</span>
                  <input
                    type="range"
                    min="0"
                    max="4"
                    value={["2022", "2023", "2024", "2025", "Forecast"].indexOf(timelineYear)}
                    onChange={(e) => {
                      const years: ("2022" | "2023" | "2024" | "2025" | "Forecast")[] = ["2022", "2023", "2024", "2025", "Forecast"];
                      setTimelineYear(years[parseInt(e.target.value)]);
                    }}
                    className="flex-1 accent-blue-500 bg-slate-950 h-1.5 rounded-lg appearance-none cursor-pointer"
                  />
                  <span className="text-[10px] font-bold text-blue-400 font-mono">Forecast</span>
                </div>
                <div className="bg-slate-950 px-2.5 py-1 rounded border border-white/5 text-[9.5px] font-extrabold text-blue-400 font-mono uppercase">
                  {timelineYear === "Forecast" ? "Forecast 2026" : `Year ${timelineYear}`}
                </div>
              </div>

            </div>

            {/* Unified Side Panel Command Console - 4 Columns */}
            <div className="lg:col-span-4 flex flex-col gap-6">
              <div className="border border-white/5 bg-slate-950/80 backdrop-blur-md rounded-xl p-5 text-left flex flex-col justify-between shadow-none h-full min-h-[520px]">
                
                {/* Header Section */}
                <div className="flex items-center justify-between mb-4 border-b border-white/5 pb-3">
                  <div className="flex items-center gap-2">
                    <Activity className="w-4 h-4 text-blue-400 animate-pulse" />
                    <span className="text-[10px] uppercase tracking-widest font-black text-slate-300">MISSION CONTROL HUD</span>
                  </div>
                  <span className="text-[8px] bg-blue-500/10 text-blue-400 border border-blue-500/20 px-2 py-0.5 rounded font-extrabold uppercase tracking-widest animate-pulse">Live</span>
                </div>

                {/* Section 1: AI STATUS & CONFIDENCE */}
                <div className="mb-4 space-y-2">
                  <span className="text-[8px] text-slate-500 font-bold uppercase tracking-wider block">AI Inference Status</span>
                  <div className="flex items-baseline gap-2">
                    <span className="text-3xl font-black text-white font-outfit tracking-tight">97.4%</span>
                    <span className="text-[9px] font-black text-emerald-400 uppercase tracking-widest bg-emerald-500/10 px-2 py-0.5 rounded border border-emerald-500/20">Excellent</span>
                  </div>
                  <p className="text-[9.5px] text-slate-400 leading-relaxed font-mono">
                    Spatiotemporal LSTM modeling predicts groundwater levels with ensemble verification.
                  </p>
                </div>

                <div className="border-t border-white/5 my-3" />

                {/* Section 2: ACTIVE LAYERS & ZOOM INDICATOR */}
                <div className="mb-4 space-y-3">
                  <div>
                    <span className="text-[8px] text-slate-500 font-bold uppercase tracking-wider block mb-1">Active Layers</span>
                    <div className="flex flex-wrap gap-1">
                      {activeLayers.length === 0 ? (
                        <span className="text-[8.5px] font-bold text-slate-500 uppercase">None</span>
                      ) : (
                        activeLayers.map(l => (
                          <span key={l} className="text-[8.5px] font-bold text-blue-400 bg-blue-500/5 border border-blue-500/10 px-2 py-0.5 rounded uppercase">{l}</span>
                        ))
                      )}
                    </div>
                  </div>
                  <div>
                    <span className="text-[8px] text-slate-500 font-bold uppercase tracking-wider block mb-1.5">Zoom Level Selection</span>
                    <div className="grid grid-cols-3 gap-1 bg-slate-900/50 p-1 rounded-xl border border-white/5">
                      {[
                        { id: "Earth", label: "Global" },
                        { id: "India", label: "National" },
                        { id: "State", label: "State" },
                      ].map((lvl) => (
                        <button
                          key={lvl.id}
                          onClick={() => setMapZoomLevel(lvl.id as any)}
                          className={`px-2 py-1 text-[8.5px] font-bold text-center rounded-lg transition-all uppercase tracking-wider ${
                            mapZoomLevel === lvl.id
                              ? "bg-blue-600 text-white font-extrabold shadow-md"
                              : "text-slate-500 hover:text-slate-350"
                          }`}
                        >
                          {lvl.label}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>

                <div className="border-t border-white/5 my-3" />

                {/* Section 3: HYDROLOGICAL STATS (Realtime dynamic metrics scaling with timeline slider) */}
                <div className="mb-4 grid grid-cols-2 gap-4">
                  <div className="flex flex-col gap-0.5">
                    <span className="text-[8px] text-slate-500 font-bold uppercase tracking-wider">Groundwater Level</span>
                    <span className="text-base font-black text-slate-200 leading-tight">
                      <AnimatedCounter target={12.45 * getTimelineModifier()} suffix=" m" decimals={2} />
                    </span>
                    <span className="text-[7.5px] text-emerald-400 font-semibold flex items-center gap-0.5">▲ +2.3% <span className="text-slate-500">trend</span></span>
                  </div>
                  <div className="flex flex-col gap-0.5">
                    <span className="text-[8px] text-slate-500 font-bold uppercase tracking-wider">Rainfall Index</span>
                    <span className="text-base font-black text-slate-200 leading-tight">
                      <AnimatedCounter target={24.8 * getTimelineModifier()} suffix=" mm" decimals={1} />
                    </span>
                    <span className="text-[7.5px] text-blue-400 font-semibold flex items-center gap-0.5">↑ 18% <span className="text-slate-500">volume</span></span>
                  </div>
                  <div className="flex flex-col gap-0.5">
                    <span className="text-[8px] text-slate-500 font-bold uppercase tracking-wider">Flood Risk</span>
                    <span className={`text-[10px] font-black uppercase ${
                      timelineYear === "Forecast" ? "text-red-400" :
                      timelineYear === "2024" ? "text-orange-400" :
                      "text-emerald-400"
                    }`}>
                      {timelineYear === "Forecast" ? "CRITICAL" :
                       timelineYear === "2024" ? "MEDIUM" : "LOW"}
                    </span>
                    <span className="text-[7.5px] text-slate-500 font-semibold">calculated</span>
                  </div>
                  <div className="flex flex-col gap-0.5">
                    <span className="text-[8px] text-slate-500 font-bold uppercase tracking-wider">SMAP Satellite Pass</span>
                    <span className="text-xs font-black text-cyan-400 leading-tight">18 min <span className="text-[8px] text-slate-500 font-semibold">ETA</span></span>
                    <span className="text-[7.5px] text-slate-500 font-semibold">next pass duration</span>
                  </div>
                </div>

                <div className="border-t border-white/5 my-3" />

                {/* Section 4: COLLAPSIBLE / COMPACT ALERTS & FORECAST CHART */}
                <div className="space-y-4 flex-1 flex flex-col justify-end">
                  
                  {/* Mini Ticker */}
                  <div className="space-y-1 flex flex-col text-[8.5px] font-mono leading-relaxed text-slate-400">
                    <div className="flex items-center gap-1.5">
                      <span className="w-1 h-1 rounded-full bg-emerald-500 animate-pulse" />
                      <span className="truncate">Model training complete (R² = 0.968).</span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <span className={`w-1 h-1 rounded-full animate-pulse ${timelineYear === "Forecast" ? "bg-red-500" : "bg-orange-500"}`} />
                      <span className="truncate">{timelineYear === "Forecast" ? "Critical drawdown warning active." : "Basin anomalies synced."}</span>
                    </div>
                  </div>

                  {/* SVG Area Chart */}
                  <div className="h-[90px] w-full relative bg-slate-900/30 border border-white/5 rounded-lg overflow-hidden p-2">
                    <div className="absolute top-1 left-2 text-[7px] font-mono text-slate-500 uppercase tracking-widest z-10">Spatiotemporal Forecast Run</div>
                    
                    <svg className="w-full h-full pt-4" viewBox="0 0 300 100" preserveAspectRatio="none">
                      <defs>
                        <linearGradient id="consoleChartGlow" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="0%" stopColor="#3b82f6" stopOpacity="0.2" />
                          <stop offset="100%" stopColor="#3b82f6" stopOpacity="0" />
                        </linearGradient>
                      </defs>
                      <path
                        d={`M0 80 Q 75 ${60 * getTimelineModifier()}, 150 ${40 * getTimelineModifier()} T 300 ${30 * getTimelineModifier()} L 300 100 L 0 100 Z`}
                        fill="url(#consoleChartGlow)"
                      />
                      <path
                        d={`M0 80 Q 75 ${60 * getTimelineModifier()}, 150 ${40 * getTimelineModifier()} T 300 ${30 * getTimelineModifier()}`}
                        fill="none"
                        stroke="#3b82f6"
                        strokeWidth="1.5"
                      />
                    </svg>
                  </div>
                </div>

              </div>
            </div>
          </div>
        </div>
      </section>

      <WaterFlowDivider />

      {/* ═══════════════════════════════════════════════════════
          SECTION 8: AI PREDICTION PIPELINE WORKFLOW
          ═══════════════════════════════════════════════════════ */}
      <section ref={aiRef} className="relative py-24 bg-transparent z-10">
        <div className="max-w-[1440px] mx-auto px-6 lg:px-10">
          
          <motion.div 
            initial="hidden" whileInView="visible" viewport={{ once: true }} variants={fadeInUp}
            className="text-center mb-16 space-y-4"
          >
            <p className="text-[10px] uppercase tracking-[0.3em] font-bold text-blue-500">
              Computational Architecture
            </p>
            <h2 className="text-3xl sm:text-4xl lg:text-5xl font-black font-outfit text-white">
              AI Prediction Workflow Pipeline
            </h2>
            <p className="text-sm max-w-2xl mx-auto text-slate-500">
              Visualize the spatiotemporal training and inference pipeline transforming raw telemetry into target decision predictions.
            </p>
          </motion.div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
            
            {/* Visual Pipeline Workflow Flowchart - 8 cols */}
            <div className="lg:col-span-8 glass-card p-6 border border-white/10 bg-slate-950/80 shadow-[0_0_40px_rgba(59,130,246,0.05)] text-left flex flex-col justify-between">
              <div className="flex items-center gap-2 mb-6 border-b border-white/5 pb-3">
                <Workflow className="w-4 h-4 text-blue-500" />
                <span className="text-[10px] uppercase tracking-widest font-black text-slate-300">Live Computational Workflow Node Paths</span>
              </div>

              {/* Flowchart Diagram */}
              <div className="grid grid-cols-2 md:grid-cols-7 gap-3 items-center justify-between text-center relative py-6">
                {[
                  { label: "Raw Data", desc: "Telemetry feeds" },
                  { label: "Cleaning", desc: "Outlier filtering" },
                  { label: "Feature Eng", desc: "Spatiotemporal grids" },
                  { label: "Training", desc: "LSTM weights" },
                  { label: "Validation", desc: "NSE coefficient" },
                  { label: "Prediction", desc: "Forecast grids" },
                  { label: "Reports", desc: "PDF compilation" }
                ].map((step, idx) => (
                  <div key={step.label} className="relative z-10 flex flex-col items-center">
                    <div className="w-12 h-12 rounded-xl bg-slate-900 border border-white/5 flex items-center justify-center mb-2 shadow-inner hover:border-blue-500/30 transition-colors">
                      <span className="text-xs font-black font-outfit text-blue-400">{idx + 1}</span>
                    </div>
                    <span className="text-[10px] font-bold text-slate-300 block">{step.label}</span>
                    <span className="text-[8px] text-slate-500 uppercase font-bold mt-0.5 block leading-none">{step.desc}</span>
                  </div>
                ))}

                {/* Connecting pipeline flow lines */}
                <div className="absolute left-6 right-6 top-12 h-0.5 bg-slate-800 pointer-events-none hidden md:block" />
                <div className="absolute left-6 right-6 top-12 h-0.5 pointer-events-none overflow-hidden hidden md:block">
                  <div className="w-2 h-2 bg-blue-400 rounded-full animate-flow-particle absolute top-[-3px]" style={{ animationDelay: "0s" }} />
                  <div className="w-2 h-2 bg-blue-400 rounded-full animate-flow-particle absolute top-[-3px]" style={{ animationDelay: "2s" }} />
                  <div className="w-2 h-2 bg-blue-400 rounded-full animate-flow-particle absolute top-[-3px]" style={{ animationDelay: "4s" }} />
                </div>
              </div>
            </div>

            {/* Pipeline Performance Metrics - 4 cols */}
            <div className="lg:col-span-4 glass-card p-6 border border-white/10 bg-slate-950/80 shadow-[0_0_40px_rgba(59,130,246,0.05)] text-left flex flex-col justify-between">
              <div className="flex items-center gap-2 mb-4 border-b border-white/5 pb-3">
                <BarChart2 className="w-4 h-4 text-blue-500" />
                <span className="text-[10px] uppercase tracking-widest font-black text-slate-300">Target Accuracy Indices</span>
              </div>

              <div className="space-y-3">
                {[
                  { label: "Model R² Score (Accuracy)", value: "0.96" },
                  { label: "Target RMSE (Error Rate)", value: "1.2m" },
                  { label: "Nash-Sutcliffe Coefficient", value: "0.92" }
                ].map((met) => (
                  <div key={met.label} className="flex items-center justify-between p-2 rounded border border-white/5 bg-slate-900/10">
                    <span className="text-[10px] font-bold text-slate-500 uppercase">{met.label}</span>
                    <span className="text-xs font-black text-blue-400 font-mono">{met.value}</span>
                  </div>
                ))}
              </div>
            </div>

          </div>
        </div>
      </section>

      <WaterFlowDivider />

      {/* ═══════════════════════════════════════════════════════
          SECTION 9: REAL IMPACT STATS
          ═══════════════════════════════════════════════════════ */}
      <section ref={statsRef} className="relative py-24 lg:py-32 bg-transparent z-10">
        <div className="max-w-[1440px] mx-auto px-6 lg:px-10">
          
          <motion.div 
            initial="hidden" whileInView="visible" viewport={{ once: true }} variants={fadeInUp}
            className="text-center mb-16 space-y-4"
          >
            <p className="text-[10px] uppercase tracking-[0.3em] font-bold text-blue-500">
              Global Footprint & Performance
            </p>
            <h2 className="text-3xl sm:text-4xl lg:text-5xl font-black font-outfit text-white">
              Real Impact, Real Results
            </h2>
          </motion.div>

          <motion.div 
            variants={staggerContainer}
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true, amount: 0.1 }}
            className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6"
          >
            {STATS.map((stat) => {
              const Icon = stat.icon;
              return (
                <motion.div
                  key={stat.label}
                  variants={fadeInUp}
                  whileHover={{ y: -4, borderColor: "rgba(59, 130, 246, 0.3)" }}
                  className="glass-card p-6 text-left group relative flex flex-col justify-between"
                  style={{ minHeight: "180px" }}
                >
                  <div className="flex items-center justify-between mb-4">
                    <div className="w-10 h-10 rounded-xl flex items-center justify-center transition-all group-hover:scale-110"
                      style={{ background: "rgba(59, 130, 246, 0.1)" }}>
                      <Icon className="w-5 h-5 text-blue-500" />
                    </div>
                    <span className="text-[8px] text-slate-600 font-mono font-bold tracking-widest uppercase">Verified</span>
                  </div>
                  
                  <div>
                    <div className="text-3xl font-black font-outfit mb-1 text-blue-500">
                      <AnimatedCounter target={stat.value} suffix={stat.suffix} decimals={stat.decimals || 0} />
                    </div>
                    <p className="text-[10px] uppercase tracking-wider font-extrabold text-slate-200">
                      {stat.label}
                    </p>
                    <p className="text-[10px] text-slate-500 mt-2 leading-relaxed font-semibold">
                      {stat.context}
                    </p>
                  </div>
                </motion.div>
              );
            })}
          </motion.div>
        </div>
      </section>

      <WaterFlowDivider />

      {/* ═══════════════════════════════════════════════════════
          SECTION 10: TECHNOLOGY ECOSYSTEM (Grouped Grid)
          ═══════════════════════════════════════════════════════ */}
      <section ref={ecosystemRef} className="relative py-24 lg:py-32 bg-transparent z-10">
        <div className="max-w-[1440px] mx-auto px-6 lg:px-10">
          
          <motion.div 
            initial="hidden" whileInView="visible" viewport={{ once: true }} variants={fadeInUp}
            className="text-center mb-16 space-y-4"
          >
            <p className="text-[10px] uppercase tracking-[0.3em] font-bold text-blue-500">
              Technology Ecosystem & Integrations
            </p>
            <h2 className="text-3xl sm:text-4xl font-black font-outfit text-white">
              Enterprise Technology Partners
            </h2>
          </motion.div>

          {/* Grouped Grid Categories */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            
            {/* Group 1: Satellite Data */}
            <div className="glass-card p-6 border border-white/5 bg-slate-900/10 text-left">
              <h3 className="text-xs font-black font-outfit text-blue-500 uppercase tracking-widest mb-4 border-b border-white/5 pb-2">Satellite Data Feeds</h3>
              <div className="space-y-3">
                {TECH_ECOSYSTEM.satellite.map((item) => (
                  <div key={item.name}>
                    <span className="text-[11px] font-extrabold text-slate-200 block">{item.name}</span>
                    <span className="text-[8.5px] text-slate-500 font-bold uppercase">{item.desc}</span>
                  </div>
                ))}
              </div>
            </div>

            {/* Group 2: Government Sources */}
            <div className="glass-card p-6 border border-white/5 bg-slate-900/10 text-left">
              <h3 className="text-xs font-black font-outfit text-cyan-400 uppercase tracking-widest mb-4 border-b border-white/5 pb-2">Authoritative Sources</h3>
              <div className="space-y-3">
                {TECH_ECOSYSTEM.government.map((item) => (
                  <div key={item.name}>
                    <span className="text-[11px] font-extrabold text-slate-200 block">{item.name}</span>
                    <span className="text-[8.5px] text-slate-500 font-bold uppercase">{item.desc}</span>
                  </div>
                ))}
              </div>
            </div>

            {/* Group 3: Backend Stack */}
            <div className="glass-card p-6 border border-white/5 bg-slate-900/10 text-left">
              <h3 className="text-xs font-black font-outfit text-blue-400 uppercase tracking-widest mb-4 border-b border-white/5 pb-2">High-Performance Core</h3>
              <div className="space-y-3">
                {TECH_ECOSYSTEM.backend.map((item) => (
                  <div key={item.name}>
                    <span className="text-[11px] font-extrabold text-slate-200 block">{item.name}</span>
                    <span className="text-[8.5px] text-slate-500 font-bold uppercase">{item.desc}</span>
                  </div>
                ))}
              </div>
            </div>

            {/* Group 4: Machine Learning */}
            <div className="glass-card p-6 border border-white/5 bg-slate-900/10 text-left">
              <h3 className="text-xs font-black font-outfit text-indigo-400 uppercase tracking-widest mb-4 border-b border-white/5 pb-2">AI Forecasting Pipeline</h3>
              <div className="space-y-3">
                {TECH_ECOSYSTEM.ml.map((item) => (
                  <div key={item.name}>
                    <span className="text-[11px] font-extrabold text-slate-200 block">{item.name}</span>
                    <span className="text-[8.5px] text-slate-500 font-bold uppercase">{item.desc}</span>
                  </div>
                ))}
              </div>
            </div>

          </div>
        </div>
      </section>

      <WaterFlowDivider />

      {/* ═══════════════════════════════════════════════════════
          SECTION 11: RESEARCH & PUBLICATIONS (with Filters)
          ═══════════════════════════════════════════════════════ */}
      <section ref={researchRef} className="relative py-24 lg:py-32 bg-transparent z-10">
        <div className="max-w-[1440px] mx-auto px-6 lg:px-10">
          
          <motion.div 
            initial="hidden" whileInView="visible" viewport={{ once: true }} variants={fadeInUp}
            className="text-center mb-8 space-y-4"
          >
            <p className="text-[10px] uppercase tracking-[0.3em] font-bold text-blue-500">
              Scientific Documentation
            </p>
            <h2 className="text-3xl sm:text-4xl lg:text-5xl font-black font-outfit text-white">
              Research & Technical Publications
            </h2>
          </motion.div>

          {/* Research Category Filter Tabs */}
          <div className="flex flex-wrap items-center justify-center gap-2 mb-12">
            {["All", "Research Paper", "Technical Report", "Case Study", "Developer Docs"].map((tab) => (
              <button
                key={tab}
                onClick={() => setActiveResearchFilter(tab)}
                className={`px-4 py-1.5 rounded-full text-xs font-bold transition-all border ${
                  activeResearchFilter === tab
                    ? "bg-blue-600 border-blue-500 text-white shadow-lg shadow-blue-500/20"
                    : "border-white/5 text-slate-500 hover:text-slate-300 bg-slate-900/30"
                }`}
              >
                {tab}
              </button>
            ))}
          </div>

          {/* Filtered Research Grid */}
          <motion.div 
            layout
            variants={staggerContainer}
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true, amount: 0.05 }}
            className="grid grid-cols-1 md:grid-cols-2 gap-6"
          >
            <AnimatePresence mode="popLayout">
              {filteredResearch.map((card) => (
                <motion.div
                  layout
                  key={card.title}
                  initial={{ opacity: 0, scale: 0.95 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.95 }}
                  transition={{ duration: 0.3 }}
                  whileHover={{ y: -4, borderColor: "rgba(59, 130, 246, 0.25)" }}
                  className="p-6 rounded-xl border border-white/5 backdrop-blur-md flex flex-col justify-between"
                  style={{
                    background: "rgba(2, 8, 23, 0.4)",
                  }}
                >
                  <div className="space-y-3 text-left">
                    <span className="px-2.5 py-1 rounded text-[8px] font-bold uppercase tracking-widest bg-blue-600/10 border border-blue-500/20 text-blue-500 inline-block">
                      {card.category}
                    </span>
                    <h3 className="text-base font-bold font-outfit leading-snug text-slate-200">
                      {card.title}
                    </h3>
                    <p className="text-[9px] font-bold text-slate-500 uppercase">{card.journal}</p>
                    <p className="text-xs leading-relaxed text-slate-400">{card.desc}</p>
                  </div>
                  <div className="pt-6 flex justify-between items-center">
                    <button className="flex items-center gap-1 text-[10px] font-bold text-blue-500 hover:gap-1.5 transition-all">
                      Read Report
                      <ChevronRight className="w-3.5 h-3.5" />
                    </button>
                    <ExternalLink className="w-3.5 h-3.5 text-slate-500 hover:text-white cursor-pointer transition-colors" />
                  </div>
                </motion.div>
              ))}
            </AnimatePresence>
          </motion.div>
        </div>
      </section>

      <OceanWaveDivider />

      {/* ═══════════════════════════════════════════════════════
          SECTION 12: PREMIUM FOOTER
          ═══════════════════════════════════════════════════════ */}
      <Footer 
        theme="dark" 
        onSignIn={onSignIn} 
        onWatchDemo={() => setVideoDemoOpen(true)} 
      />
    </div>
  );
}
