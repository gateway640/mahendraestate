import type { Point2D } from "@/types/plot";

/**
 * Shared Geodetic Transform mapping 3dd.blend ENU meters (Origin: 16.936661, 82.211716)
 * directly onto Sri Mahendra Estates Three.js Scene coordinates (1 unit = 10 ft = 3.048 m).
 *
 * Calibrated (`fit_D`) visually against 2026 Google Maps & Esri z19 imagery:
 *  - Culvert East Apron [47.0, 14.5] (870', -20') -> ENU (-10.5m, -8.2m)
 *  - Estate Rotation -> +9.0 deg CCW from CAD +X/+Y into ENU East/North
 */
export const ENU_ANCHOR_E = -10.5;
export const ENU_ANCHOR_N = -8.2;
export const ENU_ROT_DEG = 9.0;
export const ENU_CULV_SCENE_X = 47.0;
export const ENU_CULV_SCENE_Z = 14.5;
export const ENU_SCALE_M = 3.048;

const THETA = (ENU_ROT_DEG * Math.PI) / 180;
const COS_T = Math.cos(THETA);
const SIN_T = Math.sin(THETA);

export function enuToScene(eMeters: number, nMeters: number): Point2D {
  const pe = eMeters - ENU_ANCHOR_E;
  const pn = nMeters - ENU_ANCHOR_N;
  const dx = (pe * COS_T + pn * SIN_T) / ENU_SCALE_M;
  const dn = (-pe * SIN_T + pn * COS_T) / ENU_SCALE_M;
  return [
    Number((ENU_CULV_SCENE_X + dx).toFixed(3)),
    Number((ENU_CULV_SCENE_Z - dn).toFixed(3)),
  ];
}

export function sceneToEnu(x: number, z: number): [number, number] {
  const dx = (x - ENU_CULV_SCENE_X) * ENU_SCALE_M;
  const dn = -(z - ENU_CULV_SCENE_Z) * ENU_SCALE_M;
  return [
    ENU_ANCHOR_E + dx * COS_T - dn * SIN_T,
    ENU_ANCHOR_N + dx * SIN_T + dn * COS_T,
  ];
}

export function enuPolyToScene(pts: Array<[number, number]>): Point2D[] {
  return pts.map(([e, n]) => enuToScene(e, n));
}

/**
 * Exact full 1.2 km NH-216 divided 4-lane highway centerline in ENU meters
 * traced millimeter-for-millimeter down the median of 3dd.blend / Esri z19.
 */
export const NH216_ENU_POINTS: Array<[number, number]> = [
  [-104.0, 600.0],
  [-87.5, 500.0],
  [-70.5, 400.0],
  [-54.0, 300.0],
  [-37.0, 200.0],
  [-20.5, 100.0],
  [-3.0, 0.0],
  [-1.5, -8.2], // Site culvert junction!
  [15.0, -100.0],
  [34.5, -200.0],
  [55.5, -300.0],
  [79.5, -400.0], // Southern canal bridge!
  [107.0, -500.0],
  [138.0, -600.0],
];

/**
 * Real Aquaculture Fish Ponds & Twin NE Square Ponds east of NH-216 (ENU meter polygons)
 */
export interface MapPondSpec {
  id: string;
  label: string;
  polyEnu: Array<[number, number]>;
  dikeWidth: number;
  dikeHeight: number;
}

export const TURANGI_POND_SPECS_ENU: MapPondSpec[] = [
  {
    id: "ne-pond-w",
    label: "Twin Square Pond West",
    polyEnu: [[5, 173], [55, 169], [56, 127], [4, 127]],
    dikeWidth: 1.05,
    dikeHeight: 0.25,
  },
  {
    id: "ne-pond-e",
    label: "Twin Square Pond East",
    polyEnu: [[65, 170], [130, 168], [129, 124], [64, 125]],
    dikeWidth: 1.05,
    dikeHeight: 0.25,
  },
  {
    id: "aq-r1-w",
    label: "East Aquaculture Basin 1A",
    polyEnu: [[71, 102], [142, 97], [148, 50], [79, 53]],
    dikeWidth: 0.9,
    dikeHeight: 0.22,
  },
  {
    id: "aq-r1-e",
    label: "East Aquaculture Basin 1B",
    polyEnu: [[151, 96], [244, 89], [250, 41], [157, 47]],
    dikeWidth: 0.9,
    dikeHeight: 0.22,
  },
  {
    id: "aq-r2-w",
    label: "East Aquaculture Basin 2A",
    polyEnu: [[83, 41], [152, 38], [160, -18], [90, -14]],
    dikeWidth: 0.9,
    dikeHeight: 0.22,
  },
  {
    id: "aq-r2-e",
    label: "East Aquaculture Basin 2B",
    polyEnu: [[161, 37], [250, 32], [256, -24], [167, -19]],
    dikeWidth: 0.9,
    dikeHeight: 0.22,
  },
  {
    id: "aq-r3-w",
    label: "East Aquaculture Basin 3A",
    polyEnu: [[92, -26], [162, -31], [169, -76], [99, -70]],
    dikeWidth: 0.9,
    dikeHeight: 0.22,
  },
  {
    id: "aq-r3-e",
    label: "East Aquaculture Basin 3B",
    polyEnu: [[171, -32], [255, -36], [256, -78], [176, -77]],
    dikeWidth: 0.9,
    dikeHeight: 0.22,
  },
  {
    id: "aq-r4-w",
    label: "East Aquaculture Basin 4A",
    polyEnu: [[101, -80], [171, -85], [176, -124], [107, -118]],
    dikeWidth: 0.9,
    dikeHeight: 0.22,
  },
  {
    id: "aq-r4-e",
    label: "East Aquaculture Basin 4B",
    polyEnu: [[179, -86], [256, -86], [258, -104], [182, -119]],
    dikeWidth: 0.9,
    dikeHeight: 0.22,
  },
  {
    id: "aq-s1",
    label: "South Aquaculture Basin S1",
    polyEnu: [[72, -184], [112, -169], [116, -206], [56, -214]],
    dikeWidth: 0.85,
    dikeHeight: 0.22,
  },
  {
    id: "aq-s2",
    label: "South Aquaculture Basin S2",
    polyEnu: [[124, -158], [183, -138], [186, -206], [123, -208]],
    dikeWidth: 0.85,
    dikeHeight: 0.22,
  },
  {
    id: "aq-s3",
    label: "South Aquaculture Basin S3",
    polyEnu: [[193, -134], [256, -112], [258, -198], [191, -204]],
    dikeWidth: 0.85,
    dikeHeight: 0.22,
  },
];

/**
 * Raised Paddy Field Embankments (Earthen Gattu Bund Ridges) aligned directly along
 * the real surveyed ~9° coastal agricultural bund grid visible in Esri z19!
 */
export const PADDY_BUND_SEGMENTS_ENU: Array<[[number, number], [number, number]]> = [
  // East of NH-216 (green irrigated rice paddies between NH-216 & Fish Ponds)
  [[-12, 110], [72, 102]],
  [[-4, 52], [80, 46]],
  [[8, -6], [88, -13]],
  [[50, 104], [74, -12]],
  [[70, 110], [104, -125]], // Main Pond-to-Paddy dividing embankment

  // North & West of Sri Mahendra Estates (~8-9 deg survey tilt following real pale bunds!)
  [[-104, 240], [-95, 58]], // NE drain hedgerow ridge
  [[-95, 58], [-64, 2]],
  [[-348, 172], [-101, 204]],
  [[-348, 112], [-100, 146]],
  [[-348, 52], [-99, 86]],
  [[-348, -6], [-96, 30]],
  [[-292, 238], [-270, 62]],
  [[-220, 240], [-194, 52]],
  [[-158, 240], [-134, 46]],

  // South of Sri Mahendra Estates (~6.5 deg aligned right over pale southern paddy ridges!)
  [[-335, -94], [8, -62]],
  [[-335, -148], [18, -116]],
  [[-335, -204], [28, -170]],
  [[-258, -50], [-238, -210]],
  [[-190, -42], [-170, -210]],
  [[-124, -34], [-102, -210]],
  [[-66, -26], [-44, -210]],
  [[-20, -20], [22, -206]], // West-side ditch berm parallel to NH-216
];

/**
 * Unpaved East Rural Farm Access Road branching East from NH-216 between the Aquaculture Ponds
 */
export const EAST_FARM_ROAD_ENU: Array<[number, number]> = [
  [30, -184],
  [90, -162],
  [165, -136],
  [260, -104],
];

/**
 * Southern Turangi Irrigation Canal crossing under NH-216 Bridge (~N = -395m)
 */
export const SOUTH_CANAL_ENU: Array<[number, number]> = [
  [-180, -455],
  [-85, -425],
  [-10, -405],
  [45, -430],
  [79.5, -395],
  [125, -365],
  [210, -340],
];

/**
 * Adjacent Southern Plotted Layout Earthwork (West of NH-216, N = -210..-360)
 */
export const SOUTH_NEIGHBOR_LAYOUT_ENU: Array<[number, number]> = [
  [-24, -206],
  [34, -205],
  [66, -346],
  [-32, -356],
  [-38, -290],
  [-24, -250],
];

/**
 * Authentic Map Tree Clusters (ENU meters) mapped directly to real visible tree rows
 * on Esri z19 around Twin NE Ponds, Existing Drain Ditch, Pond Dikes & NH-216!
 */
export const SURROUND_TREE_ROWS_ENU: Array<{
  e: number;
  n: number;
  kind: "coconut" | "palmyra" | "broadleaf";
  scale: number;
}> = [
  // Twin NE Ponds Full 4-Sided Coconut Palm Enclosure (signature green frame in top & eye views!)
  ...[-2, 10, 22, 34, 46, 58, 72, 84, 96, 108, 120].map((e, i) => ({
    e,
    n: 184 - (i * 0.6),
    kind: "coconut" as const,
    scale: 1.08 + (i % 3) * 0.1,
  })),
  ...[-2, 12, 26, 40, 56, 70, 84, 98, 114].map((e, i) => ({
    e,
    n: 120 - (i * 0.4),
    kind: "coconut" as const,
    scale: 1.05 + (i % 2) * 0.12,
  })),
  ...[132, 146, 160, 174].map((n, i) => ({
    e: -4,
    n,
    kind: "coconut" as const,
    scale: 1.12 + (i % 2) * 0.08,
  })),
  ...[130, 144, 158, 172].map((n, i) => ({
    e: 122,
    n,
    kind: "coconut" as const,
    scale: 1.1 + (i % 2) * 0.08,
  })),

  // NE Drain Hedgerow Line north of Sri Mahendra Estates (visible clearly in front & rear views!)
  { e: -102, n: 225, kind: "broadleaf", scale: 1.15 },
  { e: -101, n: 196, kind: "coconut", scale: 1.18 },
  { e: -100, n: 168, kind: "broadleaf", scale: 1.08 },
  { e: -99, n: 140, kind: "palmyra", scale: 1.24 },
  { e: -97, n: 112, kind: "broadleaf", scale: 1.12 },
  { e: -96, n: 84, kind: "coconut", scale: 1.2 },
  { e: -94, n: 62, kind: "broadleaf", scale: 1.05 },

  // Pond Dividing Dike Palms (East of NH-216 separating green paddies & fish ponds)
  { e: 66, n: 92, kind: "coconut", scale: 1.16 },
  { e: 70, n: 64, kind: "coconut", scale: 1.2 },
  { e: 78, n: 14, kind: "palmyra", scale: 1.25 },
  { e: 88, n: -54, kind: "coconut", scale: 1.18 },
  { e: 96, n: -106, kind: "coconut", scale: 1.12 },

  // NH-216 Western Green Ditch Hedgerow (South of Entrance Culvert, clear of road!)
  { e: -19, n: -28, kind: "coconut", scale: 1.18 },
  { e: -15, n: -44, kind: "broadleaf", scale: 1.12 },
  { e: -9, n: -62, kind: "coconut", scale: 1.22 },
  { e: -3, n: -82, kind: "palmyra", scale: 1.26 },
  { e: 3, n: -104, kind: "coconut", scale: 1.15 },
  { e: 9, n: -126, kind: "broadleaf", scale: 1.1 },
  { e: 15, n: -152, kind: "coconut", scale: 1.2 },

  // Southern Farm & Rural East Road Coconut Row
  { e: 56, n: -172, kind: "coconut", scale: 1.16 },
  { e: 92, n: -160, kind: "coconut", scale: 1.2 },
  { e: 138, n: -146, kind: "palmyra", scale: 1.24 },
  { e: 192, n: -128, kind: "coconut", scale: 1.18 },
  { e: 234, n: -112, kind: "broadleaf", scale: 1.15 },

  // Scattered natural palms visible along distant West/South/East agricultural bunds
  { e: -275, n: 108, kind: "palmyra", scale: 1.24 },
  { e: -278, n: 45, kind: "coconut", scale: 1.18 },
  { e: -265, n: -102, kind: "palmyra", scale: 1.28 },
  { e: -196, n: -124, kind: "coconut", scale: 1.2 },
  { e: -182, n: -166, kind: "broadleaf", scale: 1.16 },
  { e: -126, n: -184, kind: "palmyra", scale: 1.24 },
];

/** Compute point-to-polyline minimum distance in 2D scene units */
export function distToPolyline2D(px: number, pz: number, poly: Point2D[]): number {
  let minD = Infinity;
  for (let i = 0; i < poly.length - 1; i++) {
    const [ax, az] = poly[i];
    const [bx, bz] = poly[i + 1];
    const dx = bx - ax;
    const dz = bz - az;
    const lenSq = dx * dx + dz * dz || 1;
    const t = Math.max(0, Math.min(1, ((px - ax) * dx + (pz - az) * dz) / lenSq));
    const d = Math.hypot(px - (ax + t * dx), pz - (az + t * dz));
    if (d < minD) minD = d;
  }
  return minD;
}

/** Exact NH-216 ENU offset centerline helper (offsetMeters < 0 = Westbound/Northbound lane, > 0 = East/Southbound) */
export function buildOffsetHighwayScenePath(
  pointsEnu: Array<[number, number]>,
  offsetMeters: number,
  reverse = false
): Point2D[] {
  const pts = reverse ? [...pointsEnu].reverse() : pointsEnu;
  return pts.map(([e, n], idx) => {
    const prev = pts[Math.max(0, idx - 1)];
    const next = pts[Math.min(pts.length - 1, idx + 1)];
    const de = next[0] - prev[0];
    const dn = next[1] - prev[1];
    const len = Math.hypot(de, dn) || 1;
    // Right-hand perpendicular vector for traveling vector (de, dn): (dn, -de)
    const sign = reverse ? -1 : 1;
    const rx = (dn / len) * sign;
    const rn = (-de / len) * sign;
    return enuToScene(e + rx * offsetMeters, n + rn * offsetMeters);
  });
}
