import type {
  PlotDefinition,
  PlotFacing,
  PlotKind,
  PlotStatus,
  Point2D,
} from "@/types/plot";
import {
  NH216_ENU_POINTS,
  SURROUND_TREE_ROWS_ENU,
  TURANGI_POND_SPECS_ENU,
  buildOffsetHighwayScenePath,
  distToPolyline2D,
  enuPolyToScene,
  enuToScene,
} from "./turangiMapFeatures";

export const SCALE_FEET_PER_UNIT = 10; // 1 scene unit = 10 ft

/**
 * Helper to convert CAD feet (xf = East+, yf = North+ from 40' road north curb)
 * into Three.js world coordinates (1 unit = 10 ft, +X = East, -Z = North, +Z = South).
 */
const CX_FT = 400;
const CY_FT = 125;

export function ft(feet: number, inches = 0): number {
  return feet + inches / 12;
}

export function cadToScene(xf: number, yf: number): Point2D {
  return [
    Number(((xf - CX_FT) / SCALE_FEET_PER_UNIT).toFixed(4)),
    Number((-(yf - CY_FT) / SCALE_FEET_PER_UNIT).toFixed(4)),
  ];
}

/**
 * Plot IDs marked with booking ticks on the site reference brochure photo (31 plots Sold, 49 Available).
 * Every plot can be toggled live via Realtor Edit Mode or /api/plots CSV feed.
 */
export const SOLD_PLOT_IDS = new Set<string>([
  "1",
  "6",
  "16",
  "28",
  "29",
  "31",
  "33",
  "34",
  "38",
  "39",
  "40",
  "45",
  "46",
  "49",
  "51",
  "52",
  "53",
  "54",
  "55",
  "56",
  "57",
  "67",
  "68",
  "69",
  "70",
  "72",
  "73",
  "75",
  "76",
  "77",
  "80",
]);

/**
 * Exact official KAUDA Table areas (in Sq. Yds) from FILE NO.1104/0001/LP/KKDRMDL/2025/Mortgage.
 */
const OFFICIAL_SQ_YDS: Record<number, number> = {
  1: 220.0, 2: 220.0, 3: 220.0, 4: 220.0, 5: 220.0, 6: 185.0,
  7: 200.0, 8: 200.0, 9: 200.0, 10: 200.0, 11: 200.0, 12: 200.0, 13: 200.0, 14: 201.07, 15: 252.46,
  16: 200.0, 17: 200.0, 18: 200.0, 19: 200.0, 20: 200.0, 21: 200.0, 22: 200.0,
  23: 183.33, 24: 183.33, 25: 183.33, 26: 183.33, 27: 183.33, 28: 183.33, 29: 183.33, 30: 297.93,
  31: 153.1, 32: 183.33, 33: 183.33, 34: 183.33, 35: 183.33, 36: 183.33, 37: 183.33, 38: 183.33, 39: 183.33,
  40: 183.33, 41: 183.33, 42: 183.33, 43: 183.33, 44: 183.33, 45: 183.33, 46: 183.33, 47: 183.33, 48: 210.83,
  49: 245.75, 50: 183.33, 51: 183.33, 52: 183.33, 53: 183.33, 54: 183.33, 55: 183.33, 56: 183.33, 57: 183.33,
  58: 183.33, 59: 183.33, 60: 183.33, 61: 183.33, 62: 183.33, 63: 183.33, 64: 183.33, 65: 183.33, 66: 303.57,
  67: 128.95, 68: 148.98, 69: 183.33, 70: 183.33, 71: 183.33, 72: 183.33, 73: 183.33, 74: 183.33, 75: 183.33, 76: 183.33,
  77: 303.34, 78: 183.33, 79: 183.33, 80: 303.34,
};

function polyStats(poly: Point2D[]) {
  let minX = Infinity;
  let maxX = -Infinity;
  let minZ = Infinity;
  let maxZ = -Infinity;
  let cx = 0;
  let cz = 0;
  for (const [x, z] of poly) {
    if (x < minX) minX = x;
    if (x > maxX) maxX = x;
    if (z < minZ) minZ = z;
    if (z > maxZ) maxZ = z;
  }
  let signedArea = 0;
  for (let i = 0; i < poly.length; i++) {
    const [x0, z0] = poly[i];
    const [x1, z1] = poly[(i + 1) % poly.length];
    const a = x0 * z1 - x1 * z0;
    signedArea += a;
    cx += (x0 + x1) * a;
    cz += (z0 + z1) * a;
  }
  signedArea *= 0.5;
  if (Math.abs(signedArea) > 1e-5) {
    cx /= 6 * signedArea;
    cz /= 6 * signedArea;
  } else {
    cx = (minX + maxX) * 0.5;
    cz = (minZ + maxZ) * 0.5;
  }
  return {
    center: [cx, cz] as Point2D,
    bounds: {
      minX,
      maxX,
      minZ,
      maxZ,
      width: maxX - minX,
      depth: maxZ - minZ,
    },
  };
}

function fmtFt(v: number): string {
  const whole = Math.floor(v + 1e-4);
  const inches = Math.round((v - whole) * 12);
  if (inches === 12) return `${whole + 1}'`;
  if (inches === 0) return `${whole}'`;
  return `${whole}'-${inches}"`;
}

function computeTapPosition(
  bounds: { minX: number; maxX: number; minZ: number; maxZ: number },
  facing: PlotFacing
): Point2D {
  const w = bounds.maxX - bounds.minX;
  const d = bounds.maxZ - bounds.minZ;
  if (facing.includes("East")) {
    return [bounds.maxX - 0.16, bounds.minZ + d * 0.25];
  }
  if (facing.includes("West")) {
    return [bounds.minX + 0.16, bounds.minZ + d * 0.25];
  }
  if (facing.includes("South")) {
    return [bounds.minX + w * 0.25, bounds.maxZ - 0.16];
  }
  return [bounds.maxX - w * 0.25, bounds.minZ + 0.16];
}

interface CadPlotSpec {
  id: number;
  block: PlotDefinition["block"];
  cadPts: Array<[number, number]>; // [xf, yf] in feet before inset
  facing: PlotFacing;
  kind?: PlotKind;
  roadWidthFt?: number;
  dims: { n: number; e: number; s: number; w: number };
  sizeLabel?: string;
  labelScale?: number;
}

function insetCadPolygon(pts: Array<[number, number]>, gapFt = 0.7): Point2D[] {
  // Compute centroid in CAD feet and pull each vertex gently toward edges or use bounding inset for rects
  let cx = 0;
  let cy = 0;
  for (const [x, y] of pts) {
    cx += x;
    cy += y;
  }
  cx /= pts.length;
  cy /= pts.length;

  return pts.map(([x, y]) => {
    const dx = cx - x;
    const dy = cy - y;
    const len = Math.hypot(dx, dy) || 1;
    // Uniform ~0.7ft seam inset along axes for rectangles, gentle radial inset for polygons
    const isAxisAligned =
      pts.length === 4 &&
      Math.abs(pts[0][1] - pts[1][1]) < 0.01 &&
      Math.abs(pts[2][1] - pts[3][1]) < 0.01 &&
      Math.abs(pts[0][0] - pts[3][0]) < 0.01 &&
      Math.abs(pts[1][0] - pts[2][0]) < 0.01;
    if (isAxisAligned) {
      const ix = x + Math.sign(dx) * gapFt;
      const iy = y + Math.sign(dy) * gapFt;
      return cadToScene(ix, iy);
    }
    const ix = x + (dx / len) * (gapFt * 1.15);
    const iy = y + (dy / len) * (gapFt * 1.15);
    return cadToScene(ix, iy);
  });
}

function buildPlot(spec: CadPlotSpec): PlotDefinition {
  const polygon = insetCadPolygon(spec.cadPts);
  const stats = polyStats(polygon);
  const idStr = String(spec.id);
  const status: PlotStatus = SOLD_PLOT_IDS.has(idStr) ? "sold" : "available";
  const areaSqYd = OFFICIAL_SQ_YDS[spec.id] ?? 183.33;

  const sizeLabel =
    spec.sizeLabel ??
    `${fmtFt(Math.max(spec.dims.n, spec.dims.s))} × ${fmtFt(Math.max(spec.dims.e, spec.dims.w))}`;

  const minSpan = Math.min(stats.bounds.width, stats.bounds.depth);
  const labelScale =
    spec.labelScale ?? Math.max(0.75, Math.min(1.22, minSpan * 0.36));

  return {
    id: idStr,
    numericOrder: spec.id,
    block: spec.block,
    status,
    areaSqYd,
    sizeLabel,
    roadWidthFt: spec.roadWidthFt ?? 30,
    facing: spec.facing,
    kind: spec.kind ?? "Regular",
    dimensions: {
      n: Number(spec.dims.n.toFixed(2)),
      e: Number(spec.dims.e.toFixed(2)),
      s: Number(spec.dims.s.toFixed(2)),
      w: Number(spec.dims.w.toFixed(2)),
    },
    polygon,
    center: stats.center,
    bounds: stats.bounds,
    waterTapPos: computeTapPosition(stats.bounds, spec.facing),
    labelScale,
  };
}

function generateAll80Plots(): PlotDefinition[] {
  const list: PlotDefinition[] = [];

  const rect = (
    id: number,
    block: PlotDefinition["block"],
    x1: number,
    y1: number,
    x2: number,
    y2: number,
    facing: PlotFacing,
    extra: Partial<Omit<CadPlotSpec, "id" | "block" | "cadPts" | "facing" | "dims">> = {}
  ) => {
    const w = x2 - x1;
    const h = y2 - y1;
    list.push(
      buildPlot({
        id,
        block,
        cadPts: [
          [x1, y1],
          [x2, y1],
          [x2, y2],
          [x1, y2],
        ],
        facing,
        dims: { n: w, e: h, s: w, w: h },
        ...extra,
      })
    );
  };

  // ---------------------------------------------------------------------------
  // BLOCK 1 (Plots 1–6) — West column facing East onto 30' Road 1 (xf = 66)
  // ---------------------------------------------------------------------------
  list.push(
    buildPlot({
      id: 6,
      block: "Block 1",
      cadPts: [
        [21, 0],
        [66, 0],
        [66, 30],
        [0, 30],
      ],
      facing: "East & South",
      kind: "Corner",
      roadWidthFt: 40,
      dims: { n: 66, e: 30, s: 45, w: 36.62 },
      sizeLabel: "45'/66' × 30'",
      labelScale: 0.92,
    })
  );
  [5, 4, 3, 2, 1].forEach((id, idx) => {
    const y1 = 30 * (idx + 1);
    rect(id, "Block 1", 0, y1, 66, y1 + 30, "East", {
      kind: id === 1 ? "Corner" : "Regular",
      labelScale: 0.96,
    });
  });

  // ---------------------------------------------------------------------------
  // BLOCK 2 (Plots 7–22) — xf = [96, 216], Road 1 West (96), Road 2 East (216)
  // ---------------------------------------------------------------------------
  for (let i = 0; i < 7; i++) {
    const id = 7 + i;
    rect(id, "Block 2", 96, i * 30, 156, (i + 1) * 30, i === 0 ? "West & South" : "West", {
      kind: i === 0 ? "Corner" : "Regular",
      roadWidthFt: i === 0 ? 40 : 30,
      labelScale: 0.96,
    });
  }
  list.push(
    buildPlot({
      id: 14,
      block: "Block 2",
      cadPts: [
        [96, 210],
        [156, 210],
        [156, 244],
        [96, 210 + ft(26, 4)],
      ],
      facing: "West",
      kind: "Irregular",
      dims: { n: 60.49, e: 34, s: 60, w: ft(26, 4) },
      sizeLabel: "60' × 26'-4\"/34'",
      labelScale: 0.92,
    })
  );
  list.push(
    buildPlot({
      id: 15,
      block: "Block 2",
      cadPts: [
        [156, 210],
        [216, 210],
        [216, 210 + ft(41, 9)],
        [156, 244],
      ],
      facing: "East",
      kind: "Irregular",
      dims: { n: 60.5, e: ft(41, 9), s: 60, w: 34 },
      sizeLabel: "60' × 34'/41'-9\"",
      labelScale: 0.95,
    })
  );
  for (let i = 0; i < 7; i++) {
    const id = 22 - i;
    rect(id, "Block 2", 156, i * 30, 216, (i + 1) * 30, i === 0 ? "East & South" : "East", {
      kind: i === 0 ? "Corner" : "Regular",
      roadWidthFt: i === 0 ? 40 : 30,
      labelScale: 0.96,
    });
  }

  // ---------------------------------------------------------------------------
  // BLOCK 3 (Plots 23–39) — xf = [246, 356], Road 2 West (246), Road 3 East (356)
  // ---------------------------------------------------------------------------
  for (let i = 0; i < 7; i++) {
    const id = 23 + i;
    rect(id, "Block 3", 246, i * 30, 301, (i + 1) * 30, i === 0 ? "West & South" : "West", {
      kind: i === 0 ? "Corner" : "Regular",
      roadWidthFt: i === 0 ? 40 : 30,
      labelScale: 0.92,
    });
  }
  list.push(
    buildPlot({
      id: 30,
      block: "Block 3",
      cadPts: [
        [246, 210],
        [301, 210],
        [301, 210 + ft(51, 11)],
        [246, 210 + ft(45, 7)],
      ],
      facing: "West",
      kind: "Irregular",
      dims: { n: 55.36, e: ft(51, 11), s: 55, w: ft(45, 7) },
      sizeLabel: "55' × 45'-7\"/51'-11\"",
      labelScale: 0.96,
    })
  );
  list.push(
    buildPlot({
      id: 31,
      block: "Block 3",
      cadPts: [
        [301, 240],
        [356, 240],
        [356, 240 + ft(28, 2)],
        [301, 210 + ft(51, 11)],
      ],
      facing: "East",
      kind: "Irregular",
      dims: { n: 55.35, e: ft(28, 2), s: 55, w: ft(21, 11) },
      sizeLabel: "55' × 21'-11\"/28'-2\"",
      labelScale: 0.86,
    })
  );
  for (let i = 0; i < 8; i++) {
    const id = 39 - i;
    rect(id, "Block 3", 301, i * 30, 356, (i + 1) * 30, i === 0 ? "East & South" : "East", {
      kind: i === 0 ? "Corner" : "Regular",
      roadWidthFt: i === 0 ? 40 : 30,
      labelScale: 0.92,
    });
  }

  // ---------------------------------------------------------------------------
  // BLOCK 4 (Plots 40–57) — xf = [386, 496], Road 3 West (386), Road 4 East (496)
  // ---------------------------------------------------------------------------
  for (let i = 0; i < 8; i++) {
    const id = 40 + i;
    rect(id, "Block 4", 386, i * 30, 441, (i + 1) * 30, i === 0 ? "West & South" : "West", {
      kind: i === 0 ? "Corner" : "Regular",
      roadWidthFt: i === 0 ? 40 : 30,
      labelScale: 0.92,
    });
  }
  list.push(
    buildPlot({
      id: 48,
      block: "Block 4",
      cadPts: [
        [386, 240],
        [441, 240],
        [441, 240 + ft(37, 4)],
        [386, 240 + ft(31, 8)],
      ],
      facing: "West",
      kind: "Irregular",
      dims: { n: 55.29, e: ft(37, 4), s: 55, w: ft(31, 8) },
      sizeLabel: "55' × 31'-8\"/37'-4\"",
      labelScale: 0.9,
    })
  );
  list.push(
    buildPlot({
      id: 49,
      block: "Block 4",
      cadPts: [
        [441, 240],
        [496, 240],
        [496, 240 + ft(43, 1)],
        [441, 240 + ft(37, 4)],
      ],
      facing: "East",
      kind: "Irregular",
      dims: { n: 55.3, e: ft(43, 1), s: 55, w: ft(37, 4) },
      sizeLabel: "55' × 37'-4\"/43'-1\"",
      labelScale: 0.94,
    })
  );
  for (let i = 0; i < 8; i++) {
    const id = 57 - i;
    rect(id, "Block 4", 441, i * 30, 496, (i + 1) * 30, i === 0 ? "East & South" : "East", {
      kind: i === 0 ? "Corner" : "Regular",
      roadWidthFt: i === 0 ? 40 : 30,
      labelScale: 0.92,
    });
  }

  // ---------------------------------------------------------------------------
  // BLOCK 5 (Plots 58–76) — xf = [526, 636], Road 4 West (526), Road 5 East (636)
  // ---------------------------------------------------------------------------
  for (let i = 0; i < 8; i++) {
    const id = 58 + i;
    rect(id, "Block 5", 526, i * 30, 581, (i + 1) * 30, i === 0 ? "West & South" : "West", {
      kind: i === 0 ? "Corner" : "Regular",
      roadWidthFt: i === 0 ? 40 : 30,
      labelScale: 0.92,
    });
  }
  list.push(
    buildPlot({
      id: 66,
      block: "Block 5",
      cadPts: [
        [526, 240],
        [581, 240],
        [581, 240 + ft(53, 2)],
        [526, 240 + ft(46, 2)],
      ],
      facing: "West",
      kind: "Irregular",
      dims: { n: ft(55, 5), e: ft(53, 2), s: 55, w: ft(46, 2) },
      sizeLabel: "55' × 46'-2\"/53'-2\"",
      labelScale: 0.98,
    })
  );
  list.push(
    buildPlot({
      id: 68,
      block: "Block 5",
      cadPts: [
        [581, 240],
        [636, 240],
        [581 + ft(44, 4), 267],
        [581, 267],
      ],
      facing: "East",
      kind: "Irregular",
      dims: { n: ft(44, 4), e: 29, s: 55, w: 27 },
      sizeLabel: "55'/44'-4\" × 27'",
      labelScale: 0.85,
    })
  );
  list.push(
    buildPlot({
      id: 67,
      block: "Block 5",
      cadPts: [
        [581, 267],
        [581 + ft(44, 4), 267],
        [611.81, 301.17],
        [581, 240 + ft(53, 2)],
      ],
      facing: "Northeast",
      kind: "Corner",
      dims: { n: ft(31, 10), e: ft(36, 9), s: ft(44, 4), w: ft(26, 2) },
      sizeLabel: "44'-4\" × 26'-2\"/36'-9\"",
      labelScale: 0.82,
    })
  );
  for (let i = 0; i < 8; i++) {
    const id = 76 - i;
    rect(id, "Block 5", 581, i * 30, 636, (i + 1) * 30, i === 0 ? "East & South" : "East", {
      kind: i === 0 ? "Corner" : "Regular",
      roadWidthFt: i === 0 ? 40 : 30,
      labelScale: 0.92,
    });
  }

  // ---------------------------------------------------------------------------
  // BLOCK 6 (Plots 77–80) — xf = [666, 757], Road 5 West (666), 40' Rd South (0)
  // ---------------------------------------------------------------------------
  rect(77, "Block 6", 666, 0, 711.5, 60, "West & South", {
    kind: "Corner",
    roadWidthFt: 40,
    sizeLabel: "45'-6\" × 60'",
    labelScale: 1.05,
  });
  rect(80, "Block 6", 711.5, 0, 757, 60, "South", {
    roadWidthFt: 40,
    sizeLabel: "45'-6\" × 60'",
    labelScale: 1.05,
  });
  rect(78, "Block 6", 666, 60, 721, 90, "West", {
    labelScale: 0.92,
  });
  rect(79, "Block 6", 666, 90, 721, 120, "West", {
    kind: "Corner",
    labelScale: 0.92,
  });

  return list.sort((a, b) => a.numericOrder - b.numericOrder);
}

export const MAHENDRA_PLOTS: PlotDefinition[] = generateAll80Plots();

export const PLOT_MAP: Record<string, PlotDefinition> = Object.fromEntries(
  MAHENDRA_PLOTS.map((p) => [p.id, p])
);

// -----------------------------------------------------------------------------
// OFFICIAL PARKS, UTILITY, ROADS, EXISTING DRAIN, CULVERT & NH-216 HIGHWAY
// -----------------------------------------------------------------------------

// West Children's Park — OPEN SPACE A.C. 0.292C
export const OPEN_SPACE_WEST: Point2D[] = [
  cadToScene(0, 30),
  cadToScene(0, 180),
  cadToScene(66, 180),
  cadToScene(66, 226.0833),
  cadToScene(7.5, 206.1),
  cadToScene(-55.6, 184.0),
  cadToScene(-88.0, 131.8),
  cadToScene(-104.2, 111.0),
];

// Northeast Corner Park & Thatched Visitor Gazebo — OPEN SPACE A.C. 0.257C
export const OPEN_SPACE_NE: Point2D[] = [
  cadToScene(666, 120),
  cadToScene(721, 120),
  cadToScene(721, 60),
  cadToScene(757, 60),
  cadToScene(757, 30),
  cadToScene(797, 30),
  cadToScene(797, 0),
  cadToScene(842.75, 0),
  cadToScene(666, 240.17),
];

// Utility Zone (0.0275 C: 40' × 30' adjacent to Plot 80)
export const UTILITY_PAD: Point2D[] = [
  cadToScene(757, 0),
  cadToScene(797, 0),
  cadToScene(797, 30),
  cadToScene(757, 30),
];

// 40'-0" Wide CC Road (South Avenue connecting straight to NH-216 across culvert!)
export const AVENUE_40FT_POLY: Point2D[] = [
  cadToScene(49, -40),
  cadToScene(886, -40),
  cadToScene(878, 0),
  cadToScene(21, 0),
];

// 5 × 30'-0" Wide CC Internal Roads branching North from 40' Avenue
export const INTERNAL_30FT_ROADS: Point2D[][] = [
  // Road 1
  [cadToScene(66, 0), cadToScene(96, 0), cadToScene(96, 236.33), cadToScene(66, 226.08)],
  // Road 2
  [cadToScene(216, 0), cadToScene(246, 0), cadToScene(246, 255.58), cadToScene(216, 251.75)],
  // Road 3
  [cadToScene(356, 0), cadToScene(386, 0), cadToScene(386, 271.67), cadToScene(356, 268.17)],
  // Road 4
  [cadToScene(496, 0), cadToScene(526, 0), cadToScene(526, 286.17), cadToScene(496, 283.08)],
  // Road 5 (with NW angled cul-de-sac past Plots 68 & 67!)
  [
    cadToScene(636, 0),
    cadToScene(666, 0),
    cadToScene(666, 240.17),
    cadToScene(639.9, 312.3),
    cadToScene(611.81, 301.17),
    cadToScene(625.33, 267),
    cadToScene(636, 240),
  ],
];

// Closed Estate Boundary for Precast Concrete Compound Wall (with clean gate opening at East entrance!)
export const COMPOUND_WALL_POINTS: Point2D[] = [
  cadToScene(842.75, 0), // North side of East Entrance Gate opening
  cadToScene(666, 240.17),
  cadToScene(639.9, 312.3),
  cadToScene(611.81, 301.17),
  cadToScene(581, 293.17),
  cadToScene(526, 286.17),
  cadToScene(496, 283.08),
  cadToScene(441, 277.33),
  cadToScene(386, 271.67),
  cadToScene(356, 268.17),
  cadToScene(301, 261.92),
  cadToScene(246, 255.58),
  cadToScene(216, 251.75),
  cadToScene(156, 244),
  cadToScene(96, 236.33),
  cadToScene(66, 226.08),
  cadToScene(7.5, 206.1),
  cadToScene(-55.6, 184.0),
  cadToScene(-88.0, 131.8),
  cadToScene(-104.2, 111.0),
  cadToScene(0, 30),
  cadToScene(21, 0),
  cadToScene(49, -40),
  cadToScene(850, -40), // South side of East Entrance Gate opening
];

// Raised concrete curbing pads under each plot block (gives crisp sidewalk/gutter depth!)
export const BLOCK_CURB_PADS: Array<Point2D[]> = [
  // Block 1
  [cadToScene(21, 0), cadToScene(66, 0), cadToScene(66, 180), cadToScene(0, 180), cadToScene(0, 30)],
  // Block 2
  [cadToScene(96, 0), cadToScene(216, 0), cadToScene(216, 251.75), cadToScene(156, 244), cadToScene(96, 236.33)],
  // Block 3
  [cadToScene(246, 0), cadToScene(356, 0), cadToScene(356, 268.17), cadToScene(301, 261.92), cadToScene(246, 255.58)],
  // Block 4
  [cadToScene(386, 0), cadToScene(496, 0), cadToScene(496, 283.08), cadToScene(441, 277.33), cadToScene(386, 271.67)],
  // Block 5
  [
    cadToScene(526, 0),
    cadToScene(636, 0),
    cadToScene(636, 240),
    cadToScene(625.33, 267),
    cadToScene(611.81, 301.17),
    cadToScene(581, 293.17),
    cadToScene(526, 286.17),
  ],
  // Block 6
  [
    cadToScene(666, 0),
    cadToScene(757, 0),
    cadToScene(757, 60),
    cadToScene(721, 60),
    cadToScene(721, 120),
    cadToScene(666, 120),
  ],
];

// Closed Estate Perimeter Slab polygon (zero interior gaps!)
export const ESTATE_PERIMETER_POLY: Point2D[] = [
  cadToScene(850, -40),
  cadToScene(842.75, 0),
  cadToScene(666, 240.17),
  cadToScene(639.9, 312.3),
  cadToScene(611.81, 301.17),
  cadToScene(581, 293.17),
  cadToScene(526, 286.17),
  cadToScene(496, 283.08),
  cadToScene(441, 277.33),
  cadToScene(386, 271.67),
  cadToScene(356, 268.17),
  cadToScene(301, 261.92),
  cadToScene(246, 255.58),
  cadToScene(216, 251.75),
  cadToScene(156, 244),
  cadToScene(96, 236.33),
  cadToScene(66, 226.08),
  cadToScene(7.5, 206.1),
  cadToScene(-55.6, 184.0),
  cadToScene(-88.0, 131.8),
  cadToScene(-104.2, 111.0),
  cadToScene(0, 30),
  cadToScene(21, 0),
  cadToScene(49, -40),
];

// Diagonal Existing Drain (flows NW -> SE along NE boundary, under culvert & south along NH-216!)
export const EXISTING_DRAIN_CENTERLINE: Point2D[] = [
  cadToScene(595, 365),
  cadToScene(646, 315),
  cadToScene(686, 245),
  cadToScene(854, 8),
  cadToScene(868, -20),
  cadToScene(875, -52),
  enuToScene(-10, -45),
  enuToScene(7, -110),
  enuToScene(28, -205),
];

// Georeferenced NH-216 Highway (exact 1.2km curve-matched ENU points from 3dd.blend / Esri z19!)
export const NH216_HIGHWAY_CENTERLINE: Point2D[] = enuPolyToScene(NH216_ENU_POINTS);
export const NH216_SLOPE = 0.058;
export const nh216CenterXFt = (yf: number) => 918 - (yf + 20) * NH216_SLOPE;

// NH-216 Cross Road placeholder (kept empty so aerial imagery remains authentic)
export const TURANGI_NORTH_LINK: Point2D[] = [];

// Entrance Arch & Culvert Coordinates (facing East toward NH-216)
export const ENTRANCE_ARCH_POS = cadToScene(854, -20); // Twin-gate portal spanning 40' Avenue!
export const CULVERT_BRIDGE_POS = cadToScene(870, -20); // Concrete culvert bridge over Existing Drain into NH-216
export const GAZEBO_POS = cadToScene(784, 52); // Cleanly beside NE Open Space 6 Palms!
export const BILLBOARD_POS = cadToScene(854, -76); // Clean unobstructed live status & phone billboard south of Security Cabin!

// Showcase plots for 1-click "Preview Sample Community Villas"
export const SAMPLE_VILLA_PLOT_IDS = ["5", "9", "18", "26", "34", "43", "53", "61", "71", "78"];

// -----------------------------------------------------------------------------
// REALISTIC AVENUE PLANTATION, ICONIC COCONUT PALMS & LED STREETLIGHTS
// -----------------------------------------------------------------------------
export interface TreePlacement {
  pos: Point2D;
  scale: number;
  kind: "broadleaf" | "coconut" | "palmyra" | "ornamental";
  seed: number;
}

function buildTreePlacements(): TreePlacement[] {
  const trees: TreePlacement[] = [];
  let seed = 101;
  const add = (xf: number, yf: number, kind: TreePlacement["kind"], scale = 1.0) => {
    trees.push({ pos: cadToScene(xf, yf), kind, scale, seed: seed++ });
  };

  // 1. Iconic 6 Coconut Palms seen in Nov 2025 Google Street View beside Gazebo & Culvert!
  add(818, 16, "coconut", 1.12); // Standalone palm near culvert east lawn (clear of Utility/Arch!)
  add(792, 46, "coconut", 1.18); // 5 clustered coconut palms behind Gazebo
  add(776, 72, "coconut", 1.24);
  add(764, 58, "coconut", 1.15);
  add(754, 78, "coconut", 1.1);
  add(742, 66, "coconut", 1.2);

  // 2. Avenue Plantation along 40'-0" Wide Road South kerb (clean driveway clearance!)
  for (let xf = 75; xf <= 815; xf += 60) {
    add(xf, -43.0, "broadleaf", 0.68 + ((xf % 3) * 0.06));
  }

  // 3. Avenue Plantation along the 5 internal 30'-0" CC Lanes at 60' shared plot boundaries (zero driveway block!)
  const roadXs = [65.2, 215.2, 355.2, 495.2, 635.2];
  roadXs.forEach((rx, rIdx) => {
    const maxY = rIdx === 0 ? 185 : 210;
    for (let yf = 60; yf <= maxY; yf += 90) {
      add(rx, yf, "ornamental", 0.5);
      add(rx + 31.6, yf + 30, "ornamental", 0.5);
    }
  });

  // 4. Landscaped Trees inside West Children's Park (0.292 C) & NE Park (clear of jogging ring!)
  add(-20, 184, "broadleaf", 1.05);
  add(-72, 102, "coconut", 1.14);
  add(-64, 86, "broadleaf", 0.94);
  add(-14, 70, "ornamental", 0.8);
  add(692, 145, "broadleaf", 1.0);
  add(690, 200, "ornamental", 0.8);

  // 5. Real Map-Aligned Turangi / Godavari Delta Tree Clusters (Twin Ponds, Drain Ditch, Bunds & Farm Road)
  for (const st of SURROUND_TREE_ROWS_ENU) {
    trees.push({
      pos: enuToScene(st.e, st.n),
      kind: st.kind,
      scale: st.scale,
      seed: seed++,
    });
  }

  // Pond polygons mapped to scene space so zero trees spawn inside water basins!
  const pondScenePolys = TURANGI_POND_SPECS_ENU.map((p) => enuPolyToScene(p.polyEnu));
  const [satX, satZ] = enuToScene(43, -22);
  const inPoly = (px: number, pz: number, poly: Point2D[]) => {
    let inside = false;
    for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
      const [xi, zi] = poly[i];
      const [xj, zj] = poly[j];
      if ((zi > pz) !== (zj > pz) && px < ((xj - xi) * (pz - zi)) / (zj - zi || 1e-9) + xi) {
        inside = !inside;
      }
    }
    return inside;
  };

  // Final strict filter: zero trees on NH-216 carriageway/shoulders, ponds, or Satyam/Baptist roofs!
  return trees.filter(({ pos: [tx, tz] }) => {
    if (distToPolyline2D(tx, tz, NH216_HIGHWAY_CENTERLINE) < 4.4) return false;
    if (Math.hypot(tx - satX, tz - satZ) < 6.5) return false;
    if (pondScenePolys.some((poly) => inPoly(tx, tz, poly))) return false;
    return true;
  });
}

export const TREE_PLACEMENTS: TreePlacement[] = buildTreePlacements();

// LED Streetlamp placements along 40' Avenue, 5 internal 30' Lanes, Parks & NH-216 Entrance
export interface LampPlacement {
  pos: Point2D;
  rotY: number;
}

function buildStreetLamps(): LampPlacement[] {
  const lamps: LampPlacement[] = [];
  // Along 40'-0" Avenue (South side pointing North, rotY = +Math.PI/2 -> arm points -Z? Let's verify: arm along +X when rotY=0, so rotY = Math.PI/2 points arm toward -Z (North)!)
  for (let xf = 90; xf <= 820; xf += 85) {
    lamps.push({ pos: cadToScene(xf, -38.2), rotY: Math.PI / 2 });
  }
  // Along each of the 5 × 30'-0" Lanes
  const roadCenters = [81, 231, 371, 511, 651];
  roadCenters.forEach((rc, idx) => {
    const maxY = idx === 0 ? 205 : 235;
    for (let yf = 48; yf <= maxY; yf += 82) {
      lamps.push({ pos: cadToScene(rc - 13.8, yf), rotY: 0 }); // West side pointing East (+X)
      lamps.push({ pos: cadToScene(rc + 13.8, yf + 38), rotY: Math.PI }); // East side pointing West (-X)
    }
  });
  // Parks
  lamps.push({ pos: cadToScene(-38, 125), rotY: 0 });
  lamps.push({ pos: cadToScene(712, 168), rotY: Math.PI });
  return lamps;
}

export const STREET_LAMPS: LampPlacement[] = buildStreetLamps();

// Animated Traffic Loops (exact offset lanes on NH-216 4-lane highway + internal estate visitors!)
export const TRAFFIC_NH216_NORTHBOUND: Point2D[] = buildOffsetHighwayScenePath(
  NH216_ENU_POINTS.slice(1, -1),
  3.2,
  true
);

export const TRAFFIC_NH216_SOUTHBOUND: Point2D[] = buildOffsetHighwayScenePath(
  NH216_ENU_POINTS.slice(1, -1),
  3.2,
  false
);

export const TRAFFIC_INTERNAL_AVENUE: Point2D[] = [
  enuToScene(-5.0, -5.0),
  cadToScene(854, -10), // Enters cleanly through North Gate lane (never hits center pillar!)
  cadToScene(651, -12),
  cadToScene(371, -12),
  cadToScene(231, -12),
  cadToScene(231, 180),
  cadToScene(237, 180),
  cadToScene(237, -28),
  cadToScene(651, -28),
  cadToScene(854, -30), // Exits cleanly through South Gate lane!
  enuToScene(-5.0, -11.5),
];

// Nearby Real Estate & Actual Map Structures across NH-216 (ENU calibrated onto 3dd.blend / z19)
export const SITE_SURROUNDING_POINTS = {
  baptistHall: enuToScene(42, -13), // White gable hall (Baptist Community Hall, Yesu Krupa)
  satyamCarCare: enuToScene(44, -28), // Sri Satyam Car Care dark metal workshop roof
  southCommercial: enuToScene(46, -56), // Commercial annex shed & sandy yard South of Satyam
  swPumpHut: enuToScene(-283.5, -43.5), // Actual SW concrete irrigation room seen in map corner
  northPond1: enuToScene(30, 148),
  northPond2: enuToScene(96, 147),
};

// -----------------------------------------------------------------------------
// GUIDED "CAR SITE VISIT" ROUTE — Drives into EVERY road, lane, park & corner!
// -----------------------------------------------------------------------------
export interface CarVisitStop {
  id: string;
  title: string;
  subtitle: string;
  progress: number; // Approximate normalized curve position 0..1
}

// Ordered waypoints in CAD feet [xf, yf] — passes cleanly through the North Entry Gate (yf = -10)
// and exits cleanly through the South Exit Gate (yf = -30), visiting every single lane & corner!
const CAR_PATH_CAD_POINTS: Array<[number, number]> = [
  // 0: Arrive along NH-216 Highway looking at Entrance Culvert & Car Care opposite
  [907, -110],
  [904, -52],
  [896, -16],
  // 1: Cross Culvert & drive right through the OPEN NORTH ENTRY GATE (yf = -10, clear of center pillar!)
  [884, -11],
  [854, -10],
  [814, -11],
  // 2: Utility OHT, Substation & Thatched Gazebo / 6 Coconut Palms view
  [775, -12],
  [740, -12],
  [695, -12],
  // 3: Turn North into 30' Lane 5 -> NW Angled Corner (Plots 67, 68, 77-79, NE Park) -> return South
  [657, -8],
  [656, 45],
  [656, 130],
  [655, 210],
  [644, 255],
  [632, 286],
  [622, 276],
  [642, 225],
  [645, 120],
  [645, 15],
  [625, -13],
  // 4: Turn North into 30' Lane 4 (Plots 49-66) -> return South
  [540, -13],
  [517, -10],
  [517, 70],
  [517, 175],
  [516, 258],
  [506, 260],
  [505, 165],
  [505, 45],
  [485, -13],
  // 5: Turn North into 30' Lane 3 (Plots 31-48) -> return South
  [405, -13],
  [377, -10],
  [377, 70],
  [377, 175],
  [376, 246],
  [366, 248],
  [365, 155],
  [365, 45],
  [345, -13],
  // 6: Turn North into 30' Lane 2 (Plots 15-30) -> return South
  [265, -13],
  [237, -10],
  [237, 70],
  [237, 170],
  [236, 232],
  [226, 234],
  [225, 150],
  [225, 45],
  [205, -13],
  // 7: Turn North into 30' Lane 1 (Plots 1-14) -> inspect West Park North boundary -> return South
  [115, -13],
  [87, -10],
  [87, 70],
  [87, 155],
  [84, 208],
  [74, 206],
  [75, 130],
  [75, 35],
  // 8: West Children's Park (0.292 C) & SW Corner overlook
  [58, -14],
  [38, -24],
  [65, -29],
  // 9: Sweep East down South Exit Lane of 823'-2" 40'-0" CC Avenue & exit through SOUTH GATE (yf = -30)!
  [180, -28],
  [340, -28],
  [500, -28],
  [660, -28],
  [800, -29],
  [854, -30],
  [884, -30],
];

export const CAR_VISIT_POINTS: Point2D[] = CAR_PATH_CAD_POINTS.map(([xf, yf]) =>
  cadToScene(xf, yf)
);

export const CAR_VISIT_STOPS: CarVisitStop[] = [
  { id: "nh216", title: "NH-216 Approach", subtitle: "Arriving from Turangi Bypass across from Car Care", progress: 0.0 },
  { id: "arch", title: "2-Gate Entrance Arch", subtitle: "Driving through twin gates & security cabin", progress: 0.06 },
  { id: "gazebo", title: "Utility & Gazebo", subtitle: "OHT Water Tank, Substation & 6 Coconut Palms", progress: 0.11 },
  { id: "lane5", title: "30' Lane 5 & Corner 67", subtitle: "Plots 67–80, NE Park & Existing Drain", progress: 0.18 },
  { id: "lane4", title: "30' Lane 4", subtitle: "Plots 49–66 (183.33 – 303.57 sq yds)", progress: 0.34 },
  { id: "lane3", title: "30' Lane 3", subtitle: "Plots 31–48 (East & West Facing)", progress: 0.49 },
  { id: "lane2", title: "30' Lane 2", subtitle: "Plots 15–30 (200 – 297.93 sq yds)", progress: 0.64 },
  { id: "lane1", title: "30' Lane 1", subtitle: "Plots 1–14 (200 – 220 sq yds)", progress: 0.78 },
  { id: "westpark", title: "West Children's Park", subtitle: "0.292 AC Park, Jogging Track & SW Corner", progress: 0.88 },
  { id: "avenue40", title: "40' Main CC Avenue", subtitle: "Full 823' avenue cruise back to NH-216 gate", progress: 0.94 },
];

// -----------------------------------------------------------------------------
// SHARED SPEED BREAKER SPECS (3D MESHES + REAL AXLE SUSPENSION PHYSICS)
// -----------------------------------------------------------------------------
export interface SpeedBreakerSpec {
  id: string;
  label: string;
  pos: Point2D;
  /** Y-rotation in radians: 0 = bar crosses N-S lane (travels Z), PI/2 = bar crosses E-W avenue (travels X) */
  rot: number;
  width: number;
  chord: number;
  height: number;
}

export const SPEED_BREAKER_SPECS: SpeedBreakerSpec[] = [
  { id: "sb-gate", label: "Main Gate Speed Breaker", pos: cadToScene(824, -20), rot: Math.PI / 2, width: 3.4, chord: 0.46, height: 0.095 },
  { id: "sb-ave-e", label: "40' Avenue East Breaker", pos: cadToScene(582, -20), rot: Math.PI / 2, width: 3.4, chord: 0.44, height: 0.09 },
  { id: "sb-ave-c", label: "40' Avenue Center Breaker", pos: cadToScene(438, -20), rot: Math.PI / 2, width: 3.4, chord: 0.44, height: 0.09 },
  { id: "sb-ave-w", label: "40' Avenue West Breaker", pos: cadToScene(162, -20), rot: Math.PI / 2, width: 3.4, chord: 0.44, height: 0.09 },
  { id: "sb-lane5", label: "Lane 5 Speed Breaker", pos: cadToScene(651, 95), rot: 0, width: 2.5, chord: 0.42, height: 0.088 },
  { id: "sb-lane3", label: "Lane 3 Speed Breaker", pos: cadToScene(371, 115), rot: 0, width: 2.5, chord: 0.42, height: 0.088 },
  { id: "sb-lane1", label: "Lane 1 Speed Breaker", pos: cadToScene(81, 95), rot: 0, width: 2.5, chord: 0.42, height: 0.088 },
];

// -----------------------------------------------------------------------------
// ACTUAL GOOGLE SATELLITE SURROUNDINGS ONLY (TURANGI / NH-216 CORRIDOR)
// Matches 2026 Google Satellite around 16.936450, 82.209950 — no fictional extras!
// -----------------------------------------------------------------------------
export interface SurroundingLandmark {
  id: string;
  label: string;
  kind: "shed_works" | "site_office";
  pos: Point2D;
  rot: number;
  halfW: number;
  halfD: number;
}

export interface SurroundingBuilding {
  id: string;
  pos: Point2D;
  rot: number;
  kind: "house" | "duplex" | "shed";
  floors: 1 | 2;
  width: number;
  depth: number;
  wallColor: string;
  accentColor: string;
  roofColor: string;
  hasCompoundWall: boolean;
}

// Actual surrounding context comes from real-world 3dd.blend geometry & aerial map; keep no fictional extras
export const TURANGI_SPUR_ROADS: Point2D[][] = [];
export const TURANGI_LANDMARKS: SurroundingLandmark[] = [];
export const TURANGI_BUILDINGS: SurroundingBuilding[] = [];
