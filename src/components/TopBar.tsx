"use client";

import { useMemo, useRef, useState } from "react";
import {
  BookOpen,
  Car,
  Home,
  Info,
  LayoutGrid,
  MapPin,
  Pause,
  Play,
  RefreshCw,
  Satellite,
  Search,
  SlidersHorizontal,
} from "lucide-react";
import { MAHENDRA_PLOTS } from "@/data/mahendraLayout";
import { getEffectivePlotStatus, useMahendraStore } from "@/store/useMahendraStore";
import { carSoundEngine } from "@/three/carAudio";

export function TopBar({ onManualRefresh }: { onManualRefresh: () => void }) {
  const statuses = useMahendraStore((s) => s.statuses);
  const localOverrides = useMahendraStore((s) => s.localOverrides);
  const dataSource = useMahendraStore((s) => s.dataSource);
  const isSyncing = useMahendraStore((s) => s.isSyncing);

  const filterMode = useMahendraStore((s) => s.filterMode);
  const setFilterMode = useMahendraStore((s) => s.setFilterMode);
  const viewMode = useMahendraStore((s) => s.viewMode);
  const setViewMode = useMahendraStore((s) => s.setViewMode);
  const groundStyle = useMahendraStore((s) => s.groundStyle);
  const setGroundStyle = useMahendraStore((s) => s.setGroundStyle);
  const plotStyle = useMahendraStore((s) => s.plotStyle);
  const setPlotStyle = useMahendraStore((s) => s.setPlotStyle);
  const isTouring = useMahendraStore((s) => s.isTouring);
  const setTouring = useMahendraStore((s) => s.setTouring);
  const isCarVisiting = useMahendraStore((s) => s.isCarVisiting);
  const startCarVisit = useMahendraStore((s) => s.startCarVisit);
  const stopCarVisit = useMahendraStore((s) => s.stopCarVisit);
  const showPlotsDrawer = useMahendraStore((s) => s.showPlotsDrawer);
  const setShowPlotsDrawer = useMahendraStore((s) => s.setShowPlotsDrawer);
  const showScenePanel = useMahendraStore((s) => s.showScenePanel);
  const setShowScenePanel = useMahendraStore((s) => s.setShowScenePanel);
  const villaPreviewPlotIds = useMahendraStore((s) => s.villaPreviewPlotIds);
  const setAllHousesVisible = useMahendraStore((s) => s.setAllHousesVisible);
  const setActiveModalTab = useMahendraStore((s) => s.setActiveModalTab);
  const selectPlot = useMahendraStore((s) => s.selectPlot);
  const showToast = useMahendraStore((s) => s.showToast);

  const housesVisible = villaPreviewPlotIds.length > 0;

  const [query, setQuery] = useState("");
  const [searchFocused, setSearchFocused] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  const counts = useMemo(() => {
    let available = 0;
    let sold = 0;
    for (const p of MAHENDRA_PLOTS) {
      if (getEffectivePlotStatus(p.id, statuses, localOverrides) === "available") available++;
      else sold++;
    }
    return { total: MAHENDRA_PLOTS.length, available, sold };
  }, [statuses, localOverrides]);

  const overrideCount = Object.keys(localOverrides).length;

  const suggestions = useMemo(() => {
    const q = query.trim();
    if (!q) return [];
    return MAHENDRA_PLOTS.filter((p) => p.id.startsWith(q)).slice(0, 6);
  }, [query]);

  const handleJump = (e: React.FormEvent) => {
    e.preventDefault();
    const q = query.trim();
    if (!q) return;
    const exact = MAHENDRA_PLOTS.find((p) => p.id === q);
    const match = exact ?? suggestions[0];
    if (match) {
      selectPlot(match.id, true);
      setQuery(match.id);
      setSearchFocused(false);
      inputRef.current?.blur();
    } else {
      showToast(`Plot "${query}" not found (enter 1–80)`, "amber");
    }
  };

  return (
    <header className="fixed top-2.5 left-2.5 right-2.5 z-30 pointer-events-none">
      <div className="glass-panel rounded-2xl px-3 py-2 flex items-center justify-between gap-2 pointer-events-auto">
        {/* Brand + Live Status */}
        <div className="flex items-center gap-2.5 min-w-0 shrink-0">
          <div className="relative flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-[#f6c544] to-[#c87d14] shadow-lg shadow-amber-500/20 shrink-0">
            <span className="font-[family-name:var(--font-space-grotesk)] font-extrabold text-[#14171d] text-sm tracking-tight">
              SM
            </span>
            <span
              className={`absolute -bottom-0.5 -right-0.5 h-2.5 w-2.5 rounded-full border-2 border-[#0e131b] ${
                isSyncing ? "bg-amber-400 animate-ping" : "bg-emerald-400"
              }`}
            />
          </div>
          <div className="leading-tight min-w-0">
            <div className="flex items-center gap-1.5">
              <h1 className="font-[family-name:var(--font-space-grotesk)] font-bold text-[15px] tracking-tight text-white truncate">
                Sri Mahendra Estates
              </h1>
              <button
                onClick={onManualRefresh}
                title={
                  dataSource === "live-sheet"
                    ? "Live synced · click to refresh"
                    : "Verified KAUDA L.P.No. 4/2026/1104 · click to refresh"
                }
                className="hidden sm:inline-flex items-center gap-1 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-1.5 py-0.5 text-[10px] font-semibold text-emerald-300 hover:bg-emerald-500/20 transition cursor-pointer"
              >
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
                {overrideCount > 0 ? `LIVE (${overrideCount})` : "LIVE"}
                <RefreshCw className={`h-2.5 w-2.5 ${isSyncing ? "animate-spin" : ""}`} />
              </button>
            </div>
            <p className="text-[10.5px] text-slate-400 truncate max-w-[175px] 2xl:max-w-[240px]">
              KAUDA L.P.No. 4/2026/1104 · Turangi NH-216
            </p>
          </div>
        </div>

        {/* Center Controls (Desktop) */}
        <div className="hidden xl:flex items-center gap-1 min-w-0">
          {/* Plot search jump */}
          <div className="relative shrink-0">
            <form onSubmit={handleJump} className="relative flex items-center">
              <Search className="h-3.5 w-3.5 text-slate-400 absolute left-2 pointer-events-none" />
              <input
                ref={inputRef}
                id="plot-search-input"
                name="plotSearch"
                aria-label="Search plot number 1 to 80"
                type="text"
                value={query}
                onFocus={() => setSearchFocused(true)}
                onBlur={() => setTimeout(() => setSearchFocused(false), 160)}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Plot 1–80…"
                className="w-[96px] 2xl:w-[112px] rounded-xl bg-white/6 border border-white/10 pl-7 pr-2 py-1.5 text-xs text-white placeholder:text-slate-400 focus:outline-none focus:border-amber-400/70 focus:bg-white/10 transition"
              />
            </form>
            {searchFocused && suggestions.length > 0 && (
              <div className="absolute top-full left-0 mt-1.5 w-52 glass-panel-strong rounded-xl p-1 z-50">
                {suggestions.map((p) => {
                  const st = getEffectivePlotStatus(p.id, statuses, localOverrides);
                  return (
                    <button
                      key={p.id}
                      type="button"
                      onMouseDown={() => {
                        selectPlot(p.id, true);
                        setQuery(p.id);
                        setSearchFocused(false);
                      }}
                      className="w-full flex items-center justify-between rounded-lg px-2.5 py-1.5 text-xs hover:bg-white/10 transition cursor-pointer"
                    >
                      <span className="font-semibold text-white">Plot {p.id}</span>
                      <span
                        className={`text-[10px] font-bold uppercase ${
                          st === "available" ? "text-emerald-400" : "text-rose-400"
                        }`}
                      >
                        {p.areaSqYd.toFixed(0)} yd · {st === "available" ? "Open" : "Sold"}
                      </span>
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          <div className="h-5 w-px bg-white/10 mx-0.5" />

          <button
            onClick={() => {
              carSoundEngine.unlock();
              if (isCarVisiting) stopCarVisit();
              else startCarVisit(0);
            }}
            title="Drive through every lane, gate, park & corner in 3D"
            className={`whitespace-nowrap inline-flex items-center gap-1 rounded-xl px-2 py-1.5 text-xs font-bold border transition cursor-pointer ${
              isCarVisiting
                ? "border-emerald-400 bg-emerald-500/25 text-emerald-200 shadow-lg shadow-emerald-500/15"
                : "border-emerald-400/45 bg-emerald-500/15 text-emerald-200 hover:bg-emerald-500/25"
            }`}
          >
            <Car className="h-3.5 w-3.5 shrink-0" />
            {isCarVisiting ? "In Car" : "Car Visit"}
          </button>

          <button
            onClick={() => setTouring(!isTouring)}
            className={`whitespace-nowrap inline-flex items-center gap-1 rounded-xl px-2 py-1.5 text-xs font-semibold border transition cursor-pointer ${
              isTouring
                ? "border-amber-400/70 bg-amber-400/18 text-amber-300"
                : "border-white/10 bg-white/5 text-slate-200 hover:bg-white/10"
            }`}
          >
            {isTouring ? <Pause className="h-3.5 w-3.5 shrink-0" /> : <Play className="h-3.5 w-3.5 shrink-0" />}
            {isTouring ? "Stop" : "Tour"}
          </button>

          <div className="inline-flex shrink-0 rounded-xl bg-white/5 p-0.5 border border-white/10">
            <button
              onClick={() => setViewMode("3d")}
              className={`whitespace-nowrap px-2 py-1 rounded-lg text-xs font-semibold transition cursor-pointer ${
                viewMode === "3d"
                  ? "bg-amber-400/20 text-amber-300 border border-amber-400/50"
                  : "text-slate-300 hover:text-white border border-transparent"
              }`}
            >
              3D
            </button>
            <button
              onClick={() => setViewMode("top")}
              className={`whitespace-nowrap px-2 py-1 rounded-lg text-xs font-semibold transition cursor-pointer ${
                viewMode === "top"
                  ? "bg-amber-400/20 text-amber-300 border border-amber-400/50"
                  : "text-slate-300 hover:text-white border border-transparent"
              }`}
            >
              Top
            </button>
          </div>

          {/* Houses Toggle: No Houses (default) vs Houses */}
          <div className="inline-flex shrink-0 rounded-xl bg-white/5 p-0.5 border border-white/10">
            <button
              onClick={() => setAllHousesVisible(false)}
              title="Show open plots without houses"
              className={`whitespace-nowrap px-2 py-1 rounded-lg text-xs font-semibold transition cursor-pointer ${
                !housesVisible
                  ? "bg-amber-400/20 text-amber-200 border border-amber-400/50"
                  : "text-slate-300 hover:text-white border border-transparent"
              }`}
            >
              No Houses
            </button>
            <button
              onClick={() => setAllHousesVisible(true)}
              title="Show realistic 3D houses on plots"
              className={`whitespace-nowrap inline-flex items-center gap-1 px-2 py-1 rounded-lg text-xs font-semibold transition cursor-pointer ${
                housesVisible
                  ? "bg-emerald-500/25 text-emerald-200 border border-emerald-400/60"
                  : "text-slate-300 hover:text-white border border-transparent"
              }`}
            >
              <Home className="h-3 w-3 shrink-0" />
              Houses
            </button>
          </div>

          {/* Ground Switch: Real World vs 3D Satellite Overlay */}
          <button
            onClick={() =>
              setGroundStyle(groundStyle === "satellite" ? "countryside" : "satellite")
            }
            title="Toggle Geo-Aligned Satellite Ground Overlay in 3D"
            className={`whitespace-nowrap inline-flex items-center gap-1 rounded-xl px-2 py-1.5 text-xs font-semibold border transition cursor-pointer ${
              groundStyle === "satellite"
                ? "border-sky-400/70 bg-sky-500/20 text-sky-200"
                : "border-white/10 bg-white/5 text-slate-200 hover:bg-white/10"
            }`}
          >
            <Satellite className="h-3.5 w-3.5 shrink-0" />
            Satellite 3D
          </button>

          <div className="h-5 w-px bg-white/10 mx-0.5" />

          {/* Status Filters */}
          <div className="inline-flex shrink-0 items-center gap-1">
            <button
              onClick={() => setFilterMode("all")}
              className={`whitespace-nowrap px-2 py-1.5 rounded-xl text-xs font-semibold border transition cursor-pointer ${
                filterMode === "all"
                  ? "border-amber-400/60 bg-amber-400/16 text-amber-200"
                  : "border-white/10 bg-white/5 text-slate-300 hover:bg-white/10"
              }`}
            >
              All ({counts.total})
            </button>
            <button
              onClick={() => setFilterMode("available")}
              className={`whitespace-nowrap inline-flex items-center gap-1 px-2 py-1.5 rounded-xl text-xs font-semibold border transition cursor-pointer ${
                filterMode === "available"
                  ? "border-emerald-400/70 bg-emerald-500/20 text-emerald-200"
                  : "border-white/10 bg-white/5 text-slate-300 hover:bg-white/10"
              }`}
            >
              <span className="h-2 w-2 rounded-full bg-emerald-400 shrink-0" />
              Open ({counts.available})
            </button>
            <button
              onClick={() => setFilterMode("sold")}
              className={`whitespace-nowrap inline-flex items-center gap-1 px-2 py-1.5 rounded-xl text-xs font-semibold border transition cursor-pointer ${
                filterMode === "sold"
                  ? "border-rose-400/70 bg-rose-500/20 text-rose-200"
                  : "border-white/10 bg-white/5 text-slate-300 hover:bg-white/10"
              }`}
            >
              <span className="h-2 w-2 rounded-full bg-rose-400 shrink-0" />
              Booked ({counts.sold})
            </button>
          </div>
        </div>

        {/* Right Utility Actions */}
        <div className="flex items-center gap-1 shrink-0">
          <button
            onClick={() => setShowPlotsDrawer(!showPlotsDrawer)}
            className={`whitespace-nowrap inline-flex items-center gap-1 rounded-xl px-2 py-1.5 text-xs font-semibold border transition cursor-pointer ${
              showPlotsDrawer
                ? "border-amber-400/70 bg-amber-400/18 text-amber-200"
                : "border-white/12 bg-white/6 text-slate-100 hover:bg-white/12"
            }`}
          >
            <LayoutGrid className="h-3.5 w-3.5 text-amber-300 shrink-0" />
            <span className="hidden sm:inline">Plots</span>
          </button>

          <button
            onClick={() => setShowScenePanel(!showScenePanel)}
            className={`whitespace-nowrap inline-flex items-center gap-1 rounded-xl px-2 py-1.5 text-xs font-semibold border transition cursor-pointer ${
              showScenePanel
                ? "border-amber-400/70 bg-amber-400/18 text-amber-200"
                : "border-white/12 bg-white/6 text-slate-100 hover:bg-white/12"
            }`}
          >
            <SlidersHorizontal className="h-3.5 w-3.5 text-amber-300 shrink-0" />
            <span className="hidden sm:inline">Scene</span>
          </button>

          <button
            onClick={() => setActiveModalTab("location")}
            className="whitespace-nowrap inline-flex items-center gap-1 rounded-xl px-2 py-1.5 text-xs font-semibold border border-sky-400/40 bg-sky-500/15 text-sky-200 hover:bg-sky-500/25 transition cursor-pointer"
          >
            <MapPin className="h-3.5 w-3.5 text-sky-300 shrink-0" />
            <span className="hidden md:inline">Location &amp; Map</span>
          </button>

          <button
            onClick={() => setActiveModalTab("about")}
            className="whitespace-nowrap hidden sm:inline-flex items-center gap-1 rounded-xl px-2 py-1.5 text-xs font-semibold border border-white/12 bg-white/6 text-slate-100 hover:bg-white/12 transition cursor-pointer"
          >
            <Info className="h-3.5 w-3.5 text-amber-300 shrink-0" />
            <span className="hidden 2xl:inline">Info</span>
          </button>

          <button
            onClick={() => setActiveModalTab("brochure")}
            className="whitespace-nowrap hidden md:inline-flex items-center gap-1 rounded-xl px-2 py-1.5 text-xs font-semibold border border-amber-400/45 bg-amber-400/15 text-amber-200 hover:bg-amber-400/25 transition cursor-pointer"
          >
            <BookOpen className="h-3.5 w-3.5 shrink-0" />
            <span>Brochure</span>
          </button>
        </div>
      </div>

      {/* Compact Mobile / Tablet Second Row */}
      <div className="xl:hidden mt-1.5 flex items-center justify-between gap-1.5 pointer-events-auto overflow-x-auto pb-0.5">
        <div className="glass-panel rounded-xl px-2 py-1 flex items-center gap-1 shrink-0">
          {(["all", "available", "sold"] as const).map((m) => (
            <button
              key={m}
              onClick={() => setFilterMode(m)}
              className={`whitespace-nowrap px-2 py-1 rounded-lg text-[11px] font-semibold transition cursor-pointer ${
                filterMode === m
                  ? m === "available"
                    ? "bg-emerald-500/25 text-emerald-200"
                    : m === "sold"
                      ? "bg-rose-500/25 text-rose-200"
                      : "bg-amber-400/25 text-amber-200"
                  : "text-slate-300"
              }`}
            >
              {m === "all" ? `All (${counts.total})` : m === "available" ? `Open (${counts.available})` : `Booked (${counts.sold})`}
            </button>
          ))}
        </div>

        <div className="glass-panel rounded-xl px-2 py-1 flex items-center gap-1 shrink-0">
          <button
            onClick={() => {
              carSoundEngine.unlock();
              if (isCarVisiting) stopCarVisit();
              else startCarVisit(0);
            }}
            className={`whitespace-nowrap px-2 py-1 rounded-lg text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer ${
              isCarVisiting ? "bg-emerald-500/30 text-emerald-200" : "bg-emerald-500/15 text-emerald-200"
            }`}
          >
            <Car className="h-3 w-3" />
            Car Visit
          </button>
          <button
            onClick={() => setAllHousesVisible(false)}
            className={`whitespace-nowrap px-2 py-1 rounded-lg text-[11px] font-semibold cursor-pointer ${
              !housesVisible ? "bg-amber-400/25 text-amber-200" : "text-slate-300"
            }`}
          >
            No Houses
          </button>
          <button
            onClick={() => setAllHousesVisible(true)}
            className={`whitespace-nowrap px-2 py-1 rounded-lg text-[11px] font-semibold inline-flex items-center gap-1 cursor-pointer ${
              housesVisible ? "bg-emerald-500/25 text-emerald-200" : "text-slate-300"
            }`}
          >
            <Home className="h-3 w-3" />
            Houses
          </button>
          <button
            onClick={() => setPlotStyle(plotStyle === "real_land" ? "color_coded" : "real_land")}
            className="whitespace-nowrap px-2 py-1 rounded-lg text-[11px] font-semibold text-emerald-200 bg-white/8 cursor-pointer"
          >
            {plotStyle === "real_land" ? "Real Land" : "Color Map"}
          </button>
          <button
            onClick={() => setGroundStyle(groundStyle === "satellite" ? "countryside" : "satellite")}
            className={`whitespace-nowrap px-2 py-1 rounded-lg text-[11px] font-semibold cursor-pointer ${
              groundStyle === "satellite" ? "bg-sky-500/25 text-sky-200" : "text-slate-200"
            }`}
          >
            Satellite
          </button>
          <button
            onClick={() => setViewMode(viewMode === "3d" ? "top" : "3d")}
            className="whitespace-nowrap px-2 py-1 rounded-lg text-[11px] font-semibold text-amber-300 bg-white/8 cursor-pointer"
          >
            {viewMode === "3d" ? "2D Top" : "3D"}
          </button>
        </div>
      </div>
    </header>
  );
}
