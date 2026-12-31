"use client";

import { useMemo } from "react";
import * as THREE from "three";
import {
  AVENUE_40FT_POLY,
  BLOCK_CURB_PADS,
  COMPOUND_WALL_POINTS,
  CULVERT_BRIDGE_POS,
  INTERNAL_30FT_ROADS,
  NH216_HIGHWAY_CENTERLINE,
  SITE_SURROUNDING_POINTS,
  SPEED_BREAKER_SPECS,
  TURANGI_NORTH_LINK,
  UTILITY_PAD,
  cadToScene,
} from "@/data/mahendraLayout";
import { buildRibbonGeometry } from "./SkyAndTerrain";
import { getTextureLibrary } from "./textures";
import { getRealisticTextures } from "./proceduralAlphaTextures";
import { useMahendraStore } from "@/store/useMahendraStore";
import type { GroundStyle, Point2D } from "@/types/plot";

function makeStreetSignTex(label: string) {
  const c = document.createElement("canvas");
  c.width = 256;
  c.height = 64;
  const ctx = c.getContext("2d")!;
  ctx.fillStyle = "#166534";
  ctx.fillRect(0, 0, 256, 64);
  ctx.strokeStyle = "#f8fafc";
  ctx.lineWidth = 4;
  ctx.strokeRect(4, 4, 248, 56);
  ctx.fillStyle = "#ffffff";
  ctx.font = "800 26px 'Inter', system-ui, sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(label, 128, 34);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

function buildExtrudedShape(poly: Point2D[], depth = 0.08, bevel = false) {
  const shape = new THREE.Shape();
  poly.forEach(([x, z], i) => {
    if (i === 0) shape.moveTo(x, -z);
    else shape.lineTo(x, -z);
  });
  shape.closePath();
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: bevel,
    bevelThickness: bevel ? 0.02 : 0,
    bevelSize: bevel ? 0.02 : 0,
    bevelSegments: bevel ? 2 : 1,
  });
  geo.rotateX(-Math.PI / 2);
  return geo;
}

/**
 * Twin concrete culvert parapet walls & bridge deck where 40'-0" CC Avenue meets NH-216
 * across the Existing Drain (exact match to Nov 2025 Google Street View!).
 */
function EntranceCulvertBridge() {
  const tex = useMemo(() => getTextureLibrary(), []);
  const [cx, cz] = CULVERT_BRIDGE_POS;

  return (
    <group position={[cx, 0, cz]}>
      {/* Concrete box culvert slab extending seamlessly from Entrance Arch to NH-216 asphalt */}
      <mesh position={[0.45, 0.04, 0]} castShadow receiveShadow>
        <boxGeometry args={[4.4, 0.14, 4.3]} />
        <meshStandardMaterial map={tex.ccRoadMap} color="#cac6be" roughness={0.84} />
      </mesh>
      {/* Twin iconic low concrete parapet walls flanking the entry (seen in Street View!) */}
      {[-2.12, 2.12].map((zOff, i) => (
        <group key={i} position={[-0.2, 0.18, zOff]}>
          <mesh castShadow receiveShadow>
            <boxGeometry args={[2.75, 0.3, 0.22]} />
            <meshStandardMaterial map={tex.concreteMap} color="#d6d2c9" roughness={0.84} />
          </mesh>
          <mesh position={[1.38, 0.02, 0]}>
            <boxGeometry args={[0.04, 0.24, 0.23]} />
            <meshStandardMaterial color="#f5b731" roughness={0.45} />
          </mesh>
        </group>
      ))}
    </group>
  );
}

/**
 * Precast concrete panel compound wall wrapping the entire 5.49-acre perimeter
 * (open cleanly at the 40'-0" East Entrance Arch!).
 */
function EstateCompoundWall({
  isRealLand,
  nightFactor,
}: {
  isRealLand: boolean;
  nightFactor: number;
}) {
  const tex = useMemo(() => getTextureLibrary(), []);

  const { segments, perimeterTubeGeo } = useMemo(() => {
    const segs: Array<{ mid: [number, number]; len: number; rotY: number; end: [number, number] }> = [];
    for (let i = 0; i < COMPOUND_WALL_POINTS.length - 1; i++) {
      const a = COMPOUND_WALL_POINTS[i];
      const b = COMPOUND_WALL_POINTS[i + 1];
      const dx = b[0] - a[0];
      const dz = b[1] - a[1];
      const len = Math.hypot(dx, dz);
      if (len < 0.05) continue;
      segs.push({
        mid: [(a[0] + b[0]) * 0.5, (a[1] + b[1]) * 0.5],
        len,
        rotY: -Math.atan2(dz, dx),
        end: b,
      });
    }
    const pts = COMPOUND_WALL_POINTS.map(([x, z]) => new THREE.Vector3(x, 0.62, z));
    const curve = new THREE.CatmullRomCurve3(pts, false, "catmullrom", 0.02);
    const tubeGeo = new THREE.TubeGeometry(curve, 140, 0.075, 5, false);
    return { segments: segs, perimeterTubeGeo: tubeGeo };
  }, []);

  return (
    <group>
      {/* First pillar */}
      <mesh position={[COMPOUND_WALL_POINTS[0][0], 0.32, COMPOUND_WALL_POINTS[0][1]]} castShadow>
        <boxGeometry args={[0.26, 0.64, 0.26]} />
        <meshStandardMaterial color="#c4beb2" roughness={0.85} />
      </mesh>
      {segments.map((seg, i) => (
        <group key={i}>
          <group position={[seg.mid[0], 0, seg.mid[1]]} rotation={[0, seg.rotY, 0]}>
            <mesh position={[0, 0.26, 0]} castShadow receiveShadow>
              <boxGeometry args={[seg.len, 0.52, 0.16]} />
              <meshStandardMaterial map={tex.concreteMap} color="#d8d3c8" roughness={0.88} />
            </mesh>
            <mesh position={[0, 0.54, 0]} receiveShadow>
              <boxGeometry args={[seg.len + 0.04, 0.05, 0.22]} />
              <meshStandardMaterial color="#b4aea0" roughness={0.82} />
            </mesh>
          </group>
          <mesh position={[seg.end[0], 0.32, seg.end[1]]} castShadow>
            <boxGeometry args={[0.26, 0.64, 0.26]} />
            <meshStandardMaterial color="#c4beb2" roughness={0.85} />
          </mesh>
        </group>
      ))}
      {/* Signature 3DHOMES Golden Site Boundary Crest crowning the perimeter wall! */}
      <mesh geometry={perimeterTubeGeo}>
        <meshStandardMaterial
          color="#f7dc6f"
          emissive="#f5b731"
          emissiveIntensity={isRealLand ? 0.14 + nightFactor * 1.15 : 0.28 + nightFactor * 1.15}
          roughness={0.35}
          toneMapped={false}
        />
      </mesh>
    </group>
  );
}

/**
 * Utility Zone (0.0275 C): Overhead Water Tank (OHT), Pump Room & Twin-Pole 100kVA Substation
 * cleanly positioned on the official KAUDA Utility parcel next to Plot 80!
 */
function UtilityInfrastructure({ nightFactor }: { nightFactor: number }) {
  const tex = useMemo(() => getTextureLibrary(), []);
  const pos = useMemo(() => cadToScene(777, 15), []);
  const colAngles = useMemo(() => Array.from({ length: 6 }, (_, i) => (i / 6) * Math.PI * 2), []);

  return (
    <group position={[pos[0], 0.14, pos[1]]}>
      {/* Concrete utility compound apron */}
      <mesh position={[0, 0.04, 0]} receiveShadow castShadow>
        <boxGeometry args={[3.7, 0.08, 2.7]} />
        <meshStandardMaterial map={tex.utilityPadMap} color="#cdc9bf" roughness={0.88} />
      </mesh>

      {/* Overhead Water Tank (OHT) on 6 RCC Columns (left side of Utility pad) */}
      <group position={[-0.95, 0.08, 0]}>
        <mesh position={[0, 0.55, 0]} castShadow receiveShadow>
          <boxGeometry args={[1.05, 1.1, 1.05]} />
          <meshStandardMaterial map={tex.stuccoMap} color="#ebe3d5" roughness={0.85} />
        </mesh>
        <mesh position={[0, 0.45, 0.54]}>
          <boxGeometry args={[0.42, 0.85, 0.04]} />
          <meshStandardMaterial color="#1d4ed8" metalness={0.45} roughness={0.45} />
        </mesh>

        {colAngles.map((a, i) => (
          <mesh key={i} position={[Math.cos(a) * 0.86, 2.25, Math.sin(a) * 0.86]} castShadow>
            <cylinderGeometry args={[0.09, 0.11, 4.5, 8]} />
            <meshStandardMaterial color="#d2cec6" roughness={0.86} />
          </mesh>
        ))}
        {[1.5, 3.0, 4.45].map((ry, i) => (
          <mesh key={i} position={[0, ry, 0]} rotation={[Math.PI / 2, 0, 0]}>
            <torusGeometry args={[0.86, 0.065, 6, 18]} />
            <meshStandardMaterial color="#c9c5bd" roughness={0.85} />
          </mesh>
        ))}
        {/* Elevated Blue-Banded Cylindrical Tank */}
        <mesh position={[0, 4.95, 0]} castShadow>
          <cylinderGeometry args={[1.38, 0.92, 0.72, 20]} />
          <meshStandardMaterial color="#eceae3" roughness={0.72} />
        </mesh>
        <mesh position={[0, 5.95, 0]} castShadow>
          <cylinderGeometry args={[1.38, 1.38, 1.32, 20]} />
          <meshStandardMaterial color="#f2f3f0" roughness={0.68} />
        </mesh>
        <mesh position={[0, 6.02, 0]}>
          <cylinderGeometry args={[1.395, 1.395, 0.36, 20, 1, true]} />
          <meshStandardMaterial color="#1d5f9e" roughness={0.55} side={THREE.DoubleSide} />
        </mesh>
        <mesh position={[0, 6.72, 0]} castShadow>
          <coneGeometry args={[1.46, 0.62, 20]} />
          <meshStandardMaterial color="#e6e4dd" roughness={0.74} />
        </mesh>
        <mesh position={[0, 7.25, 0]}>
          <sphereGeometry args={[0.075, 8, 8]} />
          <meshStandardMaterial
            color="#ff3b3b"
            emissive="#ff2a2a"
            emissiveIntensity={0.3 + nightFactor * 3.2}
            toneMapped={false}
          />
        </mesh>
      </group>

      {/* Twin-Pole Electrical Distribution Transformer Yard (right side of Utility pad) */}
      <group position={[1.1, 0.08, 0]}>
        {[-0.52, 0.52].map((px, i) => (
          <mesh key={i} position={[px, 1.5, 0]} castShadow>
            <boxGeometry args={[0.13, 3.0, 0.13]} />
            <meshStandardMaterial color="#bdbab2" roughness={0.88} />
          </mesh>
        ))}
        {[1.65, 2.55].map((cy, i) => (
          <mesh key={i} position={[0, cy, 0]} castShadow>
            <boxGeometry args={[1.45, 0.08, 0.11]} />
            <meshStandardMaterial color="#495057" metalness={0.72} roughness={0.4} />
          </mesh>
        ))}
        <mesh position={[0, 1.98, 0]} castShadow>
          <boxGeometry args={[0.72, 0.54, 0.44]} />
          <meshStandardMaterial color="#6c7884" metalness={0.55} roughness={0.45} />
        </mesh>
        <mesh position={[0.52, 0.95, 0.08]}>
          <boxGeometry args={[0.22, 0.16, 0.02]} />
          <meshStandardMaterial color="#f5b731" roughness={0.45} />
        </mesh>
      </group>
    </group>
  );
}

/**
 * Sri Satyam Car Care - Main Branch directly across NH-216 (verified on Google Maps & Satellite!)
 * plus NH-216 Highway Overhead Sign Gantry & 11kV Roadside Power Poles.
 */
function HighwayContextAndCarCare({
  groundStyle,
  nightFactor,
}: {
  groundStyle: GroundStyle;
  nightFactor: number;
}) {
  const tex = useMemo(() => getTextureLibrary(), []);
  const satyam = SITE_SURROUNDING_POINTS.satyamCarCare;
  const gantryPos = useMemo(() => cadToScene(938, 220), []);

  // NH-216 Roadside 11kV concrete utility poles clear of entrance culvert (seen in Street View!)
  const powerPolePoints = useMemo(
    () => [
      cadToScene(870, 250),
      cadToScene(890, 90),
      cadToScene(914, -75),
      cadToScene(940, -210),
    ],
    []
  );

  const wireGeos = useMemo(() => {
    const out: THREE.BufferGeometry[] = [];
    for (let i = 0; i < powerPolePoints.length - 1; i++) {
      const a = powerPolePoints[i];
      const b = powerPolePoints[i + 1];
      for (const ox of [-0.38, 0, 0.38]) {
        const p0 = new THREE.Vector3(a[0] + ox, 4.35, a[1]);
        const p1 = new THREE.Vector3(b[0] + ox, 4.35, b[1]);
        const mid = new THREE.Vector3().addVectors(p0, p1).multiplyScalar(0.5);
        mid.y -= 0.35;
        const curve = new THREE.QuadraticBezierCurve3(p0, mid, p1);
        out.push(new THREE.TubeGeometry(curve, 14, 0.015, 4, false));
      }
    }
    return out;
  }, [powerPolePoints]);

  if (groundStyle === "maquette") return null;

  return (
    <group>
      {/* Prestressed Concrete 11kV Power Poles along West edge of NH-216 */}
      {powerPolePoints.map(([px, pz], i) => (
        <group key={i} position={[px, 0, pz]} rotation={[0, 0.19, 0]}>
          <mesh position={[0, 2.25, 0]} castShadow>
            <cylinderGeometry args={[0.075, 0.12, 4.5, 8]} />
            <meshStandardMaterial color="#bab6ae" roughness={0.9} />
          </mesh>
          <mesh position={[0, 4.32, 0]}>
            <boxGeometry args={[0.96, 0.07, 0.07]} />
            <meshStandardMaterial color="#495057" metalness={0.7} roughness={0.4} />
          </mesh>
          {[-0.38, 0, 0.38].map((ix, k) => (
            <mesh key={k} position={[ix, 4.4, 0]}>
              <cylinderGeometry args={[0.032, 0.04, 0.12, 6]} />
              <meshStandardMaterial color="#6e3f2c" roughness={0.38} />
            </mesh>
          ))}
        </group>
      ))}
      {wireGeos.map((g, i) => (
        <mesh key={i} geometry={g}>
          <meshStandardMaterial color="#1f252d" roughness={0.6} />
        </mesh>
      ))}

      {/* Green NH-216 Directional Gantry Sign */}
      <group position={[gantryPos[0], 0, gantryPos[1]]} rotation={[0, 0.19, 0]}>
        {[-4.4, 4.4].map((ox, i) => (
          <mesh key={i} position={[ox, 2.3, 0]} castShadow>
            <cylinderGeometry args={[0.14, 0.16, 4.6, 10]} />
            <meshStandardMaterial color="#94a3b8" metalness={0.78} roughness={0.34} />
          </mesh>
        ))}
        <mesh position={[0, 4.35, 0]} castShadow>
          <boxGeometry args={[9.2, 1.55, 0.18]} />
          <meshStandardMaterial color="#0f5132" roughness={0.5} />
        </mesh>
        <mesh position={[0, 4.35, 0.1]}>
          <planeGeometry args={[8.8, 1.42]} />
          <meshStandardMaterial
            map={tex.highwaySignMap}
            emissive="#ffffff"
            emissiveMap={tex.highwaySignMap}
            emissiveIntensity={0.04 + nightFactor * 0.45}
            roughness={0.4}
          />
        </mesh>
        <mesh position={[0, 4.35, -0.1]} rotation={[0, Math.PI, 0]}>
          <planeGeometry args={[8.8, 1.42]} />
          <meshStandardMaterial
            map={tex.highwaySignMap}
            emissive="#ffffff"
            emissiveMap={tex.highwaySignMap}
            emissiveIntensity={0.04 + nightFactor * 0.45}
            roughness={0.4}
          />
        </mesh>
      </group>

      {/* Sri Satyam Car Care - Main Branch (realistic multi-bay service center across NH-216!) */}
      <group position={[satyam[0], 0, satyam[1]]} rotation={[0, 0.19, 0]}>
        <mesh position={[-1.4, 0.04, 0]} receiveShadow>
          <boxGeometry args={[14.2, 0.08, 11.4]} />
          <meshStandardMaterial map={tex.concreteMap} color="#c2bdb4" roughness={0.85} />
        </mesh>
        <mesh position={[5.6, 0.3, 0]} castShadow>
          <boxGeometry args={[0.16, 0.55, 11.4]} />
          <meshStandardMaterial color="#ebe5d8" roughness={0.82} />
        </mesh>
        <mesh position={[1.4, 1.15, 0]} castShadow receiveShadow>
          <boxGeometry args={[5.4, 2.2, 7.6]} />
          <meshStandardMaterial map={tex.stuccoMap} color="#f8fafc" roughness={0.74} />
        </mesh>
        {/* Royal Blue & Yellow Service Canopy Overhang */}
        <mesh position={[-2.2, 1.85, 0]} castShadow>
          <boxGeometry args={[2.2, 0.12, 7.8]} />
          <meshStandardMaterial color="#1d4ed8" metalness={0.45} roughness={0.38} />
        </mesh>
        <mesh position={[-3.32, 1.85, 0]}>
          <boxGeometry args={[0.06, 0.14, 7.82]} />
          <meshStandardMaterial color="#facc15" roughness={0.36} />
        </mesh>
        <mesh position={[1.4, 2.38, 0]} rotation={[0, 0, -0.08]} castShadow>
          <boxGeometry args={[6.1, 0.14, 8.2]} />
          <meshStandardMaterial color="#2563eb" metalness={0.42} roughness={0.42} />
        </mesh>
        {[-2.0, 0.4, 2.6].map((bz, i) => (
          <mesh key={i} position={[-1.32, 0.95, bz]} rotation={[0, -Math.PI / 2, 0]}>
            <planeGeometry args={[1.8, 1.75]} />
            <meshStandardMaterial color="#1e293b" roughness={0.9} />
          </mesh>
        ))}
        {[
          { x: -3.2, z: -1.8, col: "#ef4444" },
          { x: -3.4, z: 1.6, col: "#ffffff" },
          { x: -3.1, z: 3.4, col: "#2563eb" },
        ].map((car, i) => (
          <group key={i} position={[car.x, 0.24, car.z]} rotation={[0, Math.PI / 2, 0]}>
            <mesh castShadow>
              <boxGeometry args={[0.62, 0.26, 1.35]} />
              <meshPhysicalMaterial color={car.col} metalness={0.45} roughness={0.22} clearcoat={0.85} />
            </mesh>
            <mesh position={[0, 0.19, -0.08]}>
              <boxGeometry args={[0.52, 0.18, 0.72]} />
              <meshPhysicalMaterial color="#1e293b" metalness={0.5} roughness={0.12} clearcoat={0.9} />
            </mesh>
          </group>
        ))}
        <mesh position={[-3.32, 2.32, 0]} rotation={[0, -Math.PI / 2, 0]}>
          <planeGeometry args={[6.6, 1.0]} />
          <meshStandardMaterial
            map={tex.satyamSignMap}
            emissive="#ffffff"
            emissiveMap={tex.satyamSignMap}
            emissiveIntensity={0.08 + nightFactor * 0.65}
            roughness={0.35}
          />
        </mesh>
      </group>
    </group>
  );
}

/**
 * Brushed CC Concrete Roads (40' Avenue + 5 × 30' Lanes), CC Stormwater Drainages with Grates,
 * Culvert Bridge, NH-216 Divided Highway, Compound Wall, Speed Breakers & Utility Infrastructure!
 */
export function RoadsAndDrainage({
  groundStyle,
  nightFactor,
}: {
  groundStyle: GroundStyle;
  nightFactor: number;
}) {
  const tex = useMemo(() => getTextureLibrary(), []);
  const plotStyle = useMahendraStore((s) => s.plotStyle);

  const ave40Geo = useMemo(() => buildExtrudedShape(AVENUE_40FT_POLY, 0.095), []);
  const lane30Geos = useMemo(
    () => INTERNAL_30FT_ROADS.map((poly) => buildExtrudedShape(poly, 0.095)),
    []
  );
  const blockCurbGeos = useMemo(
    () => BLOCK_CURB_PADS.map((poly) => buildExtrudedShape(poly, 0.06)),
    []
  );
  const utilityGeo = useMemo(() => buildExtrudedShape(UTILITY_PAD, 0.14, true), []);

  const nh216Geo = useMemo(
    () => buildRibbonGeometry(NH216_HIGHWAY_CENTERLINE, 12.6, 96, 0.045),
    []
  );
  const nh216ShoulderGeo = useMemo(
    () => buildRibbonGeometry(NH216_HIGHWAY_CENTERLINE, 15.0, 96, 0.02),
    []
  );
  const nh216MedianGeo = useMemo(
    () => buildRibbonGeometry(NH216_HIGHWAY_CENTERLINE, 0.55, 96, 0.11),
    []
  );
  // Crisp NH-216 lane divider dashes + white edge lines along both carriageways
  const nh216Markings = useMemo(() => {
    const curve = new THREE.CatmullRomCurve3(
      NH216_HIGHWAY_CENTERLINE.map(([x, z]) => new THREE.Vector3(x, 0.06, z))
    );
    const items: Array<{ pos: [number, number, number]; yaw: number }> = [];
    for (let i = 0; i <= 36; i++) {
      const u = i / 36;
      const p = curve.getPointAt(u);
      const t = curve.getTangentAt(u);
      const yaw = Math.atan2(t.x, t.z);
      const right = new THREE.Vector3(-t.z, 0, t.x).normalize();
      // Left lane divider (-3.15), right lane divider (+3.15)
      for (const off of [-3.15, 3.15]) {
        items.push({
          pos: [p.x + right.x * off, 0.065, p.z + right.z * off],
          yaw,
        });
      }
    }
    // Median streetlights + ornamental shrubs
    const medianPoles: Array<{ pos: [number, number, number]; yaw: number }> = [];
    for (let i = 2; i <= 14; i += 2) {
      const u = i / 16;
      const p = curve.getPointAt(u);
      const t = curve.getTangentAt(u);
      medianPoles.push({ pos: [p.x, 0.14, p.z], yaw: Math.atan2(t.x, t.z) });
    }
    return { items, medianPoles };
  }, []);
  const northLinkGeo = useMemo(
    () => buildRibbonGeometry(TURANGI_NORTH_LINK, 5.2, 48, 0.03),
    []
  );

  // Stormwater CC drainage channel strips & grates along the 5 lanes + 40' Avenue
  const drainGrates = useMemo(() => {
    const pts: Array<[number, number]> = [];
    const roadXs = [81, 231, 371, 511, 651];
    roadXs.forEach((rx) => {
      for (let yf = 45; yf <= 220; yf += 75) {
        pts.push(cadToScene(rx - 13.6, yf));
        pts.push(cadToScene(rx + 13.6, yf + 30));
      }
    });
    for (let xf = 100; xf <= 820; xf += 110) {
      pts.push(cadToScene(xf, -2.5));
      pts.push(cadToScene(xf + 45, -37.5));
    }
    return pts;
  }, []);

  // Street signposts
  const streetSigns = useMemo(
    () => [
      { pos: cadToScene(815, -3.5), rot: -Math.PI / 2, tex: makeStreetSignTex("40' MAIN AVENUE") },
      { pos: cadToScene(94, 8), rot: 0, tex: makeStreetSignTex("30' LANE 1") },
      { pos: cadToScene(244, 8), rot: 0, tex: makeStreetSignTex("30' LANE 2") },
      { pos: cadToScene(384, 8), rot: 0, tex: makeStreetSignTex("30' LANE 3") },
      { pos: cadToScene(524, 8), rot: 0, tex: makeStreetSignTex("30' LANE 4") },
      { pos: cadToScene(664, 8), rot: 0, tex: makeStreetSignTex("30' LANE 5") },
    ],
    []
  );

  // Normalized curved cosine speed-breaker unit mesh (scale: [segLen, height, chord])
  const unitSpeedBreakerGeo = useMemo(() => {
    const shape = new THREE.Shape();
    const steps = 12;
    shape.moveTo(-0.5, 0);
    for (let s = 0; s <= steps; s++) {
      const t = -0.5 + s / steps;
      const y = Math.max(0, Math.cos(t * Math.PI));
      shape.lineTo(t, y);
    }
    shape.lineTo(0.5, 0);
    shape.closePath();
    const geo = new THREE.ExtrudeGeometry(shape, { depth: 1, bevelEnabled: false });
    geo.translate(0, 0, -0.5);
    geo.rotateY(Math.PI / 2);
    geo.computeVertexNormals();
    return geo;
  }, []);

  // Dashed lane lines along 40' Avenue & 5 × 30' Lanes
  const roadMarkings = useMemo(() => {
    const segs: Array<{ pos: [number, number]; w: number; d: number }> = [];
    for (let xf = 80; xf <= 825; xf += 22) {
      const p = cadToScene(xf, -20);
      segs.push({ pos: p, w: 1.0, d: 0.11 });
    }
    [81, 231, 371, 511, 651].forEach((rx, idx) => {
      const maxY = idx === 0 ? 205 : 225;
      for (let yf = 22; yf <= maxY; yf += 22) {
        segs.push({ pos: cadToScene(rx, yf), w: 0.1, d: 1.0 });
      }
    });
    return segs;
  }, []);

  return (
    <group>
      {/* Raised Block Curb Aprons */}
      {blockCurbGeos.map((g, i) => (
        <mesh key={`bc${i}`} geometry={g} position={[0, 0.015, 0]} receiveShadow>
          <meshStandardMaterial map={tex.concreteMap} color="#cac6bc" roughness={0.88} />
        </mesh>
      ))}

      {/* 40'-0" Wide CC Concrete Avenue */}
      <mesh geometry={ave40Geo} position={[0, 0.005, 0]} receiveShadow>
        <meshStandardMaterial
          map={tex.ccRoadMap}
          bumpMap={tex.ccRoadBump}
          bumpScale={0.025}
          color="#ebe8e0"
          roughness={0.74}
        />
      </mesh>

      {/* 5 × 30'-0" Wide CC Concrete Internal Lanes */}
      {lane30Geos.map((g, i) => (
        <mesh key={`ln${i}`} geometry={g} position={[0, 0.005, 0]} receiveShadow>
          <meshStandardMaterial
            map={tex.ccRoadMap}
            bumpMap={tex.ccRoadBump}
            bumpScale={0.025}
            color="#ebe8e0"
            roughness={0.74}
          />
        </mesh>
      ))}

      {/* Painted Pedestrian Zebra Crossing near Twin-Gate Entrance + Reflective Kerb Blocks */}
      {[-1.35, -0.9, -0.45, 0.45, 0.9, 1.35].map((dz, zi) => {
        const zp = cadToScene(843, -20);
        return (
          <mesh key={`zb${zi}`} position={[zp[0], 0.104, zp[1] + dz]}>
            <boxGeometry args={[0.72, 0.008, 0.22]} />
            <meshStandardMaterial color="#ffffff" roughness={0.62} />
          </mesh>
        );
      })}
      {Array.from({ length: 16 }, (_, ki) => {
        const kpN = cadToScene(815 + ki * 3.5, -1.5);
        const kpS = cadToScene(815 + ki * 3.5, -38.5);
        const col = ki % 2 === 0 ? "#facc15" : "#1e293b";
        return (
          <group key={`kb${ki}`}>
            <mesh position={[kpN[0], 0.125, kpN[1]]}>
              <boxGeometry args={[0.34, 0.06, 0.14]} />
              <meshStandardMaterial color={col} roughness={0.65} />
            </mesh>
            <mesh position={[kpS[0], 0.125, kpS[1]]}>
              <boxGeometry args={[0.34, 0.06, 0.14]} />
              <meshStandardMaterial color={col} roughness={0.65} />
            </mesh>
          </group>
        );
      })}

      {/* Subtle dashed center guidelines */}
      {roadMarkings.map((m, i) => (
        <mesh key={`rm${i}`} position={[m.pos[0], 0.105, m.pos[1]]}>
          <boxGeometry args={[m.w, 0.008, m.d]} />
          <meshStandardMaterial color="#f8fafc" roughness={0.7} />
        </mesh>
      ))}

      {/* CC Stormwater Drainage Gully Grates */}
      {drainGrates.map(([gx, gz], i) => (
        <mesh key={`dg${i}`} position={[gx, 0.104, gz]}>
          <boxGeometry args={[0.36, 0.012, 0.52]} />
          <meshStandardMaterial color="#374151" metalness={0.72} roughness={0.45} />
        </mesh>
      ))}

      {/* Sculpted Curved Yellow/Black Speed Breakers + Reflective Cat-Eyes */}
      {SPEED_BREAKER_SPECS.map((sb) => {
        const count = Math.max(6, Math.round(sb.width / 0.42));
        const segLen = sb.width / count;
        return (
          <group key={sb.id} position={[sb.pos[0], 0.098, sb.pos[1]]} rotation={[0, sb.rot, 0]}>
            {Array.from({ length: count }).map((_, k) => {
              const ox = -sb.width * 0.5 + (k + 0.5) * segLen;
              const isYellow = k % 2 === 0;
              return (
                <group key={k} position={[ox, 0, 0]}>
                  <mesh
                    geometry={unitSpeedBreakerGeo}
                    scale={[segLen * 0.96, sb.height, sb.chord]}
                    castShadow
                    receiveShadow
                  >
                    <meshStandardMaterial
                      color={isYellow ? "#f5b731" : "#1c2026"}
                      roughness={isYellow ? 0.52 : 0.78}
                    />
                  </mesh>
                  {isYellow && (
                    <mesh position={[0, sb.height * 0.85, 0]}>
                      <boxGeometry args={[0.06, 0.016, 0.05]} />
                      <meshStandardMaterial
                        color="#fef08a"
                        emissive="#facc15"
                        emissiveIntensity={0.2 + nightFactor * 2.4}
                      />
                    </mesh>
                  )}
                </group>
              );
            })}
            {/* Approach warning white painted rumble bars */}
            {[-sb.chord * 1.45, sb.chord * 1.45].map((wz, wi) => (
              <mesh key={wi} position={[0, 0.004, wz]}>
                <boxGeometry args={[sb.width * 0.92, 0.006, 0.05]} />
                <meshStandardMaterial color="#f8fafc" roughness={0.68} opacity={0.85} transparent />
              </mesh>
            ))}
          </group>
        );
      })}

      {/* Green Street-Name Signposts */}
      {streetSigns.map((s, i) => (
        <group key={`ss${i}`} position={[s.pos[0], 0.08, s.pos[1]]} rotation={[0, s.rot, 0]}>
          <mesh position={[0, 0.62, 0]} castShadow>
            <cylinderGeometry args={[0.025, 0.03, 1.24, 6]} />
            <meshStandardMaterial color="#64748b" metalness={0.75} roughness={0.35} />
          </mesh>
          <mesh position={[0, 1.18, 0.025]}>
            <boxGeometry args={[0.96, 0.24, 0.025]} />
            <meshStandardMaterial map={s.tex} roughness={0.4} />
          </mesh>
        </group>
      ))}

      {/* NH-216 Divided 4-Lane Highway + Gravel Shoulders + Median + White Lane Markings */}
      <mesh geometry={nh216ShoulderGeo} receiveShadow>
        <meshStandardMaterial color="#9c896d" roughness={0.95} side={THREE.DoubleSide} />
      </mesh>
      <mesh geometry={nh216Geo} receiveShadow>
        <meshStandardMaterial
          map={tex.asphaltMap}
          bumpMap={tex.asphaltBump}
          bumpScale={0.03}
          color="#5c6470"
          roughness={0.78}
          side={THREE.DoubleSide}
        />
      </mesh>
      <mesh geometry={nh216MedianGeo} castShadow>
        <meshStandardMaterial color="#e2e8f0" roughness={0.78} side={THREE.DoubleSide} />
      </mesh>
      {nh216Markings.items.map((mk, i) => (
        <mesh key={`nhd${i}`} position={mk.pos} rotation={[0, mk.yaw, 0]}>
          <boxGeometry args={[0.14, 0.01, 1.55]} />
          <meshStandardMaterial color="#f8fafc" roughness={0.68} />
        </mesh>
      ))}
      {nh216Markings.medianPoles.map((mp, i) => (
        <group key={`nhp${i}`} position={mp.pos} rotation={[0, mp.yaw, 0]}>
          <mesh position={[0, 1.45, 0]} castShadow>
            <cylinderGeometry args={[0.04, 0.07, 2.9, 8]} />
            <meshStandardMaterial color="#94a3b8" metalness={0.8} roughness={0.32} />
          </mesh>
          <mesh position={[0, 2.86, 0]}>
            <boxGeometry args={[1.4, 0.06, 0.06]} />
            <meshStandardMaterial color="#64748b" metalness={0.8} roughness={0.34} />
          </mesh>
          {[-0.65, 0.65].map((lx, k) => (
            <mesh key={k} position={[lx, 2.82, 0]}>
              <boxGeometry args={[0.26, 0.04, 0.14]} />
              <meshStandardMaterial
                color="#fff8dc"
                emissive="#ffd275"
                emissiveIntensity={0.15 + nightFactor * 3.5}
                toneMapped={false}
              />
            </mesh>
          ))}
        </group>
      ))}

      {groundStyle === "countryside" && (
        <mesh geometry={northLinkGeo} receiveShadow>
          <meshStandardMaterial map={tex.asphaltMap} color="#58606a" roughness={0.88} side={THREE.DoubleSide} />
        </mesh>
      )}

      {/* Concrete Culvert Bridge at NH-216 Entrance */}
      <EntranceCulvertBridge />

      {/* Utility Zone (OHT Water Tank + Transformer) */}
      <mesh geometry={utilityGeo} position={[0, 0.02, 0]} receiveShadow>
        <meshStandardMaterial map={tex.utilityPadMap} roughness={0.86} />
      </mesh>
      <UtilityInfrastructure nightFactor={nightFactor} />

      {/* Estate Precast Compound Wall + Signature Golden Perimeter Crest */}
      <EstateCompoundWall isRealLand={plotStyle === "real_land"} nightFactor={nightFactor} />

      {/* NH-216 11kV Poles, Gantry Sign & Sri Satyam Car Care Opposite */}
      <HighwayContextAndCarCare groundStyle={groundStyle} nightFactor={nightFactor} />
    </group>
  );
}
