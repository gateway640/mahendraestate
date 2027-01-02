export type PlotStatus = "available" | "sold";

export type PlotFacing =
  | "East"
  | "West"
  | "North"
  | "South"
  | "East & South"
  | "West & South"
  | "East & North"
  | "Northeast";

export type PlotKind = "Regular" | "Corner" | "Irregular";

export type Point2D = [number, number]; // [x, z] where +x = East, +z = South (1 unit = 10 ft)

export interface PlotDimensions {
  n: number;
  e: number;
  s: number;
  w: number;
}

export interface PlotDefinition {
  id: string; // "1" .. "80"
  numericOrder: number;
  block: "Block 1" | "Block 2" | "Block 3" | "Block 4" | "Block 5" | "Block 6";
  status: PlotStatus;
  areaSqYd: number; // Official KAUDA Sq. Yds
  sizeLabel: string;
  roadWidthFt: number; // 30 or 40
  facing: PlotFacing;
  kind: PlotKind;
  dimensions: PlotDimensions;
  polygon: Point2D[];
  center: Point2D;
  bounds: {
    minX: number;
    maxX: number;
    minZ: number;
    maxZ: number;
    width: number;
    depth: number;
  };
  waterTapPos: Point2D; // Road-front corner for individual water tap riser
  labelScale?: number;
}

export type FilterMode = "all" | "available" | "sold";
export type ViewMode = "3d" | "top";
export type CarCameraMode = "pov" | "chase";
export type CarDriveMode = "auto" | "manual";
export type LightingPreset = "morning" | "day" | "golden" | "evening";
export type GroundStyle = "countryside" | "satellite" | "maquette";
export type PlotStyle = "real_land" | "color_coded";
export type InfoModalTab = "location" | "about" | "brochure" | "media";
export type FacingFilter = "all" | "East" | "West" | "South" | "Corner";

export interface PlotsApiResponse {
  source: "live-sheet" | "cached-snapshot";
  updatedAt: string;
  eastRatePerSqYd: number;
  westRatePerSqYd: number;
  statuses: Record<string, PlotStatus>;
  counts: {
    total: number;
    available: number;
    sold: number;
  };
}
