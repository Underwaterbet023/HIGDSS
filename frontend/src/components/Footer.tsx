"use client";

import React, { useState } from "react";
import { ArrowUp, ArrowRight, Zap, Play, Users } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";

// ─── Types ───────────────────────────────────────────────────────────────────
interface FooterProps {
  onNavigate?: (pageIndex: number) => void;
  onSignIn?: () => void;
  onWatchDemo?: () => void;
  theme?: "light" | "dark";
  isHome?: boolean;
}

// ─── Link Mappings (Sync with dashboard page indices) ────────────────────────
const platformLinks = [
  { label: "Dashboard", page: 1 },
  { label: "Climate", page: 3 },
  { label: "Groundwater", page: 5 },
  { label: "Predictions", page: 9 },
  { label: "Digital Twin", page: 14 },
];

const technologyLinks = [
  "NASA POWER", "SMAP", "GRACE", "Google Earth Engine", "FastAPI", "PostgreSQL"
];

const researchLinks = [
  { label: "Publications", page: 11 },
  { label: "Documentation", page: 12 },
  { label: "Case Studies", page: 13 },
  { label: "API", page: 14 },
];

const supportLinks = [
  "Help", "Contact", "Training", "System Status"
];

// ─── Brand SVGs ──────────────────────────────────────────────────────────────
const BrandSVGs = {
  GitHub: (
    <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="currentColor">
      <path d="M12 0c-6.626 0-12 5.373-12 12 0 5.302 3.438 9.8 8.207 11.387.599.111.793-.261.793-.577v-2.234c-3.338.726-4.033-1.416-4.033-1.416-.546-1.387-1.333-1.756-1.333-1.756-1.089-.745.083-.729.083-.729 1.205.084 1.839 1.237 1.839 1.237 1.07 1.834 2.807 1.304 3.492.997.107-.775.418-1.305.762-1.604-2.665-.305-5.467-1.334-5.467-5.931 0-1.311.469-2.381 1.236-3.221-.124-.303-.535-1.524.117-3.176 0 0 1.008-.322 3.301 1.23.957-.266 1.983-.399 3.003-.404 1.02.005 2.047.138 3.006.404 2.291-1.552 3.297-1.23 3.297-1.23.653 1.653.242 2.874.118 3.176.77.84 1.235 1.911 1.235 3.221 0 4.609-2.807 5.624-5.479 5.921.43.372.823 1.102.823 2.222v3.293c0 .319.192.694.801.576 4.765-1.589 8.199-6.086 8.199-11.386 0-6.627-5.373-12-12-12z"/>
    </svg>
  ),
  LinkedIn: (
    <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="currentColor">
      <path d="M19 0h-14c-2.761 0-5 2.239-5 5v14c0 2.761 2.239 5 5 5h14c2.762 0 5-2.239 5-5v-14c0-2.761-2.238-5-5-5zm-11 19h-3v-11h3v11zm-1.5-12.268c-.966 0-1.75-.779-1.75-1.75s.784-1.75 1.75-1.75 1.75.779 1.75 1.75-.784 1.75-1.75 1.75zm13.5 12.268h-3v-5.604c0-3.368-4-3.113-4 0v5.604h-3v-11h3v1.765c1.396-2.586 7-2.777 7 2.476v6.759z"/>
    </svg>
  ),
  ResearchGate: (
    <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="currentColor">
      <path d="M19.58 2.35c-.96.22-1.87.6-2.69 1.14-.99.66-1.78 1.54-2.31 2.58-.69 1.34-1.02 2.87-1.02 4.67 0 1.94.39 3.56 1.16 4.88.58.99 1.39 1.8 2.37 2.41 1.07.66 2.28 1.01 3.59.99 1.48 0 2.84-.42 4.02-1.23.95-.65 1.7-1.5 2.21-2.52.61-1.22.92-2.69.92-4.41 0-1.84-.33-3.4-.98-4.66-.58-.12-1.39-1.82-2.39-2.43-1.12-.68-2.43-1.03-3.83-.99l-1.06.07zm-7.69 4.31h-.1c-.96 0-1.76.62-1.92 1.56L9.12 12.3c-.3 1.7-.58 2.9-.84 3.6h-.06c-.22-.72-.48-1.92-.78-3.6L6.5 8.22c-.16-.94-.96-1.56-1.92-1.56H1.62c-.3 0-.5.2-.42.5l3.22 13.9c.14.62.7.94 1.28.94h2.2c.58 0 1.14-.32 1.28-.94l2.06-9.1h.06l2.06 9.1c.14.62.7.94 1.28.94h2.2c.58 0 1.14-.32 1.28-.94l3.22-13.9c.08-.3-.12-.5-.42-.5h-2.96z"/>
    </svg>
  ),
  YouTube: (
    <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="currentColor">
      <path d="M23.498 6.163a3.003 3.003 0 0 0-2.11-2.11C19.518 3.545 12 3.545 12 3.545s-7.518 0-9.388.508a3.003 3.003 0 0 0-2.11 2.11C0 8.033 0 12 0 12s0 3.967.502 5.837a3.003 3.003 0 0 0 2.11 2.11c1.87.508 9.388.508 9.388.508s7.518 0 9.388-.508a3.003 3.003 0 0 0 2.11-2.11C24 15.967 24 12 24 12s0-3.967-.502-5.837zM9.545 15.568V8.432L15.818 12l-6.273 3.568z"/>
    </svg>
  )
};

// ─── Column Header ─────────────────────────────────────────────────────────────
function ColumnHeader({ children }: { children: React.ReactNode }) {
  return (
    <div className="mb-4 text-left">
      <h4
        className="text-[11px] font-bold uppercase tracking-[0.2em] transition-colors duration-300"
        style={{ color: "var(--footer-heading)", opacity: 1 }}
      >
        {children}
      </h4>
    </div>
  );
}

// ─── Footer Nav Link ───────────────────────────────────────────────────────────
function FooterNavLink({
  label,
  page,
  onNavigate,
}: {
  label: string;
  page: number;
  onNavigate?: (pageIndex: number) => void;
}) {
  return (
    <li>
      <button
        onClick={() => onNavigate?.(page)}
        className="text-[13px] footer-link-item leading-normal transition-colors duration-200 text-left w-full font-bold"
      >
        {label}
      </button>
    </li>
  );
}

function FooterStaticLink({ label }: { label: string }) {
  return (
    <li>
      <a
        href="#"
        className="text-[13px] footer-link-item leading-normal transition-colors duration-200 text-left w-full font-bold"
      >
        {label}
      </a>
    </li>
  );
}

// ─── Social Link ───────────────────────────────────────────────────────────────
function SocialLink({ name, svg, href }: { name: string; svg: React.ReactNode; href: string }) {
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      className="text-xs footer-social-item font-bold transition-all duration-300 flex items-center gap-1.5 group"
    >
      <span className="w-0 overflow-hidden opacity-0 transition-all duration-300 group-hover:w-4 group-hover:opacity-100">
        {svg}
      </span>
      <span className="transition-colors">{name}</span>
    </a>
  );
}

// ═══════════════════════════════════════════════════════════════════════════════
// ─── Main Premium Footer Component ────────────────────────────────────────────
// ═══════════════════════════════════════════════════════════════════════════════
export default function Footer({ onNavigate, onSignIn, onWatchDemo, theme = "dark", isHome = false }: FooterProps) {
  const [email, setEmail] = useState("");
  const [subscribed, setSubscribed] = useState(false);

  const handleSubscribe = (e: React.FormEvent) => {
    e.preventDefault();
    if (!email) return;
    setSubscribed(true);
    setTimeout(() => {
      setSubscribed(false);
      setEmail("");
    }, 3000);
  };

  return (
    <footer
      className="relative overflow-hidden flex flex-col items-center border-t transition-colors duration-300"
      style={{
        backgroundColor: "var(--footer-background)",
        borderColor: "var(--footer-border)",
        color: "var(--footer-text)"
      }}
    >
      
      {/* ── Background: Deep-Sea Radial Gradient + faint grid + bioluminescent glow ─────────── */}
      <div 
        className="absolute inset-0 pointer-events-none transition-all duration-300" 
        style={{
          background: "var(--footer-radial-glow)"
        }}
      />
      
      {/* Very faint grid */}
      <div
        className="absolute inset-0 bg-[size:60px_60px] pointer-events-none transition-all duration-300"
        style={{
          backgroundImage: "linear-gradient(to right, var(--footer-grid-color) 1px, transparent 1px), linear-gradient(to bottom, var(--footer-grid-color) 1px, transparent 1px)"
        }}
      />
      
      {/* Bioluminescent volumetric glow at the bottom center */}
      <div className="absolute -bottom-20 left-1/2 -translate-x-1/2 w-[800px] h-[300px] rounded-full bg-blue-500/10 blur-[100px] pointer-events-none" />

      {/* Decorative Underwater SVG Backdrop (Highly visible Underwater Ocean Fish & Turtle graphic) */}
      <img
        src="/Images/underwater_ocean.svg"
        alt="Underwater Ocean Fish and Turtle"
        className="absolute bottom-0 left-0 right-0 w-full h-full object-cover pointer-events-none select-none z-0 transition-all duration-300"
        style={{
          opacity: "var(--footer-overlay-opacity)",
          filter: "var(--footer-overlay-filter, contrast(1.2) saturate(1.1))",
          maskImage: "linear-gradient(to top, rgba(0,0,0,1) 80%, rgba(0,0,0,0) 100%)",
          WebkitMaskImage: "linear-gradient(to top, rgba(0,0,0,1) 80%, rgba(0,0,0,0) 100%)"
        }}
      />

      {/* ── FIRST PART: Large CTA (height ~220px) ────────────────────────── */}
      {!isHome && (
        <div
          className="relative z-10 w-full max-w-[1500px] px-6 md:px-12 py-12 flex flex-col md:flex-row items-center justify-between gap-8 border-b transition-colors duration-300"
          style={{ minHeight: "220px", borderColor: "var(--footer-border)" }}
        >
          <div className="text-left max-w-2xl">
            <h2
              className="text-xl sm:text-2xl font-black font-outfit tracking-wide leading-tight transition-colors duration-300"
              style={{ color: "var(--footer-heading)" }}
            >
              Ready to Build the Future of Water Intelligence?
            </h2>
            <p
              className="text-xs mt-2 max-w-lg leading-relaxed font-medium transition-colors duration-300"
              style={{ color: "var(--footer-secondary-text)" }}
            >
              Deploy state-of-the-art predictive modeling and spatiotemporal GIS tools for national aquifers.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <button
              onClick={onSignIn}
              className="group flex items-center gap-2 px-6 py-3 rounded-xl text-[10px] font-black uppercase tracking-wider bg-blue-600 hover:bg-blue-500 text-white shadow-lg shadow-blue-500/20 transition-all duration-300 hover:-translate-y-0.5"
            >
              <Zap className="w-3 h-3" />
              Launch Platform
            </button>
            <button
              onClick={onWatchDemo}
              className="flex items-center gap-2 px-6 py-3 rounded-xl text-[10px] font-black uppercase tracking-wider border transition-all duration-300 hover:-translate-y-0.5 shadow-sm"
              style={{
                backgroundColor: "var(--footer-surface)",
                borderColor: "var(--footer-border)",
                color: "var(--footer-heading)"
              }}
            >
              <Play className="w-3 h-3 text-blue-500" />
              Watch Demo
            </button>
            <button
              onClick={() => window.scrollTo({ top: document.body.scrollHeight, behavior: "smooth" })}
              className="flex items-center gap-2 px-6 py-3 rounded-xl text-[10px] font-black uppercase tracking-wider border transition-all duration-300 hover:-translate-y-0.5 shadow-sm"
              style={{
                backgroundColor: "var(--footer-surface)",
                borderColor: "var(--footer-border)",
                color: "var(--footer-heading)"
              }}
            >
              <Users className="w-3 h-3 text-cyan-500" />
              Contact Research Team
            </button>
          </div>
        </div>
      )}

      {/* ── SECOND PART: Footer Links Content (height ~420px, max-width 1500px) ── */}
      <div className="relative z-10 w-full max-w-[1500px] px-6 md:px-12 py-14">
        {isHome ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-6 gap-10">
            {/* Column 1: LOGO & Brand Description */}
            <div className="lg:col-span-2 flex flex-col justify-between text-left space-y-4">
              <div className="space-y-3.5">
                <div className="flex items-center gap-2.5">
                  <img src="/logo.png" alt="HIGDSS Logo" className="w-6 h-6 object-contain" />
                  <h3
                    className="text-base font-black font-outfit tracking-wide transition-colors duration-300"
                    style={{ color: "var(--footer-heading)" }}
                  >
                    HIGDSS
                  </h3>
                </div>
                <p
                  className="text-[10px] uppercase tracking-[0.18em] font-black leading-snug transition-colors duration-300"
                  style={{ color: "var(--footer-secondary-text)" }}
                >
                  Hydrological Intelligence &<br />
                  Groundwater Decision Support System
                </p>
                <p
                  className="text-[12px] leading-relaxed max-w-sm font-medium transition-colors duration-300"
                  style={{ color: "var(--footer-text)" }}
                >
                  AI-powered decision intelligence platform for Governments, Scientists, Researchers and Industries.
                </p>
              </div>
              <div className="flex items-center gap-4 pt-2">
                <SocialLink name="GitHub" svg={BrandSVGs.GitHub} href="https://github.com" />
                <SocialLink name="LinkedIn" svg={BrandSVGs.LinkedIn} href="https://linkedin.com" />
                <SocialLink name="ResearchGate" svg={BrandSVGs.ResearchGate} href="https://researchgate.net" />
                <SocialLink name="YouTube" svg={BrandSVGs.YouTube} href="https://youtube.com" />
              </div>
            </div>

            {/* Column 2: Platform Links */}
            <div>
              <ColumnHeader>Platform</ColumnHeader>
              <ul className="space-y-1.5">
                {platformLinks.map((item) => (
                  <FooterNavLink key={item.label} label={item.label} page={item.page} onNavigate={onNavigate} />
                ))}
              </ul>
            </div>

            {/* Column 3: Research Links */}
            <div>
              <ColumnHeader>Research</ColumnHeader>
              <ul className="space-y-1.5">
                {researchLinks.map((item) => (
                  <FooterNavLink key={item.label} label={item.label} page={item.page} onNavigate={onNavigate} />
                ))}
              </ul>
            </div>

            {/* Column 4: Technology Links */}
            <div>
              <ColumnHeader>Technology</ColumnHeader>
              <ul className="space-y-1.5">
                {technologyLinks.map((label) => (
                  <FooterStaticLink key={label} label={label} />
                ))}
              </ul>
            </div>

            {/* Column 5: Support Links */}
            <div>
              <ColumnHeader>Support</ColumnHeader>
              <ul className="space-y-1.5">
                {supportLinks.map((label) => (
                  <FooterStaticLink key={label} label={label} />
                ))}
              </ul>
            </div>
          </div>
        ) : (
          /* Landing Page: Clean 2-Column layout with all unnecessary links removed */
          <div className="flex flex-col md:flex-row items-start justify-between gap-12 w-full text-left">
            {/* Brand details */}
            <div className="flex flex-col space-y-4 max-w-lg">
              <div className="flex items-center gap-3">
                <img src="/logo.png" alt="HIGDSS Logo" className="w-9 h-9 object-contain" />
                <h3
                  className="text-2xl font-black font-outfit tracking-wide transition-colors duration-300"
                  style={{ color: "var(--footer-heading)" }}
                >
                  HIGDSS
                </h3>
              </div>
              <p
                className="text-[12px] uppercase tracking-[0.18em] font-black leading-relaxed transition-colors duration-300"
                style={{ color: "var(--footer-secondary-text)" }}
              >
                Hydrological Intelligence &<br />
                Groundwater Decision Support System
              </p>
              <p
                className="text-[13px] leading-relaxed font-medium transition-colors duration-300"
                style={{ color: "var(--footer-text)" }}
              >
                AI-powered decision intelligence platform for Governments, Scientists, Researchers and Industries.
              </p>
              <div className="flex items-center gap-4 pt-2">
                <SocialLink name="GitHub" svg={BrandSVGs.GitHub} href="https://github.com" />
                <SocialLink name="LinkedIn" svg={BrandSVGs.LinkedIn} href="https://linkedin.com" />
                <SocialLink name="ResearchGate" svg={BrandSVGs.ResearchGate} href="https://researchgate.net" />
                <SocialLink name="YouTube" svg={BrandSVGs.YouTube} href="https://youtube.com" />
              </div>
            </div>

            {/* Newsletter Stay Updated (Right side) */}
            <div className="space-y-3 w-full max-w-sm">
              <span
                className="text-[9px] font-black uppercase tracking-[0.2em] block transition-colors duration-300"
                style={{ color: "var(--footer-heading)" }}
              >
                Stay Updated
              </span>
              <p
                className="text-xs leading-relaxed font-medium transition-colors duration-300"
                style={{ color: "var(--footer-secondary-text)" }}
              >
                Subscribe to receive metadata updates, release highlights, and scientific report notifications.
              </p>
              <form
                onSubmit={handleSubscribe}
                className="relative flex items-center rounded-lg border p-0.5 h-[40px] w-full shadow-inner transition-colors duration-300"
                style={{
                  backgroundColor: "var(--footer-input-bg)",
                  borderColor: "var(--footer-border)"
                }}
              >
                <input
                  type="email"
                  placeholder="Enter your email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="flex-1 bg-transparent px-3 text-xs focus:outline-none w-full transition-colors duration-300"
                  style={{ color: "var(--footer-text)" }}
                />
                <button
                  type="submit"
                  className="w-7 h-7 rounded bg-blue-600 hover:bg-blue-500 text-white flex items-center justify-center transition-all shrink-0"
                >
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </form>
              <AnimatePresence>
                {subscribed && (
                  <motion.p
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    className="text-[8px] text-emerald-500 font-bold uppercase tracking-wider"
                  >
                    ✓ Linked
                  </motion.p>
                )}
              </AnimatePresence>
            </div>
          </div>
        )}
      </div>

      {/* ── THIRD PART: Powered By Bar ────────────────────────── */}
      <div
        className="w-full border-t border-b py-3.5 relative z-10 flex items-center justify-center transition-colors duration-300"
        style={{
          backgroundColor: "var(--footer-powered-bg)",
          borderColor: "var(--footer-border)"
        }}
      >
        <div className="flex flex-wrap items-center justify-center gap-x-6 gap-y-1.5 opacity-90 transition-opacity duration-300">
          <span
            className="text-[9px] font-mono font-bold tracking-[0.2em] uppercase transition-colors duration-300"
            style={{ color: "var(--footer-secondary-text)" }}
          >
            Powered by
          </span>
          {["NASA", "ISRO", "Google Earth Engine", "CGWB", "NWIC", "IMD"].map((name) => (
            <span
              key={name}
              className="text-[10px] font-black tracking-widest footer-powered-item transition-all cursor-default"
            >
              {name}
            </span>
          ))}
        </div>
      </div>

      {/* ── FOURTH PART: Bottom Bar (Copyright, version, tag) ─────────── */}
      <div className="relative z-10 w-full max-w-[1500px] px-6 md:px-12 py-5 flex flex-col sm:flex-row items-center justify-between gap-4">
        <div className="flex flex-col text-left">
          <p
            className="text-[11px] font-bold tracking-wide transition-colors duration-300"
            style={{ color: "var(--footer-text)" }}
          >
            © 2026 HIGDSS. All rights reserved.
          </p>
          <p
            className="text-[10px] font-bold uppercase tracking-widest mt-1 transition-colors duration-300"
            style={{ color: "var(--footer-credit)" }}
          >
            Made by Sanskar Kumar
          </p>
        </div>
        {!isHome && (
          <p
            className="text-[10px] font-bold uppercase tracking-widest transition-colors duration-300"
            style={{ color: "var(--footer-credit)" }}
          >
            Version 1.0 • Made for Sustainable Water Intelligence
          </p>
        )}
        
        {/* Floating scroll to top */}
        <button
          onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
          aria-label="Scroll to top"
          className="w-9 h-9 rounded-xl border flex items-center justify-center transition-all hover:-translate-y-0.5 shadow-md"
          style={{
            backgroundColor: "var(--footer-surface)",
            borderColor: "var(--footer-border)"
          }}
        >
          <ArrowUp className="w-4 h-4 stroke-[3]" style={{ color: "var(--footer-heading)" }} />
        </button>
      </div>

    </footer>
  );
}
