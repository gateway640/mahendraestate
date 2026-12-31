"use client";

import { useEffect, useMemo, useState } from "react";
import {
  ChevronDown,
  ChevronUp,
  Home,
  Maximize2,
  Minimize2,
  Minus,
  Plus,
  RotateCcw,
} from "lucide-react";
import {
  BILLBOARD_POS,
  ENTRANCE_ARCH_POS,
  GAZEBO_POS,
  MAHENDRA_PLOTS,
  cadToScene,
} from "@/data/mahendraLayout";
import { getEffectivePlotStatus, useMahendraStore } from "@/store/useMahendraStore";

export function LegendCard() {
  const showPlotsDrawer = useMahendraStore((s) => s.showPlotsDrawer);
  const isCarVisiting = useMahendraStore((s) => s.isCarVisiting);
  const showLegend = useMahendraStore((s) => s.showLegend);
  const setShowLegend = useMahendraStore((s) => s.setShowLegend);
  const plotStyle = useMahendraStore((s) => s.plotStyle);
  const statuses = useMahendraStore((s) => s.statuses);
  const localOverrides = useMahendraStore((s) => s.localOverrides);
  const selectPlot = useMahendraStore((s) => s.selectPlot);
  const issueCameraCommand = useMahendraStore((s) => s.issueCameraCommand);

  const availableIds = useMemo(
    () =>
      MAHENDRA_PLOTS.filter(
        (p) => getEffectivePlotStatus(p.id, statuses, localOverrides) === "available"
      ).map((p) => p.id),
    [statuses, localOverrides]
  );

  if (showPlotsDrawer || isCarVisiting) return null;

  const arch = ENTRANCE_ARCH_POS;
  const gazebo = GAZEBO_POS;
  const bill = BILLBOARD_POS;
  const westPark = cadToScene(-34, 132);
  const utility = cadToScene(777, 15);

  return (
    <div className="hidden md:block fixed left-2.5 bottom-3 z-20 w-[252px]">
      <div className="glass-panel rounded-2xl overflow-hidden">
        <button
          onClick={() => setShowLegend(!showLegend)}
          className="w-full px-3.5 py-2 flex items-center justify-between text-[11.5px] font-bold text-slate-100 hover:bg-white/5 transition cursor-pointer"
        >
          <span className="inline-flex items-center gap-2">
            <span className="h-2 w-2 rounded-full bg-emerald-400" />
            Layout Key ({availableIds.length} Open)
          </span>
          {showLegend ? (
            <ChevronDown className="h-3.5 w-3.5 text-slate-400" />
          ) : (
            <ChevronUp className="h-3.5 w-3.5 text-slate-400" />
          )}
        </button>

        {showLegend && (
          <div className="px-3.5 pb-3 pt-1.5 space-y-2 border-t border-white/8 text-[11px] text-slate-300">
            <div className="grid grid-cols-2 gap-x-2 gap-y-1.5">
              <div className="flex items-center gap-2">
                <span
                  className={`h-2.5 w-2.5 rounded-sm shrink-0 border border-emerald-400 ${
                    plotStyle === "real_land" ? "bg-[#5c8c49]" : "bg-[#62ca85]"
                  }`}
                />
                <span>{plotStyle === "real_land" ? "Open (Turf)" : "Available"}</span>
              </div>
              <div className="flex items-center gap-2">
                <span
                  className={`h-2.5 w-2.5 rounded-sm shrink-0 border border-rose-400 ${
                    plotStyle === "real_land" ? "bg-[#a37052]" : "bg-[#ea5653]"
                  }`}
                />
                <span>{plotStyle === "real_land" ? "Booked (Soil)" : "Booked"}</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="h-2.5 w-2.5 rounded-sm bg-[#fbbf24] shrink-0" />
                <span>Selected</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="h-2.5 w-2.5 rounded-sm bg-[#3ea6b8] shrink-0" />
                <span>Existing Drain</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="h-2.5 w-2.5 rounded-sm bg-[#588e46] shrink-0" />
                <span>Parks (0.55 AC)</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="h-2.5 w-2.5 rounded-sm bg-[#c8c5bd] shrink-0" />
                <span>30&apos;/40&apos; CC Roads</span>
              </div>
            </div>

            <div className="pt-1.5 border-t border-white/8">
              <div className="text-[10px] font-semibold text-emerald-300 mb-1">
                Available Plots ({availableIds.length}):
              </div>
              <div className="relative">
                <div className="flex flex-wrap gap-1 max-h-[68px] overflow-y-auto mahendra-scroll pr-1 pb-3">
                  {availableIds.map((id) => (
                    <button
                      key={id}
                      onClick={() => selectPlot(id, true)}
                      className="px-1.5 py-0.5 rounded bg-emerald-500/15 border border-emerald-400/25 text-[10px] font-semibold text-emerald-200 hover:bg-emerald-500/30 transition cursor-pointer"
                    >
                      {id}
                    </button>
                  ))}
                </div>
                <div className="pointer-events-none absolute bottom-0 left-0 right-1 h-4 bg-gradient-to-t from-[#0e131b]/95 to-transparent" />
              </div>
            </div>

            {/* Quick Landmark Camera Jumps */}
            <div className="grid grid-cols-2 gap-1.5">
              <button
                onClick={() => {
                  selectPlot(null);
                  useMahendraStore.getState().setShowScenePanel(false);
                  issueCameraCommand({
                    type: "focusPoint",
                    target: [arch[0], 1.4, arch[1]],
                    offset: [13.5, 2.4, 5.2],
                    nonce: Date.now(),
                  });
                }}
                className="py-1.5 rounded-xl bg-white/6 hover:bg-white/12 border border-white/10 text-[10px] font-semibold text-amber-200 inline-flex items-center justify-center gap-1 transition cursor-pointer"
              >
                <Home className="h-3 w-3" />
                2-Gate Arch
              </button>
              <button
                onClick={() => {
                  selectPlot(null);
                  useMahendraStore.getState().setShowScenePanel(false);
                  issueCameraCommand({
                    type: "focusPoint",
                    target: [gazebo[0], 1.0, gazebo[1]],
                    offset: [11.5, 5.2, 9.5],
                    nonce: Date.now(),
                  });
                }}
                className="py-1.5 rounded-xl bg-white/6 hover:bg-white/12 border border-white/10 text-[10px] font-semibold text-emerald-200 inline-flex items-center justify-center gap-1 transition cursor-pointer"
              >
                Gazebo &amp; Palms
              </button>
              <button
                onClick={() => {
                  selectPlot(null);
                  useMahendraStore.getState().setShowScenePanel(false);
                  issueCameraCommand({
                    type: "focusPoint",
                    target: [westPark[0], 0.8, westPark[1]],
                    offset: [-9.5, 8.5, 13.5],
                    nonce: Date.now(),
                  });
                }}
                className="py-1.5 rounded-xl bg-white/6 hover:bg-white/12 border border-white/10 text-[10px] font-semibold text-sky-200 inline-flex items-center justify-center gap-1 transition cursor-pointer"
              >
                West Park
              </button>
              <button
                onClick={() => {
                  selectPlot(null);
                  useMahendraStore.getState().setShowScenePanel(false);
                  issueCameraCommand({
                    type: "focusPoint",
                    target: [utility[0], 2.5, utility[1]],
                    offset: [9.5, 6.5, 12.5],
                    nonce: Date.now(),
                  });
                }}
                className="py-1.5 rounded-xl bg-white/6 hover:bg-white/12 border border-white/10 text-[10px] font-semibold text-slate-200 inline-flex items-center justify-center gap-1 transition cursor-pointer"
              >
                OHT &amp; Utility
              </button>
              <button
                onClick={() => {
                  selectPlot(null);
                  useMahendraStore.getState().setShowScenePanel(false);
                  issueCameraCommand({
                    type: "focusPoint",
                    target: [bill[0] + 6, 1.5, bill[1]],
                    offset: [18.0, 9.5, 18.0],
                    nonce: Date.now(),
                  });
                }}
                className="col-span-2 py-1.5 rounded-xl bg-amber-500/12 hover:bg-amber-500/22 border border-amber-400/35 text-[10px] font-semibold text-amber-200 inline-flex items-center justify-center gap-1 transition cursor-pointer"
              >
                Inspect NH-216 Highway &amp; Car Care Frontage
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

export function NavigationRail() {
  const compassDeg = useMahendraStore((s) => s.compassDeg);
  const isCarVisiting = useMahendraStore((s) => s.isCarVisiting);
  const viewMode = useMahendraStore((s) => s.viewMode);
  const setViewMode = useMahendraStore((s) => s.setViewMode);
  const selectedPlotId = useMahendraStore((s) => s.selectedPlotId);
  const showScenePanel = useMahendraStore((s) => s.showScenePanel);
  const issueCameraCommand = useMahendraStore((s) => s.issueCameraCommand);
  const [isFs, setIsFs] = useState(false);

  useEffect(() => {
    const onFsChange = () => setIsFs(Boolean(document.fullscreenElement));
    document.addEventListener("fullscreenchange", onFsChange);
    return () => document.removeEventListener("fullscreenchange", onFsChange);
  }, []);

  const toggleFullscreen = async () => {
    try {
      if (!document.fullscreenElement) await document.documentElement.requestFullscreen();
      else await document.exitFullscreen();
    } catch {
      // Ignore if fullscreen blocked
    }
  };

  if (isCarVisiting) return null;

  const shiftClass = selectedPlotId
    ? "md:right-[376px]"
    : showScenePanel
      ? "md:right-[316px]"
      : "right-2.5";

  return (
    <div
      className={`fixed right-2.5 ${shiftClass} top-1/2 -translate-y-1/2 z-20 flex flex-col items-center gap-1.5 transition-all duration-300`}
    >
      <button
        onClick={() => issueCameraCommand({ type: "north", nonce: Date.now() })}
        title="True North Compass — click to align North-up"
        className="glass-panel h-10 w-10 rounded-full flex items-center justify-center text-white hover:border-amber-400/70 transition cursor-pointer"
      >
        <div
          className="flex flex-col items-center justify-center transition-transform duration-75"
          style={{ transform: `rotate(${-compassDeg}deg)` }}
        >
          <span className="block w-0 h-0 border-l-[4px] border-l-transparent border-r-[4px] border-r-transparent border-b-[7px] border-b-rose-400 -mb-0.5" />
          <span className="text-[9.5px] font-black leading-none text-white">N</span>
        </div>
      </button>

      <button
        onClick={() => setViewMode(viewMode === "3d" ? "top" : "3d")}
        title={`Switch to ${viewMode === "3d" ? "Top / 2D" : "3D Perspective"} (key: 2)`}
        className="h-10 w-10 rounded-xl bg-gradient-to-br from-[#f6c544] to-[#c87d14] text-[#12151b] font-extrabold text-xs shadow-lg shadow-amber-500/25 hover:brightness-110 transition cursor-pointer"
      >
        {viewMode === "3d" ? "2D" : "3D"}
      </button>

      <div className="glass-panel rounded-xl p-1 flex flex-col gap-0.5">
        <button
          onClick={() => issueCameraCommand({ type: "zoom", delta: -12, nonce: Date.now() })}
          title="Zoom in"
          className="h-8 w-8 rounded-lg flex items-center justify-center text-slate-200 hover:bg-white/12 hover:text-white transition cursor-pointer"
        >
          <Plus className="h-4 w-4" />
        </button>
        <button
          onClick={() => issueCameraCommand({ type: "zoom", delta: 12, nonce: Date.now() })}
          title="Zoom out"
          className="h-8 w-8 rounded-lg flex items-center justify-center text-slate-200 hover:bg-white/12 hover:text-white transition cursor-pointer"
        >
          <Minus className="h-4 w-4" />
        </button>
        <div className="h-px w-5 bg-white/10 mx-auto my-0.5" />
        <button
          onClick={() =>
            issueCameraCommand({
              type: viewMode === "top" ? "top" : "hero",
              nonce: Date.now(),
            })
          }
          title="Reset camera view (key: R)"
          className="h-8 w-8 rounded-lg flex items-center justify-center text-slate-200 hover:bg-white/12 hover:text-amber-300 transition cursor-pointer"
        >
          <RotateCcw className="h-3.5 w-3.5" />
        </button>
        <button
          onClick={toggleFullscreen}
          title={isFs ? "Exit fullscreen" : "Enter fullscreen"}
          className="h-8 w-8 rounded-lg flex items-center justify-center text-slate-200 hover:bg-white/12 hover:text-white transition cursor-pointer"
        >
          {isFs ? <Minimize2 className="h-3.5 w-3.5" /> : <Maximize2 className="h-3.5 w-3.5" />}
        </button>
      </div>
    </div>
  );
}

export function BottomHintPill() {
  const viewMode = useMahendraStore((s) => s.viewMode);
  const isCarVisiting = useMahendraStore((s) => s.isCarVisiting);
  const selectedPlotId = useMahendraStore((s) => s.selectedPlotId);
  const activeModalTab = useMahendraStore((s) => s.activeModalTab);

  if (activeModalTab || isCarVisiting) return null;

  return (
    <div
      className={`hidden sm:flex fixed bottom-3 left-1/2 -translate-x-1/2 z-10 pointer-events-none transition-opacity duration-200 ${
        selectedPlotId ? "opacity-0 lg:opacity-100" : "opacity-100"
      }`}
    >
      <div className="glass-panel rounded-full px-3.5 py-1.5 text-[11px] text-slate-200/90 flex items-center gap-2">
        <span>
          Click any plot · {viewMode === "top" ? "drag to pan" : "drag to orbit"} · scroll to zoom
        </span>
        <span className="text-white/25">|</span>
        <span className="text-amber-300/90 font-medium">
          Keys: / Search · T Tour · 2 2D/3D · R Reset
        </span>
      </div>
    </div>
  );
}
