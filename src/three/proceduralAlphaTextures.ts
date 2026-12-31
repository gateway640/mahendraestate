"use client";

import * as THREE from "three";

function createRng(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function makeCanvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  return [c, c.getContext("2d")!];
}

export interface RealisticTexturePack {
  broadleafClusterMap: THREE.CanvasTexture;
  floweringClusterMap: THREE.CanvasTexture;
  palmFrondMap: THREE.CanvasTexture;
  grassTuftMap: THREE.CanvasTexture;
  barkMap: THREE.CanvasTexture;
  barkBump: THREE.CanvasTexture;
  gravelMap: THREE.CanvasTexture;
  sandMap: THREE.CanvasTexture;
  solarPanelMap: THREE.CanvasTexture;
  shutterWoodMap: THREE.CanvasTexture;
  stoneBlockMap: THREE.CanvasTexture;
  thatchMap: THREE.CanvasTexture;
  thatchBump: THREE.CanvasTexture;
  paverRedMap: THREE.CanvasTexture;
  dispose: () => void;
}

let cachedPack: RealisticTexturePack | null = null;

/**
 * Generates high-DPI botanical alpha-cutout textures & realistic material PBR maps
 * (leaves, feathered coconut/palmyra fronds, riverbank reeds, furrowed bark, thatch,
 * crushed granite gravel, river sand, solar PV cells, red interlocking pavers & stone masonry).
 */
export function getRealisticTextures(): RealisticTexturePack {
  if (cachedPack) return cachedPack;

  // 1. BOTANICAL BROADLEAF FOLIAGE CLUSTER
  const [lfC, lfCtx] = makeCanvas(512, 512);
  const rngL = createRng(9001);
  lfCtx.clearRect(0, 0, 512, 512);

  lfCtx.strokeStyle = "#3f2f21";
  lfCtx.lineWidth = 4;
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2 + (rngL() - 0.5) * 0.4;
    lfCtx.beginPath();
    lfCtx.moveTo(256, 256);
    lfCtx.lineTo(256 + Math.cos(a) * 140, 256 + Math.sin(a) * 140);
    lfCtx.stroke();
  }

  for (let tier = 0; tier < 3; tier++) {
    const count = tier === 0 ? 48 : tier === 1 ? 52 : 38;
    for (let i = 0; i < count; i++) {
      const ang = rngL() * Math.PI * 2;
      const maxR = tier === 0 ? 155 : tier === 1 ? 185 : 195;
      const dist = Math.pow(rngL(), 0.72) * maxR;
      const lx = 256 + Math.cos(ang) * dist;
      const ly = 256 + Math.sin(ang) * dist;
      const leafLen = 28 + rngL() * 26;
      const leafW = leafLen * (0.42 + rngL() * 0.16);
      const rot = ang + (rngL() - 0.5) * 1.1;

      lfCtx.save();
      lfCtx.translate(lx, ly);
      lfCtx.rotate(rot);

      const gBase =
        tier === 0
          ? [38 + Math.floor(rngL() * 26), 102 + Math.floor(rngL() * 34), 34 + Math.floor(rngL() * 16)]
          : tier === 1
            ? [62 + Math.floor(rngL() * 36), 152 + Math.floor(rngL() * 40), 44 + Math.floor(rngL() * 20)]
            : [104 + Math.floor(rngL() * 44), 196 + Math.floor(rngL() * 40), 58 + Math.floor(rngL() * 22)];

      const grad = lfCtx.createLinearGradient(-leafLen / 2, 0, leafLen / 2, 0);
      grad.addColorStop(0, `rgb(${gBase[0] - 12},${gBase[1] - 14},${gBase[2] - 8})`);
      grad.addColorStop(0.55, `rgb(${gBase[0]},${gBase[1]},${gBase[2]})`);
      grad.addColorStop(1, `rgb(${gBase[0] + 22},${gBase[1] + 24},${gBase[2] + 10})`);

      lfCtx.fillStyle = grad;
      lfCtx.beginPath();
      lfCtx.moveTo(-leafLen * 0.5, 0);
      lfCtx.quadraticCurveTo(0, -leafW, leafLen * 0.5, 0);
      lfCtx.quadraticCurveTo(0, leafW, -leafLen * 0.5, 0);
      lfCtx.closePath();
      lfCtx.fill();

      lfCtx.strokeStyle = `rgba(${gBase[0] + 35},${gBase[1] + 40},${gBase[2] + 15},0.35)`;
      lfCtx.lineWidth = 1.2;
      lfCtx.beginPath();
      lfCtx.moveTo(-leafLen * 0.44, 0);
      lfCtx.lineTo(leafLen * 0.44, 0);
      lfCtx.stroke();

      lfCtx.restore();
    }
  }
  const broadleafClusterMap = new THREE.CanvasTexture(lfC);
  broadleafClusterMap.colorSpace = THREE.SRGBColorSpace;
  broadleafClusterMap.anisotropy = 8;

  // 1B. TROPICAL FLOWERING TREE CLUSTER (Gulmohar & Bougainvillea blossoms for park & gate color!)
  const [flC, flCtx] = makeCanvas(512, 512);
  flCtx.drawImage(lfC, 0, 0);
  const rngFl = createRng(9099);
  for (let i = 0; i < 64; i++) {
    const ang = rngFl() * Math.PI * 2;
    const dist = Math.pow(rngFl(), 0.72) * 182;
    const fx = 256 + Math.cos(ang) * dist;
    const fy = 256 + Math.sin(ang) * dist;
    const pet = 12 + rngFl() * 14;
    const warm = rngFl() > 0.35;
    flCtx.fillStyle = warm
      ? `rgb(${235 + Math.floor(rngFl() * 20)},${68 + Math.floor(rngFl() * 68)},${48 + Math.floor(rngFl() * 44)})`
      : `rgb(${232 + Math.floor(rngFl() * 22)},${58 + Math.floor(rngFl() * 48)},${148 + Math.floor(rngFl() * 60)})`;
    for (let p = 0; p < 5; p++) {
      const pa = (p / 5) * Math.PI * 2 + rngFl() * 0.4;
      flCtx.beginPath();
      flCtx.ellipse(fx + Math.cos(pa) * pet * 0.45, fy + Math.sin(pa) * pet * 0.45, pet * 0.48, pet * 0.28, pa, 0, Math.PI * 2);
      flCtx.fill();
    }
    flCtx.fillStyle = "#fef08a";
    flCtx.beginPath();
    flCtx.arc(fx, fy, 3.2, 0, Math.PI * 2);
    flCtx.fill();
  }
  const floweringClusterMap = new THREE.CanvasTexture(flC);
  floweringClusterMap.colorSpace = THREE.SRGBColorSpace;
  floweringClusterMap.anisotropy = 8;

  // 2. FEATHERED COCONUT PALM FROND (Rich vibrant tropical emerald with sunlit yellow-green tips)
  const [pfC, pfCtx] = makeCanvas(256, 512);
  const rngP = createRng(9002);
  pfCtx.clearRect(0, 0, 256, 512);

  const stemGrad = pfCtx.createLinearGradient(0, 500, 0, 12);
  stemGrad.addColorStop(0, "#5e7a34");
  stemGrad.addColorStop(1, "#799e3e");
  pfCtx.strokeStyle = stemGrad;
  pfCtx.lineWidth = 9;
  pfCtx.lineCap = "round";
  pfCtx.beginPath();
  pfCtx.moveTo(128, 506);
  pfCtx.lineTo(128, 18);
  pfCtx.stroke();

  for (let i = 0; i < 42; i++) {
    const t = i / 41;
    const y = 486 - t * 462;
    const envelope = Math.sin(Math.pow(t, 0.72) * Math.PI);
    const len = 18 + envelope * 102;
    const lw = 5.5 + (1 - t * 0.45) * 4.5;

    for (const side of [-1, 1]) {
      const shade = 0.92 + rngP() * 0.34;
      const r = Math.min(255, Math.floor((56 + t * 42) * shade));
      const g = Math.min(255, Math.floor((142 + t * 54) * shade));
      const b = Math.min(255, Math.floor((38 + t * 18) * shade));
      pfCtx.fillStyle = `rgb(${r},${g},${b})`;

      pfCtx.beginPath();
      pfCtx.moveTo(128, y);
      const tipX = 128 + side * len;
      const tipY = y - 16 - (1 - t) * 14 + (rngP() - 0.5) * 6;
      pfCtx.quadraticCurveTo(128 + side * len * 0.52, y - lw * 1.4, tipX, tipY);
      pfCtx.quadraticCurveTo(128 + side * len * 0.5, y + lw * 0.8, 128, y + 3);
      pfCtx.closePath();
      pfCtx.fill();
    }
  }
  const palmFrondMap = new THREE.CanvasTexture(pfC);
  palmFrondMap.colorSpace = THREE.SRGBColorSpace;
  palmFrondMap.anisotropy = 8;

  // 3. DRAIN-BANK REEDS & MEADOW GRASS TUFT
  const [grC, grCtx] = makeCanvas(256, 256);
  const rngG = createRng(9003);
  grCtx.clearRect(0, 0, 256, 256);
  for (let i = 0; i < 28; i++) {
    const bx = 46 + rngG() * 164;
    const h = 110 + rngG() * 125;
    const bend = (rngG() - 0.5) * 90;
    const w = 4 + rngG() * 5;
    const grad = grCtx.createLinearGradient(bx, 256, bx + bend, 256 - h);
    grad.addColorStop(0, "#3b5927");
    grad.addColorStop(0.55, "#61853b");
    grad.addColorStop(1, rngG() > 0.65 ? "#c2b36e" : "#89ab4e");
    grCtx.fillStyle = grad;
    grCtx.beginPath();
    grCtx.moveTo(bx - w * 0.5, 256);
    grCtx.quadraticCurveTo(bx + bend * 0.3, 256 - h * 0.55, bx + bend, 256 - h);
    grCtx.quadraticCurveTo(bx + bend * 0.3 + w * 0.4, 256 - h * 0.5, bx + w * 0.5, 256);
    grCtx.closePath();
    grCtx.fill();
  }
  const grassTuftMap = new THREE.CanvasTexture(grC);
  grassTuftMap.colorSpace = THREE.SRGBColorSpace;
  grassTuftMap.anisotropy = 4;

  // 4. FURROWED BARK PBR
  const [bkC, bkCtx] = makeCanvas(256, 256);
  const [bkB, bkBCtx] = makeCanvas(256, 256);
  const rngBk = createRng(9004);
  bkCtx.fillStyle = "#5c4430";
  bkCtx.fillRect(0, 0, 256, 256);
  bkBCtx.fillStyle = "#808080";
  bkBCtx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 420; i++) {
    const x = rngBk() * 256;
    const y = rngBk() * 256;
    const h = 18 + rngBk() * 48;
    const w = 2 + rngBk() * 5;
    const dark = rngBk() > 0.45;
    bkCtx.fillStyle = dark ? "rgba(42,28,18,0.55)" : "rgba(122,98,74,0.42)";
    bkCtx.fillRect(x, y, w, h);
    bkBCtx.fillStyle = dark ? "#303030" : "#cfcfcf";
    bkBCtx.fillRect(x, y, w, h);
  }
  const barkMap = new THREE.CanvasTexture(bkC);
  barkMap.colorSpace = THREE.SRGBColorSpace;
  barkMap.wrapS = barkMap.wrapT = THREE.RepeatWrapping;
  barkMap.repeat.set(1, 2);
  const barkBump = new THREE.CanvasTexture(bkB);
  barkBump.wrapS = barkBump.wrapT = THREE.RepeatWrapping;
  barkBump.repeat.set(1, 2);

  // 5. GRAVEL & SAND
  const [gvC, gvCtx] = makeCanvas(256, 256);
  const rngGv = createRng(9005);
  gvCtx.fillStyle = "#767a7e";
  gvCtx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 6500; i++) {
    const v = Math.floor(68 + rngGv() * 115);
    gvCtx.fillStyle = `rgb(${v},${v + 2},${v + 4})`;
    gvCtx.fillRect(rngGv() * 256, rngGv() * 256, 2 + rngGv() * 3, 2 + rngGv() * 3);
  }
  const gravelMap = new THREE.CanvasTexture(gvC);
  gravelMap.colorSpace = THREE.SRGBColorSpace;
  gravelMap.wrapS = gravelMap.wrapT = THREE.RepeatWrapping;

  const [snC, snCtx] = makeCanvas(256, 256);
  const rngSn = createRng(9006);
  snCtx.fillStyle = "#ccb48c";
  snCtx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 8000; i++) {
    const d = Math.floor((rngSn() - 0.5) * 44);
    snCtx.fillStyle = `rgb(${204 + d},${180 + d},${140 + d})`;
    snCtx.fillRect(rngSn() * 256, rngSn() * 256, 2, 2);
  }
  const sandMap = new THREE.CanvasTexture(snC);
  sandMap.colorSpace = THREE.SRGBColorSpace;
  sandMap.wrapS = sandMap.wrapT = THREE.RepeatWrapping;

  // 6. SOLAR PV CELLS
  const [spC, spCtx] = makeCanvas(256, 256);
  spCtx.fillStyle = "#162d52";
  spCtx.fillRect(0, 0, 256, 256);
  spCtx.strokeStyle = "#a3bfd9";
  spCtx.lineWidth = 3;
  for (let i = 0; i <= 256; i += 32) {
    spCtx.beginPath();
    spCtx.moveTo(i, 0);
    spCtx.lineTo(i, 256);
    spCtx.stroke();
  }
  for (let j = 0; j <= 256; j += 64) {
    spCtx.beginPath();
    spCtx.moveTo(0, j);
    spCtx.lineTo(256, j);
    spCtx.stroke();
  }
  spCtx.strokeStyle = "#d8dee6";
  spCtx.lineWidth = 10;
  spCtx.strokeRect(5, 5, 246, 246);
  const solarPanelMap = new THREE.CanvasTexture(spC);
  solarPanelMap.colorSpace = THREE.SRGBColorSpace;

  // 7. WARM TEAK WOOD / SHUTTERING
  const [swC, swCtx] = makeCanvas(256, 256);
  const rngSw = createRng(9007);
  swCtx.fillStyle = "#8a5a36";
  swCtx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 420; i++) {
    swCtx.fillStyle = rngSw() > 0.5 ? "rgba(62,36,18,0.24)" : "rgba(175,130,84,0.2)";
    swCtx.fillRect(0, rngSw() * 256, 256, 1 + rngSw() * 4);
  }
  const shutterWoodMap = new THREE.CanvasTexture(swC);
  shutterWoodMap.colorSpace = THREE.SRGBColorSpace;

  // 8. ARCHITECTURAL STONE CLADDING (Entrance Arch & Duplex Villas)
  const [sbC, sbCtx] = makeCanvas(256, 256);
  const rngSb = createRng(9008);
  sbCtx.fillStyle = "#5c5750";
  sbCtx.fillRect(0, 0, 256, 256);
  for (let r = 0; r < 8; r++) {
    const y = r * 32;
    const off = r % 2 === 0 ? 0 : 32;
    for (let c = -1; c < 5; c++) {
      const x = c * 64 + off + 2;
      const tone = 118 + Math.floor((rngSb() - 0.5) * 34);
      sbCtx.fillStyle = `rgb(${tone + 10},${tone + 5},${tone - 4})`;
      sbCtx.fillRect(x, y + 2, 60, 28);
    }
  }
  const stoneBlockMap = new THREE.CanvasTexture(sbC);
  stoneBlockMap.colorSpace = THREE.SRGBColorSpace;
  stoneBlockMap.wrapS = stoneBlockMap.wrapT = THREE.RepeatWrapping;
  stoneBlockMap.repeat.set(1, 2);

  // 9. THATCHED PALM-LEAF ROOF (Authentic Turangi Gazebo Hut!)
  const [thC, thCtx] = makeCanvas(256, 256);
  const [thB, thBCtx] = makeCanvas(256, 256);
  const rngTh = createRng(9009);
  thCtx.fillStyle = "#8a7144";
  thCtx.fillRect(0, 0, 256, 256);
  thBCtx.fillStyle = "#7a7a7a";
  thBCtx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 1600; i++) {
    const x = rngTh() * 256;
    const y = rngTh() * 256;
    const len = 14 + rngTh() * 24;
    const pick = rngTh();
    thCtx.strokeStyle =
      pick > 0.6
        ? "rgba(182, 154, 96, 0.52)"
        : pick > 0.25
          ? "rgba(116, 92, 52, 0.52)"
          : "rgba(68, 52, 28, 0.45)";
    thCtx.lineWidth = 1.5 + rngTh() * 2;
    thCtx.beginPath();
    thCtx.moveTo(x, y);
    thCtx.lineTo(x + (rngTh() - 0.5) * 4, y + len);
    thCtx.stroke();

    const bv = Math.floor(60 + rngTh() * 145);
    thBCtx.strokeStyle = `rgb(${bv},${bv},${bv})`;
    thBCtx.lineWidth = 2;
    thBCtx.beginPath();
    thBCtx.moveTo(x, y);
    thBCtx.lineTo(x, y + len);
    thBCtx.stroke();
  }
  const thatchMap = new THREE.CanvasTexture(thC);
  thatchMap.colorSpace = THREE.SRGBColorSpace;
  thatchMap.wrapS = thatchMap.wrapT = THREE.RepeatWrapping;
  thatchMap.repeat.set(3, 2);
  const thatchBump = new THREE.CanvasTexture(thB);
  thatchBump.wrapS = thatchBump.wrapT = THREE.RepeatWrapping;
  thatchBump.repeat.set(3, 2);

  // 10. INTERLOCKING RED/SAND PARK WALKWAY PAVERS
  const [pvC, pvCtx] = makeCanvas(256, 256);
  const rngPv = createRng(9010);
  pvCtx.fillStyle = "#6c645d";
  pvCtx.fillRect(0, 0, 256, 256);
  for (let r = 0; r < 16; r++) {
    const off = (r % 2) * 16;
    for (let c = -1; c < 9; c++) {
      const red = 198 + Math.floor((rngPv() - 0.5) * 30);
      const grn = 86 + Math.floor((rngPv() - 0.5) * 22);
      const blu = 60 + Math.floor((rngPv() - 0.5) * 16);
      pvCtx.fillStyle = `rgb(${red},${grn},${blu})`;
      pvCtx.fillRect(c * 32 + off + 2, r * 16 + 2, 28, 12);
    }
  }
  const paverRedMap = new THREE.CanvasTexture(pvC);
  paverRedMap.colorSpace = THREE.SRGBColorSpace;
  paverRedMap.wrapS = paverRedMap.wrapT = THREE.RepeatWrapping;
  paverRedMap.repeat.set(3, 3);

  const all = [
    broadleafClusterMap,
    floweringClusterMap,
    palmFrondMap,
    grassTuftMap,
    barkMap,
    barkBump,
    gravelMap,
    sandMap,
    solarPanelMap,
    shutterWoodMap,
    stoneBlockMap,
    thatchMap,
    thatchBump,
    paverRedMap,
  ];
  cachedPack = {
    broadleafClusterMap,
    floweringClusterMap,
    palmFrondMap,
    grassTuftMap,
    barkMap,
    barkBump,
    gravelMap,
    sandMap,
    solarPanelMap,
    shutterWoodMap,
    stoneBlockMap,
    thatchMap,
    thatchBump,
    paverRedMap,
    dispose: () => {
      all.forEach((t) => t.dispose());
      cachedPack = null;
    },
  };
  return cachedPack;
}
