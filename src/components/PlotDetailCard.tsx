"use client";

import { useMemo, useState } from "react";
import {
  Calculator,
  ChevronLeft,
  ChevronRight,
  Compass,
  GitCompareArrows,
  Home,
  Phone,
  Share2,
  X,
} from "lucide-react";
import { MAHENDRA_PLOTS, PLOT_MAP } from "@/data/mahendraLayout";
import { CONTACT_NUMBERS, PROJECT_INFO } from "@/data/mahendraMeta";
import { formatINR, getEffectivePlotStatus, useMahendraStore } from "@/store/useMahendraStore";

export function PlotDetailCard() {
  const selectedPlotId = useMahendraStore((s) => s.selectedPlotId);
  const selectPlot = useMahendraStore((s) => s.selectPlot);
  const statuses = useMahendraStore((s) => s.statuses);
  const localOverrides = useMahendraStore((s) => s.localOverrides);
  const realtorMode = useMahendraStore((s) => s.realtorMode);
  const togglePlotStatusLocal = useMahendraStore((s) => s.togglePlotStatusLocal);
  const ratePerSqYd = useMahendraStore((s) => s.ratePerSqYd);
  const setRatePerSqYd = useMahendraStore((s) => s.setRatePerSqYd);
  const comparedPlotIds = useMahendraStore((s) => s.comparedPlotIds);
  const toggleComparePlot = useMahendraStore((s) => s.toggleComparePlot);
  const setShowCompareBar = useMahendraStore((s) => s.setShowCompareBar);
  const villaPreviewPlotIds = useMahendraStore((s) => s.villaPreviewPlotIds);
  const toggleVillaPreview = useMahendraStore((s) => s.toggleVillaPreview);
  const showToast = useMahendraStore((s) => s.showToast);

  const [showEmi, setShowEmi] = useState(false);
  const [downPct, setDownPct] = useState(25);
  const [tenureYr, setTenureYr] = useState(10);
  const [interestPct, setInterestPct] = useState(8.9);

  const plot = selectedPlotId ? PLOT_MAP[selectedPlotId] : null;
  const status = plot ? getEffectivePlotStatus(plot.id, statuses, localOverrides) : "sold";
  const hasVillaPreview = plot ? villaPreviewPlotIds.includes(plot.id) : false;

  const idx = useMemo(
    () => (plot ? MAHENDRA_PLOTS.findIndex((p) => p.id === plot.id) : -1),
    [plot]
  );

  if (!plot) return null;

  const totalPrice = Math.round(plot.areaSqYd * ratePerSqYd);
  const isCompared = comparedPlotIds.includes(plot.id);

  const downAmount = (totalPrice * downPct) / 100;
  const principal = Math.max(0, totalPrice - downAmount);
  const monthlyRate = interestPct / 12 / 100;
  const months = tenureYr * 12;
  const emi =
    monthlyRate > 0
      ? (principal * monthlyRate * Math.pow(1 + monthlyRate, months)) /
        (Math.pow(1 + monthlyRate, months) - 1)
      : principal / Math.max(1, months);
  const stampDutyEst = Math.round(totalPrice * 0.075);

  const shareUrl = (() => {
    const base =
      process.env.NEXT_PUBLIC_SITE_URL?.trim() ||
      (typeof window !== "undefined" ? window.location.origin : "");
    return `${base}/#plot-${encodeURIComponent(plot.id)}`;
  })();

  const handleShare = () => {
    const text = `Sri Mahendra Estates (KAUDA L.P.No. 4/2026/1104 · Turangi NH-216)\nPlot ${plot.id} (${status === "available" ? "AVAILABLE" : "BOOKED"})\nArea: ${plot.areaSqYd.toFixed(2)} sq yd · Size: ${plot.sizeLabel}\nFacing: ${plot.facing} · Road: ${plot.roadWidthFt}' CC\n3D View: ${shareUrl}`;
    const waNumber =
      process.env.NEXT_PUBLIC_CONTACT_WHATSAPP?.replace(/\D/g, "") ||
      CONTACT_NUMBERS[0].whatsapp;
    const waUrl = `https://wa.me/${waNumber}?text=${encodeURIComponent(text)}`;
    window.open(waUrl, "_blank", "noopener,noreferrer");
  };

  const handleCopyLink = async () => {
    try {
      await navigator.clipboard.writeText(shareUrl);
      showToast(`Direct 3D link copied for Plot ${plot.id}`, "success");
    } catch {
      showToast(shareUrl, "info");
    }
  };

  const cyclePlot = (dir: -1 | 1) => {
    if (idx < 0) return;
    const nextIdx = (idx + dir + MAHENDRA_PLOTS.length) % MAHENDRA_PLOTS.length;
    selectPlot(MAHENDRA_PLOTS[nextIdx].id, true);
  };

  return (
    <aside className="fixed z-30 right-2.5 bottom-3 top-auto md:top-[72px] xl:top-[68px] md:bottom-auto w-[calc(100vw-20px)] sm:w-[356px] max-h-[70vh] md:max-h-[calc(100vh-88px)] glass-panel-strong rounded-2xl flex flex-col overflow-hidden">
      {/* Header */}
      <div className="px-4 pt-3.5 pb-3 border-b border-white/10">
        <div className="flex items-center justify-between text-[10px] font-bold tracking-[0.14em] text-slate-400 uppercase mb-1.5">
          <span>{PROJECT_INFO.brand} · {plot.block}</span>
          <div className="flex items-center gap-0.5">
            <button
              onClick={() => cyclePlot(-1)}
              title="Previous plot (←)"
              className="rounded-lg p-1 text-slate-300 hover:bg-white/10 hover:text-white transition cursor-pointer"
            >
              <ChevronLeft className="h-3.5 w-3.5" />
            </button>
            <button
              onClick={() => cyclePlot(1)}
              title="Next plot (→)"
              className="rounded-lg p-1 text-slate-300 hover:bg-white/10 hover:text-white transition cursor-pointer"
            >
              <ChevronRight className="h-3.5 w-3.5" />
            </button>
            <button
              onClick={() => selectPlot(null)}
              aria-label="Close plot details"
              title="Close (Esc)"
              className="rounded-lg p-1 text-slate-300 hover:bg-white/10 hover:text-white transition cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <h2 className="font-[family-name:var(--font-space-grotesk)] font-extrabold text-3xl leading-none text-white">
              Plot {plot.id}
            </h2>
            <button
              onClick={() => {
                if (realtorMode) {
                  togglePlotStatusLocal(plot.id);
                } else {
                  showToast("Enable Realtor Live Edit inside Scene panel to toggle status", "info");
                }
              }}
              className={`px-2.5 py-0.5 rounded-full text-[10.5px] font-extrabold tracking-wider uppercase border transition ${
                status === "available"
                  ? "border-emerald-400/60 bg-emerald-500/18 text-emerald-300"
                  : "border-rose-400/60 bg-rose-500/18 text-rose-300"
              } ${realtorMode ? "cursor-pointer hover:scale-105 ring-1 ring-amber-400/50" : "cursor-default"}`}
            >
              {status === "available" ? "Open" : "Booked"}
              {realtorMode && " ↻"}
            </button>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-1.5 mt-2.5">
          <span className="inline-flex items-center gap-1 rounded-full border border-amber-400/50 bg-amber-400/10 px-2.5 py-0.5 text-[11px] font-semibold text-amber-200">
            <Compass className="h-3 w-3" />
            Facing {plot.facing}
          </span>
          <span className="rounded-full border border-white/15 bg-white/5 px-2.5 py-0.5 text-[11px] font-medium text-slate-200">
            {plot.kind}
          </span>
          <span className="rounded-full border border-sky-400/40 bg-sky-500/12 px-2.5 py-0.5 text-[11px] font-medium text-sky-200">
            Water Tap Included
          </span>
        </div>
      </div>

      {/* Scrollable Body */}
      <div className="overflow-y-auto mahendra-scroll px-4 py-3 space-y-3">
        {/* 1-Click 3D DMOCE Villa Preview Toggle */}
        <button
          onClick={() => toggleVillaPreview(plot.id)}
          className={`w-full rounded-xl px-3 py-2.5 border text-xs font-bold inline-flex items-center justify-center gap-2 transition cursor-pointer ${
            hasVillaPreview
              ? "border-amber-400/75 bg-amber-400/20 text-amber-200 shadow-lg shadow-amber-500/10"
              : "border-emerald-400/40 bg-emerald-500/12 text-emerald-200 hover:bg-emerald-500/20"
          }`}
        >
          <Home className="h-3.5 w-3.5" />
          {hasVillaPreview
            ? "Hide 3D Duplex Villa Preview"
            : "Preview 2BHK/3BHK Solar Villa on Plot"}
        </button>

        {/* Key Specs Grid */}
        <div className="grid grid-cols-2 gap-2">
          {[
            { label: "OFFICIAL AREA", value: `${plot.areaSqYd.toFixed(2)} sq yd` },
            { label: "PLOT SIZE", value: plot.sizeLabel },
            { label: "EST. VALUE", value: formatINR(totalPrice), accent: true },
            { label: "ROAD ACCESS", value: `${plot.roadWidthFt}' CC Road` },
            { label: "SURVEY R.S. NO.", value: "14-39, 40, 41" },
            { label: "APPROVAL", value: "KAUDA 4/2026" },
          ].map((item) => (
            <div
              key={item.label}
              className="rounded-xl bg-white/[0.045] border border-white/8 px-2.5 py-2"
            >
              <div className="text-[9.5px] font-bold tracking-wider text-slate-400 uppercase">
                {item.label}
              </div>
              <div className={`text-[13px] font-bold mt-0.5 ${item.accent ? "text-amber-300" : "text-white"}`}>
                {item.value}
              </div>
            </div>
          ))}
        </div>

        {/* Cardinal Dimensions Diagram */}
        <div className="rounded-xl bg-white/[0.035] border border-white/8 p-3">
          <div className="text-[9.5px] font-bold tracking-wider text-slate-400 uppercase mb-2">
            Boundary Measurements (in feet)
          </div>
          <div className="relative h-20 flex items-center justify-center">
            <div className="w-32 h-11 rounded-md border-2 border-dashed border-amber-400/55 bg-amber-400/5 flex items-center justify-center text-[10px] font-bold text-amber-200/80">
              Plot {plot.id}
            </div>
            <span className="absolute top-0 left-1/2 -translate-x-1/2 text-[11px] font-bold text-white">
              N {plot.dimensions.n}&apos;
            </span>
            <span className="absolute bottom-0 left-1/2 -translate-x-1/2 text-[11px] font-bold text-white">
              S {plot.dimensions.s}&apos;
            </span>
            <span className="absolute left-0 top-1/2 -translate-y-1/2 text-[11px] font-bold text-white">
              W {plot.dimensions.w}&apos;
            </span>
            <span className="absolute right-0 top-1/2 -translate-y-1/2 text-[11px] font-bold text-white">
              E {plot.dimensions.e}&apos;
            </span>
          </div>
        </div>

        {/* Price & EMI Calculator with Editable Rate */}
        <div className="rounded-xl bg-white/[0.035] border border-white/8 overflow-hidden">
          <button
            onClick={() => setShowEmi(!showEmi)}
            className="w-full px-3 py-2.5 flex items-center justify-between text-xs font-semibold text-slate-200 hover:bg-white/5 transition cursor-pointer"
          >
            <span className="inline-flex items-center gap-1.5">
              <Calculator className="h-3.5 w-3.5 text-amber-300" />
              Rate &amp; EMI Estimator
            </span>
            <span className="text-amber-300 text-[11px]">{showEmi ? "Hide" : "Open"}</span>
          </button>

          {showEmi && (
            <div className="px-3 pb-3 pt-1 space-y-2.5 border-t border-white/8">
              <div>
                <div className="flex justify-between text-[11px] mb-1">
                  <span className="text-slate-400">Rate / sq yd (adjustable)</span>
                  <span className="font-bold text-amber-300">₹{ratePerSqYd.toLocaleString("en-IN")}</span>
                </div>
                <input
                  type="range"
                  min={10000}
                  max={35000}
                  step={500}
                  value={ratePerSqYd}
                  onChange={(e) => setRatePerSqYd(Number(e.target.value))}
                  className="w-full mahendra-range-neutral"
                />
              </div>

              <div>
                <div className="flex justify-between text-[11px]">
                  <span className="text-slate-400">Down Payment ({downPct}%)</span>
                  <span className="font-semibold text-white">{formatINR(downAmount)}</span>
                </div>
                <input
                  type="range"
                  min={10}
                  max={70}
                  step={5}
                  value={downPct}
                  onChange={(e) => setDownPct(Number(e.target.value))}
                  className="w-full mahendra-range-neutral"
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <div className="flex justify-between text-[10.5px] mb-1">
                    <span className="text-slate-400">Tenure</span>
                    <span className="text-white font-semibold">{tenureYr} yr</span>
                  </div>
                  <input
                    type="range"
                    min={3}
                    max={20}
                    step={1}
                    value={tenureYr}
                    onChange={(e) => setTenureYr(Number(e.target.value))}
                    className="w-full mahendra-range-neutral"
                  />
                </div>
                <div>
                  <div className="flex justify-between text-[10.5px] mb-1">
                    <span className="text-slate-400">Rate</span>
                    <span className="text-white font-semibold">{interestPct}%</span>
                  </div>
                  <input
                    type="range"
                    min={7}
                    max={14}
                    step={0.1}
                    value={interestPct}
                    onChange={(e) => setInterestPct(Number(e.target.value))}
                    className="w-full mahendra-range-neutral"
                  />
                </div>
              </div>

              <div className="rounded-lg bg-amber-400/10 border border-amber-400/25 px-2.5 py-2 flex items-center justify-between">
                <div>
                  <div className="text-[10px] text-amber-200/80 uppercase font-bold">Est. Monthly EMI</div>
                  <div className="text-base font-extrabold text-amber-300">{formatINR(Math.round(emi))}</div>
                </div>
                <div className="text-right">
                  <div className="text-[9.5px] text-slate-400">Est. Reg. (~7.5%)</div>
                  <div className="text-[11px] font-bold text-slate-200">{formatINR(stampDutyEst)}</div>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Direct Booking Contacts */}
        <div className="rounded-xl bg-white/[0.03] border border-white/8 p-2.5 space-y-1.5">
          <div className="text-[9.5px] font-bold tracking-wider text-slate-400 uppercase">
            Direct Site Visit &amp; Bookings
          </div>
          <div className="grid grid-cols-3 gap-1">
            {CONTACT_NUMBERS.map((c) => (
              <a
                key={c.phone}
                href={`tel:+91${c.phone}`}
                className="rounded-lg bg-white/6 hover:bg-emerald-500/20 border border-white/10 hover:border-emerald-400/40 py-1.5 px-1 text-center text-[10px] font-bold text-slate-100 inline-flex items-center justify-center gap-1 transition"
              >
                <Phone className="h-2.5 w-2.5 text-emerald-400 shrink-0" />
                {c.phone.slice(0, 5)}…
              </a>
            ))}
          </div>
        </div>
      </div>

      {/* Footer Actions */}
      <div className="px-4 py-3 border-t border-white/10 bg-white/[0.02] flex items-center gap-2">
        <button
          onClick={() => {
            toggleComparePlot(plot.id);
            if (!isCompared && comparedPlotIds.length >= 1) setShowCompareBar(true);
          }}
          className={`inline-flex items-center justify-center gap-1 rounded-xl px-2.5 py-2 text-xs font-semibold border transition cursor-pointer ${
            isCompared
              ? "border-sky-400/70 bg-sky-500/20 text-sky-200"
              : "border-white/12 bg-white/5 text-slate-200 hover:bg-white/10"
          }`}
        >
          <GitCompareArrows className="h-3.5 w-3.5" />
          {isCompared ? "Pinned" : "Compare"}
        </button>

        <button
          onClick={handleCopyLink}
          className="inline-flex items-center justify-center rounded-xl px-2.5 py-2 text-xs font-semibold border border-white/12 bg-white/5 text-slate-200 hover:bg-white/10 transition cursor-pointer"
        >
          Copy Link
        </button>

        <button
          onClick={handleShare}
          className="flex-1 whitespace-nowrap inline-flex items-center justify-center gap-1.5 rounded-xl px-3 py-2 text-xs font-bold bg-emerald-500 hover:bg-emerald-400 text-[#0b1610] shadow-lg shadow-emerald-500/20 transition cursor-pointer"
        >
          <Share2 className="h-3.5 w-3.5 shrink-0" />
          WhatsApp
        </button>
      </div>
    </aside>
  );
}
