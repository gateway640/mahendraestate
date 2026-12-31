"use client";

import { useMemo } from "react";
import { RotateCcw, Search, X } from "lucide-react";
import { MAHENDRA_PLOTS } from "@/data/mahendraLayout";
import { formatINR, getEffectivePlotStatus, useMahendraStore } from "@/store/useMahendraStore";
import type { FacingFilter, PlotDefinition } from "@/types/plot";

const FACING_CHIPS: FacingFilter[] = ["all", "East", "West", "South", "Corner"];
const BLOCK_CHIPS: Array<"all" | PlotDefinition["block"]> = [
  "all",
  "Block 1",
  "Block 2",
  "Block 3",
  "Block 4",
  "Block 5",
  "Block 6",
];

export function PlotsDrawer() {
  const showPlotsDrawer = useMahendraStore((s) => s.showPlotsDrawer);
  const setShowPlotsDrawer = useMahendraStore((s) => s.setShowPlotsDrawer);
  const statuses = useMahendraStore((s) => s.statuses);
  const localOverrides = useMahendraStore((s) => s.localOverrides);
  const ratePerSqYd = useMahendraStore((s) => s.ratePerSqYd);
  const filterMode = useMahendraStore((s) => s.filterMode);
  const setFilterMode = useMahendraStore((s) => s.setFilterMode);
  const facingFilter = useMahendraStore((s) => s.facingFilter);
  const setFacingFilter = useMahendraStore((s) => s.setFacingFilter);
  const blockFilter = useMahendraStore((s) => s.blockFilter);
  const setBlockFilter = useMahendraStore((s) => s.setBlockFilter);
  const searchQuery = useMahendraStore((s) => s.searchQuery);
  const setSearchQuery = useMahendraStore((s) => s.setSearchQuery);
  const selectedPlotId = useMahendraStore((s) => s.selectedPlotId);
  const selectPlot = useMahendraStore((s) => s.selectPlot);
  const setHoveredPlot = useMahendraStore((s) => s.setHoveredPlot);
  const villaPreviewPlotIds = useMahendraStore((s) => s.villaPreviewPlotIds);

  const filtered = useMemo(() => {
    const q = searchQuery.trim();
    return MAHENDRA_PLOTS.filter((p) => {
      const st = getEffectivePlotStatus(p.id, statuses, localOverrides);
      if (filterMode !== "all" && filterMode !== st) return false;
      if (blockFilter !== "all" && p.block !== blockFilter) return false;
      if (facingFilter === "Corner" && p.kind !== "Corner") return false;
      if (facingFilter !== "all" && facingFilter !== "Corner" && !p.facing.includes(facingFilter)) {
        return false;
      }
      if (q && !p.id.includes(q)) return false;
      return true;
    });
  }, [statuses, localOverrides, filterMode, blockFilter, facingFilter, searchQuery]);

  if (!showPlotsDrawer) return null;

  const hasExtraFilters =
    filterMode !== "all" || facingFilter !== "all" || blockFilter !== "all" || searchQuery !== "";

  return (
    <aside className="fixed top-[72px] xl:top-[68px] left-2.5 bottom-3 w-[312px] max-w-[calc(100vw-20px)] glass-panel-strong rounded-2xl flex flex-col z-30 overflow-hidden">
      <div className="px-3.5 py-3 border-b border-white/10 flex items-center justify-between">
        <div>
          <h2 className="font-[family-name:var(--font-space-grotesk)] font-bold text-sm text-white">
            Plot Explorer (80 Plots)
          </h2>
          <p className="text-[11px] text-slate-400">
            Showing <span className="text-amber-300 font-semibold">{filtered.length}</span> of{" "}
            {MAHENDRA_PLOTS.length} plots
          </p>
        </div>
        <div className="flex items-center gap-1">
          {hasExtraFilters && (
            <button
              onClick={() => {
                setFilterMode("all");
                setFacingFilter("all");
                setBlockFilter("all");
                setSearchQuery("");
              }}
              title="Reset filters"
              className="rounded-lg p-1.5 text-slate-300 hover:bg-white/10 hover:text-amber-300 transition cursor-pointer"
            >
              <RotateCcw className="h-3.5 w-3.5" />
            </button>
          )}
          <button
            onClick={() => setShowPlotsDrawer(false)}
            aria-label="Close Plot Explorer"
            className="rounded-lg p-1.5 text-slate-300 hover:bg-white/10 hover:text-white transition cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      </div>

      <div className="px-3 py-2.5 space-y-2 border-b border-white/10 bg-white/[0.02]">
        <div className="relative">
          <Search className="h-3.5 w-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
          <input
            id="drawer-plot-filter"
            name="drawerPlotFilter"
            aria-label="Filter plot number"
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Filter plot number (1–80)"
            className="w-full rounded-xl bg-white/6 border border-white/10 pl-8 pr-3 py-1.5 text-xs text-white placeholder:text-slate-400 focus:outline-none focus:border-amber-400/60"
          />
        </div>

        <div className="flex flex-wrap gap-1">
          {FACING_CHIPS.map((fc) => (
            <button
              key={fc}
              onClick={() => setFacingFilter(fc)}
              className={`px-2 py-0.5 rounded-full text-[10.5px] font-semibold border transition cursor-pointer ${
                facingFilter === fc
                  ? "border-amber-400/70 bg-amber-400/20 text-amber-200"
                  : "border-white/10 bg-white/4 text-slate-300 hover:bg-white/10"
              }`}
            >
              {fc === "all" ? "Any Facing" : fc}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap gap-1">
          {BLOCK_CHIPS.map((blk) => (
            <button
              key={blk}
              onClick={() => setBlockFilter(blk)}
              className={`px-2 py-0.5 rounded-lg text-[10px] font-semibold border transition cursor-pointer ${
                blockFilter === blk
                  ? "border-sky-400/60 bg-sky-500/18 text-sky-200"
                  : "border-white/10 bg-white/4 text-slate-300 hover:bg-white/10"
              }`}
            >
              {blk === "all" ? "All Blocks" : blk.replace("Block ", "B")}
            </button>
          ))}
        </div>
      </div>

      <div className="flex-1 overflow-y-auto mahendra-scroll p-2.5">
        {filtered.length === 0 ? (
          <div className="h-32 flex items-center justify-center text-xs text-slate-400 text-center px-4">
            No plots match these filters. Try clearing facing or block filters.
          </div>
        ) : (
          <div className="grid grid-cols-3 gap-1.5">
            {filtered.map((p) => {
              const st = getEffectivePlotStatus(p.id, statuses, localOverrides);
              const active = selectedPlotId === p.id;
              const hasVilla = villaPreviewPlotIds.includes(p.id);
              return (
                <button
                  key={p.id}
                  onClick={() => selectPlot(p.id, true)}
                  onMouseEnter={() => setHoveredPlot(p.id)}
                  onMouseLeave={() => setHoveredPlot(null)}
                  className={`relative rounded-xl px-2 py-2 text-left border transition overflow-hidden cursor-pointer ${
                    active
                      ? "border-amber-400 bg-amber-400/18 shadow-md shadow-amber-500/10"
                      : "border-white/10 bg-white/[0.04] hover:bg-white/[0.09] hover:border-white/25"
                  }`}
                >
                  <span
                    className={`absolute left-0 top-0 bottom-0 w-1 ${
                      active ? "bg-amber-400" : st === "available" ? "bg-emerald-400" : "bg-rose-500"
                    }`}
                  />
                  <div className="pl-1.5">
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-xs text-white leading-none">{p.id}</span>
                      {hasVilla && <span className="text-[9px]">🏡</span>}
                    </div>
                    <div className="text-[10px] text-slate-300 mt-1">{p.areaSqYd.toFixed(0)} yd²</div>
                    <div className="text-[9px] text-slate-400 truncate mt-0.5">
                      {formatINR(p.areaSqYd * ratePerSqYd)}
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </div>
    </aside>
  );
}
