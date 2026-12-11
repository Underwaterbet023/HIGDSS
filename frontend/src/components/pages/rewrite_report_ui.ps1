$filePath = "c:\1 D drive\Projects\HIGDSS\frontend\src\components\pages\ReportIntelligence.tsx"
$lines = [System.IO.File]::ReadAllLines($filePath)
Write-Host "Original line count: $($lines.Count)"

# ═══════════════════════════════════════════════════════════════
# STEP 1: Insert dynamic import after CitySearch import (line 18)
# ═══════════════════════════════════════════════════════════════
$importInsert = @(
    "import dynamic from 'next/dynamic';"
    "const ReportMapPanel = dynamic(() => import('@/components/ReportMapPanel'), { ssr: false });"
)

# Find the CitySearch import line
$citySearchIdx = -1
for ($i = 0; $i -lt $lines.Count; $i++) {
    if ($lines[$i] -match 'import CitySearch from') {
        $citySearchIdx = $i
        break
    }
}

if ($citySearchIdx -lt 0) {
    Write-Host "ERROR: Could not find CitySearch import line"
    exit 1
}

Write-Host "Found CitySearch import at line $($citySearchIdx + 1)"

# Build new array with import inserted
$newLines = [System.Collections.Generic.List[string]]::new()
for ($i = 0; $i -le $citySearchIdx; $i++) {
    $newLines.Add($lines[$i])
}
foreach ($imp in $importInsert) {
    $newLines.Add($imp)
}
for ($i = $citySearchIdx + 1; $i -lt $lines.Count; $i++) {
    $newLines.Add($imp)
}

# Wait - we need to be more careful. Let's rebuild properly:
$newLines = [System.Collections.Generic.List[string]]::new()
for ($i = 0; $i -le $citySearchIdx; $i++) {
    $newLines.Add($lines[$i])
}
foreach ($imp in $importInsert) {
    $newLines.Add($imp)
}
for ($i = $citySearchIdx + 1; $i -lt $lines.Count; $i++) {
    $newLines.Add($lines[$i])
}

$lines = $newLines.ToArray()
Write-Host "After import insertion: $($lines.Count) lines"

# ═══════════════════════════════════════════════════════════════
# STEP 2: Find the section boundaries (after import shift, +2 lines)
# ═══════════════════════════════════════════════════════════════
$startIdx = -1
$endIdx = -1

for ($i = 0; $i -lt $lines.Count; $i++) {
    if ($lines[$i] -match 'SEC 1: EXECUTIVE SUMMARY') {
        $startIdx = $i
        Write-Host "Found SEC 1 start at line $($i + 1)"
        break
    }
}

# Find the closing </div> that matches the report-preview container
# It's the line with just "        </div>" before "      )}"
for ($i = $lines.Count - 1; $i -gt $startIdx; $i++) {
    # Look for the conclusion div ending followed by </div> (closing report-preview)
    if ($lines[$i] -match '^\s+</div>\s*$' -and $i -gt $startIdx) {
        # Check if next line is ")}"
        if ($i + 1 -lt $lines.Count -and $lines[$i + 1] -match '^\s*\)\}\s*$') {
            $endIdx = $i
            Write-Host "Found report-preview closing </div> at line $($i + 1)"
            break
        }
    }
}

# Alternative: search forward from startIdx for the pattern
if ($endIdx -lt 0) {
    # Find from end: look for the pattern "        </div>" followed by "      )}"
    for ($i = $lines.Count - 1; $i -gt $startIdx; $i--) {
        if ($lines[$i].Trim() -eq '</div>' -and ($i + 1) -lt $lines.Count -and $lines[$i+1].Trim() -match '^\)\}') {
            $endIdx = $i
            Write-Host "Found report-preview closing </div> at line $($i + 1) (reverse search)"
            break
        }
    }
}

if ($startIdx -lt 0 -or $endIdx -lt 0) {
    Write-Host "ERROR: Could not find section boundaries. Start=$startIdx, End=$endIdx"
    exit 1
}

Write-Host "Replacing lines $($startIdx + 1) to $($endIdx + 1) (0-indexed: $startIdx to $endIdx)"

# ═══════════════════════════════════════════════════════════════
# STEP 3: Build the replacement sections
# ═══════════════════════════════════════════════════════════════
$replacement = @'
          {/* SEC 1: EXECUTIVE SUMMARY */}
          <div className="glassmorphism p-5 rounded-xl"><SectionHeader num="01" title="Executive Summary" sub="AI-Generated Overview" />
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3">
              {[
                { l: "GW Status", v: gwSustainability, u: "/100" },
                { l: "Climate", v: 100 - climateRisk, u: "/100" },
                { l: "Recharge", v: rechargeScore, u: "/100" },
                { l: "Drought Risk", v: 100 - droughtRisk, u: "/100" },
                { l: "Aquifer Health", v: ahi, u: "/100" },
                { l: "Water Security", v: waterSecurity, u: "/100" }
              ].map((s, i) => (
                <div key={i} className={`p-3 rounded-xl border text-center ${scoreBg(s.v)}`}>
                  <div className="text-[8px] text-slate-500 uppercase font-bold">{s.l}</div>
                  <span className={`text-xl font-extrabold font-mono ${scoreColor(s.v)}`}>{s.v}</span><span className="text-[9px] text-slate-500">{s.u}</span>
                </div>
              ))}
            </div>
            <div className="mt-4 p-4 rounded-xl bg-emerald-500/5 border border-emerald-500/10">
              <div className="flex items-center gap-2 mb-2"><Target className="w-4 h-4 text-emerald-400" /><span className="text-sm font-bold text-white">Overall HIGDSS Score</span></div>
              <div className="flex items-center gap-4"><span className={`text-4xl font-extrabold font-mono ${scoreColor(overallHIGDSS)}`}>{overallHIGDSS}/100</span>
                <p className="text-xs text-slate-400 leading-relaxed flex-1">Comprehensive hydrological intelligence score for {city}, {state} integrating groundwater sustainability, climate risk, recharge capacity, drought vulnerability, and aquifer health from {[nasa.loaded, smap.loaded, grace.loaded, gee.loaded].filter(Boolean).length} satellite sources.</p>
              </div>
            </div>
          </div>

          {/* SEC 2: STUDY AREA + MAP */}
          <div className="glassmorphism p-5 rounded-xl"><SectionHeader num="02" title="Study Area & Location Intelligence" />
            <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
              {[{ l: "City", v: city }, { l: "State", v: state }, { l: "Latitude", v: `${lat.toFixed(4)}°N` }, { l: "Longitude", v: `${lon.toFixed(4)}°E` }, { l: "Station", v: currentStation?.station_id || "GW016" },
                { l: "Country", v: "India" }, { l: "Aquifer Type", v: "Alluvial/Hard Rock" }, { l: "Drainage Basin", v: "Sabarmati" }, { l: "Elevation", v: "~53m ASL" }, { l: "GW Level", v: `${latestReading.water_level.toFixed(2)}m` }
              ].map((p, i) => (
                <div key={i} className="p-2.5 rounded-lg bg-white/[0.02] border border-white/5"><span className="text-[8px] text-slate-500 uppercase block">{p.l}</span><span className="text-xs font-bold text-white">{p.v}</span></div>
              ))}
            </div>
            <div className="mt-3"><ReportMapPanel center={[lat, lon]} mode="studyArea" data={{}} cityName={city} /></div>
          </div>

          {/* SEC 3: DATA SOURCES */}
          <div className="glassmorphism p-5 rounded-xl"><SectionHeader num="03" title="Satellite Data Sources Used" />
            <div className="overflow-x-auto"><table className="w-full text-left text-xs border-collapse"><thead><tr className="border-b border-white/10 text-[10px] text-slate-500 uppercase font-bold"><th className="pb-2">Source</th><th className="pb-2">Parameters</th><th className="pb-2 text-center">Status</th></tr></thead><tbody className="divide-y divide-white/5">
              {[
                { s: "NASA POWER", p: "Temperature, Rainfall, Humidity, Wind, Solar", st: nasa.loaded },
                { s: "NASA SMAP", p: "Surface + Root Zone Soil Moisture", st: smap.loaded },
                { s: "NASA GRACE-FO", p: "GW Storage, TWS", st: grace.loaded },
                { s: "Google Earth Engine", p: "NDVI, LST, Surface Water, ET, LULC", st: gee.loaded },
                { s: "ISRO Bhuvan", p: "Land Cover, Watershed, Reservoir, INSAT", st: false },
                { s: "Future IoT", p: "GW Probe, Rain Gauge, pH, TDS, Flow, Weather", st: false }
              ].map((d, i) => (
                <tr key={i}><td className="py-2 text-white font-bold">{d.s}</td><td className="py-2 text-slate-400">{d.p}</td><td className="py-2 text-center">{d.st ? <span className="text-green-400 text-[10px] font-bold flex items-center justify-center gap-1"><span className="w-1.5 h-1.5 bg-green-500 rounded-full animate-pulse" /> Live</span> : <span className="text-amber-400 text-[10px]">Simulated</span>}</td></tr>
              ))}
            </tbody></table></div>
          </div>

          {/* SEC 4: CLIMATE INTELLIGENCE + GRAPH */}
          <div className="glassmorphism p-5 rounded-xl"><SectionHeader num="04" title="Climate Intelligence" sub="NASA POWER" />
            <div className="grid grid-cols-5 gap-2 mb-4">
              {[{ l: "Temp", v: `${nasa.temp.toFixed(1)}°C`, icon: Thermometer }, { l: "Rain", v: `${nasa.rain.toFixed(1)} mm`, icon: CloudRain }, { l: "Humidity", v: `${nasa.humidity}%`, icon: Droplets }, { l: "Wind", v: `${nasa.wind.toFixed(1)} km/h`, icon: Wind }, { l: "Solar", v: `${nasa.solar.toFixed(0)} W/m²`, icon: Zap }].map((c, i) => { const I = c.icon; return <div key={i} className="p-2 rounded-lg bg-white/[0.02] border border-white/5 text-center"><I className="w-3.5 h-3.5 text-blue-400 mx-auto mb-1" /><div className="text-[8px] text-slate-500">{c.l}</div><div className="text-xs font-bold text-white">{c.v}</div></div>; })}
            </div>
            <div className="h-56" data-chart="climate"><ResponsiveContainer width="100%" height="100%"><AreaChart data={climateData} margin={{ top: 5, right: 15, left: -15, bottom: 0 }}><CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.03)" /><XAxis dataKey="month" stroke="#94A3B8" fontSize={9} /><YAxis stroke="#94A3B8" fontSize={9} /><Tooltip contentStyle={{ backgroundColor: "#020817", border: "1px solid rgba(255,255,255,0.1)", borderRadius: "8px", fontSize: "11px" }} /><Area type="monotone" dataKey="rain" stroke="#3B82F6" fill="#3B82F6" fillOpacity={0.1} name="Rainfall (mm)" /><Area type="monotone" dataKey="temp" stroke="#EF4444" fill="#EF4444" fillOpacity={0.05} name="Temp (°C)" /></AreaChart></ResponsiveContainer></div>
          </div>

          {/* SEC 5: SOIL MOISTURE + GRAPH */}
          <div className="glassmorphism p-5 rounded-xl"><SectionHeader num="05" title="Soil Moisture Intelligence" sub="NASA SMAP L4" />
            <div className="h-48" data-chart="smap"><ResponsiveContainer width="100%" height="100%"><LineChart data={smapTrend} margin={{ top: 5, right: 15, left: -15, bottom: 0 }}><CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.03)" /><XAxis dataKey="month" stroke="#94A3B8" fontSize={9} /><YAxis stroke="#94A3B8" fontSize={9} /><Tooltip contentStyle={{ backgroundColor: "#020817", border: "1px solid rgba(255,255,255,0.1)", borderRadius: "8px", fontSize: "11px" }} /><Line type="monotone" dataKey="surface" stroke="#06B6D4" strokeWidth={2} name="Surface (%)" dot={{ r: 3 }} /><Line type="monotone" dataKey="rootZone" stroke="#8B5CF6" strokeWidth={2} name="Root Zone (%)" dot={false} /></LineChart></ResponsiveContainer></div>
          </div>

          {/* SEC 6: GROUNDWATER & TWS + MAP + GRAPH */}
          <div className="glassmorphism p-5 rounded-xl"><SectionHeader num="06" title="Groundwater & Terrestrial Water Storage" sub="NASA GRACE-FO" />
            <div className="h-48" data-chart="grace"><ResponsiveContainer width="100%" height="100%"><AreaChart data={graceTrend} margin={{ top: 5, right: 15, left: -15, bottom: 0 }}><CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.03)" /><XAxis dataKey="month" stroke="#94A3B8" fontSize={9} /><YAxis stroke="#94A3B8" fontSize={9} /><Tooltip contentStyle={{ backgroundColor: "#020817", border: "1px solid rgba(255,255,255,0.1)", borderRadius: "8px", fontSize: "11px" }} /><Area type="monotone" dataKey="gwStorage" stroke="#8B5CF6" fill="#8B5CF6" fillOpacity={0.1} name="GW Storage (cm)" /><Area type="monotone" dataKey="tws" stroke="#06B6D4" fill="#06B6D4" fillOpacity={0.05} name="TWS (cm)" /></AreaChart></ResponsiveContainer></div>
            <div className="mt-3"><ReportMapPanel center={[lat, lon]} mode="groundwaterStorage" data={{ gwStorage: grace.gwStorage }} cityName={city} /></div>
          </div>

          {/* SEC 8-11: GEE INTELLIGENCE */}
          <div className="glassmorphism p-5 rounded-xl"><SectionHeader num="08-11" title="NDVI, LST, ET & Surface Water Intelligence" sub="Google Earth Engine" />
            <div className="h-48" data-chart="gee"><ResponsiveContainer width="100%" height="100%"><LineChart data={ndviTrend} margin={{ top: 5, right: 15, left: -15, bottom: 0 }}><CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.03)" /><XAxis dataKey="month" stroke="#94A3B8" fontSize={9} /><YAxis stroke="#94A3B8" fontSize={9} /><Tooltip contentStyle={{ backgroundColor: "#020817", border: "1px solid rgba(255,255,255,0.1)", borderRadius: "8px", fontSize: "11px" }} /><Line type="monotone" dataKey="ndvi" stroke="#10B981" strokeWidth={2} name="NDVI" dot={{ r: 3 }} /><Line type="monotone" dataKey="et" stroke="#F59E0B" strokeWidth={2} name="ET (mm/day)" dot={false} /></LineChart></ResponsiveContainer></div>
          </div>

          {/* SEC 12: LULC */}
          <div className="glassmorphism p-5 rounded-xl"><SectionHeader num="12" title="Land Use / Land Cover Analysis" sub="ESA WorldCover via GEE" />
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="h-52" data-chart="lulc"><ResponsiveContainer width="100%" height="100%"><PieChart><Pie data={lulcData} dataKey="value" nameKey="name" cx="50%" cy="50%" outerRadius={80} innerRadius={35} paddingAngle={3} label={({ name, value }: { name: string; value: number }) => `${name}: ${value}%`}>{lulcData.map((d, i) => (<Cell key={i} fill={d.color} />))}</Pie><Tooltip contentStyle={{ backgroundColor: "#020817", border: "1px solid rgba(255,255,255,0.1)", borderRadius: "8px", fontSize: "11px" }} /></PieChart></ResponsiveContainer></div>
              <div className="space-y-2">{lulcData.map((d, i) => (<div key={i} className="flex items-center justify-between py-1"><div className="flex items-center gap-2"><span className="w-3 h-3 rounded-sm" style={{ backgroundColor: d.color }} /><span className="text-xs text-slate-300">{d.name}</span></div><span className="text-sm font-bold text-white font-mono">{d.value}%</span></div>))}</div>
            </div>
          </div>

          {/* SEC 13: AQUIFER HEALTH ASSESSMENT */}
          <div className="glassmorphism p-5 rounded-xl"><SectionHeader num="13" title="Aquifer Health Index (AHI) Assessment" sub="Composite Multi-Source Analysis" />
            <div className="flex items-center gap-6 mb-5">
              <div className={`p-5 rounded-2xl border text-center min-w-[120px] ${scoreBg(ahiScore)}`}>
                <div className="text-[9px] text-slate-500 uppercase font-bold tracking-wider">AHI Score</div>
                <span className={`text-5xl font-extrabold font-mono ${scoreColor(ahiScore)}`}>{ahiScore}</span><span className="text-sm text-slate-500">/100</span>
                <div className={`text-xs font-bold mt-1 ${scoreColor(ahiScore)}`}>{ahiStatus}</div>
              </div>
              <div className="flex-1">
                <p className="text-xs text-slate-400 leading-relaxed">The Aquifer Health Index integrates groundwater storage stability, soil moisture conditions, recharge capacity, drought resilience, surface water availability, and water security into a single composite metric for {city}, {state}.</p>
              </div>
            </div>
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3 mb-5">
              {ahiDashboard.map((d, i) => (
                <div key={i} className={`p-3 rounded-xl border text-center ${scoreBg(d.score)}`}>
                  <div className="text-[8px] text-slate-500 uppercase font-bold">{d.label}</div>
                  <span className={`text-xl font-extrabold font-mono ${scoreColor(d.score)}`}>{d.score}</span>
                  <div className="text-[7px] text-slate-600 mt-0.5">Weight: {d.weight}</div>
                </div>
              ))}
            </div>
            <div className="overflow-x-auto mb-5"><table className="w-full text-left text-xs border-collapse"><thead><tr className="border-b border-white/10 text-[10px] text-slate-500 uppercase font-bold"><th className="pb-2">Sustainability Indicator</th><th className="pb-2 text-center">Score</th><th className="pb-2 text-right">Status</th></tr></thead><tbody className="divide-y divide-white/5">
              {ahiSustainability.map((s, i) => (
                <tr key={i}><td className="py-2 text-white font-bold">{s.indicator}</td><td className="py-2 text-center"><span className={`font-mono font-bold ${scoreColor(s.score)}`}>{s.score}/100</span></td><td className={`py-2 text-right font-bold ${s.status === "Stable" || s.status === "Adequate" || s.status === "Secure" || s.status === "Excellent" || s.status === "Healthy" ? "text-green-400" : "text-yellow-400"}`}>{s.status}</td></tr>
              ))}
            </tbody></table></div>
            <div className="h-48" data-chart="ahi"><ResponsiveContainer width="100%" height="100%"><LineChart data={ahiTrend} margin={{ top: 5, right: 15, left: -15, bottom: 0 }}><CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.03)" /><XAxis dataKey="month" stroke="#94A3B8" fontSize={9} /><YAxis stroke="#94A3B8" fontSize={9} domain={[0, 100]} /><Tooltip contentStyle={{ backgroundColor: "#020817", border: "1px solid rgba(255,255,255,0.1)", borderRadius: "8px", fontSize: "11px" }} /><Line type="monotone" dataKey="ahi" stroke="#10B981" strokeWidth={2} name="AHI Score" dot={{ r: 3, fill: "#10B981" }} /></LineChart></ResponsiveContainer></div>
            <div className="mt-4 p-3 rounded-xl bg-blue-500/5 border border-blue-500/10">
              <p className="text-[11px] text-slate-300 leading-relaxed"><strong className="text-blue-400">AI Interpretation:</strong> The aquifer health index of <strong className={scoreColor(ahiScore)}>{ahiScore}/100 ({ahiStatus})</strong> for {city} indicates {ahiScore >= 60 ? "generally healthy aquifer conditions with adequate recharge and storage stability" : ahiScore >= 40 ? "moderate stress on aquifer systems requiring enhanced monitoring and recharge interventions" : "critical aquifer stress with declining storage and insufficient recharge — immediate intervention recommended"}.</p>
            </div>
          </div>

          {/* SEC 14: MAR RECOMMENDATIONS + MAP */}
          <div className="glassmorphism p-5 rounded-xl"><SectionHeader num="14" title="Managed Aquifer Recharge (MAR) Recommendations" />
            <div className="overflow-x-auto"><table className="w-full text-left text-xs border-collapse"><thead><tr className="border-b border-white/10 text-[10px] text-slate-500 uppercase font-bold"><th className="pb-2">Structure</th><th className="pb-2">Cost</th><th className="pb-2">Recharge Gain</th><th className="pb-2">ROI</th><th className="pb-2">Priority</th></tr></thead><tbody className="divide-y divide-white/5">
              {marStructures.map((s, i) => (<tr key={i}><td className="py-2 text-white font-bold">{s.structure}</td><td className="py-2 text-slate-300">{s.cost}</td><td className="py-2 text-green-400 font-mono">{s.rechargeGain}</td><td className="py-2 text-cyan-400 font-mono">{s.roi}</td><td className={`py-2 font-bold ${s.priority === "High" ? "text-green-400" : s.priority === "Medium" ? "text-yellow-400" : "text-slate-400"}`}>{s.priority}</td></tr>))}
            </tbody></table></div>
            <div className="mt-3"><ReportMapPanel center={[lat, lon]} mode="marSuitability" data={{}} cityName={city} /></div>
          </div>

          {/* SEC 15: RECHARGE POTENTIAL + MAP + TABLE */}
          <div className="glassmorphism p-5 rounded-xl"><SectionHeader num="15" title="Recharge Potential Zone Analysis" sub="NASA SMAP + GEE DEM + POWER" />
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-4">
              {[{ l: "Slope Score", v: `${slopeScore}/100`, c: slopeScore > 60 ? "text-green-400" : "text-yellow-400" }, { l: "Drainage Density", v: `${drainageDensity} km/km\u00b2`, c: "text-cyan-400" }, { l: "Flow Accumulation", v: `${flowAccumulation}`, c: "text-blue-400" }, { l: "Annual Recharge", v: `${annualRecharge} MCM`, c: "text-emerald-400" }].map((s, i) => (
                <div key={i} className="p-3 rounded-lg bg-white/[0.02] border border-white/5 text-center"><div className="text-[8px] text-slate-500 uppercase">{s.l}</div><div className={`text-lg font-bold font-mono ${s.c}`}>{s.v}</div></div>
              ))}
            </div>
            <div className="overflow-x-auto"><table className="w-full text-left text-xs border-collapse"><thead><tr className="border-b border-white/10 text-[10px] text-slate-500 uppercase font-bold"><th className="pb-2">Zone</th><th className="pb-2">Score</th><th className="pb-2 text-right">Area (%)</th><th className="pb-2">Criteria</th></tr></thead><tbody className="divide-y divide-white/5">
              {rechargeZones.map((z, i) => (<tr key={i}><td className={`py-2 font-bold ${z.zone === "Very High" || z.zone === "High" ? "text-green-400" : z.zone === "Moderate" ? "text-yellow-400" : "text-rose-400"}`}>{z.zone}</td><td className="py-2 text-slate-300 font-mono">{z.score}</td><td className="py-2 text-right font-mono text-white">{z.area}%</td><td className="py-2 text-slate-400 text-[10px]">{z.criteria}</td></tr>))}
            </tbody></table></div>
            <div className="mt-3"><ReportMapPanel center={[lat, lon]} mode="rechargePotential" data={{ rechargeZones }} cityName={city} /></div>
          </div>

          {/* SEC 16: WATERSHED ANALYSIS + MAP + TABLE */}
          <div className="glassmorphism p-5 rounded-xl"><SectionHeader num="16" title="Watershed Analysis" sub="HydroSHEDS + SRTM DEM + GEE" />
            <div className="overflow-x-auto"><table className="w-full text-left text-xs border-collapse"><thead><tr className="border-b border-white/10 text-[10px] text-slate-500 uppercase font-bold"><th className="pb-2">Parameter</th><th className="pb-2 text-right">Value</th><th className="pb-2">Source</th></tr></thead><tbody className="divide-y divide-white/5">
              {watershedStats.map((w, i) => (<tr key={i}><td className="py-2 text-white font-bold">{w.param}</td><td className="py-2 text-right font-mono text-cyan-400">{w.value}</td><td className="py-2 text-slate-400 text-[10px]">{w.source}</td></tr>))}
            </tbody></table></div>
            <div className="mt-3"><ReportMapPanel center={[lat, lon]} mode="watershed" data={{}} cityName={city} /></div>
          </div>

          {/* SEC 17: INSAT RAINFALL + GRAPH */}
          <div className="glassmorphism p-5 rounded-xl"><SectionHeader num="17" title="INSAT Rainfall Analysis" sub="INSAT-3D/3DR + MOSDAC + NASA POWER" />
            <div className="grid grid-cols-2 md:grid-cols-5 gap-3 mb-4">
              {[{ l: "Daily", v: `${dailyRainfall} mm` }, { l: "Monthly", v: `${monthlyRainfall} mm` }, { l: "Seasonal", v: `${seasonalRainfall} mm` }, { l: "Monsoon", v: `${monsoonRainfall} mm` }, { l: "Departure", v: `${rainfallDeparture > 0 ? "+" : ""}${rainfallDeparture}%` }].map((s, i) => (
                <div key={i} className={`p-3 rounded-lg border text-center ${i === 4 ? (rainfallDeparture > 0 ? "bg-green-500/10 border-green-500/20" : "bg-rose-500/10 border-rose-500/20") : "bg-white/[0.02] border-white/5"}`}><div className="text-[8px] text-slate-500 uppercase">{s.l}</div><div className={`text-lg font-bold font-mono ${i === 4 ? (rainfallDeparture > 0 ? "text-green-400" : "text-rose-400") : "text-white"}`}>{s.v}</div></div>
              ))}
            </div>
            <div className="h-52" data-chart="rainfall_insat"><ResponsiveContainer width="100%" height="100%"><BarChart data={insatRainfallTrend} margin={{ top: 5, right: 10, left: -15, bottom: 0 }}><CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.03)" /><XAxis dataKey="month" stroke="#94A3B8" fontSize={9} /><YAxis stroke="#94A3B8" fontSize={9} /><Tooltip contentStyle={{ backgroundColor: "#020817", border: "1px solid rgba(255,255,255,0.1)", borderRadius: "8px", fontSize: "11px" }} /><Bar dataKey="monthly" fill="#3B82F6" radius={[3, 3, 0, 0]} name="Monthly (mm)" /></BarChart></ResponsiveContainer></div>
          </div>

          {/* SEC 18: RESERVOIR MONITORING + GRAPH */}
          <div className="glassmorphism p-5 rounded-xl"><SectionHeader num="18" title="Reservoir Monitoring Analysis" sub="ISRO Bhuvan + WRIS + JRC Surface Water" />
            <div className="grid grid-cols-2 md:grid-cols-5 gap-3 mb-4">
              {[{ l: "Capacity", v: `${reservoirCapacity} MCM`, c: "text-blue-400" }, { l: "Current Storage", v: `${currentStorage} MCM`, c: "text-cyan-400" }, { l: "Utilization", v: `${capacityUtil}%`, c: capacityUtil > 60 ? "text-green-400" : capacityUtil > 40 ? "text-yellow-400" : "text-rose-400" }, { l: "Water Spread", v: `${waterSpreadArea} km\u00b2`, c: "text-teal-400" }, { l: "Status", v: reservoirStatus, c: reservoirStatus === "Full" ? "text-green-400" : reservoirStatus === "Normal" ? "text-emerald-400" : reservoirStatus === "Moderate" ? "text-yellow-400" : "text-rose-400" }].map((s, i) => (
                <div key={i} className="p-3 rounded-lg bg-white/[0.02] border border-white/5 text-center"><div className="text-[8px] text-slate-500 uppercase">{s.l}</div><div className={`text-lg font-bold font-mono ${s.c}`}>{s.v}</div></div>
              ))}
            </div>
            <div className="h-52" data-chart="reservoir"><ResponsiveContainer width="100%" height="100%"><AreaChart data={reservoirTrend} margin={{ top: 5, right: 10, left: -15, bottom: 0 }}><CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.03)" /><XAxis dataKey="month" stroke="#94A3B8" fontSize={9} /><YAxis stroke="#94A3B8" fontSize={9} /><Tooltip contentStyle={{ backgroundColor: "#020817", border: "1px solid rgba(255,255,255,0.1)", borderRadius: "8px", fontSize: "11px" }} /><Area type="monotone" dataKey="capacity" fill="#3B82F640" stroke="#3B82F6" strokeWidth={1} strokeDasharray="5 5" name="Capacity (MCM)" /><Area type="monotone" dataKey="storage" fill="#14B8A630" stroke="#14B8A6" strokeWidth={2} name="Storage (MCM)" /></AreaChart></ResponsiveContainer></div>
          </div>

          {/* SEC 19: DROUGHT INTELLIGENCE + MAP (ENHANCED) */}
          <div className="glassmorphism p-5 rounded-xl"><SectionHeader num="19" title="Drought Intelligence Assessment" sub="SPI + SMAP + GRACE + NASA POWER" />
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-5">
              {[{ l: "SPI", v: spi.toFixed(2), c: spi > 0 ? "text-green-400" : spi > -1 ? "text-yellow-400" : "text-rose-400" }, { l: "Severity", v: droughtSeverity, c: droughtSeverity === "Extreme" || droughtSeverity === "Severe" ? "text-rose-400" : droughtSeverity === "Moderate" ? "text-yellow-400" : "text-green-400" }, { l: "Duration", v: droughtDuration > 0 ? `${droughtDuration} mo` : "N/A", c: droughtDuration > 6 ? "text-rose-400" : "text-slate-300" }, { l: "Impact Score", v: `${droughtImpact}/100`, c: droughtImpact > 60 ? "text-rose-400" : droughtImpact > 35 ? "text-yellow-400" : "text-green-400" }].map((s, i) => (
                <div key={i} className="p-3 rounded-lg bg-white/[0.02] border border-white/5 text-center"><div className="text-[8px] text-slate-500 uppercase">{s.l}</div><div className={`text-lg font-bold font-mono ${s.c}`}>{s.v}</div></div>
              ))}
            </div>
            <div className="overflow-x-auto mb-5"><table className="w-full text-left text-xs border-collapse"><thead><tr className="border-b border-white/10 text-[10px] text-slate-500 uppercase font-bold"><th className="pb-2">Indicator</th><th className="pb-2 text-center">Value</th><th className="pb-2 text-right">Status</th></tr></thead><tbody className="divide-y divide-white/5">
              {droughtIndicators.map((d, i) => (
                <tr key={i}><td className="py-2 text-white font-bold">{d.param}</td><td className="py-2 text-center font-mono text-slate-300">{d.value}</td><td className={`py-2 text-right font-bold ${d.status === "Normal" || d.status === "Healthy" || d.status === "Low" ? "text-green-400" : d.status === "Watch" || d.status === "Moderate" ? "text-yellow-400" : "text-rose-400"}`}>{d.status}</td></tr>
              ))}
            </tbody></table></div>
            <div className="h-48 mb-5" data-chart="spi"><ResponsiveContainer width="100%" height="100%"><AreaChart data={spiTrend} margin={{ top: 5, right: 15, left: -15, bottom: 0 }}><CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.03)" /><XAxis dataKey="month" stroke="#94A3B8" fontSize={9} /><YAxis stroke="#94A3B8" fontSize={9} /><Tooltip contentStyle={{ backgroundColor: "#020817", border: "1px solid rgba(255,255,255,0.1)", borderRadius: "8px", fontSize: "11px" }} /><Area type="monotone" dataKey="spi" stroke="#F59E0B" fill="#F59E0B" fillOpacity={0.1} name="SPI" /></AreaChart></ResponsiveContainer></div>
            <div className="p-3 rounded-xl bg-amber-500/5 border border-amber-500/10 mb-4">
              <p className="text-[11px] text-slate-300 leading-relaxed"><strong className="text-amber-400">AI Drought Interpretation:</strong> {droughtInterpretation}</p>
            </div>
            <div className="mt-3"><ReportMapPanel center={[lat, lon]} mode="droughtRisk" data={{ spi }} cityName={city} /></div>
          </div>

          {/* SEC 20: GW PREDICTION + FORECAST CURVE */}
          <div className="glassmorphism p-5 rounded-xl"><SectionHeader num="20" title="Groundwater Prediction — AI Models" sub="LSTM, Random Forest, XGBoost, Hybrid" />
            <div className="overflow-x-auto"><table className="w-full text-left text-xs border-collapse"><thead><tr className="border-b border-white/10 text-[10px] text-slate-500 uppercase font-bold"><th className="pb-2">Horizon</th><th className="pb-2 text-right">LSTM</th><th className="pb-2 text-right">Random Forest</th><th className="pb-2 text-right">XGBoost</th><th className="pb-2 text-right">Hybrid</th></tr></thead><tbody className="divide-y divide-white/5">
              {gwPredictions.map((p, i) => (<tr key={i}><td className="py-2 text-white font-bold">{p.horizon}</td><td className="py-2 text-right font-mono text-slate-300">{p.lstm}m</td><td className="py-2 text-right font-mono text-slate-300">{p.rf}m</td><td className="py-2 text-right font-mono text-slate-300">{p.xgb}m</td><td className="py-2 text-right font-mono text-green-400 font-bold">{p.hybrid}m</td></tr>))}
            </tbody></table></div>
            <div className="grid grid-cols-4 gap-2 mt-3">{[{ m: "LSTM", r: "0.96", rmse: "0.24" }, { m: "RF", r: "0.91", rmse: "0.45" }, { m: "XGBoost", r: "0.94", rmse: "0.32" }, { m: "Hybrid", r: "0.98", rmse: "0.14" }].map((m, i) => (<div key={i} className={`p-2 rounded-lg border text-center ${m.m === "Hybrid" ? "bg-green-500/10 border-green-500/20" : "bg-white/[0.02] border-white/5"}`}><div className="text-[8px] text-slate-500">{m.m}</div><div className={`text-sm font-bold font-mono ${m.m === "Hybrid" ? "text-green-400" : "text-white"}`}>R²={m.r}</div><div className="text-[8px] text-slate-500">RMSE={m.rmse}m</div></div>))}</div>
            <div className="h-52 mt-5" data-chart="forecast"><ResponsiveContainer width="100%" height="100%"><AreaChart data={forecastCurve} margin={{ top: 5, right: 15, left: -15, bottom: 0 }}><CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.03)" /><XAxis dataKey="label" stroke="#94A3B8" fontSize={9} /><YAxis stroke="#94A3B8" fontSize={9} reversed /><Tooltip contentStyle={{ backgroundColor: "#020817", border: "1px solid rgba(255,255,255,0.1)", borderRadius: "8px", fontSize: "11px" }} /><Area type="monotone" dataKey="upper" stroke="transparent" fill="#8B5CF6" fillOpacity={0.08} name="Upper CI" /><Area type="monotone" dataKey="lower" stroke="transparent" fill="#8B5CF6" fillOpacity={0.08} name="Lower CI" /><Area type="monotone" dataKey="depth" stroke="#8B5CF6" fill="#8B5CF6" fillOpacity={0.15} strokeWidth={2} name="Predicted Depth (m)" /></AreaChart></ResponsiveContainer></div>
          </div>

          {/* SEC 21: AI FINDINGS */}
          <div className="glassmorphism p-5 rounded-xl"><SectionHeader num="21" title={`AI Scientist Findings — ${aiFindings.length} Findings`} sub="Auto-generated from satellite data analysis" />
            <div className="space-y-2 max-h-[400px] overflow-y-auto pr-1">
              {aiFindings.map((f, i) => (
                <div key={i} className="flex items-start gap-2 p-2 rounded-lg bg-white/[0.02] border border-white/5">
                  <span className="text-[10px] font-bold text-emerald-400 bg-emerald-500/10 border border-emerald-500/20 px-1.5 py-0.5 rounded shrink-0">{i + 1}</span>
                  <p className="text-[11px] text-slate-300 leading-relaxed">{f}</p>
                </div>
              ))}
            </div>
          </div>

          {/* SEC 22: RECOMMENDATIONS */}
          <div className="glassmorphism p-5 rounded-xl"><SectionHeader num="22" title="Recommendations — Tiered Action Plan" />
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {[
                { label: "Immediate (0-30 Days)", items: recommendations.immediate, color: "text-rose-400", bg: "bg-rose-500/10 border-rose-500/20" },
                { label: "Short-Term (1-6 Months)", items: recommendations.shortTerm, color: "text-orange-400", bg: "bg-orange-500/10 border-orange-500/20" },
                { label: "Medium-Term (6-24 Months)", items: recommendations.mediumTerm, color: "text-yellow-400", bg: "bg-yellow-500/10 border-yellow-500/20" },
                { label: "Long-Term (2-10 Years)", items: recommendations.longTerm, color: "text-green-400", bg: "bg-green-500/10 border-green-500/20" }
              ].map((tier, i) => (
                <div key={i} className={`p-4 rounded-xl border ${tier.bg} space-y-2`}>
                  <h4 className={`text-xs font-bold ${tier.color}`}>{tier.label}</h4>
                  {tier.items.map((r, j) => (<div key={j} className="flex items-start gap-1.5 py-0.5"><CheckCircle className={`w-3 h-3 ${tier.color} shrink-0 mt-0.5`} /><span className="text-[10px] text-slate-300">{r}</span></div>))}
                </div>
              ))}
            </div>
          </div>

          {/* SEC 23: RISK ASSESSMENT + COMPOSITE RISK MAP + RADAR */}
          <div className="glassmorphism p-5 rounded-xl"><SectionHeader num="23" title="Risk Assessment — HIGDSS Composite Scores" />
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              <div className="lg:col-span-4 flex flex-col items-center justify-center">
                <div className="relative w-32 h-32 flex items-center justify-center">
                  <svg viewBox="0 0 100 100" className="w-full h-full transform -rotate-90"><circle cx="50" cy="50" r="40" fill="none" stroke="rgba(255,255,255,0.04)" strokeWidth="10" /><circle cx="50" cy="50" r="40" fill="none" stroke={overallHIGDSS >= 60 ? "#22C55E" : overallHIGDSS >= 40 ? "#EAB308" : "#EF4444"} strokeWidth="10" strokeDasharray={`${(overallHIGDSS / 100) * 251.2} 251.2`} strokeLinecap="round" /></svg>
                  <div className="absolute flex flex-col items-center"><span className={`text-3xl font-extrabold font-mono ${scoreColor(overallHIGDSS)}`}>{overallHIGDSS}</span><span className="text-[7px] text-slate-500 uppercase tracking-widest">HIGDSS</span></div>
                </div>
              </div>
              <div className="lg:col-span-8">
                <div className="h-52" data-chart="radar"><ResponsiveContainer width="100%" height="100%"><RadarChart data={[{ subject: "GW Sustain", score: gwSustainability }, { subject: "Recharge", score: rechargeScore }, { subject: "Water Sec", score: waterSecurity }, { subject: "Climate", score: 100 - climateRisk }, { subject: "Drought", score: 100 - droughtRisk }, { subject: "Aquifer", score: ahi }]}><PolarGrid stroke="rgba(255,255,255,0.05)" /><PolarAngleAxis dataKey="subject" tick={{ fill: "#94A3B8", fontSize: 9 }} /><PolarRadiusAxis domain={[0, 100]} tick={false} /><Radar dataKey="score" stroke="#10B981" fill="#10B981" fillOpacity={0.15} strokeWidth={2} /></RadarChart></ResponsiveContainer></div>
              </div>
            </div>
            <div className="mt-3"><ReportMapPanel center={[lat, lon]} mode="compositeRisk" data={{ overallRisk: overallHIGDSS }} cityName={city} /></div>
          </div>

          {/* SEC 24: IoT READINESS */}
          <div className="glassmorphism p-5 rounded-xl"><SectionHeader num="24" title="Future IoT Readiness" />
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2">
              {[{ n: "GW Probe" }, { n: "Rain Gauge" }, { n: "pH Sensor" }, { n: "TDS Sensor" }, { n: "Flow Meter" }, { n: "Weather Stn" }].map((s, i) => (
                <div key={i} className="p-2 rounded-lg border border-slate-700/50 bg-white/[0.015] text-center"><div className="text-[10px] font-bold text-white">{s.n}</div><div className="flex items-center justify-center gap-1 mt-1"><span className="w-1.5 h-1.5 rounded-full bg-amber-500/50 animate-pulse" /><span className="text-[7px] font-bold text-amber-400">PLANNED</span></div></div>
              ))}
            </div>
          </div>

          {/* CONCLUSION & REFERENCES */}
          <div className="glassmorphism p-5 rounded-xl"><SectionHeader num="25" title="Citations & References" />
            <div className="p-4 rounded-xl bg-white/[0.02] border border-white/5 space-y-1">
              {[
                "NASA POWER — Prediction Of Worldwide Energy Resources (power.larc.nasa.gov)",
                "NASA SMAP — Soil Moisture Active Passive Mission (smap.jpl.nasa.gov)",
                "NASA GRACE-FO — Gravity Recovery and Climate Experiment Follow-On (grace.jpl.nasa.gov)",
                "Google Earth Engine — Planetary-scale geospatial analysis (earthengine.google.com)",
                "ISRO Bhuvan — Indian Geo-Platform (bhuvan.nrsc.gov.in)",
                "Central Ground Water Board (CGWB) — cgwb.gov.in",
                "National Institute of Hydrology (NIH) — nihroorkee.gov.in"
              ].map((c, i) => (
                <div key={i} className="flex items-start gap-2 text-[10px] text-slate-400"><span className="text-emerald-400 font-mono">[{i + 1}]</span><span>{c}</span></div>
              ))}
            </div>
          </div>

          <div className="p-3 rounded-lg bg-emerald-500/5 border border-emerald-500/10 flex items-start gap-2">
            <Lightbulb className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
            <p className="text-[11px] text-slate-300 leading-relaxed">
              <strong className="text-emerald-400">Report Ready:</strong> This {aiFindings.length}-finding scientific report for <strong>{city}, {state}</strong> with
              Overall HIGDSS Score <strong className={scoreColor(overallHIGDSS)}>{overallHIGDSS}/100</strong> is suitable for NIH internship presentation, M.Tech/PhD thesis,
              research publications, CGWB/ISRO submissions, and government decision support.
            </p>
          </div>
'@

# ═══════════════════════════════════════════════════════════════
# STEP 4: Splice into the file
# ═══════════════════════════════════════════════════════════════
$finalLines = [System.Collections.Generic.List[string]]::new()

# Lines before the replacement section
for ($i = 0; $i -lt $startIdx; $i++) {
    $finalLines.Add($lines[$i])
}

# Add replacement content
$replacementLines = $replacement -split "`n"
foreach ($rl in $replacementLines) {
    # Normalize line endings - remove trailing CR if present
    $finalLines.Add($rl.TrimEnd("`r"))
}

# Lines after the replacement section (endIdx was the closing </div>)
for ($i = $endIdx + 1; $i -lt $lines.Count; $i++) {
    $finalLines.Add($lines[$i])
}

Write-Host "Final line count: $($finalLines.Count)"

# Write the file
[System.IO.File]::WriteAllLines($filePath, $finalLines.ToArray())
Write-Host "File written successfully!"

# Verify
$verifyLines = [System.IO.File]::ReadAllLines($filePath)
Write-Host "Verification - lines: $($verifyLines.Count)"

# Check import is present
$hasImport = $false
foreach ($line in $verifyLines) {
    if ($line -match "const ReportMapPanel = dynamic") {
        $hasImport = $true
        break
    }
}
Write-Host "Dynamic import present: $hasImport"

# Check key sections
$sections = @("SEC 1:", "SEC 2:", "SEC 13:", "SEC 14:", "SEC 19:", "SEC 20:", "SEC 23:", "SEC 24:", "SEC 25:")
foreach ($sec in $sections) {
    $found = $false
    foreach ($line in $verifyLines) {
        if ($line -match [regex]::Escape($sec)) {
            $found = $true
            break
        }
    }
    Write-Host "  $sec found: $found"
}
