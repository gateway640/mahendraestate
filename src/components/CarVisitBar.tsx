"use client";

import { useEffect, useMemo, useState } from "react";
import {
  AlertTriangle,
  Car,
  ChevronLeft,
  ChevronRight,
  Eye,
  Flame,
  Gamepad2,
  Megaphone,
  Navigation,
  Pause,
  Play,
  RotateCcw,
  SkipBack,
  SkipForward,
  Volume2,
  VolumeX,
  X,
} from "lucide-react";
import {
  AVENUE_40FT_POLY,
  BLOCK_CURB_PADS,
  CAR_VISIT_STOPS,
  MAHENDRA_PLOTS,
  NH216_HIGHWAY_CENTERLINE,
} from "@/data/mahendraLayout";
import { getEffectivePlotStatus, useMahendraStore } from "@/store/useMahendraStore";
import { carSoundEngine } from "@/three/carAudio";
import { carManualInput } from "@/three/carPhysics";

function toRadarPts(pts: Array<[number, number]>) {
  return pts.map(([x, z]) => `${(58 + x * 0.92).toFixed(1)},${(34 + z * 1.2).toFixed(1)}`).join(" ");
}

function HoldButton({
  onHoldChange,
  className,
  children,
  title,
}: {
  onHoldChange: (pressed: boolean) => void;
  className: string;
  children: React.ReactNode;
  title?: string;
}) {
  return (
    <button
      type="button"
      title={title}
      onPointerDown={(e) => {
        e.preventDefault();
        carSoundEngine.unlock();
        onHoldChange(true);
      }}
      onPointerUp={() => onHoldChange(false)}
      onPointerLeave={() => onHoldChange(false)}
      onPointerCancel={() => onHoldChange(false)}
      className={className}
    >
      {children}
    </button>
  );
}

export function CarVisitBar() {
  const isCarVisiting = useMahendraStore((s) => s.isCarVisiting);
  const carVisitPaused = useMahendraStore((s) => s.carVisitPaused);
  const carVisitSpeed = useMahendraStore((s) => s.carVisitSpeed);
  const carCameraMode = useMahendraStore((s) => s.carCameraMode);
  const carDriveMode = useMahendraStore((s) => s.carDriveMode);
  const carSpeedKmh = useMahendraStore((s) => s.carSpeedKmh);
  const carGear = useMahendraStore((s) => s.carGear);
  const carRpmNorm = useMahendraStore((s) => s.carRpmNorm);
  const carNitro = useMahendraStore((s) => s.carNitro);
  const carHp = useMahendraStore((s) => s.carHp);
  const carPosXZ = useMahendraStore((s) => s.carPosXZ);
  const carHeadingDeg = useMahendraStore((s) => s.carHeadingDeg);
  const carImpactEvent = useMahendraStore((s) => s.carImpactEvent);
  const carStopIndex = useMahendraStore((s) => s.carStopIndex);
  const carProgress = useMahendraStore((s) => s.carProgress);

  const setCarVisitPaused = useMahendraStore((s) => s.setCarVisitPaused);
  const setCarVisitSpeed = useMahendraStore((s) => s.setCarVisitSpeed);
  const setCarCameraMode = useMahendraStore((s) => s.setCarCameraMode);
  const setCarDriveMode = useMahendraStore((s) => s.setCarDriveMode);
  const triggerCarReset = useMahendraStore((s) => s.triggerCarReset);
  const jumpCarToProgress = useMahendraStore((s) => s.jumpCarToProgress);
  const stopCarVisit = useMahendraStore((s) => s.stopCarVisit);
  const statuses = useMahendraStore((s) => s.statuses);
  const localOverrides = useMahendraStore((s) => s.localOverrides);

  const [muted, setMuted] = useState(false);
  const [showImpactAlert, setShowImpactAlert] = useState(false);

  useEffect(() => {
    if (!carImpactEvent) return;
    setShowImpactAlert(true);
    const t = setTimeout(() => setShowImpactAlert(false), 1500);
    return () => clearTimeout(t);
  }, [carImpactEvent]);

  const openCount = useMemo(
    () =>
      MAHENDRA_PLOTS.filter(
        (p) => getEffectivePlotStatus(p.id, statuses, localOverrides) === "available"
      ).length,
    [statuses, localOverrides]
  );

  const radarStatic = useMemo(
    () => ({
      avenue: toRadarPts(AVENUE_40FT_POLY),
      highway: toRadarPts(NH216_HIGHWAY_CENTERLINE),
      blocks: BLOCK_CURB_PADS.map((b) => toRadarPts(b)),
    }),
    []
  );

  if (!isCarVisiting) return null;

  const stop = CAR_VISIT_STOPS[carStopIndex] ?? CAR_VISIT_STOPS[0];
  const prevIdx = Math.max(0, carStopIndex - 1);
  const nextIdx = Math.min(CAR_VISIT_STOPS.length - 1, carStopIndex + 1);

  const rx = Math.max(6, Math.min(114, 58 + carPosXZ[0] * 0.92));
  const ry = Math.max(6, Math.min(62, 34 + carPosXZ[1] * 1.2));
  // Heading 0 = +Z (down on SVG radar)
  const svgRot = 180 - carHeadingDeg;

  return (
    <>
      {/* Screen-Edge Crash Vignette Flash on Impact */}
      {showImpactAlert && (
        <div
          className="fixed inset-0 z-30 pointer-events-none transition-opacity duration-300"
          style={{
            boxShadow: "inset 0 0 90px 24px rgba(239, 68, 68, 0.55)",
          }}
        />
      )}

      {/* Impact Floating Pill */}
      {showImpactAlert && carImpactEvent && (
        <div className="fixed top-20 left-1/2 -translate-x-1/2 z-50 pointer-events-none animate-bounce">
          <div className="inline-flex items-center gap-2 rounded-full border border-rose-400/75 bg-rose-950/90 backdrop-blur-md px-4 py-1.5 shadow-xl shadow-rose-950/60">
            <AlertTriangle className="h-4 w-4 text-rose-400" />
            <span className="text-xs font-extrabold uppercase tracking-wide text-rose-100">
              Crash! {carImpactEvent.label} · Armor {carHp}%
            </span>
          </div>
        </div>
      )}

      {/* Floating CAD-Accurate Live Mini-Map Radar (Top-Left Game Corner) */}
      <div className="hidden sm:flex fixed top-[106px] xl:top-[74px] left-3 z-40 glass-panel-strong rounded-2xl border border-emerald-400/35 p-2 flex-col gap-1.5 shadow-2xl">
        <div className="flex items-center justify-between gap-2 px-1">
          <span className="text-[9px] font-extrabold uppercase tracking-wider text-emerald-300">
            Estate Radar
          </span>
          <span className="text-[9px] font-mono text-amber-300">
            {carDriveMode === "manual" ? "FREE DRIVE" : "AUTO"}
          </span>
        </div>
        <svg
          width="120"
          height="68"
          viewBox="0 0 120 68"
          className="rounded-xl bg-[#0b131d]/90 border border-white/10"
        >
          <polyline
            points={radarStatic.highway}
            fill="none"
            stroke="#475569"
            strokeWidth="5"
            strokeLinecap="round"
          />
          <polygon points={radarStatic.avenue} fill="#334155" />
          {radarStatic.blocks.map((pts, i) => (
            <polygon key={i} points={pts} fill="#10b981" fillOpacity="0.28" stroke="#34d399" strokeOpacity="0.55" strokeWidth="0.7" />
          ))}
          {/* Live Moving Player SUV Marker */}
          <g transform={`translate(${rx}, ${ry}) rotate(${svgRot})`}>
            <circle r="4.2" fill="#f59e0b" fillOpacity="0.28" />
            <polygon points="0,-4.5 3.2,3.5 0,1.8 -3.2,3.5" fill="#fbbf24" stroke="#ffffff" strokeWidth="0.7" />
          </g>
        </svg>
      </div>

      {/* Main Car Visit & Free-Fire-Style Game Deck */}
      <div className="fixed bottom-3 left-1/2 -translate-x-1/2 z-40 w-[min(820px,calc(100vw-16px))] glass-panel-strong rounded-2xl border border-amber-400/35 px-3.5 py-2.5 space-y-2">
        {/* Top HUD Row: Location + Digital Cluster (RPM/Gear/Speed/Nitro/HP) + Controls */}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="h-8 w-8 rounded-xl bg-amber-400/18 border border-amber-400/45 flex items-center justify-center shrink-0">
              {carDriveMode === "manual" ? (
                <Gamepad2 className="h-4 w-4 text-emerald-300" />
              ) : (
                <Car className="h-4 w-4 text-amber-300" />
              )}
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <span className="text-[10px] font-extrabold uppercase tracking-wider text-amber-300">
                  {carDriveMode === "manual"
                    ? "Free Drive Game"
                    : `Auto Tour · Corner ${carStopIndex + 1}/${CAR_VISIT_STOPS.length}`}
                </span>
                <span className="hidden sm:inline text-[10px] text-emerald-300 font-semibold">
                  · {openCount} Open Plots
                </span>
              </div>
              <div className="text-xs sm:text-sm font-bold text-white truncate">
                {stop.title}{" "}
                <span className="font-normal text-slate-300 text-xs">— {stop.subtitle}</span>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0 flex-wrap">
            {/* Digital Dashboard: Gear, Speed, RPM, N2O, HP */}
            <div className="inline-flex items-center gap-2 rounded-xl border border-white/15 bg-slate-950/75 px-2.5 py-1">
              <span
                className={`text-[10px] font-black px-1.5 py-0.5 rounded ${
                  carGear === "R"
                    ? "bg-amber-500/25 text-amber-300"
                    : carGear === "P"
                      ? "bg-slate-600/40 text-slate-300"
                      : "bg-emerald-500/25 text-emerald-300"
                }`}
              >
                {carGear === "R" || carGear === "P" ? carGear : `G${carGear}`}
              </span>
              <div className="flex items-baseline gap-0.5">
                <span className="font-mono text-xs font-extrabold text-white tabular-nums w-6 text-right">
                  {carSpeedKmh}
                </span>
                <span className="text-[9px] font-semibold text-slate-400">km/h</span>
              </div>
              {/* RPM & Nitro dual mini bars */}
              <div className="hidden sm:flex flex-col gap-0.5 w-12">
                <div className="h-1 w-full rounded-full bg-white/10 overflow-hidden" title="Engine RPM">
                  <div
                    className={`h-full transition-all duration-75 ${
                      carRpmNorm > 0.85 ? "bg-rose-400" : "bg-amber-400"
                    }`}
                    style={{ width: `${Math.round(carRpmNorm * 100)}%` }}
                  />
                </div>
                <div className="h-1 w-full rounded-full bg-white/10 overflow-hidden" title="Nitro Boost">
                  <div
                    className="h-full bg-sky-400 transition-all duration-75"
                    style={{ width: `${carNitro}%` }}
                  />
                </div>
              </div>
              <span
                className={`hidden sm:inline text-[9px] font-bold px-1 rounded ${
                  carHp > 60 ? "text-emerald-300" : carHp > 35 ? "text-amber-300" : "text-rose-400"
                }`}
                title="Vehicle Integrity"
              >
                HP {carHp}%
              </span>
            </div>

            {/* Dual Mode Switcher: Auto Tour vs Free Drive */}
            <div className="inline-flex rounded-xl bg-white/6 p-0.5 border border-white/12">
              <button
                onClick={() => {
                  carSoundEngine.unlock();
                  setCarDriveMode("auto");
                }}
                className={`inline-flex items-center gap-1 px-2 py-1 rounded-lg text-[11px] font-bold transition cursor-pointer ${
                  carDriveMode === "auto"
                    ? "bg-amber-400 text-[#12151b]"
                    : "text-slate-300 hover:text-white"
                }`}
              >
                <Navigation className="h-3 w-3" />
                Auto
              </button>
              <button
                onClick={() => {
                  carSoundEngine.unlock();
                  setCarDriveMode("manual");
                }}
                className={`inline-flex items-center gap-1 px-2 py-1 rounded-lg text-[11px] font-bold transition cursor-pointer ${
                  carDriveMode === "manual"
                    ? "bg-emerald-400 text-[#0c1a14]"
                    : "text-slate-300 hover:text-white"
                }`}
              >
                <Gamepad2 className="h-3 w-3" />
                Free Drive
              </button>
            </div>

            <button
              onClick={() => setCarCameraMode(carCameraMode === "pov" ? "chase" : "pov")}
              className="inline-flex items-center gap-1 rounded-xl border border-sky-400/40 bg-sky-500/15 hover:bg-sky-500/25 px-2 py-1.5 text-[11px] font-semibold text-sky-200 transition cursor-pointer"
              title="Toggle Camera (C key)"
            >
              <Eye className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">{carCameraMode === "pov" ? "Inside" : "Chase"}</span>
            </button>

            <button
              onClick={() => {
                carSoundEngine.unlock();
                const next = !muted;
                setMuted(next);
                carSoundEngine.setMuted(next);
              }}
              className="h-7 w-7 rounded-xl border border-white/12 bg-white/6 hover:bg-white/12 flex items-center justify-center text-slate-200 transition cursor-pointer"
              title={muted ? "Unmute Engine & SFX" : "Mute Engine & SFX"}
            >
              {muted ? <VolumeX className="h-3.5 w-3.5 text-rose-300" /> : <Volume2 className="h-3.5 w-3.5 text-emerald-300" />}
            </button>

            <button
              onClick={stopCarVisit}
              className="inline-flex items-center gap-1 rounded-xl border border-rose-400/40 bg-rose-500/15 hover:bg-rose-500/25 px-2 py-1.5 text-[11px] font-bold text-rose-200 transition cursor-pointer"
            >
              <X className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Exit</span>
            </button>
          </div>
        </div>

        {/* Bottom Mode-Specific Deck */}
        {carDriveMode === "auto" ? (
          <>
            <div className="flex items-center gap-2">
              <button
                onClick={() => {
                  carSoundEngine.unlock();
                  jumpCarToProgress(CAR_VISIT_STOPS[prevIdx].progress);
                }}
                title="Previous corner"
                className="h-8 w-8 rounded-lg bg-white/8 hover:bg-white/15 flex items-center justify-center text-white transition cursor-pointer shrink-0"
              >
                <SkipBack className="h-3.5 w-3.5" />
              </button>

              <button
                onClick={() => {
                  carSoundEngine.unlock();
                  if (carProgress >= 0.995) jumpCarToProgress(0);
                  else setCarVisitPaused(!carVisitPaused);
                }}
                className="h-8 px-3 rounded-lg bg-amber-400 hover:bg-amber-300 text-[#12151b] font-bold text-xs inline-flex items-center gap-1 transition cursor-pointer shrink-0"
              >
                {carVisitPaused ? <Play className="h-3.5 w-3.5" /> : <Pause className="h-3.5 w-3.5" />}
                {carVisitPaused ? "Drive" : "Pause"}
              </button>

              <button
                onClick={() => {
                  carSoundEngine.unlock();
                  jumpCarToProgress(CAR_VISIT_STOPS[nextIdx].progress);
                }}
                title="Next corner"
                className="h-8 w-8 rounded-lg bg-white/8 hover:bg-white/15 flex items-center justify-center text-white transition cursor-pointer shrink-0"
              >
                <SkipForward className="h-3.5 w-3.5" />
              </button>

              <button
                onClick={() =>
                  setCarVisitSpeed(carVisitSpeed === 1 ? 1.8 : carVisitSpeed === 1.8 ? 0.6 : 1)
                }
                className="h-8 px-2.5 rounded-lg border border-white/12 bg-white/6 hover:bg-white/12 text-[11px] font-bold text-slate-200 transition cursor-pointer shrink-0"
              >
                {carVisitSpeed}x
              </button>

              <input
                type="range"
                min={0}
                max={0.998}
                step={0.002}
                value={carProgress}
                onChange={(e) => {
                  carSoundEngine.unlock();
                  jumpCarToProgress(Number(e.target.value));
                }}
                aria-label="Car visit route progress"
                className="flex-1 mahendra-range-neutral"
              />

              <span className="hidden md:inline text-[10px] font-semibold text-emerald-300 shrink-0">
                Press W A S D to drive free!
              </span>
            </div>

            <div className="flex items-center gap-1 overflow-x-auto mahendra-scroll pb-0.5">
              {CAR_VISIT_STOPS.map((st, idx) => {
                const active = idx === carStopIndex;
                return (
                  <button
                    key={st.id}
                    onClick={() => {
                      carSoundEngine.unlock();
                      jumpCarToProgress(st.progress);
                    }}
                    className={`shrink-0 px-2 py-1 rounded-lg text-[10px] font-semibold border transition cursor-pointer ${
                      active
                        ? "border-amber-400 bg-amber-400/22 text-amber-200"
                        : "border-white/8 bg-white/[0.04] text-slate-300 hover:bg-white/10"
                    }`}
                  >
                    {idx + 1}. {st.title}
                  </button>
                );
              })}
            </div>
          </>
        ) : (
          /* FREE FIRE-STYLE MANUAL DRIVING CONTROLS */
          <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5">
            <div className="flex items-center gap-1.5">
              <HoldButton
                title="Steer Left (A / Left Arrow)"
                onHoldChange={(p) => {
                  carManualInput.left = p;
                }}
                className="h-10 w-12 rounded-xl border border-white/15 bg-white/10 active:bg-emerald-500/40 active:border-emerald-400 flex items-center justify-center text-white select-none touch-none cursor-pointer transition"
              >
                <ChevronLeft className="h-5 w-5" />
              </HoldButton>
              <HoldButton
                title="Steer Right (D / Right Arrow)"
                onHoldChange={(p) => {
                  carManualInput.right = p;
                }}
                className="h-10 w-12 rounded-xl border border-white/15 bg-white/10 active:bg-emerald-500/40 active:border-emerald-400 flex items-center justify-center text-white select-none touch-none cursor-pointer transition"
              >
                <ChevronRight className="h-5 w-5" />
              </HoldButton>

              <HoldButton
                title="Car Horn (H key)"
                onHoldChange={(p) => {
                  carManualInput.horn = p;
                  carSoundEngine.setHorn(p);
                }}
                className="h-10 px-2.5 rounded-xl border border-amber-400/35 bg-amber-400/12 active:bg-amber-400 active:text-slate-950 text-[11px] font-bold text-amber-200 inline-flex items-center gap-1 select-none touch-none cursor-pointer transition"
              >
                <Megaphone className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">HORN</span>
              </HoldButton>

              <button
                type="button"
                onClick={() => {
                  carSoundEngine.unlock();
                  triggerCarReset();
                }}
                title="Repair & Respawn at Twin-Gate Plaza (R key)"
                className="h-10 px-2.5 rounded-xl border border-white/12 bg-white/6 hover:bg-white/14 text-[11px] font-semibold text-slate-200 inline-flex items-center gap-1 cursor-pointer transition"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">Reset</span>
              </button>
            </div>

            <div className="hidden lg:flex items-center gap-1.5 text-[10px] text-slate-300">
              <span className="px-1.5 py-0.5 rounded bg-white/10 font-mono text-white">WASD</span>
              <span>Drive</span>
              <span className="px-1.5 py-0.5 rounded bg-white/10 font-mono text-white">SPACE</span>
              <span>Drift</span>
              <span className="px-1.5 py-0.5 rounded bg-white/10 font-mono text-sky-300">SHIFT</span>
              <span>Nitro</span>
              <span className="px-1.5 py-0.5 rounded bg-white/10 font-mono text-amber-300">H</span>
              <span>Horn</span>
              <span className="px-1.5 py-0.5 rounded bg-white/10 font-mono text-slate-200">C</span>
              <span>Cam</span>
            </div>

            <div className="flex items-center gap-1.5">
              <HoldButton
                title="Nitro Boost (Shift)"
                onHoldChange={(p) => {
                  carManualInput.boost = p;
                  carManualInput.forward = p;
                }}
                className="h-10 px-2.5 rounded-xl border border-sky-400/55 bg-sky-500/20 active:bg-sky-400 active:text-slate-950 text-[11px] font-extrabold text-sky-200 inline-flex items-center gap-1 select-none touch-none cursor-pointer transition"
              >
                <Flame className="h-3.5 w-3.5" />
                NITRO
              </HoldButton>
              <HoldButton
                title="Drift Handbrake (Space)"
                onHoldChange={(p) => {
                  carManualInput.brake = p;
                }}
                className="h-10 px-2.5 rounded-xl border border-rose-400/45 bg-rose-500/18 active:bg-rose-500 active:text-white text-[11px] font-bold text-rose-200 select-none touch-none cursor-pointer transition"
              >
                DRIFT
              </HoldButton>
              <HoldButton
                title="Reverse (S / Down Arrow)"
                onHoldChange={(p) => {
                  carManualInput.backward = p;
                }}
                className="h-10 px-2.5 rounded-xl border border-white/15 bg-white/10 active:bg-slate-400/40 text-[11px] font-bold text-slate-100 select-none touch-none cursor-pointer transition"
              >
                REV
              </HoldButton>
              <HoldButton
                title="Accelerate (W / Up Arrow)"
                onHoldChange={(p) => {
                  carManualInput.forward = p;
                }}
                className="h-10 px-3.5 rounded-xl border border-emerald-400/60 bg-emerald-500/25 active:bg-emerald-400 active:text-slate-950 text-xs font-extrabold text-emerald-100 select-none touch-none cursor-pointer transition"
              >
                GAS
              </HoldButton>
            </div>
          </div>
        )}
      </div>
    </>
  );
}
