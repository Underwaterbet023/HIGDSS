import React, { useState, useRef, useEffect, useCallback } from "react";
import { Search, MapPin, X, Loader2, Navigation, Check } from "lucide-react";
import { useStore } from "@/store/useStore";
import { INDIAN_PLACES } from "@/utils/indianLocations";

export default function CitySearch() {
  const { 
    stations, 
    selectedStation, 
    setSelectedStation, 
    customLocation, 
    setCustomLocation,
    fetchGeocode 
  } = useStore();
  
  const [query, setQuery] = useState("");
  const [searchResults, setSearchResults] = useState<any[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const [showDropdown, setShowDropdown] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const debounceRef = useRef<NodeJS.Timeout | null>(null);

  // Close dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setShowDropdown(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  // Debounced search
  const debouncedSearch = useCallback((searchQuery: string) => {
    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => {
      performSearch(searchQuery);
    }, 300);
  }, []);

  // Handle search when query changes
  useEffect(() => {
    if (query.trim().length > 0) {
      setIsSearching(true);
      setShowDropdown(true);
      debouncedSearch(query);
    } else {
      // Show popular Indian cities & predefined stations when empty
      const popular = INDIAN_PLACES.slice(0, 15).map(p => ({
        type: "custom" as const,
        id: `ind-${p.name}`,
        name: `${p.name}, ${p.state}`,
        latitude: p.lat,
        longitude: p.lon,
        badge: p.type
      }));
      setSearchResults(popular);
      setIsSearching(false);
    }
    return () => { if (debounceRef.current) clearTimeout(debounceRef.current); };
  }, [query, debouncedSearch]);

  const performSearch = async (searchQuery: string) => {
    setIsSearching(true);
    setShowDropdown(true);
    const qLower = searchQuery.toLowerCase().trim();

    // 1. Fast match against INDIAN_PLACES dataset
    const localMatches = INDIAN_PLACES
      .filter(p => p.name.toLowerCase().includes(qLower) || p.state.toLowerCase().includes(qLower))
      .slice(0, 8)
      .map(p => ({
        type: "custom" as const,
        id: `local-${p.name}-${p.state}`,
        name: `${p.name}, ${p.state}`,
        latitude: p.lat,
        longitude: p.lon,
        badge: p.type
      }));

    // 2. Predefined telemetry stations match
    const stationMatches = stations
      .filter(s => s.location.toLowerCase().includes(qLower))
      .map(s => ({
        type: "station" as const,
        id: s.station_id,
        name: s.location,
        latitude: s.latitude,
        longitude: s.longitude,
        badge: "Station"
      }));

    // Combine local matches & station matches immediately
    const combined = [...localMatches, ...stationMatches];
    setSearchResults(combined);

    // 3. Geocoding API for rural villages, hamlets, tehsils
    try {
      const geocodeResult = await fetchGeocode(searchQuery);
      if (geocodeResult && geocodeResult.success && geocodeResult.results?.length > 0) {
        const geocodeMatches = geocodeResult.results.map((r: any) => {
          const locType = r.type || "place";
          const badge = locType === "village" ? "Village" 
            : locType === "city" ? "City" 
            : locType === "town" ? "Town"
            : locType === "state" ? "State"
            : locType === "hamlet" ? "Hamlet"
            : locType === "suburb" ? "Rural Area"
            : locType === "administrative" ? "District"
            : "Location";
          return {
            type: "custom" as const,
            id: r.osm_id || `${r.latitude}-${r.longitude}`,
            name: r.name,
            latitude: r.latitude,
            longitude: r.longitude,
            badge
          };
        });

        // Deduplicate
        const unique = [...combined];
        for (const gm of geocodeMatches) {
          if (!unique.some(u => Math.abs(u.latitude - gm.latitude) < 0.01 && Math.abs(u.longitude - gm.longitude) < 0.01)) {
            unique.push(gm);
          }
        }
        setSearchResults(unique.slice(0, 15));
      }
    } catch (e) {
      console.warn("Live geocode error:", e);
    } finally {
      setIsSearching(false);
    }
  };

  const selectLocation = (location: any) => {
    if (location.type === "station") {
      setSelectedStation(location.id);
    } else {
      setCustomLocation({
        name: location.name,
        latitude: location.latitude,
        longitude: location.longitude
      });
    }
    setQuery("");
    setShowDropdown(false);
    setIsSearching(false);
  };

  // Submit on ENTER press or Search button click
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const qTrim = query.trim();
    if (!qTrim) return;

    setIsSearching(true);
    const qLower = qTrim.toLowerCase();

    // 1. Direct match in INDIAN_PLACES dataset
    const localDirect = INDIAN_PLACES.find(p => p.name.toLowerCase() === qLower || `${p.name}, ${p.state}`.toLowerCase() === qLower);
    if (localDirect) {
      setCustomLocation({
        name: `${localDirect.name}, ${localDirect.state}`,
        latitude: localDirect.lat,
        longitude: localDirect.lon
      });
      setQuery("");
      setShowDropdown(false);
      setIsSearching(false);
      return;
    }

    // 2. Matching item in existing searchResults
    const matchInResults = searchResults.find(r => r.name.toLowerCase().includes(qLower));
    if (matchInResults) {
      selectLocation(matchInResults);
      return;
    }

    // 3. Fallback partial match in INDIAN_PLACES
    const partialLocal = INDIAN_PLACES.find(p => p.name.toLowerCase().includes(qLower) || p.state.toLowerCase().includes(qLower));
    if (partialLocal) {
      setCustomLocation({
        name: `${partialLocal.name}, ${partialLocal.state}`,
        latitude: partialLocal.lat,
        longitude: partialLocal.lon
      });
      setQuery("");
      setShowDropdown(false);
      setIsSearching(false);
      return;
    }

    // 4. Guaranteed Geocode lookup (backend / OSM / Photon / Fallback)
    try {
      const res = await fetchGeocode(qTrim);
      if (res && res.success && res.results?.length > 0) {
        const top = res.results[0];
        setCustomLocation({
          name: top.name,
          latitude: top.latitude,
          longitude: top.longitude
        });
      }
    } catch (err) {
      console.error("Geocoding submit error:", err);
    } finally {
      setQuery("");
      setShowDropdown(false);
      setIsSearching(false);
    }
  };

  const clearSelection = () => {
    setCustomLocation(null);
    setSelectedStation(stations[0].station_id);
    setQuery("");
  };

  const currentLocationName = customLocation 
    ? customLocation.name 
    : stations.find(s => s.station_id === selectedStation)?.location || "Ahmedabad, Gujarat";

  const currentCoords = customLocation 
    ? { lat: customLocation.latitude, lon: customLocation.longitude }
    : { lat: stations.find(s => s.station_id === selectedStation)?.latitude || 23.0225, lon: stations.find(s => s.station_id === selectedStation)?.longitude || 72.5714 };

  return (
    <div className="relative z-[60] w-full" ref={dropdownRef}>
      <form onSubmit={handleSubmit} className="flex items-center gap-2">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
          <input
            type="text"
            value={query}
            onChange={(e) => { setQuery(e.target.value); setShowDropdown(true); }}
            onFocus={() => setShowDropdown(true)}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                handleSubmit(e);
              }
            }}
            placeholder="Search any Indian City, District, Village, or Rural Area..."
            className="w-full pl-10 pr-10 py-2.5 bg-slate-900/90 dark:bg-slate-900/90 light:bg-white border border-slate-700 dark:border-slate-700 rounded-lg text-xs focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 text-slate-100 dark:text-slate-100 light:text-slate-900 placeholder-slate-500 shadow-sm"
          />
          {isSearching ? (
            <Loader2 className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-blue-500 animate-spin" />
          ) : query ? (
            <button 
              type="button" 
              onClick={() => { setQuery(""); }}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-white"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          ) : null}
        </div>
        
        <button
          type="submit"
          disabled={isSearching}
          className="px-4 py-2.5 bg-blue-600 hover:bg-blue-500 text-white rounded-lg text-xs font-bold transition flex items-center gap-1.5 shrink-0 shadow-md glow-primary disabled:opacity-50"
        >
          <Search className="w-3.5 h-3.5" />
          <span>Search</span>
        </button>

        {customLocation && (
          <button 
            type="button"
            onClick={clearSelection}
            className="px-3 py-2.5 bg-slate-800 dark:bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-lg text-xs font-semibold transition border border-slate-700 flex items-center gap-1 shrink-0"
            title="Reset to default station"
          >
            <X className="w-3.5 h-3.5 text-rose-400" />
            <span className="hidden sm:inline">Reset</span>
          </button>
        )}
      </form>

      {/* Dropdown menu */}
      {showDropdown && (
        <div className="city-search-dropdown absolute z-[100] w-full mt-2 bg-slate-950/95 dark:bg-slate-950/95 border border-slate-700/80 rounded-lg shadow-2xl max-h-80 overflow-y-auto">
          {searchResults.length > 0 ? (
            <div className="py-1">
              <div className="px-3 py-1.5 text-[10px] text-slate-400 dark:text-slate-400 uppercase tracking-wider font-bold border-b border-slate-800/80 flex justify-between items-center">
                <span>Location Matches ({searchResults.length})</span>
                <span className="text-slate-500 dark:text-slate-500 font-normal">Press Enter to select top</span>
              </div>
              {searchResults.map((location, idx) => (
                <button
                  key={`${location.type}-${location.id}-${idx}`}
                  type="button"
                  onClick={() => selectLocation(location)}
                  className={`w-full text-left px-4 py-2.5 text-xs flex items-center gap-2.5 transition-colors border-b border-slate-800/40 last:border-0 ${
                    (location.type === "station" && location.id === selectedStation) || 
                    (customLocation?.name === location.name) 
                      ? "bg-blue-500/20 text-blue-400 font-bold" 
                      : "text-slate-200 dark:text-slate-200 hover:bg-blue-600/20 hover:text-white"
                  }`}
                >
                  <MapPin className="w-4 h-4 flex-shrink-0 text-blue-400" />
                  <div className="flex-1 min-w-0">
                    <span className="truncate block font-semibold text-slate-100 dark:text-slate-100">{location.name}</span>
                    <span className="text-[10px] text-slate-400 dark:text-slate-400 font-mono block">
                      {location.latitude.toFixed(4)}°N, {location.longitude.toFixed(4)}°E
                    </span>
                  </div>
                  <span className={`text-[9px] px-2 py-0.5 rounded-full font-bold flex-shrink-0 uppercase tracking-wider ${
                    location.badge === "Capital" ? "bg-amber-500/20 text-amber-300 border border-amber-500/30" :
                    location.badge === "Village" || location.badge === "Hamlet" ? "bg-emerald-500/20 text-emerald-300 border border-emerald-500/30" :
                    location.badge === "City" || location.badge === "Town" ? "bg-cyan-500/20 text-cyan-300 border border-cyan-500/30" :
                    location.badge === "State" || location.badge === "District" ? "bg-purple-500/20 text-purple-300 border border-purple-500/30" :
                    "bg-slate-700/50 text-slate-300"
                  }`}>{location.badge || "Location"}</span>
                </button>
              ))}
            </div>
          ) : (
            <div className="p-4 text-center text-slate-500 text-xs">
              {isSearching ? (
                <div className="flex items-center justify-center gap-2">
                  <Loader2 className="w-4 h-4 animate-spin text-blue-400" />
                  <span>Searching Indian GIS &amp; OpenStreetMap database...</span>
                </div>
              ) : (
                <div>
                  <p className="font-semibold text-slate-400">No exact match found</p>
                  <p className="text-[10px] text-slate-600 mt-1">Press Enter to geocode "{query}" anywhere in India</p>
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* Active Fixed Location Banner */}
      <div className="mt-2 text-xs text-slate-300 flex items-center justify-between bg-slate-900/60 border border-slate-800 px-3 py-1.5 rounded-md">
        <div className="flex items-center gap-2 truncate">
          <span className="relative flex h-2 w-2">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
            <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500"></span>
          </span>
          <span className="text-slate-400">Active Location:</span>
          <strong className="text-white font-semibold truncate">{currentLocationName}</strong>
        </div>
        <div className="text-[10px] font-mono text-slate-400 shrink-0 ml-2">
          {currentCoords.lat.toFixed(4)}°N, {currentCoords.lon.toFixed(4)}°E
        </div>
      </div>
    </div>
  );
}
