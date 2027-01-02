"use client";

import {
  Car,
  Home,
  Moon,
  RotateCcw,
  ShieldCheck,
  Sun,
  Sunrise,
  Sunset,
  Tag,
  Trees,
  X,
} from "lucide-react";
import { useMahendraStore } from "@/store/useMahendraStore";
import type { GroundStyle, LightingPreset } from "@/types/plot";

function formatClock(hour: number): string {
  const h = Math.floor(hour);
  const m = Math.round((hour - h) * 60);
  const ampm = h >= 12 ? "PM" : "AM";
  const h12 = h % 12 === 0 ? 12 : h % 12;
  return `${h12}:${String(m === 60 ? 0 : m).padStart(2, "0")} ${ampm}`;
}

export function ScenePopover() {
  const showScenePanel = useMahendraStore((s) => s.showScenePanel);
  const setShowScenePanel = useMahendraStore((s) => s.setShowScenePanel);
  const lightingPreset = useMahendraStore((s) => s.lightingPreset);
  const setLightingPreset = useMahendraStore((s) => s.setLightingPreset);
  const sunHour = useMahendraStore((s) => s.sunHour);
  const setSunHour = useMahendraStore((s) => s.setSunHour);
  const groundStyle = useMahendraStore((s) => s.groundStyle);
  const setGroundStyle = useMahendraStore((s) => s.setGroundStyle);
  const plotStyle = useMahendraStore((s) => s.plotStyle);
  const setPlotStyle = useMahendraStore((s) => s.setPlotStyle);
  const showTreesAndPoles = useMahendraStore((s) => s.showTreesAndPoles);
  const toggleTreesAndPoles = useMahendraStore((s) => s.toggleTreesAndPoles);
  const showTraffic = useMahendraStore((s) => s.showTraffic);
  const toggleTraffic = useMahendraStore((s) => s.toggleTraffic);
  const showLabels = useMahendraStore((s) => s.showLabels);
  const toggleLabels = useMahendraStore((s) => s.toggleLabels);
  const realtorMode = useMahendraStore((s) => s.realtorMode);
  const toggleRealtorMode = useMahendraStore((s) => s.toggleRealtorMode);
  const showPlotsDrawer = useMahendraStore((s) => s.showPlotsDrawer);
  const selectedPlotId = useMahendraStore((s) => s.selectedPlotId);
  const localOverrides = useMahendraStore((s) => s.localOverrides);
  const resetLocalOverrides = useMahendraStore((s) => s.resetLocalOverrides);
  const villaPreviewPlotIds = useMahendraStore((s) => s.villaPreviewPlotIds);
  const setAllHousesVisible = useMahendraStore((s) => s.setAllHousesVisible);
  const toggleSampleCommunityVillas = useMahendraStore((s) => s.toggleSampleCommunityVillas);

  if (!showScenePanel) return null;

  const positionClass = selectedPlotId
    ? showPlotsDrawer
      ? "left-2.5 md:left-[324px]"
      : "left-2.5 md:left-auto md:right-[424px]"
    : "right-2.5";

  const presets: Array<{ id: LightingPreset; label: string; icon: typeof Sun }> = [
    { id: "morning", label: "Morning", icon: Sunrise },
    { id: "day", label: "Day", icon: Sun },
    { id: "golden", label: "Golden", icon: Sunset },
    { id: "evening", label: "Evening", icon: Moon },
  ];

  const grounds: Array<{ id: GroundStyle; label: string }> = [
    { id: "countryside", label: "Real Turangi" },
    { id: "satellite", label: "Satellite" },
    { id: "maquette", label: "Maquette" },
  ];

  const overrideCount = Object.keys(localOverrides).length;

  return (
    <div
      className={`fixed top-[72px] xl:top-[68px] ${positionClass} z-40 w-[300px] max-w-[calc(100vw-20px)] glass-panel-strong rounded-2xl overflow-hidden transition-all duration-200`}
    >
      <div className="px-3.5 py-2.5 border-b border-white/10 flex items-center justify-between">
        <h3 className="font-[family-name:var(--font-space-grotesk)] font-bold text-sm text-white">
          Scene &amp; Environment
        </h3>
        <button
          onClick={() => setShowScenePanel(false)}
          aria-label="Close Scene panel"
          className="rounded-lg p-1 text-slate-300 hover:bg-white/10 hover:text-white cursor-pointer"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      <div className="p-3.5 space-y-4 max-h-[calc(100vh-120px)] overflow-y-auto mahendra-scroll">
        {/* Time of Day */}
        <div className="space-y-2">
          <div className="flex items-center justify-between text-[11px]">
            <span className="font-semibold text-slate-300">Sun Lighting</span>
            <span className="font-mono font-bold text-amber-300">{formatClock(sunHour)}</span>
          </div>
          <div className="grid grid-cols-4 gap-1">
            {presets.map((p) => {
              const Icon = p.icon;
              const active = lightingPreset === p.id;
              return (
                <button
                  key={p.id}
                  onClick={() => setLightingPreset(p.id)}
                  className={`py-2 px-1 rounded-xl border flex flex-col items-center gap-1 text-[10px] font-semibold transition cursor-pointer ${
                    active
                      ? "border-amber-400/75 bg-amber-400/18 text-amber-200"
                      : "border-white/10 bg-white/[0.04] text-slate-300 hover:bg-white/10"
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" />
                  {p.label}
                </button>
              );
            })}
          </div>
          <input
            type="range"
            min={6}
            max={21.5}
            step={0.1}
            value={sunHour}
            onChange={(e) => setSunHour(Number(e.target.value))}
            className="w-full mahendra-range"
          />
        </div>

        {/* Plot Surface Style */}
        <div className="space-y-1.5">
          <span className="text-[11px] font-semibold text-slate-300">Plot Surface Style</span>
          <div className="grid grid-cols-2 gap-1.5">
            <button
              onClick={() => setPlotStyle("real_land")}
              className={`py-2 rounded-xl text-xs font-semibold border transition cursor-pointer ${
                plotStyle === "real_land"
                  ? "border-emerald-400/70 bg-emerald-500/18 text-emerald-200"
                  : "border-white/10 bg-white/[0.04] text-slate-300 hover:bg-white/10"
              }`}
            >
              Real Land
            </button>
            <button
              onClick={() => setPlotStyle("color_coded")}
              className={`py-2 rounded-xl text-xs font-semibold border transition cursor-pointer ${
                plotStyle === "color_coded"
                  ? "border-amber-400/70 bg-amber-400/18 text-amber-200"
                  : "border-white/10 bg-white/[0.04] text-slate-300 hover:bg-white/10"
              }`}
            >
              Color Coded
            </button>
          </div>
        </div>

        {/* Ground Environment Mode */}
        <div className="space-y-1.5">
          <span className="text-[11px] font-semibold text-slate-300">Ground Surroundings</span>
          <div className="grid grid-cols-3 gap-1">
            {grounds.map((g) => (
              <button
                key={g.id}
                onClick={() => setGroundStyle(g.id)}
                className={`py-2 px-1 rounded-xl text-[11px] font-semibold border transition cursor-pointer ${
                  groundStyle === g.id
                    ? g.id === "satellite"
                      ? "border-sky-400/75 bg-sky-500/20 text-sky-200"
                      : g.id === "countryside"
                        ? "border-emerald-400/70 bg-emerald-500/18 text-emerald-200"
                        : "border-amber-400/70 bg-amber-400/18 text-amber-200"
                    : "border-white/10 bg-white/[0.04] text-slate-300 hover:bg-white/10"
                }`}
              >
                {g.label}
              </button>
            ))}
          </div>
        </div>

        {/* Layer Toggles */}
        <div className="space-y-1.5">
          <span className="text-[11px] font-semibold text-slate-300">Scene Layers</span>
          <div className="space-y-1.5">
            {[
              { label: "Trees & LED lights", active: showTreesAndPoles, onClick: toggleTreesAndPoles, icon: Trees },
              { label: "NH-216 & site traffic", active: showTraffic, onClick: toggleTraffic, icon: Car },
              { label: "Plot numbers", active: showLabels, onClick: toggleLabels, icon: Tag },
            ].map((item) => {
              const Icon = item.icon;
              return (
                <button
                  key={item.label}
                  onClick={item.onClick}
                  className={`w-full px-3 py-2 rounded-xl border flex items-center justify-between text-xs font-medium transition cursor-pointer ${
                    item.active
                      ? "border-amber-400/50 bg-amber-400/10 text-white"
                      : "border-white/10 bg-white/[0.03] text-slate-400 hover:bg-white/8"
                  }`}
                >
                  <span className="inline-flex items-center gap-2">
                    <Icon className="h-3.5 w-3.5 text-amber-300" />
                    {item.label}
                  </span>
                  <span className={`h-4 w-7 rounded-full p-0.5 transition ${item.active ? "bg-amber-400" : "bg-white/15"}`}>
                    <span
                      className={`block h-3 w-3 rounded-full bg-[#12151b] transition-transform ${
                        item.active ? "translate-x-3" : "translate-x-0"
                      }`}
                    />
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* 3D Houses Toggle */}
        <div className="space-y-1.5">
          <span className="text-[11px] font-semibold text-slate-300">3D Plot Houses</span>
          <div className="grid grid-cols-3 gap-1">
            <button
              onClick={() => setAllHousesVisible(false)}
              className={`py-2 px-1 rounded-xl text-[11px] font-semibold border transition cursor-pointer ${
                villaPreviewPlotIds.length === 0
                  ? "border-amber-400/75 bg-amber-400/18 text-amber-200"
                  : "border-white/10 bg-white/[0.04] text-slate-300 hover:bg-white/10"
              }`}
            >
              No Houses
            </button>
            <button
              onClick={() => setAllHousesVisible(true)}
              className={`py-2 px-1 rounded-xl text-[11px] font-semibold border transition cursor-pointer inline-flex items-center justify-center gap-1 ${
                villaPreviewPlotIds.length >= 60
                  ? "border-emerald-400/70 bg-emerald-500/20 text-emerald-200"
                  : "border-white/10 bg-white/[0.04] text-slate-300 hover:bg-white/10"
              }`}
            >
              <Home className="h-3 w-3" />
              All Houses
            </button>
            <button
              onClick={toggleSampleCommunityVillas}
              className={`py-2 px-1 rounded-xl text-[11px] font-semibold border transition cursor-pointer ${
                villaPreviewPlotIds.length > 0 && villaPreviewPlotIds.length < 60
                  ? "border-sky-400/70 bg-sky-500/20 text-sky-200"
                  : "border-white/10 bg-white/[0.04] text-slate-300 hover:bg-white/10"
              }`}
            >
              Sample 10
            </button>
          </div>
        </div>

        {/* Realtor Live Edit */}
        <div className="pt-2.5 border-t border-white/10 space-y-2">
          <button
            onClick={toggleRealtorMode}
            className={`w-full px-3 py-2 rounded-xl border flex items-center justify-between text-xs font-semibold transition cursor-pointer ${
              realtorMode
                ? "border-emerald-400/60 bg-emerald-500/16 text-emerald-200"
                : "border-white/10 bg-white/[0.03] text-slate-300 hover:bg-white/8"
            }`}
          >
            <span className="inline-flex items-center gap-2">
              <ShieldCheck className="h-3.5 w-3.5" />
              Realtor Live Edit Mode
            </span>
            <span className="text-[10px] uppercase tracking-wider">{realtorMode ? "ON" : "OFF"}</span>
          </button>
          <p className="text-[10px] text-slate-400 leading-relaxed">
            When ON, click any plot&apos;s status pill to flip Available ↔ Sold live on the 3D estate &amp; entrance billboard.
          </p>
          {overrideCount > 0 && (
            <button
              onClick={resetLocalOverrides}
              className="w-full py-1.5 rounded-lg border border-white/12 bg-white/5 text-[11px] font-semibold text-slate-200 hover:bg-white/10 inline-flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <RotateCcw className="h-3 w-3" />
              Reset {overrideCount} local edit{overrideCount > 1 ? "s" : ""}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
