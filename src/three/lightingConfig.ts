import * as THREE from "three";

export interface SceneLightingState {
  sunPos: [number, number, number];
  sunColor: string;
  sunIntensity: number;
  fillPos: [number, number, number];
  fillColor: string;
  fillIntensity: number;
  hemiSky: string;
  hemiGround: string;
  hemiIntensity: number;
  ambientIntensity: number;
  skyTop: string;
  skyMid: string;
  skyHorizon: string;
  fogColor: string;
  fogNear: number;
  fogFar: number;
  maquetteBg: string;
  exposure: number;
  nightFactor: number;
  envIntensity: number;
}

interface Keyframe {
  hour: number;
  sunColor: string;
  sunIntensity: number;
  fillColor: string;
  fillIntensity: number;
  hemiSky: string;
  hemiGround: string;
  hemiIntensity: number;
  ambientIntensity: number;
  skyTop: string;
  skyMid: string;
  skyHorizon: string;
  fogColor: string;
  maquetteBg: string;
  exposure: number;
  nightFactor: number;
  envIntensity: number;
}

const KEYFRAMES: Keyframe[] = [
  {
    hour: 6.0,
    sunColor: "#ffb885",
    sunIntensity: 1.55,
    fillColor: "#8fb4e8",
    fillIntensity: 0.48,
    hemiSky: "#a8c0e4",
    hemiGround: "#6d745a",
    hemiIntensity: 0.68,
    ambientIntensity: 0.2,
    skyTop: "#36568b",
    skyMid: "#91a7cc",
    skyHorizon: "#ffd2ad",
    fogColor: "#e6cbb6",
    maquetteBg: "#d4cdc5",
    exposure: 1.0,
    nightFactor: 0.25,
    envIntensity: 0.54,
  },
  {
    hour: 8.0,
    sunColor: "#ffedd4",
    sunIntensity: 2.85,
    fillColor: "#c4ddfc",
    fillIntensity: 0.65,
    hemiSky: "#cbe5ff",
    hemiGround: "#84a472",
    hemiIntensity: 0.94,
    ambientIntensity: 0.28,
    skyTop: "#1363d6",
    skyMid: "#62b5f7",
    skyHorizon: "#eaf5ff",
    fogColor: "#d9eeff",
    maquetteBg: "#dde8d4",
    exposure: 1.1,
    nightFactor: 0.0,
    envIntensity: 0.72,
  },
  {
    hour: 12.0,
    sunColor: "#fff8ed",
    sunIntensity: 3.18,
    fillColor: "#cfe1fa",
    fillIntensity: 0.62,
    hemiSky: "#d8ebff",
    hemiGround: "#8f9a7c",
    hemiIntensity: 0.96,
    ambientIntensity: 0.3,
    skyTop: "#2563c2",
    skyMid: "#77b4ec",
    skyHorizon: "#dce9f5",
    fogColor: "#d7e3dc",
    maquetteBg: "#d5dec8",
    exposure: 1.09,
    nightFactor: 0.0,
    envIntensity: 0.78,
  },
  {
    hour: 16.0,
    sunColor: "#ffe4b5",
    sunIntensity: 2.85,
    fillColor: "#bdd4f2",
    fillIntensity: 0.62,
    hemiSky: "#c4dcf7",
    hemiGround: "#8c9268",
    hemiIntensity: 0.9,
    ambientIntensity: 0.28,
    skyTop: "#1f5ec7",
    skyMid: "#7fb4e8",
    skyHorizon: "#ffe2bd",
    fogColor: "#ede2ce",
    maquetteBg: "#e0dcd0",
    exposure: 1.08,
    nightFactor: 0.04,
    envIntensity: 0.7,
  },
  {
    hour: 17.8,
    sunColor: "#ff9b54",
    sunIntensity: 2.15,
    fillColor: "#6d88bd",
    fillIntensity: 0.45,
    hemiSky: "#8f9ec7",
    hemiGround: "#59483b",
    hemiIntensity: 0.58,
    ambientIntensity: 0.16,
    skyTop: "#1f3266",
    skyMid: "#96728c",
    skyHorizon: "#ffaa68",
    fogColor: "#c89d86",
    maquetteBg: "#b8a99f",
    exposure: 1.04,
    nightFactor: 0.55,
    envIntensity: 0.46,
  },
  {
    hour: 19.2,
    sunColor: "#6d86c4",
    sunIntensity: 0.72,
    fillColor: "#485f99",
    fillIntensity: 0.35,
    hemiSky: "#445c91",
    hemiGround: "#262833",
    hemiIntensity: 0.42,
    ambientIntensity: 0.14,
    skyTop: "#0c1632",
    skyMid: "#1e2e5c",
    skyHorizon: "#6b5478",
    fogColor: "#252c44",
    maquetteBg: "#262d3d",
    exposure: 1.12,
    nightFactor: 0.92,
    envIntensity: 0.32,
  },
  {
    hour: 21.5,
    sunColor: "#8ea8e6",
    sunIntensity: 0.58,
    fillColor: "#394d78",
    fillIntensity: 0.3,
    hemiSky: "#2a3e6b",
    hemiGround: "#181d26",
    hemiIntensity: 0.36,
    ambientIntensity: 0.14,
    skyTop: "#070c1c",
    skyMid: "#121f3d",
    skyHorizon: "#233459",
    fogColor: "#151d30",
    maquetteBg: "#1b212e",
    exposure: 1.18,
    nightFactor: 1.0,
    envIntensity: 0.28,
  },
];

const tmpA = new THREE.Color();
const tmpB = new THREE.Color();

function lerpColor(a: string, b: string, t: number): string {
  tmpA.set(a);
  tmpB.set(b);
  tmpA.lerp(tmpB, t);
  return `#${tmpA.getHexString()}`;
}

function lerp(a: number, b: number, t: number) {
  return a + (b - a) * t;
}

export function computeLightingState(hour: number): SceneLightingState {
  const h = Math.max(6.0, Math.min(21.5, hour));
  let k0 = KEYFRAMES[0];
  let k1 = KEYFRAMES[KEYFRAMES.length - 1];
  for (let i = 0; i < KEYFRAMES.length - 1; i++) {
    if (h >= KEYFRAMES[i].hour && h <= KEYFRAMES[i + 1].hour) {
      k0 = KEYFRAMES[i];
      k1 = KEYFRAMES[i + 1];
      break;
    }
  }
  const span = Math.max(0.001, k1.hour - k0.hour);
  const t = Math.min(1, Math.max(0, (h - k0.hour) / span));

  // Sun arc from East (+X) through South (+Z) to West (-X)
  const dayT = Math.max(0, Math.min(1, (h - 6.0) / 12.6));
  const az = Math.PI * (0.08 + dayT * 0.84);
  const elev = Math.sin(dayT * Math.PI) * 1.12 + 0.22;
  const dist = 96;
  const sunX = Math.cos(az) * Math.cos(elev) * dist;
  const sunY = Math.max(16, Math.sin(elev) * dist);
  const sunZ = Math.sin(az) * Math.cos(elev) * dist * 0.72 + 12;

  const sunPos: [number, number, number] =
    h > 18.6 ? [-45, 58, -32] : [sunX, sunY, sunZ];
  const fillPos: [number, number, number] = [-sunPos[0] * 0.65, 36, -sunPos[2] * 0.65];

  return {
    sunPos,
    sunColor: lerpColor(k0.sunColor, k1.sunColor, t),
    sunIntensity: lerp(k0.sunIntensity, k1.sunIntensity, t),
    fillPos,
    fillColor: lerpColor(k0.fillColor, k1.fillColor, t),
    fillIntensity: lerp(k0.fillIntensity, k1.fillIntensity, t),
    hemiSky: lerpColor(k0.hemiSky, k1.hemiSky, t),
    hemiGround: lerpColor(k0.hemiGround, k1.hemiGround, t),
    hemiIntensity: lerp(k0.hemiIntensity, k1.hemiIntensity, t),
    ambientIntensity: lerp(k0.ambientIntensity, k1.ambientIntensity, t),
    skyTop: lerpColor(k0.skyTop, k1.skyTop, t),
    skyMid: lerpColor(k0.skyMid, k1.skyMid, t),
    skyHorizon: lerpColor(k0.skyHorizon, k1.skyHorizon, t),
    fogColor: lerpColor(k0.fogColor, k1.fogColor, t),
    fogNear: lerp(155, 115, lerp(k0.nightFactor, k1.nightFactor, t)),
    fogFar: lerp(360, 260, lerp(k0.nightFactor, k1.nightFactor, t)),
    maquetteBg: lerpColor(k0.maquetteBg, k1.maquetteBg, t),
    exposure: lerp(k0.exposure, k1.exposure, t),
    nightFactor: lerp(k0.nightFactor, k1.nightFactor, t),
    envIntensity: lerp(k0.envIntensity, k1.envIntensity, t),
  };
}
