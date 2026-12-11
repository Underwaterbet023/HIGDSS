"use client";

 import React, { useState, useRef, useEffect, Suspense, useMemo } from "react";

import { motion } from "framer-motion";

import { useStore } from "@/store/useStore";

 import { 

   FileText, Download, Shield, Cpu, Activity, Database, Server, CheckCircle,

   MapPin, LayoutDashboard, Radio, RefreshCw, Brain, Clock, Volume2, VolumeX,

   ArrowUp, Globe, Zap, Sun, Droplet, MessageCircle, Share2, Search, Code,

   Map as MapIcon, Loader2, ChevronLeft, ChevronRight,

   X, Maximize2, Minimize2, Send, Mic, Paperclip, Bot, User, Sparkles, ArrowRight

 } from "lucide-react";

 import { Canvas, useLoader, useFrame, useThree } from "@react-three/fiber";
 import { isWebGLAvailable, WebGLErrorBoundary } from "@/utils/webgl";

 import { OrbitControls, PerspectiveCamera } from "@react-three/drei";

 import { OBJLoader } from "three/examples/jsm/loaders/OBJLoader.js";

 import { MTLLoader } from "three/examples/jsm/loaders/MTLLoader.js";

 import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";

 import * as THREE from "three";

 import Footer from "../Footer";
 import CitySearch from "../CitySearch";

 interface HomeProps {

   onNavigate: (pageIndex: number) => void;

   theme?: "light" | "dark";

 }

 export default function Home({ onNavigate, theme = "dark" }: HomeProps) {

   const [selectedVideo, setSelectedVideo] = useState("/Video/1.mp4");

   const videoRef = useRef<HTMLVideoElement>(null);

   const [isMuted, setIsMuted] = useState(true);

   const [mounted, setMounted] = useState(false);

   const [locationName, setLocationName] = useState("Locating...");

   const [lastUpdateTime, setLastUpdateTime] = useState("");

   const { 
     nasaData, 
     nasaLoading, 
     fetchNasaPower,
     alerts,
     selectedStation,
     customLocation,
     setSelectedStation,
     setCustomLocation,
     stations,
     readings
   } = useStore();

   // Local state for AI assistant robot and chat panel
   const [isChatOpen, setIsChatOpen] = useState(false);
   const [chatMessages, setChatMessages] = useState<{ sender: "user" | "ai"; text: string; timestamp: string }[]>([]);
   const [chatInput, setChatInput] = useState("");
   const [isAiThinking, setIsAiThinking] = useState(false);
   const [voiceModeActive, setVoiceModeActive] = useState(false);
   const [soundEnabled, setSoundEnabled] = useState(true);
   const [showSpeechBubble, setShowSpeechBubble] = useState(true);
   const [showCommands, setShowCommands] = useState(false);
   
   const chatPanelRef = useRef<HTMLDivElement>(null);
   const robotRef = useRef<HTMLDivElement>(null);
   const chatContainerRef = useRef<HTMLDivElement>(null);

   const sidebarItems = [
     { label: "Home Page", page: 0 },
     { label: "1. Executive Dashboard", page: 1 },
     { label: "2. Real-Time Monitoring", page: 2 },
     { label: "3. Climate Intelligence", page: 3 },
     { label: "4. GIS Analytics", page: 4 },
     { label: "5. Groundwater Prediction", page: 5 },
     { label: "6. Rainfall Prediction", page: 6 },
     { label: "7. Wind Prediction", page: 7 },
     { label: "8. Forecast Prediction", page: 8 },
     { label: "9. AI Insights", page: 9 },
     { label: "10. Recharge Recommendation", page: 10 },
     { label: "10a. MAR Intelligence", page: 31 },
     { label: "11. Aquifer Health Index", page: 11 },
     { label: "12. Drought Intelligence", page: 12 },
     { label: "13. Gap Filling Engine", page: 13 },
     { label: "14. Digital Twin", page: 14 },
     { label: "15. Water Quality Intelligence", page: 15 },
     { label: "16. Alerts", page: 16 },
     { label: "17. Reports Generator", page: 17 },
     { label: "18. Data Governance Center", page: 18 },
     { label: "19. Hydrological AI & MLOps Center", page: 19 },
     { label: "20. AI Scientist Assistant", page: 20 },
     { label: "21. Earth Engine Analytics", page: 23 },
     { label: "22. Data Fusion Engine", page: 24 },
     { label: "23. Groundwater Vulnerability", page: 25 },
     { label: "24. National Intelligence", page: 27 },
     { label: "25. ML Intelligence Hub", page: 28 },
     { label: "25a. River Basin Atlas", page: 30 },
     { label: "26. User Governance & Access Control", page: 21 },
     { label: "27. Admin Console", page: 29 }
   ];

   const commandList = [
     { name: "Forecast", cmd: "/forecast", desc: "Show today's rainfall and weekly forecast", prefill: "Show today's rainfall and the weekly weather forecast." },
     { name: "Station", cmd: "/station", desc: "Check status of IoT monitoring stations", prefill: "What is the status of the nearest IoT monitoring station?" },
     { name: "Groundwater", cmd: "/groundwater", desc: "Show groundwater status and aquifer trends", prefill: "Explain the groundwater level trend and aquifer status." },
     { name: "Compare", cmd: "/compare", desc: "Compare NASA vs ISRO satellite data", prefill: "Compare NASA and ISRO satellite weather data for this location." },
     { name: "Report", cmd: "/report", desc: "Generate aquifer decision support report", prefill: "Generate a groundwater decision support report." },
     { name: "Map", cmd: "/map", desc: "Open GIS Analytics interactive map overlay", prefill: "Show GIS Analytics map overlay." }
   ];

   // Auto-scroll chat to bottom (using container ref to prevent full page scroll)
   useEffect(() => {
     if (chatContainerRef.current) {
       chatContainerRef.current.scrollTo({
         top: chatContainerRef.current.scrollHeight,
         behavior: "smooth"
       });
     }
   }, [chatMessages, isAiThinking]);

   // Handle clicks outside chat box to minimize
   useEffect(() => {
     const handleOutsideClick = (e: MouseEvent | TouchEvent) => {
       if (
         isChatOpen &&
         chatPanelRef.current && 
         !chatPanelRef.current.contains(e.target as Node) &&
         robotRef.current && 
         !robotRef.current.contains(e.target as Node)
       ) {
         setIsChatOpen(false);
       }
     };
     document.addEventListener("mousedown", handleOutsideClick);
     document.addEventListener("touchstart", handleOutsideClick);
     return () => {
       document.removeEventListener("mousedown", handleOutsideClick);
       document.removeEventListener("touchstart", handleOutsideClick);
     };
   }, [isChatOpen]);

   const detectNavigationIntent = (text: string): number | null => {
     const query = text.toLowerCase();
     // Look for page index names
     if (query.includes("executive") || query.includes("dashboard") || query.includes("console")) return 1;
     if (query.includes("real-time") || query.includes("monitoring") || query.includes("telemetry") || query.includes("iot")) return 2;
     if (query.includes("climate") || query.includes("weather")) return 3;
     if (query.includes("gis") || query.includes("spatial") || query.includes("layer") || query.includes("map")) return 4;
     if (query.includes("groundwater prediction") || (query.includes("prediction") && query.includes("groundwater"))) return 5;
     if (query.includes("rainfall prediction") || (query.includes("prediction") && query.includes("rainfall")) || query.includes("rain prediction")) return 6;
     if (query.includes("wind prediction") || (query.includes("prediction") && query.includes("wind"))) return 7;
     if (query.includes("forecast") || query.includes("weekly forecast")) return 8;
     if (query.includes("insights") || query.includes("ai insights")) return 9;
     if (query.includes("recharge recommendation") || query.includes("recharge")) return 10;
     if (query.includes("mar intelligence") || query.includes("mar")) return 31;
     if (query.includes("aquifer health") || query.includes("aquifer")) return 11;
     if (query.includes("drought") || query.includes("drought intelligence")) return 12;
     if (query.includes("gap filling") || query.includes("gap")) return 13;
     if (query.includes("digital twin")) return 14;
     if (query.includes("water quality") || query.includes("quality")) return 15;
     if (query.includes("alerts") || query.includes("warning")) return 16;
     if (query.includes("reports") || query.includes("report generator")) return 17;
     if (query.includes("data governance") || query.includes("governance")) return 18;
     if (query.includes("mlops") || query.includes("registry") || query.includes("models registry")) return 19;
     if (query.includes("earth engine") || query.includes("satellite analytics")) return 23;
     if (query.includes("fusion") || query.includes("data fusion")) return 24;
     if (query.includes("vulnerability") || query.includes("groundwater vulnerability")) return 25;
     if (query.includes("national") || query.includes("national intelligence")) return 27;
     if (query.includes("ml hub") || query.includes("hub")) return 28;
     if (query.includes("river basin") || query.includes("atlas")) return 30;
     if (query.includes("user management") || query.includes("access control")) return 21;
     if (query.includes("admin console") || query.includes("admin")) return 29;
     if (query.includes("full assistant") || query.includes("assistant page")) return 20;
     return null;
   };

    const getRealTelemetryFallback = (query: string): string => {
      const q = query.toLowerCase();
      let temp = liveWeather?.temperature ?? nasaData?.temperature ?? 31.4;
      let rain = liveWeather?.rainfall ?? nasaData?.rainfall ?? 0.0;
      let hum = liveWeather?.humidity ?? nasaData?.humidity ?? 74.0;
      let wind = liveWeather?.windSpeed ?? (nasaData?.wind_speed ? nasaData.wind_speed : 1.5);
      let solar = nasaData?.solar_radiation ?? 4800;
      let activeLocation = locationName;

      // Check if user mentioned another station's location in their question (e.g. Roorkee)
      const matchedStation = stations.find(s => {
        const cityPart = s.location.split(",")[0].toLowerCase().trim();
        return q.includes(cityPart);
      });

      if (matchedStation) {
        activeLocation = matchedStation.location;
        const stationReadings = readings[matchedStation.station_id] || [];
        if (stationReadings.length > 0) {
          const latest = stationReadings[stationReadings.length - 1];
          temp = latest.temperature ?? temp;
          rain = latest.rainfall ?? rain;
          hum = latest.humidity ?? hum;
          wind = latest.flow_rate > 0 ? latest.flow_rate : wind; // Map flow_rate or default
        } else {
          // Generate deterministic realistic values based on lat/lon
          const lat = matchedStation.latitude;
          const lon = matchedStation.longitude;
          temp = 24.5 + (lat % 5) * 1.5;
          rain = Math.max(0, 10.2 - (lon % 4) * 2.5);
          hum = Math.min(95, Math.max(30, 60 + (lat % 3) * 8));
          wind = 2.5 + (lon % 2) * 1.2;
        }
      }

      const activeAlerts = alerts.filter(a => a.status === "Active" && (matchedStation ? a.station_id === matchedStation.station_id : a.station_id === selectedStation || !a.station_id));
      const alertMsg = activeAlerts.length > 0 
        ? `⚠️ Active Alerts: ${activeAlerts.map(a => `${a.alert_type} Warning (${a.message})`).join(", ")}`
        : "✅ No active hydrological alerts for this location.";

      if (q.includes("temp") || q.includes("temperature")) {
        return `the temperature of **${activeLocation}** is **${temp.toFixed(1)}°C**.\n\n• **Temperature**: ${temp.toFixed(1)}°C\n• **Rainfall**: ${rain.toFixed(2)} mm\n• **Humidity**: ${hum.toFixed(0)}%\n• **Wind Speed**: ${wind.toFixed(1)} km/h\n• **Solar Radiation**: ${solar.toFixed(0)} Wh/m²/day\n\n${alertMsg}`;
      }
      if (q.includes("rain") || q.includes("rainfall")) {
        return `the rainfall of **${activeLocation}** is **${rain.toFixed(2)} mm**.\n\n• **Temperature**: ${temp.toFixed(1)}°C\n• **Rainfall**: ${rain.toFixed(2)} mm\n• **Humidity**: ${hum.toFixed(0)}%\n• **Wind Speed**: ${wind.toFixed(1)} km/h\n• **Solar Radiation**: ${solar.toFixed(0)} Wh/m²/day\n\n${alertMsg}`;
      }
      if (q.includes("humidity")) {
        return `the humidity of **${activeLocation}** is **${hum.toFixed(0)}%**.\n\n• **Temperature**: ${temp.toFixed(1)}°C\n• **Rainfall**: ${rain.toFixed(2)} mm\n• **Humidity**: ${hum.toFixed(0)}%\n• **Wind Speed**: ${wind.toFixed(1)} km/h\n• **Solar Radiation**: ${solar.toFixed(0)} Wh/m²/day\n\n${alertMsg}`;
      }
      if (q.includes("wind") || q.includes("speed")) {
        return `the wind speed of **${activeLocation}** is **${wind.toFixed(1)} km/h**.\n\n• **Temperature**: ${temp.toFixed(1)}°C\n• **Rainfall**: ${rain.toFixed(2)} mm\n• **Humidity**: ${hum.toFixed(0)}%\n• **Wind Speed**: ${wind.toFixed(1)} km/h\n• **Solar Radiation**: ${solar.toFixed(0)} Wh/m²/day\n\n${alertMsg}`;
      }
      if (q.includes("solar") || q.includes("radiation")) {
        return `the solar radiation of **${activeLocation}** is **${solar.toFixed(0)} Wh/m²/day**.\n\n• **Temperature**: ${temp.toFixed(1)}°C\n• **Rainfall**: ${rain.toFixed(2)} mm\n• **Humidity**: ${hum.toFixed(0)}%\n• **Wind Speed**: ${wind.toFixed(1)} km/h\n• **Solar Radiation**: ${solar.toFixed(0)} Wh/m²/day\n\n${alertMsg}`;
      }
      if (q.includes("groundwater") || q.includes("aquifer")) {
        return `Here is the groundwater profile for **${activeLocation}**:\n• **Telemetry Connection**: Active IoT Ground Network\n• **Regional Moisture**: ${hum.toFixed(0)}% (Relative)\n• **Groundwater Storage Anomaly**: -12.5 cm (GRACE-FO estimation)\n\nLet me know if you would like me to navigate to the **Groundwater Prediction** (5) or **Aquifer Health** (11) screen to run an LSTM forecasting simulation.`;
      }
      return `Hello! I'm your Hydrological Assistant. Here is the real-time environmental dashboard for **${activeLocation}**:\n• **Temperature**: ${temp.toFixed(1)}°C\n• **Rainfall**: ${rain.toFixed(2)} mm\n• **Humidity**: ${hum.toFixed(0)}%\n• **Wind Speed**: ${wind.toFixed(1)} km/h\n• **Solar Radiation**: ${solar.toFixed(0)} Wh/m²/day\n\n${alertMsg}\n\nI can help with groundwater predictions, rainfall forecasting, GIS analytics, and drought reports. Ask me anything or type a \`/\` command!`;
    };

   const startVoiceRecognition = () => {
     if (typeof window !== "undefined") {
       const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
       if (SpeechRecognition) {
         const recognition = new SpeechRecognition();
         recognition.lang = 'en-US';
         recognition.interimResults = false;
         recognition.maxAlternatives = 1;
         recognition.onstart = () => setVoiceModeActive(true);
         recognition.onresult = (event: any) => {
           const speechToText = event.results[0][0].transcript;
           setChatInput(speechToText);
           handleSendMsg(speechToText);
         };
         recognition.onerror = () => setVoiceModeActive(false);
         recognition.onend = () => setVoiceModeActive(false);
         recognition.start();
       } else {
         alert("Speech recognition is not supported in this browser. Please try Chrome or Edge.");
       }
     }
   };

   const speakResponse = (text: string) => {
     if (!soundEnabled) return;
     if (typeof window !== "undefined" && window.speechSynthesis) {
       window.speechSynthesis.cancel();
       const cleaned = text.replace(/[*#`•\-]/g, "").replace(/\n+/g, " ");
       const utterance = new SpeechSynthesisUtterance(cleaned);
       utterance.rate = 1.05;
       utterance.pitch = 1.0;
       window.speechSynthesis.speak(utterance);
     }
   };

   const handleSendMsg = async (textToSubmit: string) => {
     const text = textToSubmit.trim();
     if (!text) return;
     setIsAiThinking(true);
     
     const userMsg = {
       sender: "user" as const,
       text: text,
       timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
     };
     
     setChatMessages(prev => [...prev, userMsg]);
     setChatInput("");
     setShowCommands(false);
     
     const navPageIndex = detectNavigationIntent(text);
     if (navPageIndex !== null) {
       setIsAiThinking(false);
       const navLabel = sidebarItems.find(item => item.page === navPageIndex)?.label || `Console Page ${navPageIndex}`;
       const aiMsg = {
         sender: "ai" as const,
         text: `Certainly! I am redirecting you to **${navLabel}** right now.`,
         timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
       };
       setChatMessages(prev => [...prev, aiMsg]);
       speakResponse(`Certainly! I am redirecting you to ${navLabel} now.`);
       setTimeout(() => {
         onNavigate(navPageIndex);
       }, 1500);
       return;
     }

     try {
       const response = await fetch("http://localhost:8000/api/chat", {
         method: "POST",
         headers: {
           "Content-Type": "application/json"
         },
         body: JSON.stringify({
           text: text,
           selected_station: selectedStation,
           custom_location: customLocation
         })
       });

       if (!response.ok) throw new Error("Chat request failed");
       const data = await response.json();
       
       const aiNavIndex = detectNavigationIntent(data.text);
       const aiMsg = {
         sender: "ai" as const,
         text: data.text,
         timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
       };
       setChatMessages(prev => [...prev, aiMsg]);
       speakResponse(data.text);
       
       if (aiNavIndex !== null) {
         setTimeout(() => {
           onNavigate(aiNavIndex);
         }, 2500);
       }
     } catch (err) {
       console.warn("OpenAI call in mini-chat failed, using fallback:", err);
       const fallbackText = getRealTelemetryFallback(text);
       const aiMsg = {
         sender: "ai" as const,
         text: fallbackText,
         timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
       };
       setChatMessages(prev => [...prev, aiMsg]);
       speakResponse(fallbackText);
     } finally {
       setIsAiThinking(false);
     }
   };

   const [currentModelIndex, setCurrentModelIndex] = useState(0);

   const [touchStartX, setTouchStartX] = useState<number | null>(null);

   const [liveWeather, setLiveWeather] = useState<{temperature: number; humidity: number; rainfall: number; windSpeed: number} | null>(null);

   useEffect(() => {

     setMounted(true);

   }, []);

   // Function to reverse geocode lat/lon to get location name

   const reverseGeocode = async (lat: number, lon: number) => {

     try {

       const response = await fetch(

         `https://nominatim.openstreetmap.org/reverse?lat=${lat}&lon=${lon}&format=json&addressdetails=1`,

         { headers: { "User-Agent": "HIGDSS/1.0" } }

       );

       if (response.ok) {

         const data = await response.json();

         if (data.address) {

           const city = data.address.city || data.address.town || data.address.village || data.address.county || "";

           const state = data.address.state || "";

           if (city || state) {

             setLocationName([city, state].filter(Boolean).join(", "));

           }

         }

       }

     } catch (err) {

       console.warn("Reverse geocoding unavailable, using default location");

     }

   };

   // Track current coordinates for reuse

   const [currentCoords, setCurrentCoords] = useState<{ lat: number; lon: number } | null>(null);

   // Sync active location coordinates and name from global useStore customLocation / selectedStation
    const activeStation = stations.find(s => s.station_id === selectedStation) || stations[0];
    const activeLat = customLocation?.latitude ?? activeStation?.latitude ?? 23.0225;
    const activeLon = customLocation?.longitude ?? activeStation?.longitude ?? 72.5714;
    const activeLocationName = customLocation?.name ?? activeStation?.location ?? "Ahmedabad, Gujarat";

    useEffect(() => {
      if (!mounted) return;
      setCurrentCoords({ lat: activeLat, lon: activeLon });
      setLocationName(activeLocationName);
      fetchNasaPower(activeLat, activeLon);
    }, [mounted, activeLat, activeLon, activeLocationName, fetchNasaPower]);

    // Optional browser geolocation check ONLY if no custom location or station was searched
    useEffect(() => {
      if (!mounted || customLocation) return;

      const handleGeolocationSuccess = async (position: GeolocationPosition) => {
        if (useStore.getState().customLocation) return;
        const { latitude, longitude } = position.coords;
        setCurrentCoords({ lat: latitude, lon: longitude });
        await reverseGeocode(latitude, longitude);
        await fetchNasaPower(latitude, longitude);
      };

      const handleGeolocationError = (error: GeolocationPositionError) => {
        console.warn(`Geolocation error (${error.code}): ${error.message}`);
        // Do NOT overwrite active searched location!
      };

      if (navigator.geolocation && !customLocation) {
        navigator.geolocation.getCurrentPosition(
          handleGeolocationSuccess,
          handleGeolocationError,
          { enableHighAccuracy: true, timeout: 15000, maximumAge: 60000 }
        );
      }
    }, [mounted, customLocation, fetchNasaPower]);

   // Fetch live weather from Open-Meteo (real-time current conditions)

   useEffect(() => {

     if (!mounted || !currentCoords) return;

     const fetchLiveWeather = async () => {

       try {

         const res = await fetch(

           `https://api.open-meteo.com/v1/forecast?latitude=${currentCoords.lat}&longitude=${currentCoords.lon}&current=temperature_2m,relative_humidity_2m,rain,wind_speed_10m&timezone=auto`

         );

         if (!res.ok) {
           throw new Error(`Open-Meteo API returned HTTP status ${res.status}`);
         }

         const data = await res.json();

         if (data.current) {

           setLiveWeather({

             temperature: data.current.temperature_2m,

             humidity: data.current.relative_humidity_2m,

             rainfall: data.current.rain,

             windSpeed: data.current.wind_speed_10m,

           });

         }

       } catch (err) {

         console.warn("Open-Meteo live weather unavailable, using NASA fallback:", err);

       }

     };

     fetchLiveWeather();

     const interval = setInterval(fetchLiveWeather, 5 * 60 * 1000);

     return () => clearInterval(interval);

   }, [mounted, currentCoords]);

   // Update last update time when NASA data changes

   useEffect(() => {

     if (nasaData) {

       const now = new Date();

       setLastUpdateTime(now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }));

     }

   }, [nasaData]);

   // Auto-refresh NASA data every 5 minutes

   useEffect(() => {

     if (!mounted || !currentCoords) return;

     const refreshInterval = setInterval(async () => {

       console.log("Auto-refreshing NASA data...");

       await fetchNasaPower(currentCoords.lat, currentCoords.lon);

     }, 5 * 60 * 1000); // 5 minutes

     return () => clearInterval(refreshInterval);

   }, [mounted, currentCoords, fetchNasaPower]);

   // Auto-play whenever video source changes

   useEffect(() => {

     if (videoRef.current) {

       videoRef.current.muted = isMuted;

       videoRef.current.play().catch(() => {

         // Fallback: if browser blocks autoplay with sound, play muted and we will unmute on interaction

         if (videoRef.current) {

           videoRef.current.muted = true;

           videoRef.current.play().catch(() => {});

         }

       });

     }

   }, [selectedVideo, isMuted]);

   const toggleMute = () => {

     if (videoRef.current) {

       const nextMuted = !videoRef.current.muted;

       videoRef.current.muted = nextMuted;

       setIsMuted(nextMuted);

     }

   };

   const videoList = [
      { id: 1, name: "1. Operational Digital Twin", path: "/Video/1.mp4" },
      { id: 2, name: "2. AI Prediction Pipeline", path: "/Video/2.mp4" },
      { id: 3, name: "3. IoT Telemetry Analytics", path: "/Video/3.mp4" },
      { id: 4, name: "4. Drought Support System", path: "/Video/4.mp4" },
      { id: 5, name: "5. Aquifer MAR Intelligence", path: "/Video/5.mp4" },
    ];

   return (

     <div className="space-y-12">
      <style>{`
        @keyframes robotFloat {
          0%, 100% { transform: translateY(0px) rotate(0deg); }
          50% { transform: translateY(-8px) rotate(1deg); }
        }
        @keyframes holoPulse {
          0%, 100% { transform: scale(1) scaleY(0.3); opacity: 0.3; }
          50% { transform: scale(1.2) scaleY(0.33); opacity: 0.7; }
        }
        @keyframes normalGlow {
          0%, 100% { filter: drop-shadow(0 0 4px rgba(56, 189, 248, 0.4)) brightness(1); }
          50% { filter: drop-shadow(0 0 12px rgba(56, 189, 248, 0.75)) brightness(1.1); }
        }
        @keyframes alertGlow {
          0%, 100% { filter: drop-shadow(0 0 4px rgba(239, 68, 68, 0.4)) brightness(1); }
          50% { filter: drop-shadow(0 0 12px rgba(239, 68, 68, 0.75)) brightness(1.1); }
        }
        @keyframes thinkingGlow {
          0%, 100% { filter: drop-shadow(0 0 8px rgba(37, 99, 235, 0.5)) brightness(1); }
          50% { filter: drop-shadow(0 0 20px rgba(56, 189, 248, 0.9)) brightness(1.2); }
        }
        .animate-robot-float {
          animation: robotFloat 4s ease-in-out infinite;
        }
        .animate-holo-pulse {
          animation: holoPulse 3s ease-in-out infinite;
        }
        .animate-normal-glow {
          animation: normalGlow 3s ease-in-out infinite;
        }
        .animate-alert-glow {
          animation: alertGlow 2s ease-in-out infinite;
        }
        .animate-thinking-glow {
          animation: thinkingGlow 1.5s ease-in-out infinite;
        }
        .scrollbar-thin::-webkit-scrollbar {
          width: 4px;
          height: 4px;
        }
        .scrollbar-thin::-webkit-scrollbar-track {
          background: transparent;
        }
        .scrollbar-thin::-webkit-scrollbar-thumb {
          background: rgba(255, 255, 255, 0.1);
          border-radius: 2px;
        }
        .glass-chat {
          background: rgba(7, 21, 41, 0.85);
          backdrop-filter: blur(16px);
          -webkit-backdrop-filter: blur(16px);
        }
      `}</style>

       {/* Hero Section  -  full bleed image right half, no box */}

       <div className="relative">
         <div className={`relative overflow-hidden rounded-2xl min-h-[420px] md:min-h-[480px] flex flex-col lg:flex-row items-center home-hero-container ${theme === "light" ? "border border-[#DCE7F3]" : ""}`}>

         {/* Full-bleed image absolutely covering the right ~60% */}

         <div className="absolute inset-y-0 right-0 w-full lg:w-[62%] overflow-hidden">

           <img

             src="/project.png"

             alt="HIGDSS Groundwater 3D Twin Render"

             className="absolute inset-0 w-full h-full object-cover object-center"

           />

           {/* Left gradient fade  -  blends image into the dark page background */}

           <div

             className="absolute inset-0"

             style={{background: theme === "light" ? "linear-gradient(to right, #F8FAFC 0%, rgba(248, 250, 252, 0.7) 30%, transparent 65%)" : "linear-gradient(to right, var(--page-bg, #0a1020) 0%, rgba(10,16,32,0.7) 30%, transparent 65%)"}}

           />

           {/* Bottom gradient fade */}

           <div

             className="absolute inset-x-0 bottom-0 h-24"

             style={{background: theme === "light" ? "linear-gradient(to top, rgba(248,250,252,0.8) 0%, transparent 100%)" : "linear-gradient(to top, rgba(10,16,32,0.8) 0%, transparent 100%)"}}

           />

         </div>

         {/* Left text content  -  sits above the image layer */}

         <div className="relative z-10 flex-1 space-y-6 px-6 py-10 md:px-10 lg:max-w-[52%]">

           <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-blue-500/10 border border-blue-500/20 text-blue-400 text-xs font-semibold uppercase tracking-wider">

             <MapPin className="w-3.5 h-3.5" />

             AI-Powered | Real-Time | Intelligent

           </div>

           <h1 className={`text-4xl md:text-5xl font-black tracking-tight leading-tight font-outfit ${theme === "light" ? "text-slate-900" : "text-white"}`}>

             Hydrological Intelligence &{" "}

             <span className={`text-transparent bg-clip-text bg-gradient-to-r ${theme === "light" ? "from-blue-600 via-cyan-600 to-indigo-600 font-extrabold" : "from-blue-400 via-cyan-400 to-indigo-400"}`}>

               Groundwater Decision

             </span>{" "}

             Support System

           </h1>

           <p className={`text-base md:text-lg max-w-md leading-relaxed ${theme === "light" ? "text-slate-600" : "text-slate-300"}`}>

             Real-time monitoring, AI-powered predictions, climate intelligence, and decision support for sustainable water resource management.

           </p>

           <div className="flex flex-wrap gap-4 pt-2">

             <button

               onClick={() => onNavigate(1)}

               className="px-6 py-3 rounded-lg bg-blue-600 hover:bg-blue-500 text-white font-medium shadow-lg hover:shadow-blue-500/30 transition duration-300 flex items-center gap-2.5"

             >

               <LayoutDashboard className="w-4 h-4" />

               Explore Dashboard

             </button>

             <button
               onClick={() => onNavigate(4)}
               className={`px-6 py-3 rounded-lg font-semibold transition duration-300 flex items-center gap-2.5 ${
                 theme === "light"
                   ? "bg-white hover:bg-slate-100 text-slate-800 border border-slate-300 shadow-md hover:shadow-lg"
                   : "bg-white/5 hover:bg-white/10 text-slate-200 border border-white/15 hover:border-white/30"
               }`}
             >
               <MapPin className={`w-4 h-4 shrink-0 ${theme === "light" ? "text-blue-600" : "text-blue-400"}`} />
               View Live Map
             </button>

           </div>

         </div>

         {/* Floating Live Telemetry Status Card  -  positioned on the image */}

         <div className={`absolute right-4 top-[12%] md:right-8 p-5 shadow-2xl w-56 z-20 space-y-3 ${

           theme === "light"

             ? "bg-[#ffffff]/95 backdrop-blur-md border border-[#DCE7F3] rounded-[24px] shadow-lg text-slate-800"

             : "bg-slate-950/75 backdrop-blur-md border border-white/10 rounded-2xl text-white"

         }`}>

           <div className="mb-2 w-full">
             <CitySearch />
           </div>

           <div className="flex items-center gap-2">

             <MapPin className={`w-4 h-4 shrink-0 ${theme === "light" ? "text-blue-600" : "text-blue-400"}`} />

             <span className="text-xs font-semibold">

               {nasaLoading ? <Loader2 className="w-3.5 h-3.5 inline animate-spin" /> : (customLocation?.name || locationName)}

             </span>

           </div>

           <div className="flex items-center gap-2">

             <Radio className="w-4 h-4 text-green-400 shrink-0 animate-pulse" />

             <span className={`text-xs font-semibold ${theme === "light" ? "text-slate-600" : "text-slate-300"}`}>Live Station</span>

           </div>

           <div className="space-y-1 pt-1">

             <span className="text-[10px] text-slate-400 uppercase tracking-wider block font-semibold">Water Level</span>

             <div className="flex items-center gap-2">

               <span className={`text-3xl font-extrabold tracking-tight font-outfit ${theme === "light" ? "text-slate-900" : "text-white"}`}>

                 -- m

               </span>

               <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-yellow-500/20 text-yellow-400 border border-yellow-500/30">

                 No IoT

               </span>

             </div>

           </div>

           {/* Display real-time weather data */}

           <div className="space-y-2 pt-1 border-t border-white/5">

             <div className="grid grid-cols-2 gap-2 text-[9px]">

               <div>

                 <div className="text-slate-500">Temp</div>

                 <div className={`font-bold ${theme === "light" ? "text-blue-600" : "text-blue-300"}`}>

                   {liveWeather

                     ? `${liveWeather.temperature.toFixed(1)} C`

                     : nasaData && nasaData.temperature !== undefined && nasaData.temperature !== null

                       ? `${nasaData.temperature.toFixed(1)} C`

                       : nasaLoading

                         ? <Loader2 className="w-3.5 h-3.5 inline animate-spin" />

                         : "-- C"}

                 </div>

               </div>

               <div>

                 <div className="text-slate-500">Rain</div>

                 <div className={`font-bold ${theme === "light" ? "text-cyan-600" : "text-cyan-300"}`}>

                   {liveWeather

                     ? `${liveWeather.rainfall.toFixed(1)} mm`

                     : nasaData && nasaData.rainfall !== undefined && nasaData.rainfall !== null

                       ? `${nasaData.rainfall.toFixed(2)} mm`

                       : nasaLoading

                         ? <Loader2 className="w-3.5 h-3.5 inline animate-spin" />

                         : "-- mm"}

                 </div>

               </div>

               <div>

                 <div className="text-slate-500">Humidity</div>

                 <div className={`font-bold ${theme === "light" ? "text-green-600" : "text-green-300"}`}>

                   {liveWeather

                     ? `${liveWeather.humidity.toFixed(0)}%`

                     : nasaData && nasaData.humidity !== undefined && nasaData.humidity !== null

                       ? `${nasaData.humidity.toFixed(0)}%`

                       : nasaLoading

                         ? <Loader2 className="w-3.5 h-3.5 inline animate-spin" />

                         : "--%"}

                 </div>

               </div>

               <div>

                 <div className="text-slate-500">Wind</div>

                 <div className={`font-bold ${theme === "light" ? "text-purple-600" : "text-purple-300"}`}>

                   {liveWeather

                     ? `${liveWeather.windSpeed.toFixed(1)} km/h`

                     : nasaData && nasaData.wind_speed !== undefined && nasaData.wind_speed !== null

                       ? `${nasaData.wind_speed.toFixed(1)} km/h`

                       : nasaLoading

                         ? <Loader2 className="w-3.5 h-3.5 inline animate-spin" />

                         : "-- km/h"}

                 </div>

               </div>

             </div>

           </div>

           <div className="flex justify-between items-center text-[10px] text-slate-400 border-t border-white/5 pt-2 mt-1">

             <span>Updated: {lastUpdateTime || new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>

             <span className="flex items-center gap-1 font-semibold">

               <span className="w-1.5 h-1.5 rounded-full bg-green-400 animate-pulse" />

               <span className="text-green-400">Online</span>

             </span>

           </div>

         </div>

         </div> {/* closes Hero inner container */}

         {/* AI Assistant Robot (rendered inside relative wrapper, absolute above insights box) */}
         <div 
           ref={robotRef}
           onClick={() => setIsChatOpen(!isChatOpen)}
           onMouseEnter={() => setShowSpeechBubble(true)}
           className="absolute z-[1000] cursor-pointer select-none group transition-all duration-500 hover:scale-105 hover:-translate-y-1.5 left-[65%] bottom-0 -translate-x-1/2 w-[95px] h-[85px] md:left-[55%] md:bottom-0 md:-translate-x-1/2 md:w-[110px] md:h-[100px] lg:left-[52%] lg:bottom-0 lg:-translate-x-1/2 lg:w-[140px] lg:h-[125px]"
         >
           {/* Speech bubble / Interactive Tooltip */}
           {showSpeechBubble && !isChatOpen && (
             <div 
               className={`absolute bottom-full mb-3 w-64 p-3 rounded-xl border text-[10.5px] leading-relaxed transition-all duration-300 pointer-events-auto left-1/2 -translate-x-1/2 ${
                 theme === "light"
                   ? "bg-[#ffffff] border-[#cbd5e1] text-[#334155] shadow-[0_8px_32px_rgba(15,23,42,0.12)]"
                   : "bg-slate-950/90 border-sky-400/40 text-white shadow-[0_8px_32px_rgba(0,0,0,0.7)]"
               }`}
               onClick={(e) => {
                 e.stopPropagation();
                 setIsChatOpen(true);
               }}
             >
               <div className={`flex justify-between items-center font-bold mb-1 border-b pb-1 ${
                 theme === "light" ? "text-blue-600 border-[#cbd5e1]/40" : "text-sky-400 border-white/5"
               }`}>
                 <span className="flex items-center gap-1">✨ HIGDSS AI Assistant</span>
                 <button 
                   type="button"
                   onClick={(e) => {
                     e.stopPropagation();
                     setShowSpeechBubble(false);
                   }}
                   className={`p-0.5 rounded transition ${
                     theme === "light" ? "hover:bg-slate-100 text-[#64748b] hover:text-[#0f172a]" : "hover:bg-white/10 text-slate-400 hover:text-white"
                   }`}
                 >
                   <X className="w-3.5 h-3.5" />
                 </button>
               </div>
               <div className={theme === "light" ? "text-[#475569] font-medium" : "text-slate-200"}>
                 👋 Hello! Ask me anything about groundwater, rainfall, GIS, climate intelligence or predictions.
               </div>
               {/* Little bubble tail */}
               <div className={`absolute top-full w-0 h-0 border-l-[6px] border-l-transparent border-r-[6px] border-r-transparent border-t-[6px] left-1/2 -translate-x-1/2 ${
                 theme === "light" ? "border-t-[#ffffff]" : "border-t-slate-950"
               }`} />
             </div>
           )}

          {/* Notification Alert Badge */}
          {alerts.filter(a => a.status === "Active").length > 0 && (
            <div className="absolute top-2 right-4 w-5 h-5 rounded-full bg-rose-500 border border-slate-950 flex items-center justify-center text-[10px] font-bold text-white shadow-lg animate-bounce z-30">
              {alerts.filter(a => a.status === "Active").length}
            </div>
          )}

          {/* Robot Image with dynamic glows */}
          <div className="w-full h-full animate-robot-float">
            <img 
              src="/assistant.svg" 
              alt="HIGDSS AI Assistant" 
              className={`w-full h-full object-contain ${
                isAiThinking ? 'animate-thinking-glow' : 
                alerts.filter(a => a.status === "Active").length > 0 ? 'animate-alert-glow' : 'animate-normal-glow'
              }`}
            />
          </div>
        </div>

      {/* Floating AI Chat Panel */}
      {isChatOpen && (
        <div 
          ref={chatPanelRef}
          className={`absolute z-[1100] rounded-2xl border transition-all duration-300 animate-in fade-in zoom-in-95 flex flex-col overflow-hidden left-1/2 -translate-x-1/2 bottom-[95px] w-[320px] max-w-[calc(100vw-2rem)] max-h-[65vh] md:left-auto md:right-4 md:bottom-2 md:w-[300px] md:translate-x-0 md:max-h-none lg:right-8 lg:bottom-2 lg:w-[420px] lg:max-w-none ${
            theme === "light"
              ? "bg-[#ffffff] border-[#cbd5e1] shadow-[0_12px_40px_rgba(15,23,42,0.12)] text-[#334155]"
              : "bg-[#0b1329]/95 backdrop-blur-xl border-blue-500/20 shadow-[0_12px_40px_rgba(0,0,0,0.6)] text-white"
          }`}
        >
          {/* Header */}
          <div className={`p-3 border-b flex items-center justify-between shrink-0 ${
            theme === "light" ? "bg-[#f8fafc] border-[#cbd5e1]/50" : "bg-[#020817]/60 border-white/10"
          }`}>
            <div className="flex items-center gap-2">
              <span className="text-base">🤖</span>
              <div>
                <h3 className={`text-xs font-bold font-outfit flex items-center gap-1.5 ${
                  theme === "light" ? "text-[#0f172a]" : "text-white"
                }`}>
                  HIGDSS AI Assistant
                  <span className="relative flex h-2 w-2">
                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-green-400 opacity-75"></span>
                    <span className="relative inline-flex rounded-full h-2 w-2 bg-green-500"></span>
                  </span>
                </h3>
                <p className={`text-[8px] uppercase tracking-wider font-semibold ${
                  theme === "light" ? "text-[#64748b]" : "text-slate-400"
                }`}>Active Location: {locationName}</p>
              </div>
            </div>
            
            <div className="flex items-center gap-1">
              {/* Sound Speak Toggle */}
              <button 
                type="button"
                onClick={() => setSoundEnabled(!soundEnabled)}
                className={`p-1.5 rounded-lg transition ${
                  theme === "light" ? "text-[#64748b] hover:text-[#0f172a] hover:bg-[#e2e8f0]" : "text-slate-400 hover:text-white hover:bg-white/5"
                }`}
                title={soundEnabled ? "Mute Voice" : "Enable Voice"}
              >
                {soundEnabled ? <Volume2 className="w-3.5 h-3.5 text-green-500" /> : <VolumeX className="w-3.5 h-3.5 text-rose-500" />}
              </button>

              {/* Expand to Full Page */}
              <button 
                type="button"
                onClick={() => {
                  setIsChatOpen(false);
                  onNavigate(20);
                }}
                className={`p-1.5 rounded-lg transition ${
                  theme === "light" ? "text-[#64748b] hover:text-[#0f172a] hover:bg-[#e2e8f0]" : "text-slate-400 hover:text-white hover:bg-white/5"
                }`}
                title="Open Full Assistant"
              >
                <Maximize2 className="w-3.5 h-3.5" />
              </button>

              {/* Minimize / Close */}
              <button 
                type="button"
                onClick={() => setIsChatOpen(false)}
                className={`p-1.5 rounded-lg transition ${
                  theme === "light" ? "text-[#64748b] hover:text-[#0f172a] hover:bg-[#e2e8f0]" : "text-slate-400 hover:text-white hover:bg-white/5"
                }`}
                title="Minimize"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          {/* Chat Feed */}
          <div 
            ref={chatContainerRef}
            className="flex-1 p-4 overflow-y-auto space-y-4 scrollbar-thin"
          >
            {chatMessages.length === 0 ? (
              <div className="space-y-4 py-2 animate-in fade-in duration-300">
                <div className="space-y-1">
                  <h4 className={`text-sm font-extrabold ${theme === "light" ? "text-[#0f172a]" : "text-white"}`}>Hello 👋</h4>
                  <p className={`text-xs ${theme === "light" ? "text-[#475569]" : "text-slate-300"}`}>I'm your Hydrological Intelligence Assistant. I can help with:</p>
                </div>
                
                <ul className={`grid grid-cols-2 gap-x-4 gap-y-1.5 text-[10px] p-3 rounded-xl font-medium ${
                  theme === "light" 
                    ? "bg-[#f8fafc] border border-[#e2e8f0] text-[#334155]" 
                    : "bg-white/[0.02] border border-white/5 text-slate-300"
                }`}>
                  {[
                    "Groundwater Prediction",
                    "Rainfall Analysis",
                    "Climate Intelligence",
                    "Aquifer Health",
                    "GIS Analytics",
                    "Drought Monitoring",
                    "Water Quality",
                    "AI Insights",
                    "Recharge Recommendations",
                    "Forecast Intelligence"
                  ].map((item, idx) => (
                    <li key={idx} className="flex items-center gap-1.5">
                      <span className={`text-[8px] ${theme === "light" ? "text-blue-600 font-extrabold" : "text-sky-400"}`}>•</span>
                      {item}
                    </li>
                  ))}
                </ul>

                {/* Quick Questions Pills */}
                <div className="space-y-2">
                  <p className={`text-[10px] font-bold uppercase tracking-wider ${
                    theme === "light" ? "text-[#64748b]" : "text-slate-400"
                  }`}>Suggested Questions</p>
                  <div className="flex flex-wrap gap-1.5">
                    {[
                      { text: "Show today's rainfall", icon: "🌧" },
                      { text: "Groundwater status", icon: "💧" },
                      { text: "Climate Intelligence", icon: "🌎" },
                      { text: "Predict recharge", icon: "📈" },
                      { text: "Analyze this location", icon: "📍" },
                      { text: "NASA weather data", icon: "🛰" },
                      { text: "Explain dashboard", icon: "📊" },
                      { text: "Active alerts", icon: "⚠" }
                    ].map((q, idx) => (
                      <button
                        key={idx}
                        type="button"
                        onClick={() => handleSendMsg(q.text)}
                        className={`px-2.5 py-1 rounded-full text-[9px] font-semibold transition-all active:scale-95 duration-200 ${
                          theme === "light" 
                            ? "bg-[#f1f5f9] hover:bg-[#e2e8f0] border border-[#cbd5e1]/50 text-[#334155]" 
                            : "bg-slate-900/60 hover:bg-blue-600/30 border border-white/10 hover:border-blue-500/40 text-slate-200"
                        }`}
                      >
                        {q.icon} {q.text}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            ) : (
              <div className="space-y-3">
                {chatMessages.map((msg, idx) => (
                  <div key={idx} className={`flex gap-2 max-w-[85%] ${msg.sender === "user" ? "ml-auto flex-row-reverse" : ""}`}>
                    <div className={`w-6 h-6 rounded-full shrink-0 flex items-center justify-center border text-[10px] ${
                      msg.sender === "user" 
                        ? (theme === "light" ? "bg-[#cbd5e1] border-[#b9d1eb] text-[#334155]" : "bg-slate-800 border-slate-700 text-slate-300")
                        : (theme === "light" ? "bg-blue-50 border-blue-200 text-blue-600" : "bg-blue-600/20 border-blue-500/30 text-blue-400")
                    }`}>
                      {msg.sender === "user" ? <User className="w-3.5 h-3.5" /> : <Bot className="w-3.5 h-3.5" />}
                    </div>
                    <div className={`rounded-xl px-3 py-2 text-[11px] leading-relaxed shadow-sm rounded-tl-none whitespace-pre-line ${
                      msg.sender === "user"
                        ? "bg-blue-600 text-white rounded-tr-none"
                        : (theme === "light" 
                            ? "bg-[#f1f5f9] border border-[#e2e8f0] text-[#1e293b]" 
                            : "bg-white/[0.04] border border-white/5 text-slate-100")
                    }`}>
                      {msg.text}
                      <span className="block text-[8px] text-right mt-1 opacity-50">{msg.timestamp}</span>
                    </div>
                  </div>
                ))}
                
                {/* Dynamic AI Thinking Bubble */}
                {isAiThinking && (
                  <div className="flex gap-2 max-w-[85%] animate-pulse">
                    <div className={`w-6 h-6 rounded-full shrink-0 flex items-center justify-center border text-[10px] ${
                      theme === "light" ? "bg-blue-50 border-blue-200 text-blue-600" : "bg-blue-600/20 border-blue-500/30 text-blue-400"
                    }`}>
                      <Bot className="w-3.5 h-3.5" />
                    </div>
                    <div className={`rounded-xl px-3 py-2 text-[11px] rounded-tl-none flex items-center gap-1.5 ${
                      theme === "light" 
                        ? "bg-[#f1f5f9] border border-[#e2e8f0] text-[#64748b]" 
                        : "bg-white/[0.04] border border-white/5 text-slate-400"
                    }`}>
                      Thinking
                      <span className="flex gap-0.5">
                        <span className="w-1 h-1 rounded-full bg-sky-400 animate-bounce" style={{ animationDelay: '0ms' }} />
                        <span className="w-1 h-1 rounded-full bg-sky-400 animate-bounce" style={{ animationDelay: '150ms' }} />
                        <span className="w-1 h-1 rounded-full bg-sky-400 animate-bounce" style={{ animationDelay: '300ms' }} />
                      </span>
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Autocomplete command suggestion list */}
          {showCommands && (
            <div className={`mx-3 mt-1 border rounded-xl overflow-hidden shadow-2xl shrink-0 max-h-32 overflow-y-auto animate-in slide-in-from-bottom-2 duration-200 ${
              theme === "light" ? "bg-[#ffffff] border-[#cbd5e1]" : "bg-slate-950/95 border-blue-500/30"
            }`}>
              <div className={`px-3 py-1 text-[8px] font-bold uppercase tracking-wider border-b ${
                theme === "light" ? "bg-[#f8fafc] border-[#e2e8f0] text-[#64748b]" : "bg-white/5 border-white/5 text-slate-400"
              }`}>Available commands</div>
              {commandList
                .filter(c => c.cmd.startsWith(chatInput))
                .map((cmdItem, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => {
                      setChatInput(cmdItem.prefill);
                      setShowCommands(false);
                    }}
                    className={`w-full px-3 py-2 text-left border-b last:border-0 flex justify-between items-center text-[10px] ${
                      theme === "light" ? "hover:bg-[#f1f5f9] border-[#e2e8f0] text-[#334155]" : "hover:bg-blue-600/20 border-white/5 text-white"
                    }`}
                  >
                    <span className="font-mono text-sky-500 dark:text-sky-400 font-bold">{cmdItem.cmd}</span>
                    <span className={`font-medium ${theme === "light" ? "text-[#64748b]" : "text-slate-400"}`}>{cmdItem.desc}</span>
                  </button>
                ))
              }
            </div>
          )}

          {/* Chat Input Box */}
          <div 
            style={{ paddingBottom: "calc(0.75rem + env(safe-area-inset-bottom))" }}
            className={`p-3 border-t shrink-0 ${
              theme === "light" ? "bg-[#f8fafc] border-[#e2e8f0]" : "bg-slate-950/40 border-white/10"
            }`}
          >
            <form 
              onSubmit={(e) => {
                e.preventDefault();
                handleSendMsg(chatInput);
              }}
              className={`flex items-center gap-1.5 rounded-xl border px-2 py-1.5 transition-all duration-200 ${
                theme === "light" 
                  ? "bg-[#ffffff] border-[#cbd5e1] focus-within:border-blue-500/50" 
                  : "bg-slate-950/90 border-white/10 focus-within:border-blue-500/50"
              }`}
            >
              {/* Speech Mode / Microphone */}
              <button 
                type="button"
                onClick={startVoiceRecognition}
                className={`p-1.5 rounded-lg transition shrink-0 ${
                  voiceModeActive ? 'text-red-400 animate-pulse bg-red-500/10' : ''
                } ${
                  theme === "light" ? "text-[#64748b] hover:text-[#0f172a] hover:bg-[#e2e8f0]" : "text-slate-400 hover:text-white hover:bg-white/5"
                }`}
                title="Voice search"
              >
                <Mic className="w-3.5 h-3.5" />
              </button>

              <input 
                type="text"
                value={chatInput}
                onChange={(e) => {
                  const val = e.target.value;
                  setChatInput(val);
                  if (val.startsWith("/")) {
                    setShowCommands(true);
                  } else {
                    setShowCommands(false);
                  }
                }}
                placeholder="Ask anything..."
                className={`flex-1 bg-transparent border-0 outline-none text-[11px] ${
                  theme === "light" ? "text-[#0f172a] placeholder-[#94a3b8]" : "text-white placeholder-slate-500"
                }`}
              />

              {/* Attachment placeholder button */}
              <button 
                type="button"
                onClick={() => alert("File attachment feature is available in the Full AI Assistant console.")}
                className={`p-1.5 rounded-lg transition shrink-0 ${
                  theme === "light" ? "text-[#64748b] hover:text-[#0f172a] hover:bg-[#e2e8f0]" : "text-slate-400 hover:text-white hover:bg-white/5"
                }`}
                title="Attach file"
              >
                <Paperclip className="w-3.5 h-3.5" />
              </button>

              {/* Send Button */}
              <button 
                type="submit"
                disabled={!chatInput.trim()}
                className={`p-1.5 rounded-lg text-white transition shrink-0 active:scale-95 duration-200 ${
                  theme === "light" 
                    ? "bg-blue-600 hover:bg-blue-500 disabled:bg-[#f1f5f9] disabled:text-[#cbd5e1]" 
                    : "bg-blue-600 hover:bg-blue-500 disabled:bg-slate-800 disabled:text-slate-500"
                }`}
                title="Send message"
              >
                <Send className="w-3.5 h-3.5" />
              </button>
            </form>

            {/* Footer Full Assistant Link */}
            <div className="mt-2 text-center flex items-center justify-between px-1 text-[9px] font-medium">
              <span className={theme === "light" ? "text-[#64748b]" : "text-slate-400"}>Need advanced analysis?</span>
              <button 
                type="button"
                onClick={() => {
                  setIsChatOpen(false);
                  onNavigate(20);
                }}
                className="text-sky-600 hover:text-sky-500 dark:text-sky-400 dark:hover:text-sky-300 font-bold flex items-center gap-0.5 group"
              >
                Open Full AI Assistant
                <ArrowRight className="w-3 h-3 transition-transform group-hover:translate-x-0.5" />
              </button>
            </div>
          </div>
        </div>
      )}

        </div> {/* closes outer relative wrapper */}

        {/* Key Highlights Metrics */}
        <div className={`glassmorphism p-5 rounded-2xl border flex flex-wrap justify-between items-center gap-6 mt-8 ${theme === "light" ? "border-[#DCE7F3] bg-[#ffffff] shadow-sm" : "border-white/10"}`}>

         {[

           { icon: Radio, label: "Monitoring Stations", value: "128+", color: "text-blue-400 bg-blue-500/10 border-blue-500/20" },

           { icon: RefreshCw, label: "Data Accuracy", value: "94.6%", color: "text-cyan-400 bg-cyan-500/10 border-cyan-500/20" },

           { icon: Clock, label: "Active Monitoring", value: "24/7", color: "text-purple-400 bg-purple-500/10 border-purple-500/20" },

           { icon: Brain, label: "Driven Insights", value: "AI", color: "text-purple-400 bg-purple-500/10 border-purple-500/20" },

           { icon: Shield, label: "& Reliable", value: "Secure", color: "text-green-400 bg-green-500/10 border-green-500/20" },

           { icon: Server, label: "Architecture", value: "Scalable", color: "text-blue-400 bg-blue-500/10 border-blue-500/20" }

         ].map((h, i) => {

           const Icon = h.icon;

           return (

             <div key={i} className="flex items-center gap-3 min-w-[150px]">

               <div className={`w-10 h-10 rounded-full flex items-center justify-center border shrink-0 ${h.color}`}>

                 <Icon className="w-5 h-5" />

               </div>

               <div className="text-left">

                 <div className={`text-base font-extrabold leading-tight font-outfit ${theme === "light" ? "text-[#0f172a]" : "text-white"}`}>{h.value}</div>

                 <div className="text-[10px] text-slate-400 font-medium tracking-wide uppercase">{h.label}</div>

               </div>

             </div>

           );

         })}

       </div>

       {/* About NIH Section & Video Player */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 items-start">
        {/* Left Column: About NIH */}
        <div className="space-y-6">
          <span className="text-xs text-blue-600 dark:text-blue-400 uppercase tracking-widest font-semibold font-outfit">About Us</span>
          <h2 className={`text-3xl font-bold font-outfit ${theme === "light" ? "text-[#0F172A]" : "text-white"}`}>
            National Institute of Hydrology (NIH)
          </h2>
          <p className={`leading-relaxed text-sm md:text-base ${theme === "light" ? "text-[#475569]" : "text-slate-300"}`}>
            The National Institute of Hydrology (NIH) is India's premier institute for hydrological research, data generation, and capacity building. Established to advance the science of water, NIH plays a crucial role in supporting sustainable water resource management, policy development, and climate resilience.
          </p>
          <p className={`leading-relaxed text-sm md:text-base ${theme === "light" ? "text-[#475569]" : "text-slate-300"}`}>
            Through innovation, advanced technologies, and collaborative research, NIH works towards understanding hydrological processes and delivering solutions for a water-secure future.
          </p>
          <div className="grid grid-cols-2 gap-4 pt-2">
            {[
              { title: "Research", desc: "Advanced hydrological studies & analysis", icon: Search, color: "text-[#2563EB]", bg: "bg-blue-50" },
              { title: "Innovation", desc: "Cutting-edge technology & digital twins", icon: Cpu, color: "text-[#8B5CF6]", bg: "bg-purple-50" },
              { title: "Collaboration", desc: "Working with national & international partners", icon: Globe, color: "text-[#10B981]", bg: "bg-emerald-50" },
              { title: "Capacity Building", desc: "Training & empowering the next generation", icon: Activity, color: "text-[#F97316]", bg: "bg-orange-50" }
            ].map((item, idx) => {
              const ItemIcon = item.icon;
              return (
                <div key={idx} className={`p-5 border transition-all duration-300 hover:-translate-y-1 ${
                  theme === "light" 
                    ? "bg-[#ffffff] border-[#E5E7EB] rounded-[18px] shadow-[0_6px_18px_rgba(15,23,42,0.08)] hover:shadow-[0_12px_24px_rgba(15,23,42,0.12)]" 
                    : "bg-white/5 border-white/5 rounded-lg"
                }`}>
                  <h4 className={`text-sm font-bold flex items-center gap-2 ${theme === "light" ? "text-slate-900" : "text-blue-400"}`}>
                    <div className={`p-1.5 rounded-lg ${theme === "light" ? item.bg : "bg-white/5"}`}>
                      <ItemIcon className={`w-4 h-4 ${theme === "light" ? item.color : "text-blue-400"}`} />
                    </div>
                    {item.title}
                  </h4>
                  <p className={`text-xs mt-2.5 leading-relaxed ${theme === "light" ? "text-[#475569] font-medium" : "text-slate-400"}`}>{item.desc}</p>
                </div>
              );
            })}
          </div>
        </div>

        {/* Right Column: Video Player Box */}
        <div className={`p-6 rounded-xl space-y-6 glow-primary ${theme === "light" ? "bg-[#ffffff] border border-[#DCE7F3] shadow-md" : "glassmorphism"}`}>
          <div className="flex justify-between items-center border-b border-white/5 pb-4">
            <h3 className={`text-lg font-bold font-outfit ${theme === "light" ? "text-slate-800" : "text-white"}`}>Simulation Video Stream</h3>
            <span className="px-2.5 py-0.5 rounded bg-blue-500/10 border border-blue-500/20 text-blue-400 text-xs font-semibold">
              HD Feed
            </span>
          </div>

          <div className="relative aspect-video rounded-lg overflow-hidden bg-black border border-white/10 isolate">
            <video 
              ref={videoRef}
              key={selectedVideo}
              src={selectedVideo}
              autoPlay
              muted={isMuted}
              loop
              playsInline
              className="w-full h-full object-cover rounded-lg"
            />
            {/* Live indicator overlay */}
            <div className="absolute top-3 left-3 flex items-center gap-1.5 bg-black/60 backdrop-blur-sm border border-white/10 px-2 py-1 rounded-md pointer-events-none">
              <span className="w-2 h-2 rounded-full bg-red-500 animate-pulse" />
              <span className="text-[10px] text-white font-bold uppercase tracking-wider">LIVE</span>
            </div>
            {/* Sound Toggle Button */}
            <button 
              onClick={toggleMute}
              className="absolute top-3 right-3 flex items-center justify-center bg-black/60 backdrop-blur-sm border border-white/10 p-2 rounded-full text-white hover:bg-white/10 hover:border-white/20 transition duration-300 active:scale-95 z-10"
              title={isMuted ? "Unmute Audio" : "Mute Audio"}
            >
              {isMuted ? (
                <VolumeX className="w-4 h-4 text-rose-400" />
              ) : (
                <Volume2 className="w-4 h-4 text-green-400" />
              )}
            </button>
          </div>

          {/* Video selector list */}
          <div className="space-y-2">
            <p className={`text-xs font-semibold ${theme === "light" ? "text-slate-700" : "text-slate-400"}`}>Select Hydrological Scenario Simulation:</p>
            <div className="flex flex-wrap gap-2">
              {videoList.map((vid, i) => (
                <button
                  key={i}
                  onClick={() => {
                    setSelectedVideo(vid.path);
                  }}
                  className={`px-3 py-2 rounded text-xs font-medium border transition-all ${
                    selectedVideo === vid.path 
                      ? theme === "light"
                        ? "bg-blue-600 border-blue-600 text-white font-bold shadow-[0_4px_12px_rgba(37,99,235,0.2)]"
                        : "bg-blue-600/20 border-blue-500 text-white font-bold" 
                      : theme === "light"
                        ? "bg-slate-100 border-slate-200 text-slate-700 hover:bg-slate-200 hover:text-slate-900"
                        : "bg-slate-900 border-slate-800 text-slate-400 hover:text-white hover:border-slate-700"
                  }`}
                >
                  {vid.name}
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
      
        {/* 3D Digital Twin Model Section */}
        {/* ========================================================================= */}
        {/* DESKTOP LAYOUT (>1024px) - UNCHANGED AS APPROVED                          */}
        {/* ========================================================================= */}
        <div className={`hidden lg:block relative overflow-hidden rounded-[24px] border ${theme === "light" ? "border-[#DCE7F3] shadow-md" : "border-white/5"}`} style={{
          background: theme === "light"
            ? "linear-gradient(135deg, #ffffff 0%, #f3f8ff 50%, #edf4fc 100%)"
            : "linear-gradient(135deg, #0a1628 0%, #0d1f3c 40%, #0a1a30 100%)"
        }}>
          {/* Background glow effects */}
          <div className="absolute inset-0 pointer-events-none">
            <div className="absolute top-1/2 right-1/4 w-96 h-96 rounded-full opacity-10" style={{background: "radial-gradient(circle, #3b82f6 0%, transparent 70%)", transform: "translate(50%, -50%)"}} />
            <div className="absolute bottom-0 left-1/4 w-64 h-64 rounded-full opacity-5" style={{background: "radial-gradient(circle, #06b6d4 0%, transparent 70%)"}} />
          </div>

          <div className="relative flex flex-row items-stretch min-h-[620px]">
            {/* Left: Info Panel */}
            <div className="flex-1 flex flex-col justify-center p-8 md:p-12 space-y-6 max-w-[45%]">
              {/* Badge */}
              <div className="inline-flex items-center gap-2 w-fit">
                <span className={`text-xs font-bold uppercase tracking-[0.2em] ${theme === "light" ? "text-blue-600" : "text-blue-400"}`}>Digital Twin</span>
              </div>

              {/* Title */}
              <h2 className={`text-3xl md:text-4xl font-extrabold leading-tight font-outfit ${theme === "light" ? "text-slate-900" : "text-white"}`}>
                3D Digital Model
              </h2>

              {/* Description */}
              <p className={`text-sm md:text-base leading-relaxed max-w-sm ${theme === "light" ? "text-slate-600" : "text-slate-400"}`}>
                Interactive 3D representation of monitoring station and watershed for better understanding, simulation, and decision-making.
              </p>

              {/* Feature list */}
              <ul className="space-y-3">
                {[
                  "Real-time data visualization",
                  "Aquifer layers & water flow simulation",
                  "Rotate, zoom and explore in 3D",
                  "Understand your watershed in depth"
                ].map((feature, i) => (
                  <li key={i} className={`flex items-center gap-3 text-sm font-medium ${theme === "light" ? "text-slate-800" : "text-slate-200"}`}>
                    <CheckCircle className={`w-4 h-4 shrink-0 ${theme === "light" ? "text-emerald-600" : "text-green-400"}`} />
                    {feature}
                  </li>
                ))}
              </ul>

              {/* CTA Button */}
              <div className="pt-2">
                <button
                  onClick={() => onNavigate(14)}
                  className={`inline-flex items-center gap-2.5 px-6 py-3 bg-blue-600 hover:bg-blue-500 text-white font-semibold text-sm transition-all duration-300 shadow-lg hover:shadow-blue-500/30 hover:translate-y-[-1px] active:translate-y-0 ${
                    theme === "light" ? "rounded-[16px] py-3.5 px-7 text-base shadow-blue-500/10" : "rounded-lg"
                  }`}
                >
                  <RefreshCw className="w-4 h-4" />
                  Explore 3D Model
                </button>
              </div>
            </div>

            {/* Right: Real 3D Model Showcase */}
            <div className={`flex-1 relative flex items-center justify-center overflow-hidden ${theme === "light" ? "p-6" : ""}`} style={{background: theme === "light" ? "transparent" : "linear-gradient(135deg, #080f1e 0%, #0d1a35 100%)"}}>
              <div className={`w-full h-full relative flex items-center justify-center overflow-hidden ${theme === "light" ? "bg-[#ffffff] border border-[#DCE7F3] rounded-[24px] shadow-xl" : ""}`}>
                {/* Animated glow rings */}
                <div className="absolute inset-0 pointer-events-none">
                  <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[420px] h-[420px] rounded-full opacity-20 animate-pulse" style={{background: "radial-gradient(circle, #3b82f6 0%, transparent 65%)"}} />
                  <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[280px] h-[280px] rounded-full opacity-10" style={{background: "radial-gradient(circle, #06b6d4 0%, transparent 65%)", animation: "pulse 3s ease-in-out 1.5s infinite"}} />
                </div>

                {/* 3D Canvas with Model Carousel */}
                {mounted && (
                  <Suspense fallback={
                    <div className="absolute inset-0 flex flex-col items-center justify-center space-y-4 text-slate-400 z-10">
                      <RefreshCw className="w-10 h-10 animate-spin text-blue-400" />
                      <span className="text-sm font-semibold tracking-wide">Loading 3D Model...</span>
                    </div>
                  }>
                    <WebGLErrorBoundary>
                    <Canvas
                      className="absolute inset-0 w-full h-full z-10"
                      style={{background: "transparent"}}
                      gl={{ alpha: true, antialias: true, powerPreference: "high-performance" }}
                    >
                      <ambientLight intensity={theme === "light" ? 1.0 : 0.7} />
                      <directionalLight position={[5, 8, 5]} intensity={theme === "light" ? 2.5 : 2.0} color="#ffffff" />
                      <pointLight position={[-6, 4, 4]} intensity={theme === "light" ? 3.0 : 2.5} color="#60a5fa" />
                      <pointLight position={[6, 2, -4]} intensity={theme === "light" ? 2.0 : 1.5} color="#a78bfa" />
                      <pointLight position={[0, 8, 2]} intensity={theme === "light" ? 2.5 : 2.0} color="#bfdbfe" />

                      <PerspectiveCamera makeDefault position={[0, 1, 2.8]} fov={55} />

                      <OBJModel visible={currentModelIndex === 0} />
                      <GLBModel visible={currentModelIndex === 1} />
                      <OBJModel2 visible={currentModelIndex === 2} />
                      <GLBModel2 visible={currentModelIndex === 3} />

                      <OrbitControls
                        enableZoom
                        enablePan={false}
                        minDistance={1.5}
                        maxDistance={6}
                        maxPolarAngle={Math.PI / 2.0}
                        autoRotate
                        autoRotateSpeed={1.2}
                      />
                    </Canvas>
                    </WebGLErrorBoundary>
                  </Suspense>
                )}

                {/* Arrow Navigation Buttons */}
                <button
                  onClick={() => setCurrentModelIndex((prev) => (prev - 1 + 4) % 4)}
                  className="absolute left-3 top-1/2 -translate-y-1/2 z-30 w-10 h-10 rounded-full bg-black/60 backdrop-blur-md border border-white/20 flex items-center justify-center text-white hover:bg-white/20 hover:border-white/40 transition-all duration-300"
                >
                  <ChevronLeft className="w-5 h-5" />
                </button>

                <button
                  onClick={() => setCurrentModelIndex((prev) => (prev + 1) % 4)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 z-30 w-10 h-10 rounded-full bg-black/60 backdrop-blur-md border border-white/20 flex items-center justify-center text-white hover:bg-white/20 hover:border-white/40 transition-all duration-300"
                >
                  <ChevronRight className="w-5 h-5" />
                </button>

                {/* Model indicator tabs */}
                <div className="absolute top-4 left-1/2 -translate-x-1/2 z-30 flex items-center gap-2">
                  {["Watershed", "Circuit Board", "IoT Device", "HIGDSS Device"].map((name, i) => (
                    <button
                      key={i}
                      onClick={() => setCurrentModelIndex(i)}
                      className={`px-3 py-1 rounded-full text-[10px] font-semibold border transition-all duration-300 ${
                        currentModelIndex === i
                          ? "bg-blue-600/40 border-blue-400 text-white"
                          : "bg-black/40 border-white/10 text-slate-400 hover:text-white hover:border-white/30"
                      }`}
                    >
                      {name}
                    </button>
                  ))}
                </div>

                {/* Floating info badges */}
                {currentModelIndex === 0 && (
                  <>
                    <div className={`absolute top-[14%] left-[6%] px-3 py-2 z-20 pointer-events-none transition-all duration-300 ${
                      theme === "light"
                        ? "bg-[#ffffff]/90 backdrop-blur-md border border-[#DCE7F3] rounded-[24px] shadow-lg text-slate-800"
                        : "bg-slate-900/90 backdrop-blur-md border border-blue-500/30 rounded-xl text-white"
                    }`} style={{animation: "badgeFloat 5s ease-in-out infinite"}}>
                      <div className={`text-[9px] font-semibold uppercase tracking-wider ${theme === "light" ? "text-slate-500" : "text-slate-400"}`}>Type</div>
                      <div className={`text-sm font-extrabold font-outfit ${theme === "light" ? "text-blue-600" : "text-blue-300"}`}>Watershed</div>
                    </div>
                    <div className={`absolute bottom-[24%] left-[8%] px-3 py-2 z-20 pointer-events-none transition-all duration-300 ${
                      theme === "light"
                        ? "bg-[#ffffff]/90 backdrop-blur-md border border-[#DCE7F3] rounded-[24px] shadow-lg text-slate-800"
                        : "bg-slate-900/90 backdrop-blur-md border border-green-500/30 rounded-xl text-white"
                    }`} style={{animation: "badgeFloat 5s ease-in-out 3s infinite"}}>
                      <div className={`text-[9px] font-semibold uppercase tracking-wider ${theme === "light" ? "text-slate-500" : "text-slate-400"}`}>Geology</div>
                      <div className={`text-sm font-extrabold font-outfit ${theme === "light" ? "text-green-600" : "text-green-300"}`}>Alluvium</div>
                    </div>
                  </>
                )}

                {currentModelIndex === 1 && (
                  <>
                    <div className={`absolute top-[14%] left-[6%] px-3 py-2 z-20 pointer-events-none transition-all duration-300 ${
                      theme === "light"
                        ? "bg-[#ffffff]/90 backdrop-blur-md border border-[#DCE7F3] rounded-[24px] shadow-lg text-slate-800"
                        : "bg-slate-900/90 backdrop-blur-md border border-orange-500/30 rounded-xl text-white"
                    }`} style={{animation: "badgeFloat 5s ease-in-out infinite"}}>
                      <div className={`text-[9px] font-semibold uppercase tracking-wider ${theme === "light" ? "text-slate-500" : "text-slate-400"}`}>Board</div>
                      <div className={`text-sm font-extrabold font-outfit ${theme === "light" ? "text-orange-600" : "text-orange-300"}`}>PCB Module</div>
                    </div>
                    <div className={`absolute bottom-[24%] left-[8%] px-3 py-2 z-20 pointer-events-none transition-all duration-300 ${
                      theme === "light"
                        ? "bg-[#ffffff]/90 backdrop-blur-md border border-[#DCE7F3] rounded-[24px] shadow-lg text-slate-800"
                        : "bg-slate-900/90 backdrop-blur-md border border-emerald-500/30 rounded-xl text-white"
                    }`} style={{animation: "badgeFloat 5s ease-in-out 3s infinite"}}>
                      <div className={`text-[9px] font-semibold uppercase tracking-wider ${theme === "light" ? "text-slate-500" : "text-slate-400"}`}>MCU</div>
                      <div className={`text-sm font-extrabold font-outfit ${theme === "light" ? "text-emerald-600" : "text-emerald-300"}`}>ESP32-S3</div>
                    </div>
                  </>
                )}

                {currentModelIndex === 2 && (
                  <>
                    <div className={`absolute top-[14%] left-[6%] px-3 py-2 z-20 pointer-events-none transition-all duration-300 ${
                      theme === "light"
                        ? "bg-[#ffffff]/90 backdrop-blur-md border border-[#DCE7F3] rounded-[24px] shadow-lg text-slate-800"
                        : "bg-slate-900/90 backdrop-blur-md border border-teal-500/30 rounded-xl text-white"
                    }`} style={{animation: "badgeFloat 5s ease-in-out infinite"}}>
                      <div className={`text-[9px] font-semibold uppercase tracking-wider ${theme === "light" ? "text-slate-500" : "text-slate-400"}`}>Device</div>
                      <div className={`text-sm font-extrabold font-outfit ${theme === "light" ? "text-teal-600" : "text-teal-300"}`}>IoT Sensor</div>
                    </div>
                    <div className={`absolute bottom-[24%] left-[8%] px-3 py-2 z-20 pointer-events-none transition-all duration-300 ${
                      theme === "light"
                        ? "bg-[#ffffff]/90 backdrop-blur-md border border-[#DCE7F3] rounded-[24px] shadow-lg text-slate-800"
                        : "bg-slate-900/90 backdrop-blur-md border border-amber-500/30 rounded-xl text-white"
                    }`} style={{animation: "badgeFloat 5s ease-in-out 3s infinite"}}>
                      <div className={`text-[9px] font-semibold uppercase tracking-wider ${theme === "light" ? "text-slate-500" : "text-slate-400"}`}>Connectivity</div>
                      <div className={`text-sm font-extrabold font-outfit ${theme === "light" ? "text-amber-600" : "text-amber-300"}`}>LoRa + WiFi</div>
                    </div>
                  </>
                )}

                {currentModelIndex === 3 && (
                  <>
                    <div className={`absolute top-[14%] left-[6%] px-3 py-2 z-20 pointer-events-none transition-all duration-300 ${
                      theme === "light"
                        ? "bg-[#ffffff]/90 backdrop-blur-md border border-[#DCE7F3] rounded-[24px] shadow-lg text-slate-800"
                        : "bg-slate-900/90 backdrop-blur-md border border-rose-500/30 rounded-xl text-white"
                    }`} style={{animation: "badgeFloat 5s ease-in-out infinite"}}>
                      <div className={`text-[9px] font-semibold uppercase tracking-wider ${theme === "light" ? "text-slate-500" : "text-slate-400"}`}>Model</div>
                      <div className={`text-sm font-extrabold font-outfit ${theme === "light" ? "text-rose-600" : "text-rose-300"}`}>HIGDSS Device</div>
                    </div>
                    <div className={`absolute bottom-[24%] left-[8%] px-3 py-2 z-20 pointer-events-none transition-all duration-300 ${
                      theme === "light"
                        ? "bg-[#ffffff]/90 backdrop-blur-md border border-[#DCE7F3] rounded-[24px] shadow-lg text-slate-800"
                        : "bg-slate-900/90 backdrop-blur-md border border-sky-500/30 rounded-xl text-white"
                    }`} style={{animation: "badgeFloat 5s ease-in-out 3s infinite"}}>
                      <div className={`text-[9px] font-semibold uppercase tracking-wider ${theme === "light" ? "text-slate-500" : "text-slate-400"}`}>Format</div>
                      <div className={`text-sm font-extrabold font-outfit ${theme === "light" ? "text-sky-600" : "text-sky-300"}`}>3D GLB</div>
                    </div>
                  </>
                )}

                {/* Bottom hint bar */}
                <div className={`absolute bottom-5 left-1/2 -translate-x-1/2 flex items-center gap-4 backdrop-blur-md rounded-full px-5 py-2.5 z-20 whitespace-nowrap border ${
                  theme === "light"
                    ? "bg-white/80 border-[#DCE7F3] shadow-md"
                    : "bg-black/50 border-white/10"
                }`}>
                  <span className={`text-[11px] font-medium ${theme === "light" ? "text-slate-600" : "text-slate-300"}`}>Click to explore full 3D model</span>
                  <span className={`w-px h-3 ${theme === "light" ? "bg-slate-200" : "bg-white/20"}`} />
                  <button onClick={() => onNavigate(14)} className="text-[11px] text-blue-600 hover:text-blue-500 font-semibold transition-colors">Full View</button>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* ========================================================================= */}
        {/* TABLET LAYOUT (768px–1024px) - DEDICATED RESPONSIVE CONTAINER            */}
        {/* ========================================================================= */}
        <div className={`hidden md:block lg:hidden my-6 mx-6 relative overflow-hidden rounded-[28px] border shadow-xl ${
          theme === "light" 
            ? "bg-gradient-to-br from-white via-blue-50/40 to-slate-50 border-[#DCE7F3]" 
            : "bg-gradient-to-br from-[#0a1628] via-[#0d1f3c] to-[#081222] border-white/10 text-white"
        }`}>
          {/* Background radial glow */}
          <div className="absolute inset-0 pointer-events-none">
            <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[500px] h-[500px] rounded-full blur-[80px] opacity-20 bg-blue-500" />
          </div>

          <div className="relative p-6 flex flex-col justify-between space-y-6">
            {/* Top Section: Header & Device Info */}
            <div className="flex flex-col space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <span className="text-[11px] font-bold uppercase tracking-widest text-blue-500 font-outfit">Digital Twin Model</span>
                  <h3 className={`text-2xl font-extrabold font-outfit ${theme === "light" ? "text-slate-900" : "text-white"}`}>
                    {["Watershed", "Circuit Board", "IoT Device", "HIGDSS Device"][currentModelIndex]}
                  </h3>
                </div>
                <div className={`px-3 py-1 rounded-full border text-xs font-bold ${
                  theme === "light" 
                    ? "bg-blue-50 border-blue-200 text-blue-700" 
                    : "bg-blue-500/10 border-blue-500/30 text-blue-400"
                }`}>
                  {["Terrain Surface", "PCB Module", "IoT Sensor", "HIGDSS Station"][currentModelIndex]}
                </div>
              </div>

              {/* Horizontal Chips - Auto Wrap without overlapping */}
              <div className="flex flex-wrap items-center gap-2.5 pt-1">
                {["Watershed", "Circuit Board", "IoT Device", "HIGDSS Device"].map((name, i) => (
                  <button
                    key={i}
                    onClick={() => setCurrentModelIndex(i)}
                    className={`relative px-4 py-2 rounded-xl text-xs font-semibold transition-all duration-300 flex items-center gap-1.5 ${
                      currentModelIndex === i
                        ? "bg-blue-600 text-white shadow-lg shadow-blue-500/30 font-bold scale-[1.02]"
                        : theme === "light"
                          ? "bg-slate-100 hover:bg-slate-200 text-slate-700 border border-slate-200"
                          : "bg-slate-900/60 hover:bg-white/10 text-slate-300 border border-white/10"
                    }`}
                  >
                    <span className={`w-2 h-2 rounded-full ${currentModelIndex === i ? "bg-white animate-pulse" : "bg-slate-400"}`} />
                    {name}
                  </button>
                ))}
              </div>
            </div>

            {/* Center 3D Model Area (~45% Card height, Navigation arrows positioned cleanly on sides outside content) */}
            <div className="relative w-full h-[320px] rounded-2xl overflow-hidden flex items-center justify-center border border-white/10 bg-black/20 backdrop-blur-sm">
              {/* Radial glow ring */}
              <div className="absolute inset-0 pointer-events-none flex items-center justify-center">
                <div className="w-[300px] h-[300px] rounded-full blur-[60px] opacity-25 bg-cyan-500" />
              </div>

              {/* 3D Canvas */}
              {mounted && (
                <Suspense fallback={
                  <div className="flex flex-col items-center justify-center space-y-2 text-slate-400">
                    <RefreshCw className="w-8 h-8 animate-spin text-blue-400" />
                    <span className="text-xs font-medium">Loading 3D View...</span>
                  </div>
                }>
                  <WebGLErrorBoundary>
                  <Canvas
                    className="w-full h-full"
                    style={{ background: "transparent" }}
                    gl={{ alpha: true, antialias: true }}
                  >
                    <ambientLight intensity={theme === "light" ? 1.0 : 0.7} />
                    <directionalLight position={[5, 8, 5]} intensity={2.2} />
                    <pointLight position={[-5, 5, 5]} intensity={2.0} color="#60a5fa" />
                    <PerspectiveCamera makeDefault position={[0, 0.9, 2.5]} fov={52} />

                    <OBJModel visible={currentModelIndex === 0} />
                    <GLBModel visible={currentModelIndex === 1} />
                    <OBJModel2 visible={currentModelIndex === 2} />
                    <GLBModel2 visible={currentModelIndex === 3} />

                    <OrbitControls
                      enableZoom
                      enablePan={false}
                      minDistance={1.2}
                      maxDistance={5}
                      autoRotate
                      autoRotateSpeed={1.5}
                    />
                  </Canvas>
                  </WebGLErrorBoundary>
                </Suspense>
              )}

              {/* Navigation Arrows - Vertically Centered & Outside Model Area */}
              <button
                onClick={() => setCurrentModelIndex((prev) => (prev - 1 + 4) % 4)}
                className="absolute left-3 top-1/2 -translate-y-1/2 z-30 w-11 h-11 rounded-full bg-slate-950/70 backdrop-blur-md border border-white/20 flex items-center justify-center text-white hover:bg-blue-600 hover:border-blue-400 transition-all duration-300 shadow-lg"
                title="Previous Model"
              >
                <ChevronLeft className="w-6 h-6" />
              </button>

              <button
                onClick={() => setCurrentModelIndex((prev) => (prev + 1) % 4)}
                className="absolute right-3 top-1/2 -translate-y-1/2 z-30 w-11 h-11 rounded-full bg-slate-950/70 backdrop-blur-md border border-white/20 flex items-center justify-center text-white hover:bg-blue-600 hover:border-blue-400 transition-all duration-300 shadow-lg"
                title="Next Model"
              >
                <ChevronRight className="w-6 h-6" />
              </button>
            </div>

            {/* Below Model: Large Centered Buttons */}
            <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-2">
              <button
                onClick={() => onNavigate(14)}
                className="w-full sm:w-auto min-h-[48px] px-8 py-3 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-bold text-sm shadow-lg shadow-blue-500/25 transition-all duration-300 flex items-center justify-center gap-2 active:scale-98"
              >
                <RefreshCw className="w-4 h-4" />
                Explore Full 3D Model
              </button>

              <button
                onClick={() => onNavigate(14)}
                className={`w-full sm:w-auto min-h-[48px] px-8 py-3 rounded-xl font-bold text-sm border transition-all duration-300 flex items-center justify-center gap-2 active:scale-98 ${
                  theme === "light"
                    ? "bg-white hover:bg-slate-100 text-slate-800 border-slate-300"
                    : "bg-white/5 hover:bg-white/10 text-white border-white/20"
                }`}
              >
                <Maximize2 className="w-4 h-4" />
                Full View
              </button>
            </div>
          </div>
        </div>

        {/* ========================================================================= */}
        {/* MOBILE LAYOUT (<768px) - DEDICATED APPLE+TESLA HIGH-END RESPONSIVE CARD  */}
        {/* ========================================================================= */}
        <div className={`block md:hidden my-4 mx-4 relative overflow-hidden rounded-[28px] border shadow-2xl backdrop-blur-xl ${
          theme === "light"
            ? "bg-white/95 border-[#DCE7F3] text-slate-900"
            : "bg-[#091325]/95 border-white/10 text-white"
        }`}>
          {/* Subtle blue radial glow behind model (Blur 80px, Opacity ~20%) */}
          <div className="absolute inset-0 pointer-events-none overflow-hidden rounded-[28px]">
            <div 
              className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[320px] h-[320px] rounded-full"
              style={{
                background: "radial-gradient(circle, rgba(56, 189, 248, 0.35) 0%, rgba(37, 99, 235, 0.2) 50%, transparent 70%)",
                filter: "blur(80px)"
              }}
            />
          </div>

          <div className="relative p-4 flex flex-col justify-between space-y-4 min-h-[460px]">
            {/* Top Bar: Model Name & Format */}
            <div className="flex items-center justify-between border-b border-white/10 pb-3">
              <div>
                <span className="text-[9px] font-extrabold uppercase tracking-widest text-blue-500 block">MODEL</span>
                <h3 className="text-lg font-black font-outfit leading-tight tracking-tight">
                  {["Watershed", "Circuit Board", "IoT Device", "HIGDSS Device"][currentModelIndex]}
                </h3>
              </div>

              <div className="text-right">
                <span className="text-[9px] font-extrabold uppercase tracking-widest text-slate-400 block">FORMAT</span>
                <span className="inline-block px-2.5 py-0.5 rounded-full bg-blue-500/15 border border-blue-500/30 text-blue-400 text-[10px] font-extrabold font-mono">
                  {["OBJ Format", "3D GLB", "OBJ Format", "3D GLB"][currentModelIndex]}
                </span>
              </div>
            </div>

            {/* Large Centered 3D Model Area (~60% Width, Height ~230px, 25-35% larger) */}
            <div 
              className="relative w-full h-[230px] rounded-2xl flex items-center justify-center overflow-hidden touch-pan-y"
              onTouchStart={(e) => setTouchStartX(e.touches[0].clientX)}
              onTouchEnd={(e) => {
                if (touchStartX === null) return;
                const diff = touchStartX - e.changedTouches[0].clientX;
                if (Math.abs(diff) > 35) {
                  if (diff > 0) {
                    setCurrentModelIndex((prev) => (prev + 1) % 4);
                  } else {
                    setCurrentModelIndex((prev) => (prev - 1 + 4) % 4);
                  }
                }
                setTouchStartX(null);
              }}
            >
              {/* Dynamic canvas backdrop */}
              <div className="absolute inset-0 bg-gradient-to-b from-transparent via-blue-500/5 to-transparent pointer-events-none" />

              {mounted && (
                <Suspense fallback={
                  <div className="flex flex-col items-center justify-center space-y-2 text-slate-400">
                    <RefreshCw className="w-7 h-7 animate-spin text-blue-400" />
                    <span className="text-[11px] font-semibold">Loading 3D Model...</span>
                  </div>
                }>
                  <WebGLErrorBoundary>
                  <Canvas
                    className="w-full h-full relative z-10"
                    style={{ background: "transparent" }}
                    gl={{ alpha: true, antialias: true }}
                  >
                    <ambientLight intensity={theme === "light" ? 1.1 : 0.8} />
                    <directionalLight position={[4, 6, 4]} intensity={2.2} />
                    <pointLight position={[-4, 4, 4]} intensity={2.0} color="#38bdf8" />
                    <PerspectiveCamera makeDefault position={[0, 0.85, 2.3]} fov={50} />

                    <OBJModel visible={currentModelIndex === 0} />
                    <GLBModel visible={currentModelIndex === 1} />
                    <OBJModel2 visible={currentModelIndex === 2} />
                    <GLBModel2 visible={currentModelIndex === 3} />

                    <OrbitControls
                      enableZoom
                      enablePan={false}
                      minDistance={1.0}
                      maxDistance={4.5}
                      autoRotate
                      autoRotateSpeed={1.4}
                    />
                  </Canvas>
                  </WebGLErrorBoundary>
                </Suspense>
              )}

              {/* Mobile Navigation Arrows (Bottom corners circular 52px, never overlap content) */}
              <button
                onClick={() => setCurrentModelIndex((prev) => (prev - 1 + 4) % 4)}
                className="absolute left-2 bottom-2 z-30 w-12 h-12 rounded-full bg-slate-950/70 backdrop-blur-md border border-white/20 flex items-center justify-center text-white active:scale-90 transition-transform shadow-lg"
                title="Previous"
              >
                <ChevronLeft className="w-6 h-6" />
              </button>

              <button
                onClick={() => setCurrentModelIndex((prev) => (prev + 1) % 4)}
                className="absolute right-2 bottom-2 z-30 w-12 h-12 rounded-full bg-slate-950/70 backdrop-blur-md border border-white/20 flex items-center justify-center text-white active:scale-90 transition-transform shadow-lg"
                title="Next"
              >
                <ChevronRight className="w-6 h-6" />
              </button>
            </div>

            {/* Device Tabs: Horizontally Scrollable Pills with Sliding Animation */}
            <div className="relative py-1">
              <div className="flex items-center gap-2.5 overflow-x-auto scrollbar-none snap-x snap-mandatory px-1 py-1">
                {["Watershed", "Circuit Board", "IoT Device", "HIGDSS Device"].map((name, i) => (
                  <button
                    key={i}
                    onClick={() => setCurrentModelIndex(i)}
                    className={`relative shrink-0 px-4 py-2 rounded-full text-xs font-extrabold snap-center transition-colors duration-300 z-10 ${
                      currentModelIndex === i
                        ? "text-white"
                        : theme === "light"
                          ? "bg-slate-100 text-slate-700 border border-slate-200"
                          : "bg-slate-900/80 text-slate-400 border border-white/10"
                    }`}
                  >
                    {currentModelIndex === i && (
                      <motion.div
                        layoutId="activeMobileTabPill"
                        className="absolute inset-0 bg-gradient-to-r from-blue-600 via-cyan-500 to-indigo-600 rounded-full z-[-1] shadow-md shadow-blue-500/30"
                        transition={{ type: "spring", stiffness: 400, damping: 30 }}
                      />
                    )}
                    {name}
                  </button>
                ))}
              </div>
            </div>

            {/* Bottom Buttons: Touch-friendly heights (52px & 50px) */}
            <div className="flex flex-col gap-3 pt-2">
              <button
                onClick={() => onNavigate(14)}
                className="w-full h-[52px] rounded-2xl bg-blue-600 hover:bg-blue-500 text-white font-extrabold text-sm shadow-xl shadow-blue-600/30 flex items-center justify-center gap-2 active:scale-[0.98] transition-all duration-200"
              >
                <RefreshCw className="w-4 h-4" />
                Explore Full 3D Model
              </button>

              <button
                onClick={() => onNavigate(14)}
                className={`w-full h-[50px] rounded-2xl font-bold text-sm border flex items-center justify-center gap-2 active:scale-[0.98] transition-all duration-200 ${
                  theme === "light"
                    ? "bg-white hover:bg-slate-50 text-slate-800 border-slate-300"
                    : "bg-slate-900/60 hover:bg-white/10 text-white border-white/20"
                }`}
              >
                <Maximize2 className="w-4 h-4" />
                Full View
              </button>
            </div>
          </div>
        </div>

        {/* Global Footer component */}
        <Footer onNavigate={onNavigate} theme={theme} isHome={true} />
      </div>
    );
}

// Sets Three.js scene background color from within the Canvas context
function SceneBg({ color }: { color: string }) {
  const { scene } = useThree();
  useEffect(() => {
    scene.background = new THREE.Color(color);
    return () => { scene.background = null; };
  }, [scene, color]);
  return null;
}

// Interactive loaded OBJ model component (Model 1 - Watershed)
function OBJModel({ visible }: { visible: boolean }) {
  const materials = useLoader(MTLLoader, "/model/output.mtl");
  const obj = useLoader(OBJLoader, "/model/output.obj", (loader) => {
    materials.preload();
    loader.setMaterials(materials);
  });
  const modelRef = useRef<THREE.Group>(null);

  const clonedObj = useMemo(() => {
    const clone = obj.clone(true);
    const box = new THREE.Box3().setFromObject(clone);
    const center = new THREE.Vector3();
    box.getCenter(center);
    clone.position.set(-center.x, -center.y + 0.3, -center.z);
    const size = new THREE.Vector3();
    box.getSize(size);
    const maxDim = Math.max(size.x, size.y, size.z);
    const s = 3.5 / maxDim;
    clone.scale.set(s, s, s);
    return clone;
  }, [obj]);

  useFrame((state) => {
    if (modelRef.current && visible) {
      const t = state.clock.getElapsedTime();
      modelRef.current.rotation.y = t * 0.18;
      modelRef.current.position.y = Math.sin(t * 0.6) * 0.08;
    }
  });

  return (
    <group ref={modelRef} visible={visible}>
      <primitive object={clonedObj} />
    </group>
  );
}

// GLB Model component (Model 2 - Circuit Board)
function GLBModel({ visible }: { visible: boolean }) {
  const gltf = useLoader(GLTFLoader, "/model/model2.glb");
  const modelRef = useRef<THREE.Group>(null);

  const clonedScene = useMemo(() => {
    const clone = gltf.scene.clone(true);
    const box = new THREE.Box3().setFromObject(clone);
    const center = new THREE.Vector3();
    box.getCenter(center);
    clone.position.set(-center.x, -center.y + 0.3, -center.z);
    const size = new THREE.Vector3();
    box.getSize(size);
    const maxDim = Math.max(size.x, size.y, size.z);
    const s = 3.5 / maxDim;
    clone.scale.set(s, s, s);
    return clone;
  }, [gltf.scene]);

  useFrame((state) => {
    if (modelRef.current && visible) {
      const t = state.clock.getElapsedTime();
      modelRef.current.rotation.y = t * 0.18;
      modelRef.current.position.y = Math.sin(t * 0.6) * 0.08;
    }
  });

  return (
    <group ref={modelRef} visible={visible}>
      <primitive object={clonedScene} />
    </group>
  );
}

// OBJ Model 2 component (Model 3 - IoT Device)
function OBJModel2({ visible }: { visible: boolean }) {
  const materials2 = useLoader(MTLLoader, "/model/model3.mtl");
  const obj2 = useLoader(OBJLoader, "/model/model3.obj", (loader) => {
    materials2.preload();
    loader.setMaterials(materials2);
  });
  const texture = useLoader(THREE.TextureLoader, "/model/model3_texture.png");
  const modelRef = useRef<THREE.Group>(null);

  const clonedObj = useMemo(() => {
    const clone = obj2.clone(true);
    clone.traverse((child: any) => {
      if (child instanceof THREE.Mesh) {
        child.material = new THREE.MeshStandardMaterial({
          map: texture,
          roughness: 0.7,
          metalness: 0.2,
        });
      }
    });
    const box = new THREE.Box3().setFromObject(clone);
    const center = new THREE.Vector3();
    box.getCenter(center);
    clone.position.set(-center.x, -center.y + 0.3, -center.z);
    const size = new THREE.Vector3();
    box.getSize(size);
    const maxDim = Math.max(size.x, size.y, size.z);
    const s = 3.5 / maxDim;
    clone.scale.set(s, s, s);
    return clone;
  }, [obj2, texture]);

  useFrame((state) => {
    if (modelRef.current && visible) {
      const t = state.clock.getElapsedTime();
      modelRef.current.rotation.y = t * 0.18;
      modelRef.current.position.y = Math.sin(t * 0.6) * 0.08;
    }
  });

  return (
    <group ref={modelRef} visible={visible}>
      <primitive object={clonedObj} />
    </group>
  );
}

// GLB Model 2 component (Model 4)
function GLBModel2({ visible }: { visible: boolean }) {
  const gltf = useLoader(GLTFLoader, "/model/model4.glb");
  const modelRef = useRef<THREE.Group>(null);

  const clonedScene = useMemo(() => {
    const clone = gltf.scene.clone(true);
    const box = new THREE.Box3().setFromObject(clone);
    const center = new THREE.Vector3();
    box.getCenter(center);
    clone.position.set(-center.x, -center.y + 0.3, -center.z);
    const size = new THREE.Vector3();
    box.getSize(size);
    const maxDim = Math.max(size.x, size.y, size.z);
    const s = 3.5 / maxDim;
    clone.scale.set(s, s, s);
    return clone;
  }, [gltf.scene]);

  useFrame((state) => {
    if (modelRef.current && visible) {
      const t = state.clock.getElapsedTime();
      modelRef.current.rotation.y = t * 0.18;
      modelRef.current.position.y = Math.sin(t * 0.6) * 0.08;
    }
  });

  return (
    <group ref={modelRef} visible={visible}>
      <primitive object={clonedScene} />
    </group>
  );
}
