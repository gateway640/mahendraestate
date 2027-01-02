import * as THREE from "three";
import type { PlotStatus, PlotStyle } from "@/types/plot";

const MAX_ANISO = 16;

function makeCanvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d")!;
  return [canvas, ctx];
}

function finalizeTexture(
  canvas: HTMLCanvasElement,
  {
    srgb = true,
    repeatX = 1,
    repeatY = 1,
    wrap = THREE.RepeatWrapping,
  }: { srgb?: boolean; repeatX?: number; repeatY?: number; wrap?: THREE.Wrapping } = {}
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  tex.wrapS = wrap;
  tex.wrapT = wrap;
  tex.repeat.set(repeatX, repeatY);
  tex.anisotropy = MAX_ANISO;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.magFilter = THREE.LinearFilter;
  tex.needsUpdate = true;
  return tex;
}

function createRng(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function paintToroidalBlotch(
  ctx: CanvasRenderingContext2D,
  size: number,
  x: number,
  y: number,
  r: number,
  rgbaInner: string
) {
  for (const ox of [-size, 0, size]) {
    for (const oy of [-size, 0, size]) {
      const px = x + ox;
      const py = y + oy;
      if (px + r < 0 || px - r > size || py + r < 0 || py - r > size) continue;
      const g = ctx.createRadialGradient(px, py, r * 0.08, px, py, r);
      g.addColorStop(0, rgbaInner);
      g.addColorStop(1, "rgba(0,0,0,0)");
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, size, size);
    }
  }
}

export interface TextureLibrary {
  asphaltMap: THREE.CanvasTexture;
  asphaltBump: THREE.CanvasTexture;
  ccRoadMap: THREE.CanvasTexture;
  ccRoadBump: THREE.CanvasTexture;
  concreteMap: THREE.CanvasTexture;
  concreteBump: THREE.CanvasTexture;
  brickMap: THREE.CanvasTexture;
  brickBump: THREE.CanvasTexture;
  stuccoMap: THREE.CanvasTexture;
  graniteMap: THREE.CanvasTexture;
  paddyTerrainMap: THREE.CanvasTexture;
  paddyTerrainBump: THREE.CanvasTexture;
  satelliteGroundMap: THREE.CanvasTexture;
  plotAvailableMap: THREE.CanvasTexture;
  plotSoldMap: THREE.CanvasTexture;
  plotDimMap: THREE.CanvasTexture;
  plotSelectedMap: THREE.CanvasTexture;
  plotSurfaceBump: THREE.CanvasTexture;
  landAvailableMap: THREE.CanvasTexture;
  landSoldMap: THREE.CanvasTexture;
  landDimMap: THREE.CanvasTexture;
  landSelectedMap: THREE.CanvasTexture;
  landSurfaceBump: THREE.CanvasTexture;
  utilityPadMap: THREE.CanvasTexture;
  entranceSignMap: THREE.CanvasTexture;
  highwaySignMap: THREE.CanvasTexture;
  parkSignMap: THREE.CanvasTexture;
  satyamSignMap: THREE.CanvasTexture;
  softGlowMap: THREE.CanvasTexture;
  openStakeMap: THREE.CanvasTexture;
  dispose: () => void;
}

let cachedLibrary: TextureLibrary | null = null;

export function getTextureLibrary(): TextureLibrary {
  if (cachedLibrary) return cachedLibrary;

  // 1. NH-216 HIGHWAY ASPHALT PBR (rich dark charcoal so white/yellow highway lines pop!)
  const [aspC, aspCtx] = makeCanvas(512, 512);
  const [aspB, aspBCtx] = makeCanvas(512, 512);
  const rngA = createRng(101);
  aspCtx.fillStyle = "#3f4650";
  aspCtx.fillRect(0, 0, 512, 512);
  aspBCtx.fillStyle = "#808080";
  aspBCtx.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 36; i++) {
    paintToroidalBlotch(
      aspCtx,
      512,
      rngA() * 512,
      rngA() * 512,
      36 + rngA() * 88,
      rngA() > 0.5 ? "rgba(255,255,255,0.045)" : "rgba(0,0,0,0.08)"
    );
  }
  for (let i = 0; i < 30000; i++) {
    const x = rngA() * 512;
    const y = rngA() * 512;
    const s = 1 + rngA() * 1.6;
    const tone = Math.floor(48 + rngA() * 56);
    aspCtx.fillStyle = `rgb(${tone},${tone + 2},${tone + 6})`;
    aspCtx.fillRect(x, y, s, s);
    const bt = Math.floor(86 + rngA() * 94);
    aspBCtx.fillStyle = `rgb(${bt},${bt},${bt})`;
    aspBCtx.fillRect(x, y, s, s);
  }
  const asphaltMap = finalizeTexture(aspC, { repeatX: 2, repeatY: 2 });
  const asphaltBump = finalizeTexture(aspB, { srgb: false, repeatX: 2, repeatY: 2 });

  // 2. BRUSHED CC (CEMENT CONCRETE) INTERNAL ROADS (Crisp sunlit concrete slabs with joints!)
  const [ccC, ccCtx] = makeCanvas(512, 512);
  const [ccB, ccBCtx] = makeCanvas(512, 512);
  const rngCC = createRng(151);
  ccCtx.fillStyle = "#dcd9d0";
  ccCtx.fillRect(0, 0, 512, 512);
  ccBCtx.fillStyle = "#888888";
  ccBCtx.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 28; i++) {
    paintToroidalBlotch(
      ccCtx,
      512,
      rngCC() * 512,
      rngCC() * 512,
      40 + rngCC() * 90,
      rngCC() > 0.5 ? "rgba(255,252,245,0.08)" : "rgba(110,104,95,0.07)"
    );
  }
  // Brushed concrete broom texture + aggregate
  for (let i = 0; i < 24000; i++) {
    const x = rngCC() * 512;
    const y = rngCC() * 512;
    const t = Math.floor(172 + rngCC() * 52);
    ccCtx.fillStyle = `rgba(${t},${t - 2},${t - 6},0.46)`;
    ccCtx.fillRect(x, y, 3, 1.4);
    const bt = Math.floor(96 + rngCC() * 68);
    ccBCtx.fillStyle = `rgb(${bt},${bt},${bt})`;
    ccBCtx.fillRect(x, y, 2, 2);
  }
  // Expansion joint grid lines across CC road panels
  ccCtx.strokeStyle = "rgba(86,82,76,0.34)";
  ccCtx.lineWidth = 2.5;
  ccBCtx.strokeStyle = "#363636";
  ccBCtx.lineWidth = 3;
  for (let p = 0; p < 512; p += 128) {
    ccCtx.beginPath();
    ccCtx.moveTo(p, 0);
    ccCtx.lineTo(p, 512);
    ccCtx.moveTo(0, p);
    ccCtx.lineTo(512, p);
    ccCtx.stroke();
    ccBCtx.beginPath();
    ccBCtx.moveTo(p, 0);
    ccBCtx.lineTo(p, 512);
    ccBCtx.moveTo(0, p);
    ccBCtx.lineTo(512, p);
    ccBCtx.stroke();
  }
  const ccRoadMap = finalizeTexture(ccC, { repeatX: 0.25, repeatY: 0.25 });
  const ccRoadBump = finalizeTexture(ccB, { srgb: false, repeatX: 0.25, repeatY: 0.25 });

  // 3. SIDEWALK / CURB CONCRETE
  const [conC, conCtx] = makeCanvas(512, 512);
  const [conB, conBCtx] = makeCanvas(512, 512);
  const rngC = createRng(202);
  conCtx.fillStyle = "#dcd9d2";
  conCtx.fillRect(0, 0, 512, 512);
  conBCtx.fillStyle = "#909090";
  conBCtx.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 12000; i++) {
    const t = Math.floor(198 + rngC() * 44);
    conCtx.fillStyle = `rgba(${t},${t - 2},${t - 6},0.48)`;
    conCtx.fillRect(rngC() * 512, rngC() * 512, 2, 2);
  }
  conCtx.strokeStyle = "rgba(110,108,102,0.24)";
  conCtx.lineWidth = 2;
  for (let p = 0; p < 512; p += 64) {
    conCtx.beginPath();
    conCtx.moveTo(p, 0);
    conCtx.lineTo(p, 512);
    conCtx.moveTo(0, p);
    conCtx.lineTo(512, p);
    conCtx.stroke();
  }
  const concreteMap = finalizeTexture(conC, { repeatX: 4, repeatY: 4 });
  const concreteBump = finalizeTexture(conB, { srgb: false, repeatX: 4, repeatY: 4 });

  // 4. BRICK & STUCCO & GRANITE
  const [brC, brCtx] = makeCanvas(512, 512);
  const [brB, brBCtx] = makeCanvas(512, 512);
  const rngB = createRng(303);
  brCtx.fillStyle = "#c4b9ab";
  brCtx.fillRect(0, 0, 512, 512);
  brBCtx.fillStyle = "#3a3a3a";
  brBCtx.fillRect(0, 0, 512, 512);
  for (let r = 0; r < 16; r++) {
    const offset = r % 2 === 0 ? 0 : 32;
    for (let c = -1; c <= 8; c++) {
      const bx = c * 64 + offset + 3;
      const by = r * 32 + 3;
      brCtx.fillStyle = `rgb(${Math.floor(174 + rngB() * 48)},${Math.floor(78 + rngB() * 30)},${Math.floor(50 + rngB() * 24)})`;
      brCtx.fillRect(bx, by, 58, 26);
      const bt = Math.floor(172 + rngB() * 68);
      brBCtx.fillStyle = `rgb(${bt},${bt},${bt})`;
      brBCtx.fillRect(bx, by, 58, 26);
    }
  }
  const brickMap = finalizeTexture(brC, { repeatX: 2, repeatY: 2 });
  const brickBump = finalizeTexture(brB, { srgb: false, repeatX: 2, repeatY: 2 });

  const [stC, stCtx] = makeCanvas(256, 256);
  const rngS = createRng(505);
  stCtx.fillStyle = "#f2eadc";
  stCtx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 6500; i++) {
    const d = (rngS() - 0.5) * 16;
    stCtx.fillStyle = `rgb(${242 + d},${234 + d},${220 + d})`;
    stCtx.fillRect(rngS() * 256, rngS() * 256, 2, 2);
  }
  const stuccoMap = finalizeTexture(stC, { repeatX: 2, repeatY: 1 });

  const [grC, grCtx] = makeCanvas(256, 256);
  const rngG = createRng(606);
  grCtx.fillStyle = "#76736e";
  grCtx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 9500; i++) {
    const t = rngG();
    grCtx.fillStyle = t > 0.72 ? "#aba69d" : t > 0.3 ? "#5f5d58" : "#3d3c39";
    grCtx.fillRect(rngG() * 256, rngG() * 256, 1.8, 1.8);
  }
  const graniteMap = finalizeTexture(grC, { repeatX: 2, repeatY: 2 });

  // 5. TURANGI / GODAVARI DELTA LUSH COUNTRYSIDE TERRAIN (Matches 3DHOMES clean natural palette!)
  const [pdC, pdCtx] = makeCanvas(1024, 1024);
  const [pdB, pdBCtx] = makeCanvas(512, 512);
  const rngP = createRng(707);
  pdCtx.fillStyle = "#718d54";
  pdCtx.fillRect(0, 0, 1024, 1024);
  pdBCtx.fillStyle = "#808080";
  pdBCtx.fillRect(0, 0, 512, 512);

  for (let i = 0; i < 64; i++) {
    const pick = rngP();
    const col =
      pick > 0.65
        ? "rgba(96, 128, 66, 0.28)"
        : pick > 0.35
          ? "rgba(142, 124, 84, 0.22)"
          : "rgba(74, 104, 52, 0.28)";
    paintToroidalBlotch(pdCtx, 1024, rngP() * 1024, rngP() * 1024, 80 + rngP() * 180, col);
  }
  for (let i = 0; i < 48000; i++) {
    const pick = rngP();
    pdCtx.fillStyle =
      pick > 0.66
        ? "rgba(128,156,86,0.28)"
        : pick > 0.33
          ? "rgba(80,108,52,0.26)"
          : "rgba(156,138,94,0.20)";
    pdCtx.fillRect(rngP() * 1024, rngP() * 1024, 1.8, 2.8);
  }
  for (let i = 0; i < 18000; i++) {
    const t = Math.floor(82 + rngP() * 94);
    pdBCtx.fillStyle = `rgb(${t},${t},${t})`;
    pdBCtx.fillRect(rngP() * 512, rngP() * 512, 2, 2);
  }
  const paddyTerrainMap = finalizeTexture(pdC, { repeatX: 7, repeatY: 7 });
  const paddyTerrainBump = finalizeTexture(pdB, { srgb: false, repeatX: 12, repeatY: 12 });

  // 6. GEO-ALIGNED SATELLITE MAP TEXTURE (440x440 world units centered at [0,0], 16.93645°N, 82.20995°E)
  const [satC, satCtx] = makeCanvas(2048, 2048);
  const rngSat = createRng(888);
  // Helper: world [x, z] in [-220..220] -> canvas [0..2048]
  const w2c = (wx: number, wz: number): [number, number] => [
    ((wx + 220) / 440) * 2048,
    ((wz + 220) / 440) * 2048,
  ];
  satCtx.fillStyle = "#263824";
  satCtx.fillRect(0, 0, 2048, 2048);

  // Draw irregular satellite agricultural parcels across Turangi delta
  const satGreens = ["#254122", "#2f502a", "#385a31", "#20391e", "#446238", "#354c29", "#4f5e39", "#5c593c"];
  for (let gy = 0; gy < 32; gy++) {
    for (let gx = 0; gx < 32; gx++) {
      const rx = gx * 64 + (rngSat() - 0.5) * 6;
      const ry = gy * 64 + (rngSat() - 0.5) * 6;
      satCtx.fillStyle = satGreens[Math.floor(rngSat() * satGreens.length)];
      satCtx.fillRect(rx, ry, 62, 62);
      satCtx.strokeStyle = "rgba(88, 96, 62, 0.55)";
      satCtx.lineWidth = 2;
      satCtx.strokeRect(rx, ry, 62, 62);
    }
  }
  // Fine satellite noise grain
  for (let i = 0; i < 65000; i++) {
    satCtx.fillStyle = rngSat() > 0.5 ? "rgba(255,255,255,0.05)" : "rgba(0,0,0,0.08)";
    satCtx.fillRect(rngSat() * 2048, rngSat() * 2048, 2, 2);
  }
  // Cleared sandy-earth parcel footprint under Sri Mahendra Estates (matches Google Satellite!)
  satCtx.fillStyle = "#a89174";
  satCtx.beginPath();
  const parcelPts = [
    [-50.4, 1.4],
    [-40, 9.5],
    [-35.1, 16.5],
    [47.5, 16.5],
    [44.3, 12.5],
    [26.6, -11.5],
    [21.2, -17.6],
    [-33.4, -10.1],
    [-48.8, -0.7],
  ];
  parcelPts.forEach(([wx, wz], idx) => {
    const [cx, cy] = w2c(wx, wz);
    if (idx === 0) satCtx.moveTo(cx, cy);
    else satCtx.lineTo(cx, cy);
  });
  satCtx.closePath();
  satCtx.fill();

  // Northeast aquaculture/fish ponds seen on Google Satellite!
  const drawSatPond = (x1: number, z1: number, x2: number, z2: number) => {
    const [p1x, p1y] = w2c(x1, z1);
    const [p2x, p2y] = w2c(x2, z2);
    satCtx.fillStyle = "#3c544e";
    satCtx.fillRect(p1x, p1y, p2x - p1x, p2y - p1y);
    satCtx.strokeStyle = "#8a856f";
    satCtx.lineWidth = 4;
    satCtx.strokeRect(p1x, p1y, p2x - p1x, p2y - p1y);
  };
  drawSatPond(64, -22, 86, -6);
  drawSatPond(88, -20, 110, -4);

  // Turangi-Kovvuru Link Road (North) & NH-216 Corridor footprint
  satCtx.strokeStyle = "#6e6b66";
  satCtx.lineWidth = 26;
  satCtx.beginPath();
  const [n1x, n1y] = w2c(43, -72);
  const [n2x, n2y] = w2c(65, 68);
  satCtx.moveTo(n1x, n1y);
  satCtx.lineTo(n2x, n2y);
  satCtx.stroke();

  // Satellite coordinate grid lines (clean, no giant unreadable text on grass!)
  satCtx.strokeStyle = "rgba(56, 189, 248, 0.14)";
  satCtx.lineWidth = 1.5;
  for (let g = 256; g < 2048; g += 256) {
    satCtx.beginPath();
    satCtx.moveTo(g, 0);
    satCtx.lineTo(g, 2048);
    satCtx.moveTo(0, g);
    satCtx.lineTo(2048, g);
    satCtx.stroke();
  }

  const satelliteGroundMap = finalizeTexture(satC, { wrap: THREE.ClampToEdgeWrapping });

  // 7. PLOT SURFACES (COLOR-CODED & REAL-LAND)
  const makePlotTex = (baseHex: string, lightRgba: string, darkRgba: string, seed: number) => {
    const [c, ctx] = makeCanvas(256, 256);
    const rng = createRng(seed);
    ctx.fillStyle = baseHex;
    ctx.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 18; i++) {
      paintToroidalBlotch(
        ctx,
        256,
        rng() * 256,
        rng() * 256,
        28 + rng() * 72,
        rng() > 0.5 ? lightRgba : darkRgba
      );
    }
    for (let i = 0; i < 4500; i++) {
      ctx.fillStyle = rng() > 0.5 ? "rgba(255,255,255,0.045)" : "rgba(0,0,0,0.045)";
      ctx.fillRect(rng() * 256, rng() * 256, 2, 2);
    }
    return finalizeTexture(c, { repeatX: 0.25, repeatY: 0.25 });
  };

  const plotAvailableMap = makePlotTex("#22c55e", "rgba(187,247,208,0.24)", "rgba(21,128,61,0.16)", 801);
  const plotSoldMap = makePlotTex("#ef4444", "rgba(254,202,202,0.18)", "rgba(153,27,27,0.18)", 802);
  const plotDimMap = makePlotTex("#d5d6d2", "rgba(255,255,255,0.12)", "rgba(95,98,100,0.12)", 803);
  const plotSelectedMap = makePlotTex("#fbbf24", "rgba(254,249,195,0.34)", "rgba(180,83,9,0.2)", 804);

  const [pbC, pbCtx] = makeCanvas(256, 256);
  const rngPB = createRng(805);
  pbCtx.fillStyle = "#808080";
  pbCtx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 7000; i++) {
    const t = Math.floor(108 + rngPB() * 44);
    pbCtx.fillStyle = `rgb(${t},${t},${t})`;
    pbCtx.fillRect(rngPB() * 256, rngPB() * 256, 2, 2);
  }
  const plotSurfaceBump = finalizeTexture(pbC, { srgb: false, repeatX: 0.45, repeatY: 0.45 });

  // REAL-LAND AVAILABLE = Authentic 3DHOMES lush graded residential grass with subtle mowing bands
  const [laC, laCtx] = makeCanvas(512, 512);
  const rngLA = createRng(1201);
  laCtx.fillStyle = "#5c8c49";
  laCtx.fillRect(0, 0, 512, 512);
  for (let y = 0; y < 512; y += 64) {
    laCtx.fillStyle = (y / 64) % 2 === 0 ? "rgba(148,196,104,0.09)" : "rgba(38,68,26,0.07)";
    laCtx.fillRect(0, y, 512, 64);
  }
  for (let i = 0; i < 48; i++) {
    const pick = rngLA();
    paintToroidalBlotch(
      laCtx,
      512,
      rngLA() * 512,
      rngLA() * 512,
      36 + rngLA() * 92,
      pick > 0.62
        ? "rgba(122, 174, 82, 0.28)"
        : pick > 0.25
          ? "rgba(56, 98, 42, 0.26)"
          : "rgba(156, 132, 86, 0.16)"
    );
  }
  for (let i = 0; i < 38000; i++) {
    const pick = rngLA();
    laCtx.fillStyle =
      pick > 0.72
        ? "rgba(146,192,98,0.42)"
        : pick > 0.38
          ? "rgba(62,102,42,0.38)"
          : pick > 0.08
            ? "rgba(92,138,58,0.34)"
            : "rgba(176,144,102,0.28)";
    laCtx.fillRect(rngLA() * 512, rngLA() * 512, 1.4, 2.8);
  }
  const landAvailableMap = finalizeTexture(laC, { repeatX: 0.16, repeatY: 0.16 });

  // REAL-LAND BOOKED/SOLD = Authentic 3DHOMES Andhra red-brown laterite earth ("erramatti") with grader tracks & pebbles!
  const [lsC, lsCtx] = makeCanvas(512, 512);
  const rngLS = createRng(1202);
  lsCtx.fillStyle = "#9b6447";
  lsCtx.fillRect(0, 0, 512, 512);
  for (let x = 0; x < 512; x += 48) {
    lsCtx.fillStyle = (x / 48) % 2 === 0 ? "rgba(62,32,18,0.08)" : "rgba(214,162,124,0.07)";
    lsCtx.fillRect(x, 0, 22, 512);
  }
  for (let i = 0; i < 52; i++) {
    const pick = rngLS();
    paintToroidalBlotch(
      lsCtx,
      512,
      rngLS() * 512,
      rngLS() * 512,
      34 + rngLS() * 96,
      pick > 0.62
        ? "rgba(178, 118, 82, 0.28)"
        : pick > 0.28
          ? "rgba(104, 58, 38, 0.26)"
          : pick > 0.12
            ? "rgba(196, 152, 112, 0.22)"
            : "rgba(108, 128, 66, 0.18)"
    );
  }
  for (let i = 0; i < 40000; i++) {
    const sz = rngLS() > 0.96 ? 3.2 : 1.7;
    const pick = rngLS();
    lsCtx.fillStyle =
      pick > 0.72
        ? "rgba(186,132,96,0.45)"
        : pick > 0.36
          ? "rgba(112,64,42,0.42)"
          : pick > 0.08
            ? "rgba(154,96,68,0.36)"
            : "rgba(216,196,172,0.36)";
    lsCtx.fillRect(rngLS() * 512, rngLS() * 512, sz, sz);
  }
  const landSoldMap = finalizeTexture(lsC, { repeatX: 0.16, repeatY: 0.16 });

  const [ldC, ldCtx] = makeCanvas(512, 512);
  const rngLD = createRng(1203);
  ldCtx.fillStyle = "#b8b3a6";
  ldCtx.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 16000; i++) {
    ldCtx.fillStyle = rngLD() > 0.5 ? "rgba(255,255,255,0.08)" : "rgba(65,62,56,0.09)";
    ldCtx.fillRect(rngLD() * 512, rngLD() * 512, 2, 2);
  }
  const landDimMap = finalizeTexture(ldC, { repeatX: 0.16, repeatY: 0.16 });

  const [lseC, lseCtx] = makeCanvas(512, 512);
  const rngLSE = createRng(1204);
  lseCtx.fillStyle = "#d9a938";
  lseCtx.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 18000; i++) {
    lseCtx.fillStyle = rngLSE() > 0.5 ? "rgba(255,252,220,0.18)" : "rgba(120,76,12,0.16)";
    lseCtx.fillRect(rngLSE() * 512, rngLSE() * 512, 2, 2);
  }
  const landSelectedMap = finalizeTexture(lseC, { repeatX: 0.16, repeatY: 0.16 });

  const [lbC, lbCtx] = makeCanvas(512, 512);
  const rngLB = createRng(1205);
  lbCtx.fillStyle = "#808080";
  lbCtx.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 42000; i++) {
    const v = Math.floor(62 + rngLB() * 132);
    const sz = rngLB() > 0.94 ? 3 : 1.8;
    lbCtx.fillStyle = `rgb(${v},${v},${v})`;
    lbCtx.fillRect(rngLB() * 512, rngLB() * 512, sz, sz);
  }
  const landSurfaceBump = finalizeTexture(lbC, { srgb: false, repeatX: 0.28, repeatY: 0.28 });

  const utilityPadMap = makePlotTex("#cbc8be", "rgba(255,252,245,0.2)", "rgba(104,100,92,0.15)", 806);

  // 8. SRI MAHENDRA ESTATES HIGH-CONTRAST LUXURY PORTAL SIGNAGE
  const [esC, esCtx] = makeCanvas(1024, 256);
  const esGrad = esCtx.createLinearGradient(0, 0, 1024, 0);
  esGrad.addColorStop(0, "#0f172a");
  esGrad.addColorStop(0.5, "#1e293b");
  esGrad.addColorStop(1, "#0f172a");
  esCtx.fillStyle = esGrad;
  esCtx.fillRect(0, 0, 1024, 256);
  esCtx.strokeStyle = "#fbbf24";
  esCtx.lineWidth = 8;
  esCtx.strokeRect(10, 10, 1004, 236);
  // Gold Crest Emblem Left
  esCtx.fillStyle = "#fbbf24";
  esCtx.beginPath();
  esCtx.arc(88, 128, 52, 0, Math.PI * 2);
  esCtx.fill();
  esCtx.fillStyle = "#064e3b";
  esCtx.beginPath();
  esCtx.arc(88, 128, 44, 0, Math.PI * 2);
  esCtx.fill();
  esCtx.fillStyle = "#fde047";
  esCtx.font = "900 38px 'Space Grotesk', 'Inter', system-ui, sans-serif";
  esCtx.textAlign = "center";
  esCtx.textBaseline = "middle";
  esCtx.fillText("SM", 88, 130);

  esCtx.fillStyle = "#ffffff";
  esCtx.font = "900 64px 'Space Grotesk', 'Inter', system-ui, sans-serif";
  esCtx.fillText("SRI MAHENDRA ESTATES", 556, 96);
  esCtx.fillStyle = "#34d399";
  esCtx.font = "800 28px 'Inter', system-ui, sans-serif";
  esCtx.fillText("★ KAUDA APPROVED L.P.NO. 4/2026/1104 · AP RERA ★", 556, 178);
  const entranceSignMap = finalizeTexture(esC, { wrap: THREE.ClampToEdgeWrapping });

  // 9. NH-216 OVERHEAD HIGHWAY GANTRY SIGN (Bright vivid green + glowing yellow)
  const [hwC, hwCtx] = makeCanvas(1024, 256);
  hwCtx.fillStyle = "#15803d";
  hwCtx.fillRect(0, 0, 1024, 256);
  hwCtx.strokeStyle = "#ffffff";
  hwCtx.lineWidth = 10;
  hwCtx.strokeRect(12, 12, 1000, 232);
  hwCtx.fillStyle = "#ffffff";
  hwCtx.font = "800 54px 'Inter', system-ui, sans-serif";
  hwCtx.textAlign = "center";
  hwCtx.textBaseline = "middle";
  hwCtx.fillText("↑ KATHIPUDI   |   NH-216   |   AMALAPURAM ↓", 512, 92);
  hwCtx.fillStyle = "#fde047";
  hwCtx.font = "800 36px 'Inter', system-ui, sans-serif";
  hwCtx.fillText("TURANGI · KAKINADA RURAL · SRI MAHENDRA ESTATES", 512, 178);
  const highwaySignMap = finalizeTexture(hwC, { wrap: THREE.ClampToEdgeWrapping });

  // 10. PARK WELCOME BOARD & SRI SATYAM CAR CARE SIGNAGE
  const [pkC, pkCtx] = makeCanvas(512, 128);
  pkCtx.fillStyle = "#059669";
  pkCtx.beginPath();
  pkCtx.roundRect(6, 6, 500, 116, 18);
  pkCtx.fill();
  pkCtx.strokeStyle = "#fef08a";
  pkCtx.lineWidth = 7;
  pkCtx.stroke();
  pkCtx.fillStyle = "#ffffff";
  pkCtx.font = "900 36px 'Inter', system-ui, sans-serif";
  pkCtx.textAlign = "center";
  pkCtx.textBaseline = "middle";
  pkCtx.fillText("CHILDREN'S PARK & GARDEN", 256, 50);
  pkCtx.fillStyle = "#fef08a";
  pkCtx.font = "700 20px 'Inter', system-ui, sans-serif";
  pkCtx.fillText("OPEN SPACE RECREATION · JOGGING TRACK", 256, 92);
  const parkSignMap = finalizeTexture(pkC, { wrap: THREE.ClampToEdgeWrapping });

  const [scC, scCtx] = makeCanvas(512, 128);
  scCtx.fillStyle = "#1d4ed8";
  scCtx.fillRect(0, 0, 512, 128);
  scCtx.strokeStyle = "#facc15";
  scCtx.lineWidth = 8;
  scCtx.strokeRect(6, 6, 500, 116);
  scCtx.fillStyle = "#ffffff";
  scCtx.font = "900 34px 'Inter', system-ui, sans-serif";
  scCtx.textAlign = "center";
  scCtx.textBaseline = "middle";
  scCtx.fillText("SRI SATYAM CAR CARE", 256, 52);
  scCtx.fillStyle = "#fde047";
  scCtx.font = "700 22px 'Inter', system-ui, sans-serif";
  scCtx.fillText("MAIN BRANCH · NH-216 TURANGI", 256, 94);
  const satyamSignMap = finalizeTexture(scC, { wrap: THREE.ClampToEdgeWrapping });

  // 11. SOFT RADIAL GLOW & HIGH-CONTRAST OPEN PLOT CARD SIGNBOARD
  const [sgC, sgCtx] = makeCanvas(256, 256);
  const sg = sgCtx.createRadialGradient(128, 128, 4, 128, 128, 128);
  sg.addColorStop(0, "rgba(255, 240, 195, 0.95)");
  sg.addColorStop(0.28, "rgba(255, 214, 128, 0.45)");
  sg.addColorStop(0.65, "rgba(255, 190, 90, 0.12)");
  sg.addColorStop(1, "rgba(255, 180, 70, 0)");
  sgCtx.fillStyle = sg;
  sgCtx.fillRect(0, 0, 256, 256);
  const softGlowMap = finalizeTexture(sgC, { wrap: THREE.ClampToEdgeWrapping });

  const [osC, osCtx] = makeCanvas(256, 128);
  osCtx.fillStyle = "#059669";
  osCtx.beginPath();
  osCtx.roundRect(6, 6, 244, 116, 18);
  osCtx.fill();
  osCtx.strokeStyle = "#fde047";
  osCtx.lineWidth = 8;
  osCtx.stroke();
  osCtx.fillStyle = "#ffffff";
  osCtx.font = "900 48px 'Inter', system-ui, sans-serif";
  osCtx.textAlign = "center";
  osCtx.textBaseline = "middle";
  osCtx.fillText("FOR SALE", 128, 52);
  osCtx.fillStyle = "#bbf7d0";
  osCtx.font = "800 22px 'Inter', system-ui, sans-serif";
  osCtx.fillText("OPEN PLOT", 128, 94);
  const openStakeMap = finalizeTexture(osC, { wrap: THREE.ClampToEdgeWrapping });

  const allTex = [
    asphaltMap,
    asphaltBump,
    ccRoadMap,
    ccRoadBump,
    concreteMap,
    concreteBump,
    brickMap,
    brickBump,
    stuccoMap,
    graniteMap,
    paddyTerrainMap,
    paddyTerrainBump,
    satelliteGroundMap,
    plotAvailableMap,
    plotSoldMap,
    plotDimMap,
    plotSelectedMap,
    plotSurfaceBump,
    landAvailableMap,
    landSoldMap,
    landDimMap,
    landSelectedMap,
    landSurfaceBump,
    utilityPadMap,
    entranceSignMap,
    highwaySignMap,
    parkSignMap,
    satyamSignMap,
    softGlowMap,
    openStakeMap,
  ];

  cachedLibrary = {
    asphaltMap,
    asphaltBump,
    ccRoadMap,
    ccRoadBump,
    concreteMap,
    concreteBump,
    brickMap,
    brickBump,
    stuccoMap,
    graniteMap,
    paddyTerrainMap,
    paddyTerrainBump,
    satelliteGroundMap,
    plotAvailableMap,
    plotSoldMap,
    plotDimMap,
    plotSelectedMap,
    plotSurfaceBump,
    landAvailableMap,
    landSoldMap,
    landDimMap,
    landSelectedMap,
    landSurfaceBump,
    utilityPadMap,
    entranceSignMap,
    highwaySignMap,
    parkSignMap,
    satyamSignMap,
    softGlowMap,
    openStakeMap,
    dispose: () => {
      allTex.forEach((t) => t.dispose());
      cachedLibrary = null;
    },
  };
  return cachedLibrary;
}

const labelTexCache = new Map<string, THREE.CanvasTexture>();

export function getPlotLabelTexture(
  plotId: string,
  isSelected: boolean,
  status: PlotStatus = "available",
  plotStyle: PlotStyle = "real_land",
  isFilteredOut = false
): THREE.CanvasTexture {
  const key = `${plotId}_${isSelected ? "sel" : "std"}_${status}_${plotStyle}_${isFilteredOut ? "dim" : "on"}`;
  const existing = labelTexCache.get(key);
  if (existing) return existing;

  const [canvas, ctx] = makeCanvas(512, 320);
  ctx.clearRect(0, 0, 512, 320);

  if (plotStyle === "real_land") {
    const pillW = plotId.length >= 2 ? 320 : 260;
    const pillH = 216;
    const px = (512 - pillW) * 0.5;
    const py = (320 - pillH) * 0.5;

    ctx.fillStyle = isSelected
      ? "#f59e0b"
      : isFilteredOut
        ? "rgba(38, 42, 48, 0.42)"
        : status === "available"
          ? "#059669"
          : "#dc2626";
    ctx.beginPath();
    ctx.roundRect(px, py, pillW, pillH, 999);
    ctx.fill();

    ctx.lineWidth = isSelected ? 20 : 14;
    ctx.strokeStyle = isSelected
      ? "#fffbeb"
      : isFilteredOut
        ? "rgba(210, 212, 214, 0.45)"
        : status === "available"
          ? "#86efac"
          : "#fecaca";
    ctx.stroke();

    const fontSize = plotId.length >= 2 ? 152 : 168;
    ctx.font = `900 ${fontSize}px 'Inter', system-ui, -apple-system, sans-serif`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillStyle = isSelected
      ? "#141108"
      : isFilteredOut
        ? "rgba(240,242,245,0.68)"
        : "#ffffff";
    ctx.fillText(plotId, 256, 166);
  } else {
    const fontSize = plotId.length >= 2 ? 216 : 238;
    ctx.font = `900 ${fontSize}px 'Inter', system-ui, -apple-system, sans-serif`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.lineJoin = "round";
    ctx.miterLimit = 2;

    ctx.lineWidth = 42;
    ctx.strokeStyle = isSelected ? "#fff9e2" : "rgba(255,255,255,0.94)";
    ctx.strokeText(plotId, 256, 166);

    ctx.fillStyle = isSelected ? "#141108" : "#151a20";
    ctx.fillText(plotId, 256, 166);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = MAX_ANISO;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.needsUpdate = true;
  labelTexCache.set(key, tex);
  return tex;
}

/**
 * Live-synced SRI MAHENDRA ESTATES Entrance Billboard showing live counts, available plots & contact numbers!
 */
export function paintBillboardCanvas(
  canvas: HTMLCanvasElement,
  availableIds: string[],
  soldCount: number
) {
  const ctx = canvas.getContext("2d")!;
  const W = canvas.width;
  const H = canvas.height;
  ctx.clearRect(0, 0, W, H);

  ctx.fillStyle = "#f4f6f4";
  ctx.beginPath();
  ctx.roundRect(0, 0, W, H, 18);
  ctx.fill();

  const headerGrad = ctx.createLinearGradient(0, 0, W, 0);
  headerGrad.addColorStop(0, "#121721");
  headerGrad.addColorStop(1, "#222c3c");
  ctx.fillStyle = headerGrad;
  ctx.beginPath();
  ctx.roundRect(0, 0, W, 126, [18, 18, 0, 0]);
  ctx.fill();

  ctx.fillStyle = "#f5b731";
  ctx.fillRect(0, 120, W, 10);

  ctx.fillStyle = "#ffffff";
  ctx.font = "900 48px 'Space Grotesk', 'Inter', system-ui, sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText("SRI MAHENDRA ESTATES", W / 2, 48);

  ctx.fillStyle = "#f5b731";
  ctx.font = "800 24px 'Inter', system-ui, sans-serif";
  ctx.fillText("KAUDA L.P.NO. 4/2026/1104  ·  AP RERA  ·  TURANGI NH-216", W / 2, 94);

  ctx.textAlign = "left";
  ctx.fillStyle = "#16a34a";
  ctx.beginPath();
  ctx.roundRect(40, 152, 44, 44, 8);
  ctx.fill();
  ctx.fillStyle = "#111827";
  ctx.font = "800 34px 'Inter', system-ui, sans-serif";
  ctx.fillText(`AVAILABLE (${availableIds.length})`, 100, 175);

  ctx.fillStyle = "#dc2626";
  ctx.beginPath();
  ctx.roundRect(442, 152, 44, 44, 8);
  ctx.fill();
  ctx.fillStyle = "#111827";
  ctx.fillText(`BOOKED / SOLD (${soldCount})`, 502, 175);

  ctx.strokeStyle = "rgba(17,24,39,0.14)";
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(40, 220);
  ctx.lineTo(W - 40, 220);
  ctx.stroke();

  ctx.fillStyle = "#1f2937";
  ctx.font = "800 27px 'Inter', system-ui, sans-serif";
  ctx.fillText(`Available Plots (${availableIds.length} of 80):`, 46, 258);

  ctx.fillStyle = "#15803d";
  ctx.font = "800 25px 'Inter', system-ui, sans-serif";
  const maxWidth = W - 104;
  let line = "";
  let y = 304;
  const lineH = 38;

  const list = availableIds.length > 0 ? availableIds : ["All 80 plots currently booked"];
  for (let i = 0; i < list.length; i++) {
    const token = i < list.length - 1 ? `${list[i]}, ` : list[i];
    const test = line + token;
    if (ctx.measureText(test).width > maxWidth && line.length > 0) {
      ctx.fillText(line.trimEnd(), 46, y);
      line = token;
      y += lineH;
      if (y > H - 152) break;
    } else {
      line = test;
    }
  }
  if (line && y <= H - 144) {
    ctx.fillText(line.trimEnd(), 46, y);
  }

  ctx.fillStyle = "#1c2432";
  ctx.fillRect(0, H - 126, W, 54);
  ctx.fillStyle = "#ffffff";
  ctx.font = "800 25px 'Inter', system-ui, sans-serif";
  ctx.textAlign = "center";
  ctx.fillText("EAST FACING: ₹22,000 / SQ.YD   ·   WEST FACING: ₹21,000 / SQ.YD", W / 2, H - 98);
  ctx.textAlign = "left";

  ctx.fillStyle = "#111827";
  ctx.fillRect(0, H - 72, W, 72);
  ctx.fillStyle = "#22c55e";
  ctx.beginPath();
  ctx.arc(46, H - 36, 9, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#fde047";
  ctx.font = "800 27px 'Inter', system-ui, sans-serif";
  ctx.fillText("BOOKINGS: 8332955888  ·  7989867343  ·  6303607116", 70, H - 35);

  ctx.strokeStyle = "#1f2937";
  ctx.lineWidth = 10;
  ctx.beginPath();
  ctx.roundRect(5, 5, W - 10, H - 10, 16);
  ctx.stroke();
}

const bannerTexCache = new Map<string, THREE.CanvasTexture>();

export function getBannerTexture(text: string): THREE.CanvasTexture {
  const existing = bannerTexCache.get(text);
  if (existing) return existing;

  const [c, ctx] = makeCanvas(512, 96);
  ctx.fillStyle = "#f5b731";
  ctx.beginPath();
  ctx.roundRect(10, 12, 492, 72, 36);
  ctx.fill();
  ctx.strokeStyle = "#18181b";
  ctx.lineWidth = 6;
  ctx.stroke();

  ctx.fillStyle = "#111318";
  ctx.font = "900 31px 'Inter', system-ui, sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(text, 256, 50);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = MAX_ANISO;
  tex.needsUpdate = true;
  bannerTexCache.set(text, tex);
  return tex;
}
