"use client";

import React, { useState, useEffect, useRef } from "react";
import { Eye, EyeOff, Shield, Lock, User, AlertTriangle, Fingerprint, Loader2, ShieldCheck, Landmark } from "lucide-react";

export interface AuthUser {
  id: string;
  name: string;
  email: string;
  password: string;
  role: "Research Intern" | "Research Scientist" | "Senior Scientist" | "NIH Administrator" | "Super Administrator";
  avatar: string;
}

// Hardcoded authorized users - only these accounts can access HIGDSS
export const AUTHORIZED_USERS: AuthUser[] = [
  {
    id: "admin-main",
    name: "ADMIN",
    email: "adminnih2390@nih.gov.in",
    password: "asdfqwer2490@123nih",
    role: "Super Administrator",
    avatar: "AD",
  },
  {
    id: "user-001",
    name: "Sanskar Kumar",
    email: "rajputsanskar5279@nih.gov.in",
    password: "Qwertyuinih525@25",
    role: "Super Administrator",
    avatar: "SK",
  },
  {
    id: "user-002",
    name: "Dr. Sushindra Kumar Gupta",
    email: "guptasushindra257@nih.gov.in",
    password: "guptasushindra523@93",
    role: "Senior Scientist",
    avatar: "SG",
  },
  {
    id: "user-003",
    name: "Dr. Sanjay Kumar",
    email: "kumarsanjay290@nih.gov.in",
    password: "kumarsanjay160@24",
    role: "NIH Administrator",
    avatar: "SK",
  },
  {
    id: "user-004",
    name: "Person",
    email: "person23432@nih.gov.in",
    password: "person2999@nih",
    role: "Research Scientist",
    avatar: "P",
  },
];

interface LoginPageProps {
  onLogin: (user: AuthUser, rememberMe: boolean) => void;
  theme?: "light" | "dark";
  onBack?: () => void;
}

export default function LoginPage({ onLogin, theme = "dark", onBack }: LoginPageProps) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(false);
  const [error, setError] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [shake, setShake] = useState(false);
  const [failedAttempts, setFailedAttempts] = useState(0);
  const [lockoutUntil, setLockoutUntil] = useState<number | null>(null);
  const [lockoutRemaining, setLockoutRemaining] = useState(0);
  const emailRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    emailRef.current?.focus();
  }, []);

  // Lockout countdown timer
  useEffect(() => {
    if (!lockoutUntil) return;
    const interval = setInterval(() => {
      const remaining = Math.ceil((lockoutUntil - Date.now()) / 1000);
      if (remaining <= 0) {
        setLockoutUntil(null);
        setLockoutRemaining(0);
        setError("");
        clearInterval(interval);
      } else {
        setLockoutRemaining(remaining);
      }
    }, 1000);
    return () => clearInterval(interval);
  }, [lockoutUntil]);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();

    if (lockoutUntil && Date.now() < lockoutUntil) {
      return;
    }

    if (!email.trim() || !password.trim()) {
      setError("Please enter both email and password.");
      triggerShake();
      return;
    }

    setIsLoading(true);
    setError("");

    // Simulate security check delay
    await new Promise((resolve) => setTimeout(resolve, 1200));

    const matchedUser = AUTHORIZED_USERS.find(
      (u) => u.email.toLowerCase() === email.trim().toLowerCase() && u.password === password
    );

    if (matchedUser) {
      setFailedAttempts(0);
      onLogin(matchedUser, rememberMe);
    } else {
      const newAttempts = failedAttempts + 1;
      setFailedAttempts(newAttempts);

      if (newAttempts >= 5) {
        const lockTime = Date.now() + 60000; // 1 minute lockout
        setLockoutUntil(lockTime);
        setError(`Account locked. Too many failed attempts. Try again in 60 seconds.`);
      } else if (newAttempts >= 3) {
        setError(`Invalid credentials. ${5 - newAttempts} attempts remaining before lockout.`);
      } else {
        setError("Invalid email or password. Access restricted to authorized personnel only.");
      }
      triggerShake();
      setIsLoading(false);
    }
  };

  const triggerShake = () => {
    setShake(true);
    setTimeout(() => setShake(false), 500);
  };

  const isLocked = lockoutUntil !== null && Date.now() < lockoutUntil;

  return (
    <div
      className="fixed inset-0 z-[9998] flex flex-row w-screen h-screen overflow-hidden bg-background"
    >
      {/* LEFT COLUMN: Geospatial/Telemetry Branding Panel */}
      <div 
        className="hidden lg:flex flex-col justify-between w-1/2 p-12 relative overflow-hidden select-none"
        style={{
          background: theme === "light"
            ? "linear-gradient(135deg, #F0F5FC 0%, #F8FAFC 55%, #E5F0FC 100%)"
            : "radial-gradient(circle at 40% 40%, #031835 0%, #010c1d 60%, #00040a 100%)",
        }}
      >
        {/* Animated particles */}
        <div className="absolute inset-0 overflow-hidden pointer-events-none">
          {Array.from({ length: 20 }).map((_, i) => (
            <div
              key={i}
              className="absolute rounded-full"
              style={{
                width: `${1.5 + Math.random() * 2.5}px`,
                height: `${1.5 + Math.random() * 2.5}px`,
                top: `${Math.random() * 100}%`,
                left: `${Math.random() * 100}%`,
                background: theme === "light" ? "#2563eb" : "#60a5fa",
                opacity: theme === "light" ? 0.35 : 0.15,
                animation: `loginParticle ${6 + Math.random() * 6}s ease-in-out infinite`,
                animationDelay: `${Math.random() * 5}s`,
              }}
            />
          ))}
        </div>
        
        {/* Soft hydrology contour lines for Light Mode */}
        {theme === "light" && (
          <div className="absolute inset-0 opacity-40 pointer-events-none">
            <div className="absolute top-[20%] left-[-10%] w-[500px] h-[500px] rounded-full border border-blue-500/5 animate-pulse" style={{ animationDuration: "12s" }} />
            <div className="absolute bottom-[20%] right-[-10%] w-[400px] h-[400px] rounded-full border border-cyan-500/5 animate-pulse" style={{ animationDuration: "9s" }} />
          </div>
        )}

        {/* AI Network grid pattern background */}
        {theme === "light" && (
          <div 
            className="absolute inset-0 overflow-hidden pointer-events-none opacity-20"
            style={{
              backgroundImage: "radial-gradient(rgba(37, 99, 235, 0.1) 1.5px, transparent 1.5px)",
              backgroundSize: "32px 32px"
            }}
          />
        )}

        {/* Animated grid overlays & satellite orbits */}
        <div className="absolute inset-0 pointer-events-none opacity-20">
          {/* Glowing wireframe landscape */}
          <div 
            className="absolute bottom-[-10%] left-[-20%] w-[140%] h-[70vh] origin-bottom"
            style={{
              transform: "perspective(300px) rotateX(60deg)",
              backgroundImage: theme === "light"
                ? `
                  linear-gradient(to bottom, rgba(37, 99, 235, 0.08) 1px, transparent 1px),
                  linear-gradient(to right, rgba(37, 99, 235, 0.08) 1px, transparent 1px)
                `
                : `
                  linear-gradient(to bottom, rgba(59, 130, 246, 0.15) 1px, transparent 1px),
                  linear-gradient(to right, rgba(59, 130, 246, 0.15) 1px, transparent 1px)
                `,
              backgroundSize: "30px 30px",
            }}
          />
          {/* Orbit paths */}
          <div className="absolute top-[10%] right-[-10%] w-[500px] h-[200px] rounded-full border border-blue-500/10 rotate-[-15deg] scale-y-[0.3]" />
          <div className="absolute top-[25%] left-[-10%] w-[600px] h-[250px] rounded-full border border-cyan-500/5 rotate-[20deg] scale-y-[0.2]" />
          
          {/* Subtle network connection lines */}
          <svg className="absolute inset-0 w-full h-full text-blue-500/20" fill="none">
            <line x1="20%" y1="20%" x2="40%" y2="50%" stroke="currentColor" strokeWidth="0.5" strokeDasharray="3 3" />
            <line x1="40%" y1="50%" x2="70%" y2="35%" stroke="currentColor" strokeWidth="0.5" strokeDasharray="3 3" />
            <line x1="70%" y1="35%" x2="85%" y2="60%" stroke="currentColor" strokeWidth="0.5" strokeDasharray="3 3" />
            <circle cx="20%" cy="20%" r="2" fill="currentColor" />
            <circle cx="40%" cy="50%" r="2.5" fill="currentColor" className="animate-ping" />
            <circle cx="70%" cy="35%" r="2" fill="currentColor" />
            <circle cx="85%" cy="60%" r="3" fill="currentColor" />
          </svg>
        </div>

        {/* Top Header: LOGO + Platform title */}
        <div className="flex items-center gap-6 z-10 select-none">
          <div className="relative flex items-center justify-center shrink-0" style={{ width: 92, height: 92 }}>
            {/* Pulsing neon glows outside the circle */}
            <div className={`absolute inset-[-8px] rounded-full blur-xl animate-pulse pointer-events-none ${
              theme === "light" ? "bg-cyan-300/30" : "bg-[#00ffcc]/20"
            }`} />
            <div className="absolute inset-[-4px] bg-blue-500/15 rounded-full blur-lg pointer-events-none" />
            
            {/* The circular logo with border */}
            <div className={`w-full h-full rounded-full overflow-hidden border-2 flex items-center justify-center relative shadow-lg ${
              theme === "light" 
                ? "border-slate-200 bg-[#ffffff]" 
                : "border-[#00ffcc]/40 bg-slate-950 shadow-[0_0_15px_rgba(0,255,204,0.3)]"
            }`}>
              <img 
                src="/logo.png" 
                alt="HIGDSS Logo" 
                className="w-full h-full object-cover rounded-full"
              />
            </div>
          </div>
          <div className="text-left">
            <h1 
              className={`text-2xl font-black tracking-widest leading-none ${theme === "light" ? "text-[#0F172A]" : "text-white"}`}
              style={{ fontFamily: "var(--font-outfit), 'Outfit', sans-serif" }}
            >
              HIGDSS
            </h1>
            <p className={`text-[7.5px] font-bold tracking-wider uppercase mt-1 leading-tight max-w-[200px] ${theme === "light" ? "text-blue-600 font-bold" : "text-blue-400"}`}>
              Hydrological Intelligence &<br />Groundwater Decision Support System
            </p>
          </div>
        </div>

        {/* Center: Hero Water Droplet + Tagline */}
        <div className="my-auto z-10 select-none flex flex-col items-center relative">
          {/* Tagline text */}
          <div className="text-left w-full pl-4 mb-8">
            <p className={`text-sm font-bold tracking-wider uppercase mb-3 ${theme === "light" ? "text-[#0F172A]" : "text-blue-400"}`}>
              Intelligent Data. Smarter Decisions.
            </p>
            <p className={`text-sm font-semibold tracking-wider uppercase ${theme === "light" ? "text-[#2563EB]" : "text-emerald-400"}`}>
              Sustainable Water Future.
            </p>
          </div>

          {/* Large Hero Water Droplet (with breathing animation) */}
          <div className="relative flex items-center justify-center animate-breathing-drop" style={{ width: 220, height: 280 }}>
            {/* Concentric ripple rings behind the drop */}
            <div className="absolute w-72 h-72 rounded-full border border-blue-500/10 animate-pulse" />
            <div className="absolute w-56 h-56 rounded-full border border-blue-400/15" />
            <div className="absolute w-40 h-40 rounded-full border border-cyan-400/10" />
            
            {/* Outer glow */}
            <div className="absolute bottom-8 w-40 h-20 bg-cyan-500/15 rounded-full blur-3xl" />
            
            <svg viewBox="0 0 120 160" className={`w-full h-full ${theme === "light" ? "drop-shadow-[0_15px_35px_rgba(37,99,235,0.45)]" : "drop-shadow-[0_0_50px_rgba(59,130,246,0.5)]"}`} xmlns="http://www.w3.org/2000/svg">
              <defs>
                <radialGradient id="loginHeroGrad" cx="45%" cy="40%" r="60%" fx="35%" fy="30%">
                  <stop offset="0%" stopColor="rgba(147,197,253,0.95)" />
                  <stop offset="25%" stopColor="rgba(96,165,250,0.85)" />
                  <stop offset="55%" stopColor="rgba(59,130,246,0.75)" />
                  <stop offset="100%" stopColor="rgba(29,78,216,0.95)" />
                </radialGradient>
                <radialGradient id="loginHeroHighlight" cx="38%" cy="28%" r="30%">
                  <stop offset="0%" stopColor="rgba(255,255,255,0.6)" />
                  <stop offset="100%" stopColor="rgba(255,255,255,0)" />
                </radialGradient>
                <linearGradient id="loginHeroShimmer" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="rgba(96,165,250,0)" />
                  <stop offset="100%" stopColor="rgba(34,211,238,0.35)" />
                </linearGradient>
                <filter id="loginHeroGlow" x="-30%" y="-30%" width="160%" height="160%">
                  <feGaussianBlur stdDeviation="5" result="blur" />
                  <feMerge>
                    <feMergeNode in="blur" />
                    <feMergeNode in="SourceGraphic" />
                  </feMerge>
                </filter>
              </defs>
              
              {/* Main teardrop body */}
              <path
                d="M60 8 C60 8, 20 65, 20 95 C20 117, 38 138, 60 138 C82 138, 100 117, 100 95 C100 65, 60 8, 60 8 Z"
                fill="url(#loginHeroGrad)"
                filter="url(#loginHeroGlow)"
              />
              
              {/* Specular highlight overlay */}
              <path
                d="M60 8 C60 8, 20 65, 20 95 C20 117, 38 138, 60 138 C82 138, 100 117, 100 95 C100 65, 60 8, 60 8 Z"
                fill="url(#loginHeroHighlight)"
              />
              
              {/* Bright specular reflections */}
              <ellipse cx="44" cy="52" rx="9" ry="16" fill="rgba(255,255,255,0.35)" transform="rotate(-15, 44, 52)" />
              <ellipse cx="42" cy="44" rx="5" ry="8" fill="rgba(255,255,255,0.5)" transform="rotate(-15, 42, 44)" />
              
              {/* Bottom cyan shimmer */}
              <clipPath id="loginHeroClip">
                <path d="M60 8 C60 8, 20 65, 20 95 C20 117, 38 138, 60 138 C82 138, 100 117, 100 95 C100 65, 60 8, 60 8 Z" />
              </clipPath>
              <rect x="15" y="105" width="90" height="40" fill="url(#loginHeroShimmer)" clipPath="url(#loginHeroClip)" />
              
              {/* Rim light */}
              <path
                d="M85 58 C95 76, 98 88, 95 103 C92 113, 85 123, 75 130"
                fill="none"
                stroke="rgba(147,197,253,0.25)"
                strokeWidth="1.5"
                strokeLinecap="round"
              />
            </svg>
            
            {/* Glowing base reflection */}
            <div className="absolute bottom-0 w-32 h-6 bg-blue-500/10 rounded-full filter blur-xl animate-pulse" style={{ transform: "scaleX(1.5)" }} />
          </div>
        </div>

        {/* Bottom Feature Badges */}
        <div className="z-10 flex flex-col gap-6">
          <div className="grid grid-cols-3 gap-3">
            {/* NASA */}
            <div className={`flex items-center gap-3 p-3 rounded-xl border transition-all duration-300 ${
              theme === "light"
                ? "bg-[#ffffff] border-[#E5E7EB] shadow-[0_6px_18px_rgba(15,23,42,0.06)] hover:translate-y-[-2px] hover:shadow-md hover:border-blue-500/40"
                : "bg-slate-950/20 border-white/5 hover:border-blue-500/20"
            }`}>
              <svg viewBox="0 0 24 24" className="w-7 h-7 shrink-0">
                <circle cx="12" cy="12" r="10" fill="#0b3c5d" />
                <path d="M2 12 C 6 8, 18 8, 22 12 C 18 16, 6 16, 2 12" fill="none" stroke="#e0115f" strokeWidth="1" />
                <text x="12" y="14" textAnchor="middle" fill="white" fontSize="5.5" fontWeight="bold">NASA</text>
              </svg>
              <div className="text-left leading-none">
                <span className={`text-[10px] font-bold tracking-wider block ${theme === "light" ? "text-slate-900" : "text-white"}`}>NASA DATA</span>
                <span className="text-[7.5px] text-slate-500 font-semibold block mt-0.5">Satellite Feeds</span>
              </div>
            </div>
            
            {/* ISRO */}
            <div className={`flex items-center gap-3 p-3 rounded-xl border transition-all duration-300 ${
              theme === "light"
                ? "bg-[#ffffff] border-[#E5E7EB] shadow-[0_6px_18px_rgba(15,23,42,0.06)] hover:translate-y-[-2px] hover:shadow-md hover:border-orange-500/40"
                : "bg-slate-950/20 border-white/5 hover:border-orange-500/20"
            }`}>
              <svg viewBox="0 0 24 24" className="w-7 h-7 shrink-0">
                <path d="M6 18 L12 4 L18 18 Z" fill="none" stroke="#f97316" strokeWidth="1" />
                <path d="M12 4 L10 12 L14 12 Z" fill="#f97316" />
                <circle cx="12" cy="12" r="5" fill="none" stroke="#3b82f6" strokeWidth="0.8" />
                <text x="12" y="21" textAnchor="middle" fill={theme === "light" ? "#f97316" : "white"} fontSize="4.5" fontWeight="bold">ISRO</text>
              </svg>
              <div className="text-left leading-none">
                <span className={`text-[10px] font-bold tracking-wider block ${theme === "light" ? "text-slate-900" : "text-white"}`}>ISRO DATA</span>
                <span className="text-[7.5px] text-slate-500 font-semibold block mt-0.5">Bhuvan Feeds</span>
              </div>
            </div>
 
            {/* GEE */}
            <div className={`flex items-center gap-3 p-3 rounded-xl border transition-all duration-300 ${
              theme === "light"
                ? "bg-[#ffffff] border-[#E5E7EB] shadow-[0_6px_18px_rgba(15,23,42,0.06)] hover:translate-y-[-2px] hover:shadow-md hover:border-emerald-500/40"
                : "bg-slate-950/20 border-white/5 hover:border-emerald-500/20"
            }`}>
              <svg viewBox="0 0 24 24" className={`w-7 h-7 shrink-0 ${theme === "light" ? "text-emerald-600" : "text-emerald-400"}`} fill="none" stroke="currentColor" strokeWidth="2">
                <circle cx="12" cy="12" r="3" fill="currentColor" fillOpacity="0.2" />
                <path d="M12 2 L12 4 M12 20 L12 22 M2 12 L4 12 M20 12 L22 12 M5 5 L6.5 6.5 M17.5 17.5 L19 19 M5 19 L6.5 17.5 M17.5 5 L19 6.5" strokeLinecap="round" />
              </svg>
              <div className="text-left leading-none">
                <span className={`text-[10px] font-bold tracking-wider block ${theme === "light" ? "text-slate-900" : "text-white"}`}>GE ENGINE</span>
                <span className="text-[7.5px] text-slate-500 font-semibold block mt-0.5">Raster Engine</span>
              </div>
            </div>

            {/* IOT Sensors */}
            <div className={`flex items-center gap-3 p-3 rounded-xl border transition-all duration-300 ${
              theme === "light"
                ? "bg-[#ffffff] border-[#E5E7EB] shadow-[0_6px_18px_rgba(15,23,42,0.06)] hover:translate-y-[-2px] hover:shadow-md hover:border-cyan-500/40"
                : "bg-slate-950/20 border-white/5 hover:border-cyan-500/20"
            }`}>
              <svg viewBox="0 0 24 24" className={`w-7 h-7 shrink-0 ${theme === "light" ? "text-cyan-600" : "text-cyan-400"}`} fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M12 17 V21 M12 17 C 14.5 17, 17 14.5, 17 12 C 17 9.5, 14.5 7, 12 7 C 9.5 7, 7 9.5, 7 12 C 7 14.5, 9.5 17, 12 17" strokeLinecap="round" />
                <circle cx="12" cy="12" r="1.5" fill="currentColor" />
              </svg>
              <div className="text-left leading-none">
                <span className={`text-[10px] font-bold tracking-wider block ${theme === "light" ? "text-slate-900" : "text-white"}`}>IOT SENSORS</span>
                <span className="text-[7.5px] text-slate-500 font-semibold block mt-0.5">Station Feeds</span>
              </div>
            </div>

            {/* AI Models */}
            <div className={`flex items-center gap-3 p-3 rounded-xl border transition-all duration-300 ${
              theme === "light"
                ? "bg-[#ffffff] border-[#E5E7EB] shadow-[0_6px_18px_rgba(15,23,42,0.06)] hover:translate-y-[-2px] hover:shadow-md hover:border-purple-500/40"
                : "bg-slate-950/20 border-white/5 hover:border-purple-500/20"
            }`}>
              <svg viewBox="0 0 24 24" className={`w-7 h-7 shrink-0 ${theme === "light" ? "text-purple-600" : "text-purple-400"}`} fill="none" stroke="currentColor" strokeWidth="2">
                <rect x="8" y="8" width="8" height="8" rx="2" fill="currentColor" fillOpacity="0.2" />
                <path d="M6 12 H18 M12 6 V18" strokeLinecap="round" />
              </svg>
              <div className="text-left leading-none">
                <span className={`text-[10px] font-bold tracking-wider block ${theme === "light" ? "text-slate-900" : "text-white"}`}>AI & ML</span>
                <span className="text-[7.5px] text-slate-500 font-semibold block mt-0.5">Predictive Models</span>
              </div>
            </div>

            {/* Digital Twin */}
            <div className={`flex items-center gap-3 p-3 rounded-xl border transition-all duration-300 ${
              theme === "light"
                ? "bg-[#ffffff] border-[#E5E7EB] shadow-[0_6px_18px_rgba(15,23,42,0.06)] hover:translate-y-[-2px] hover:shadow-md hover:border-blue-500/40"
                : "bg-slate-950/20 border-white/5 hover:border-blue-500/20"
            }`}>
              <svg viewBox="0 0 24 24" className={`w-7 h-7 shrink-0 ${theme === "light" ? "text-blue-600" : "text-blue-400"}`} fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M21 16 V8 L12 3 L3 8 V16 L12 21 Z" strokeLinejoin="round" />
                <circle cx="12" cy="12" r="2" fill="currentColor" />
              </svg>
              <div className="text-left leading-none">
                <span className={`text-[10px] font-bold tracking-wider block ${theme === "light" ? "text-slate-900" : "text-white"}`}>DIGITAL TWIN</span>
                <span className="text-[7.5px] text-slate-500 font-semibold block mt-0.5">3D Hydro Model</span>
              </div>
            </div>
          </div>
          
          <div className="flex items-center justify-between text-[8px] text-slate-600 font-bold uppercase tracking-widest border-t border-slate-200 dark:border-white/5 pt-4">
            <span>MULTI-SOURCE DATA</span>
            <span>•</span>
            <span>AI-DRIVEN PREDICTIONS</span>
            <span>•</span>
            <span>REAL-TIME MONITORING</span>
            <span>•</span>
            <span>DECISION SUPPORT</span>
          </div>
        </div>
      </div>

      {/* RIGHT COLUMN: Sign In Credentials Form Panel */}
      <div 
        className="w-full lg:w-1/2 flex items-center justify-center p-6 relative"
        style={{
          background: theme === "light"
            ? "linear-gradient(135deg, #F8FAFC 0%, #EFF6FF 100%)"
            : "radial-gradient(circle at 70% 30%, #020b17 0%, #000206 100%)",
        }}
      >
        {onBack && (
          <button
            onClick={onBack}
            className={`absolute top-6 right-6 flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold border transition-all duration-300 z-50 ${
              theme === "light"
                ? "bg-white text-slate-600 border-slate-200 hover:bg-slate-50 hover:text-slate-900"
                : "bg-slate-900/50 text-slate-300 border-white/5 hover:bg-slate-800 hover:text-white"
            }`}
          >
            ← Back to Home
          </button>
        )}
        <div 
          className={`w-full max-w-md transition-transform duration-100 ${shake ? "animate-shake" : ""}`}
        >
          {/* Main Card Border Frame */}
          <div 
            className={`rounded-[24px] p-8 md:p-10 transition-all duration-300 glassmorphism ${
              theme === "light"
                ? "shadow-[0_25px_60px_rgba(15,23,42,0.12)] border-[#E5E7EB]"
                : "border-white/10 shadow-2xl"
            }`}
          >
            {/* Top Logo Section: NIH Seal */}
            <div className="flex items-center gap-4 pb-6 border-b border-slate-100 dark:border-white/5 mb-6">
              {/* NIH Logo */}
              <div className={`w-16 h-16 shrink-0 rounded-full border shadow-lg overflow-hidden bg-[#ffffff] ${
                theme === "light" ? "border-slate-200" : "border-blue-500/20"
              }`}>
                <img 
                  src="/logo.jpeg" 
                  alt="National Institute of Hydrology Logo" 
                  className="w-full h-full object-contain"
                />
              </div>
              
              <div className="text-left">
                <h3 className={`text-sm font-extrabold leading-tight ${
                  theme === "light" ? "text-[#0F172A]" : "text-white"
                }`}>National Institute of Hydrology</h3>
                <span className={`text-[9px] font-semibold leading-none block ${
                  theme === "light" ? "text-[#64748B]" : "text-slate-500"
                }`}>Ministry of Jal Shakti, Government of India</span>
              </div>
            </div>

            {/* AUTHORIZED ACCESS NOTICE banner */}
            <div className={`flex gap-3.5 p-3 rounded-lg border ${
              theme === "light"
                ? "border-blue-200 bg-[#EFF6FF] text-[#2563EB]"
                : "border-blue-500/10 bg-blue-500/5 text-blue-400"
            } mb-6`}>
              <div className={`w-9 h-9 rounded-full flex items-center justify-center shrink-0 border ${
                theme === "light" ? "bg-blue-100 border-blue-200" : "bg-blue-500/10 border-blue-500/20"
              }`}>
                <Lock className="w-4 h-4" />
              </div>
              <div className="text-left">
                <span className="text-[10px] font-bold uppercase tracking-wider block">Authorized Access Only</span>
                <p className={`text-[9.5px] font-medium leading-tight mt-0.5 ${
                  theme === "light" ? "text-[#475569]" : "text-slate-400"
                }`}>This platform is restricted to approved researchers, scientists, and administrators.</p>
              </div>
            </div>

            <h2 className={`text-xl font-bold tracking-wide text-left mb-6 ${
              theme === "light" ? "text-[#0F172A] font-extrabold" : "text-white"
            }`}>Sign In to HIGDSS</h2>

            {/* Form */}
            <form onSubmit={handleLogin} className="space-y-4">
              
              {/* Email Input */}
              <div className="text-left">
                <label className={`block text-[10px] font-bold uppercase tracking-wider mb-1.5 ${
                  theme === "light" ? "text-[#64748B]" : "text-slate-400"
                }`}>
                  Email Address
                </label>
                <div className="relative">
                  <User className={`absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 ${
                    theme === "light" ? "text-[#64748B]" : "text-slate-500"
                  }`} />
                  <input
                    ref={emailRef}
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="Enter your NIH email address"
                    disabled={isLocked}
                    className={`w-full pl-12 pr-4 h-[56px] rounded-[16px] text-xs placeholder-[#94A3B8] outline-none border transition-all duration-300 disabled:opacity-40 disabled:cursor-not-allowed ${
                      theme === "light"
                        ? "bg-[#ffffff] border-[#CBD5E1] text-[#0F172A] focus:border-[#2563EB] focus:ring-4 focus:ring-[#2563EB]/15"
                        : "border-white/5 bg-white/[0.03] text-white focus:border-blue-500/30 focus:ring-1 focus:ring-blue-500/10"
                    }`}
                  />
                </div>
              </div>

              {/* Password Input */}
              <div className="text-left">
                <label className={`block text-[10px] font-bold uppercase tracking-wider mb-1.5 ${
                  theme === "light" ? "text-[#64748B]" : "text-slate-400"
                }`}>
                  Password
                </label>
                <div className="relative">
                  <Lock className={`absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 ${
                    theme === "light" ? "text-[#64748B]" : "text-slate-500"
                  }`} />
                  <input
                    type={showPassword ? "text" : "password"}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Enter your password"
                    disabled={isLocked}
                    className={`w-full pl-12 pr-12 h-[56px] rounded-[16px] text-xs placeholder-[#94A3B8] outline-none border transition-all duration-300 disabled:opacity-40 disabled:cursor-not-allowed ${
                      theme === "light"
                        ? "bg-[#ffffff] border-[#CBD5E1] text-[#0F172A] focus:border-[#2563EB] focus:ring-4 focus:ring-[#2563EB]/15"
                        : "border-white/5 bg-white/[0.03] text-white focus:border-blue-500/30 focus:ring-1 focus:ring-blue-500/10"
                    }`}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className={`absolute right-4 top-1/2 -translate-y-1/2 transition-colors ${
                      theme === "light" ? "text-[#64748B] hover:text-[#0F172A]" : "text-slate-500 hover:text-slate-300"
                    }`}
                  >
                    {showPassword ? (
                      <EyeOff className="w-4 h-4" />
                    ) : (
                      <Eye className="w-4 h-4" />
                    )}
                  </button>
                </div>
              </div>

              {/* Remember Me & Forgot Password links */}
              <div className="flex items-center justify-between text-[11px] pt-1">
                <label className="flex items-center gap-2 text-slate-400 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={rememberMe}
                    onChange={() => setRememberMe(!rememberMe)}
                    className="w-3.5 h-3.5 rounded border-white/5 bg-white/5 text-blue-500 focus:ring-0 cursor-pointer"
                  />
                  Remember Me
                </label>
                <a 
                  href="#"
                  onClick={(e) => {
                    e.preventDefault();
                    setError("Credentials recovery restricted. Please contact NIH Security Administrator.");
                  }}
                  className="text-blue-500 hover:text-blue-600 hover:underline transition-colors font-semibold"
                >
                  Forgot Password?
                </a>
              </div>

              {/* Authentication Errors panel */}
              {error && (
                <div
                  className="flex items-start gap-2.5 p-3 rounded-lg text-[10.5px] text-left leading-relaxed mt-4"
                  style={{
                    background: "rgba(239, 68, 68, 0.08)",
                    border: "1px solid rgba(239, 68, 68, 0.15)",
                  }}
                >
                  <AlertTriangle className="w-4 h-4 text-red-400 shrink-0 mt-0.5" />
                  <span className="text-red-600 dark:text-red-300 font-medium">
                    {error}
                    {isLocked && (
                      <span className="block mt-1 text-red-500 dark:text-red-400 font-mono font-bold">
                        {lockoutRemaining}s lockout remaining
                      </span>
                    )}
                  </span>
                </div>
              )}

              {/* Primary Submit Login Button */}
              <button
                type="submit"
                disabled={isLoading || isLocked}
                className={`w-full py-3.5 rounded-xl font-bold text-xs tracking-wider text-white transition-all duration-300 disabled:opacity-50 disabled:cursor-not-allowed hover:scale-[1.02] active:scale-100 flex items-center justify-center gap-2 mt-6 ${
                  theme === "light"
                    ? "bg-[#2563EB] hover:bg-[#1D4ED8] shadow-[0_12px_24px_rgba(37,99,235,0.18)]"
                    : ""
                }`}
                style={{
                  background: isLocked
                    ? "rgba(239, 68, 68, 0.2)"
                    : theme === "light"
                      ? undefined
                      : "linear-gradient(135deg, #1d4ed8, #2563eb)",
                  boxShadow: isLocked
                    ? "0 0 15px rgba(239,68,68,0.15)"
                    : theme === "light"
                      ? undefined
                      : "0 4px 15px rgba(37,99,235,0.25)",
                }}
              >
                {isLoading ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    Authenticating...
                  </>
                ) : isLocked ? (
                  <>
                    <Lock className="w-4 h-4" />
                    Access Blocked
                  </>
                ) : (
                  <>
                    <Shield className="w-4 h-4" />
                    Secure Login
                  </>
                )}
              </button>
            </form>

            {/* Divider OR */}
            <div className="relative flex py-4 items-center">
              <div className="flex-grow border-t border-slate-100 dark:border-white/5"></div>
              <span className="flex-shrink mx-3 text-[9px] font-bold tracking-widest text-slate-400 dark:text-slate-600 uppercase">OR</span>
              <div className="flex-grow border-t border-slate-100 dark:border-white/5"></div>
            </div>

            {/* SSO login action button */}
            <button
              type="button"
              onClick={() => {
                setError("SSO portal offline. Use primary authorized credentials.");
                triggerShake();
              }}
              className={`w-full py-3.5 rounded-xl transition-all duration-300 font-bold text-xs tracking-wider flex items-center justify-center gap-2 hover:scale-[1.02] active:scale-100 border ${
                theme === "light"
                  ? "bg-[#ffffff] text-[#2563EB] border-[#2563EB]/35 hover:bg-[#EFF6FF] hover:border-[#2563EB]"
                  : "bg-white/[0.01] hover:bg-white/[0.03] text-slate-300 hover:text-white border-white/5 hover:border-white/10"
              }`}
            >
              <Landmark className="w-4 h-4 text-blue-500" />
              Login with NIH SSO
            </button>

            {/* Security Classification Statement */}
            <div className="mt-6 pt-5 border-t border-slate-100 dark:border-white/5 text-center leading-relaxed">
              <p className="text-[9px] text-slate-500 dark:text-slate-600 flex items-center gap-2 justify-center mb-2 font-bold uppercase tracking-wider">
                <ShieldCheck className="w-3.5 h-3.5 text-slate-500 shrink-0" />
                Security Monitoring Active
              </p>
              <p className="text-[8.5px] text-slate-500 dark:text-slate-600 leading-normal">
                Multi-factor authentication is enabled for all users. Your access is monitored and logged for security. Unauthorized access is prohibited.
              </p>
            </div>
          </div>

          {/* Session Footer Info */}
          <div className="mt-4 flex items-center justify-between px-2 text-[9px] font-semibold text-slate-550 dark:text-slate-700 tracking-wider">
            <span>HIGDSS v1.0.0 • TLS 1.3</span>
            <span>SYSTEM: {new Date().toLocaleDateString("en-IN")}</span>
          </div>
        </div>
      </div>

      <style jsx>{`
        .animate-shake {
          animation: shakeAnim 0.5s ease-in-out;
        }
        @keyframes shakeAnim {
          0%, 100% { transform: translateX(0); }
          10%, 50%, 90% { transform: translateX(-6px); }
          30%, 70% { transform: translateX(6px); }
        }
      `}</style>
    </div>
  );
}
