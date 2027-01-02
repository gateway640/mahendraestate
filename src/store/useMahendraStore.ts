import { create } from "zustand";
import { MAHENDRA_PLOTS, SAMPLE_VILLA_PLOT_IDS } from "@/data/mahendraLayout";
import { PROJECT_INFO } from "@/data/mahendraMeta";
import type {
  CarCameraMode,
  CarDriveMode,
  FacingFilter,
  FilterMode,
  GroundStyle,
  InfoModalTab,
  LightingPreset,
  PlotDefinition,
  PlotStatus,
  PlotStyle,
  ViewMode,
} from "@/types/plot";

export type CameraCommand =
  | { type: "hero"; nonce: number }
  | { type: "top"; nonce: number }
  | { type: "zoom"; delta: number; nonce: number }
  | { type: "north"; nonce: number }
  | { type: "focusPlot"; plotId: string; nonce: number }
  | {
      type: "focusPoint";
      target: [number, number, number];
      offset: [number, number, number];
      nonce: number;
    };

interface ToastState {
  message: string;
  tone: "info" | "success" | "amber";
  id: number;
}

interface MahendraState {
  statuses: Record<string, PlotStatus>;
  localOverrides: Record<string, PlotStatus>;
  dataSource: "live-sheet" | "cached-snapshot";
  lastUpdatedAt: string | null;
  isSyncing: boolean;
  realtorMode: boolean;
  ratePerSqYd: number;

  selectedPlotId: string | null;
  hoveredPlotId: string | null;
  comparedPlotIds: string[];
  villaPreviewPlotIds: string[];

  filterMode: FilterMode;
  facingFilter: FacingFilter;
  blockFilter: "all" | PlotDefinition["block"];
  searchQuery: string;

  viewMode: ViewMode;
  isTouring: boolean;
  isCarVisiting: boolean;
  carVisitPaused: boolean;
  carVisitSpeed: number;
  carCameraMode: CarCameraMode;
  carDriveMode: CarDriveMode;
  carSpeedKmh: number;
  carGear: "P" | "R" | "1" | "2" | "3" | "4";
  carRpmNorm: number;
  carNitro: number;
  carHp: number;
  carPosXZ: [number, number];
  carHeadingDeg: number;
  carImpactEvent: { label: string; intensity: number; nonce: number } | null;
  carResetNonce: number;
  carStopIndex: number;
  carProgress: number; // 0..1 along route
  carJumpTarget: { progress: number; nonce: number } | null;
  lightingPreset: LightingPreset;
  sunHour: number;
  groundStyle: GroundStyle;
  plotStyle: PlotStyle;
  showTreesAndPoles: boolean;
  showTraffic: boolean;
  showLabels: boolean;
  showScenePanel: boolean;
  showPlotsDrawer: boolean;
  showLegend: boolean;
  showCompareBar: boolean;

  activeModalTab: InfoModalTab | null;

  compassDeg: number;
  sceneReady: boolean;
  cameraCommand: CameraCommand | null;

  toast: ToastState | null;

  applySyncPayload: (
    statuses: Record<string, PlotStatus>,
    source: "live-sheet" | "cached-snapshot",
    updatedAt: string
  ) => void;
  setSyncing: (val: boolean) => void;
  toggleRealtorMode: () => void;
  togglePlotStatusLocal: (plotId: string) => void;
  resetLocalOverrides: () => void;
  setRatePerSqYd: (rate: number) => void;

  selectPlot: (plotId: string | null, flyTo?: boolean) => void;
  setHoveredPlot: (plotId: string | null) => void;
  toggleComparePlot: (plotId: string) => void;
  clearCompared: () => void;
  toggleVillaPreview: (plotId: string) => void;
  setAllHousesVisible: (show: boolean) => void;
  toggleSampleCommunityVillas: () => void;
  clearVillaPreviews: () => void;

  setFilterMode: (mode: FilterMode) => void;
  setFacingFilter: (mode: FacingFilter) => void;
  setBlockFilter: (block: "all" | PlotDefinition["block"]) => void;
  setSearchQuery: (q: string) => void;

  setViewMode: (mode: ViewMode) => void;
  setTouring: (val: boolean) => void;
  startCarVisit: (startStopIndex?: number, mode?: CarDriveMode) => void;
  stopCarVisit: () => void;
  setCarVisitPaused: (val: boolean) => void;
  setCarVisitSpeed: (speed: number) => void;
  setCarCameraMode: (mode: CarCameraMode) => void;
  setCarDriveMode: (mode: CarDriveMode) => void;
  setCarPhysicsHud: (
    speedKmh: number,
    gear: "P" | "R" | "1" | "2" | "3" | "4",
    rpmNorm: number,
    nitro: number,
    posXZ: [number, number],
    headingDeg: number
  ) => void;
  triggerCarImpact: (label: string, intensity: number) => void;
  triggerCarReset: () => void;
  setCarTelemetry: (progress: number, stopIndex: number) => void;
  jumpCarToProgress: (progress: number) => void;
  setLightingPreset: (preset: LightingPreset) => void;
  setSunHour: (hour: number) => void;
  setGroundStyle: (style: GroundStyle) => void;
  setPlotStyle: (style: PlotStyle) => void;
  toggleTreesAndPoles: () => void;
  toggleTraffic: () => void;
  toggleLabels: () => void;
  setShowScenePanel: (val: boolean) => void;
  setShowPlotsDrawer: (val: boolean) => void;
  setShowLegend: (val: boolean) => void;
  setShowCompareBar: (val: boolean) => void;
  setActiveModalTab: (tab: InfoModalTab | null) => void;

  setCompassDeg: (deg: number) => void;
  setSceneReady: (val: boolean) => void;
  issueCameraCommand: (cmd: CameraCommand) => void;
  showToast: (message: string, tone?: ToastState["tone"]) => void;
  dismissToast: () => void;
}

const PRESET_HOURS: Record<LightingPreset, number> = {
  morning: 7.4,
  day: 11.4,
  golden: 17.4,
  evening: 20.0,
};

const initialStatuses: Record<string, PlotStatus> = Object.fromEntries(
  MAHENDRA_PLOTS.map((p) => [p.id, p.status])
);

let cmdNonce = 1;
let toastNonce = 1;
let impactNonce = 1;
let resetNonce = 1;

export const useMahendraStore = create<MahendraState>((set, get) => ({
  statuses: initialStatuses,
  localOverrides: {},
  dataSource: "cached-snapshot",
  lastUpdatedAt: null,
  isSyncing: false,
  realtorMode: false,
  ratePerSqYd: PROJECT_INFO.defaultRatePerSqYd,

  selectedPlotId: null,
  hoveredPlotId: null,
  comparedPlotIds: [],
  villaPreviewPlotIds: [],

  filterMode: "all",
  facingFilter: "all",
  blockFilter: "all",
  searchQuery: "",

  viewMode: "3d",
  isTouring: false,
  isCarVisiting: false,
  carVisitPaused: false,
  carVisitSpeed: 1,
  carCameraMode: "chase",
  carDriveMode: "auto",
  carSpeedKmh: 0,
  carGear: "1",
  carRpmNorm: 0.14,
  carNitro: 100,
  carHp: 100,
  carPosXZ: [48, 22],
  carHeadingDeg: 0,
  carImpactEvent: null,
  carResetNonce: 0,
  carStopIndex: 0,
  carProgress: 0,
  carJumpTarget: null,
  lightingPreset: "day",
  sunHour: 11.4,
  groundStyle: "countryside",
  plotStyle: "real_land",
  showTreesAndPoles: true,
  showTraffic: true,
  showLabels: true,
  showScenePanel: false,
  showPlotsDrawer: false,
  showLegend: true,
  showCompareBar: false,

  activeModalTab: null,

  compassDeg: 0,
  sceneReady: false,
  cameraCommand: null,

  toast: null,

  applySyncPayload: (statuses, source, updatedAt) =>
    set((state) => ({
      statuses: { ...state.statuses, ...statuses },
      dataSource: source,
      lastUpdatedAt: updatedAt,
      isSyncing: false,
    })),

  setSyncing: (val) => set({ isSyncing: val }),

  toggleRealtorMode: () => {
    const next = !get().realtorMode;
    set({ realtorMode: next });
    get().showToast(
      next
        ? "Realtor Live Edit ON — click any plot's status pill to toggle Available ↔ Sold"
        : "Realtor Live Edit OFF",
      next ? "amber" : "info"
    );
  },

  togglePlotStatusLocal: (plotId) => {
    const state = get();
    const original = state.statuses[plotId] ?? "available";
    const cur = state.localOverrides[plotId] ?? original;
    const next: PlotStatus = cur === "available" ? "sold" : "available";
    const updatedOverrides = { ...state.localOverrides };
    if (next === original) {
      delete updatedOverrides[plotId];
    } else {
      updatedOverrides[plotId] = next;
    }
    set({ localOverrides: updatedOverrides });
    state.showToast(
      `Plot ${plotId} marked ${next.toUpperCase()} — 3D parcel & entrance board updated live`,
      next === "available" ? "success" : "info"
    );
  },

  resetLocalOverrides: () => {
    set({ localOverrides: {} });
    get().showToast("Reset local status edits back to live feed", "info");
  },

  setRatePerSqYd: (rate) => set({ ratePerSqYd: Math.max(5000, Math.min(80000, rate)) }),

  selectPlot: (plotId, flyTo = true) => {
    if (plotId === null) {
      set({ selectedPlotId: null });
      if (typeof window !== "undefined" && window.location.hash.startsWith("#plot-")) {
        window.history.replaceState(null, "", window.location.pathname + window.location.search);
      }
      return;
    }
    set({
      selectedPlotId: plotId,
      isTouring: false,
      isCarVisiting: false,
      ...(flyTo
        ? {
            cameraCommand: {
              type: "focusPlot",
              plotId,
              nonce: cmdNonce++,
            },
          }
        : {}),
    });
    if (typeof window !== "undefined") {
      window.history.replaceState(null, "", `#plot-${encodeURIComponent(plotId)}`);
    }
  },

  setHoveredPlot: (plotId) => set({ hoveredPlotId: plotId }),

  toggleComparePlot: (plotId) => {
    const cur = get().comparedPlotIds;
    if (cur.includes(plotId)) {
      const next = cur.filter((id) => id !== plotId);
      set({ comparedPlotIds: next, showCompareBar: next.length > 0 && get().showCompareBar });
    } else if (cur.length >= 3) {
      get().showToast("Compare up to 3 plots at a time — remove one first", "amber");
    } else {
      const next = [...cur, plotId];
      set({ comparedPlotIds: next });
      get().showToast(`Plot ${plotId} pinned for comparison (${next.length}/3)`, "info");
    }
  },

  clearCompared: () => set({ comparedPlotIds: [], showCompareBar: false }),

  toggleVillaPreview: (plotId) => {
    const cur = get().villaPreviewPlotIds;
    if (cur.includes(plotId)) {
      set({ villaPreviewPlotIds: cur.filter((id) => id !== plotId) });
      get().showToast(`Cleared 3D villa preview on Plot ${plotId}`, "info");
    } else {
      set({ villaPreviewPlotIds: [...cur, plotId] });
      get().showToast(`3D house placed on Plot ${plotId}`, "success");
    }
  },

  setAllHousesVisible: (show) => {
    if (show) {
      set({ villaPreviewPlotIds: MAHENDRA_PLOTS.map((p) => p.id) });
      get().showToast("Showing 3D houses across all 80 plots", "success");
    } else {
      set({ villaPreviewPlotIds: [] });
      get().showToast("Houses hidden — showing open plot layout", "info");
    }
  },

  toggleSampleCommunityVillas: () => {
    const cur = get().villaPreviewPlotIds;
    if (cur.length >= 6) {
      set({ villaPreviewPlotIds: [] });
      get().showToast("Returned all 80 plots to pure open layout view", "info");
    } else {
      set({ villaPreviewPlotIds: SAMPLE_VILLA_PLOT_IDS });
      get().showToast("Showing 10 Sample 3D Houses across lanes", "success");
    }
  },

  clearVillaPreviews: () => {
    set({ villaPreviewPlotIds: [] });
    get().showToast("Cleared all 3D villa previews", "info");
  },

  setFilterMode: (filterMode) => set({ filterMode }),
  setFacingFilter: (facingFilter) => set({ facingFilter }),
  setBlockFilter: (blockFilter) => set({ blockFilter }),
  setSearchQuery: (searchQuery) => set({ searchQuery }),

  setViewMode: (viewMode) =>
    set({
      viewMode,
      isTouring: false,
      isCarVisiting: false,
      cameraCommand: {
        type: viewMode === "top" ? "top" : "hero",
        nonce: cmdNonce++,
      },
    }),

  setTouring: (isTouring) => set({ isTouring, ...(isTouring ? { isCarVisiting: false } : {}) }),

  startCarVisit: (startStopIndex = 0, mode = "auto") =>
    set({
      isCarVisiting: true,
      carVisitPaused: false,
      carDriveMode: mode,
      carCameraMode: "chase",
      carSpeedKmh: 0,
      carGear: "1",
      carRpmNorm: 0.14,
      carNitro: 100,
      carHp: 100,
      carImpactEvent: null,
      isTouring: false,
      viewMode: "3d",
      selectedPlotId: null,
      showScenePanel: false,
      showPlotsDrawer: false,
      carStopIndex: startStopIndex,
      carJumpTarget: { progress: startStopIndex === 0 ? 0 : startStopIndex / 10, nonce: cmdNonce++ },
    }),

  stopCarVisit: () =>
    set({
      isCarVisiting: false,
      carVisitPaused: false,
      carImpactEvent: null,
      carSpeedKmh: 0,
      carRpmNorm: 0,
      cameraCommand: { type: "hero", nonce: cmdNonce++ },
    }),

  setCarVisitPaused: (carVisitPaused) => set({ carVisitPaused }),
  setCarVisitSpeed: (carVisitSpeed) => set({ carVisitSpeed }),
  setCarCameraMode: (carCameraMode) => set({ carCameraMode }),
  setCarDriveMode: (carDriveMode) =>
    set({
      carDriveMode,
      carVisitPaused: false,
      carImpactEvent: null,
    }),
  setCarPhysicsHud: (carSpeedKmh, carGear, carRpmNorm, carNitro, carPosXZ, carHeadingDeg) =>
    set({ carSpeedKmh, carGear, carRpmNorm, carNitro, carPosXZ, carHeadingDeg }),
  triggerCarImpact: (label, intensity) =>
    set((s) => ({
      carHp: Math.max(15, Math.round(s.carHp - Math.max(4, intensity * 24))),
      carImpactEvent: { label, intensity, nonce: impactNonce++ },
    })),
  triggerCarReset: () =>
    set({
      carResetNonce: resetNonce++,
      carSpeedKmh: 0,
      carGear: "1",
      carRpmNorm: 0.14,
      carNitro: 100,
      carHp: 100,
      carImpactEvent: null,
    }),
  setCarTelemetry: (carProgress, carStopIndex) => set({ carProgress, carStopIndex }),
  jumpCarToProgress: (progress) =>
    set({
      carJumpTarget: { progress, nonce: cmdNonce++ },
      carVisitPaused: false,
    }),

  setLightingPreset: (lightingPreset) =>
    set({
      lightingPreset,
      sunHour: PRESET_HOURS[lightingPreset],
    }),

  setSunHour: (sunHour) => {
    let lightingPreset: LightingPreset = "day";
    if (sunHour < 9.2) lightingPreset = "morning";
    else if (sunHour < 16.2) lightingPreset = "day";
    else if (sunHour < 18.6) lightingPreset = "golden";
    else lightingPreset = "evening";
    set({ sunHour, lightingPreset });
  },

  setGroundStyle: (groundStyle) => set({ groundStyle }),
  setPlotStyle: (plotStyle) => set({ plotStyle }),
  toggleTreesAndPoles: () => set((s) => ({ showTreesAndPoles: !s.showTreesAndPoles })),
  toggleTraffic: () => set((s) => ({ showTraffic: !s.showTraffic })),
  toggleLabels: () => set((s) => ({ showLabels: !s.showLabels })),
  setShowScenePanel: (showScenePanel) => set({ showScenePanel }),
  setShowPlotsDrawer: (showPlotsDrawer) => set({ showPlotsDrawer }),
  setShowLegend: (showLegend) => set({ showLegend }),
  setShowCompareBar: (showCompareBar) => set({ showCompareBar }),
  setActiveModalTab: (activeModalTab) => set({ activeModalTab }),

  setCompassDeg: (compassDeg) => set({ compassDeg }),
  setSceneReady: (sceneReady) => set({ sceneReady }),
  issueCameraCommand: (cameraCommand) => set({ cameraCommand }),

  showToast: (message, tone = "info") =>
    set({
      toast: { message, tone, id: toastNonce++ },
    }),

  dismissToast: () => set({ toast: null }),
}));

export function getEffectivePlotStatus(
  plotId: string,
  statuses: Record<string, PlotStatus>,
  overrides: Record<string, PlotStatus>
): PlotStatus {
  return overrides[plotId] ?? statuses[plotId] ?? "available";
}

export function formatINR(amount: number): string {
  if (amount >= 10_000_000) {
    return `₹${(amount / 10_000_000).toFixed(2)} Cr`;
  }
  if (amount >= 100_000) {
    return `₹${(amount / 100_000).toFixed(2)} L`;
  }
  return `₹${Math.round(amount).toLocaleString("en-IN")}`;
}
