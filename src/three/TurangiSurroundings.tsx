"use client";

import { useMemo } from "react";
import * as THREE from "three";
import { SITE_SURROUNDING_POINTS } from "@/data/mahendraLayout";
import {
  EAST_FARM_ROAD_ENU,
  SOUTH_CANAL_ENU,
  SOUTH_NEIGHBOR_LAYOUT_ENU,
  TURANGI_POND_SPECS_ENU,
  enuPolyToScene,
  enuToScene,
} from "@/data/turangiMapFeatures";
import { AnimatedWaterMaterial, buildRibbonGeometry } from "./SkyAndTerrain";
import { computeLightingState } from "./lightingConfig";
import { useMahendraStore } from "@/store/useMahendraStore";
import { getTextureLibrary } from "./textures";
import type { GroundStyle, Point2D } from "@/types/plot";

/** Extrudes an array of flat polygon loops into a beveled 3D prism lying on XZ */
function buildPolygonPrism(poly: Point2D[], height: number, bevel = false) {
  const shape = new THREE.Shape();
  poly.forEach(([x, z], i) => {
    if (i === 0) shape.moveTo(x, -z);
    else shape.lineTo(x, -z);
  });
  shape.closePath();
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: height,
    bevelEnabled: bevel,
    bevelThickness: bevel ? 0.04 : 0,
    bevelSize: bevel ? 0.18 : 0,
    bevelSegments: bevel ? 2 : 1,
  });
  geo.rotateX(-Math.PI / 2);
  return geo;
}

/** Builds a sloped 3D dike berm wall around a closed polygon perimeter */
function buildPondDikeRingGeometry(poly: Point2D[], wallHalfWidth: number, height: number) {
  // Compute polygon centroid to offset inner/outer ring cleanly
  let cx = 0;
  let cz = 0;
  for (const [x, z] of poly) {
    cx += x;
    cz += z;
  }
  cx /= poly.length;
  cz /= poly.length;

  const outer: Point2D[] = [];
  const inner: Point2D[] = [];
  for (const [x, z] of poly) {
    const dx = x - cx;
    const dz = z - cz;
    const len = Math.hypot(dx, dz) || 1;
    outer.push([x + (dx / len) * wallHalfWidth, z + (dz / len) * wallHalfWidth]);
    inner.push([x - (dx / len) * (wallHalfWidth * 0.35), z - (dz / len) * (wallHalfWidth * 0.35)]);
  }

  const shape = new THREE.Shape();
  outer.forEach(([x, z], i) => {
    if (i === 0) shape.moveTo(x, -z);
    else shape.lineTo(x, -z);
  });
  shape.closePath();

  const hole = new THREE.Path();
  // Opposite winding for clean hole extrusion
  [...inner].reverse().forEach(([x, z], i) => {
    if (i === 0) hole.moveTo(x, -z);
    else hole.lineTo(x, -z);
  });
  hole.closePath();
  shape.holes.push(hole);

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: height,
    bevelEnabled: true,
    bevelThickness: 0.06,
    bevelSize: 0.22,
    bevelSegments: 2,
  });
  geo.rotateX(-Math.PI / 2);
  return geo;
}

/**
 * True 3D Map-Style Real-World Surroundings from `3dd.blend` + Esri z19 (clean agricultural ground without artificial field grid lines):
 * - 13 Excavated 3D Aquaculture Fish Ponds & Twin NE Square Ponds with Sloped Grassy Dike Berms + Reflective Water
 * - East Rural Gravel Road Spur, Southern Canal & Neighboring Cleared Earthwork Plinth
 * - Real Map Auxiliary Structures (SW Pump Hut, Pond Watchman Huts, Kovvuru Rd Warehouses)
 */
export function TurangiSurroundings({
  groundStyle,
  nightFactor,
}: {
  groundStyle: GroundStyle;
  nightFactor: number;
}) {
  const tex = useMemo(() => getTextureLibrary(), []);
  const sunHour = useMahendraStore((s) => s.sunHour);
  const lighting = useMemo(() => computeLightingState(sunHour), [sunHour]);
  const maquette = groundStyle === "maquette";

  const pondMeshes = useMemo(() => {
    return TURANGI_POND_SPECS_ENU.map((spec) => {
      const poly = enuPolyToScene(spec.polyEnu);
      // Centroid for subtle paddlewheel aerator float placement on major ponds
      let cx = 0;
      let cz = 0;
      for (const [px, pz] of poly) {
        cx += px;
        cz += pz;
      }
      cx /= poly.length;
      cz /= poly.length;

      return {
        id: spec.id,
        center: [cx, cz] as Point2D,
        isMajorFishPond: spec.id.startsWith("aq-"),
        waterGeo: buildPolygonPrism(poly, 0.02, false),
        dikeGeo: buildPondDikeRingGeometry(poly, spec.dikeWidth * 0.42, spec.dikeHeight),
      };
    });
  }, []);

  const eastFarmRoadGeo = useMemo(
    () => buildRibbonGeometry(enuPolyToScene(EAST_FARM_ROAD_ENU), 1.65, 36, 0.04),
    []
  );

  const southCanalWaterGeo = useMemo(
    () => buildRibbonGeometry(enuPolyToScene(SOUTH_CANAL_ENU), 3.6, 48, -0.02),
    []
  );

  const southNeighborPadGeo = useMemo(
    () => buildPolygonPrism(enuPolyToScene(SOUTH_NEIGHBOR_LAYOUT_ENU), 0.075, true),
    []
  );

  const swPumpPos = SITE_SURROUNDING_POINTS.swPumpHut;
  const watchHut1 = useMemo(() => enuToScene(252.0, -58.0), []);
  const watchHut2 = useMemo(() => enuToScene(115.0, -158.0), []);
  const northGodown1 = useMemo(() => enuToScene(35.0, 580.0), []);
  const northGodown2 = useMemo(() => enuToScene(110.0, 540.0), []);

  if (maquette) return null;

  return (
    <group name="turangi-surroundings">
      {/* 1. Excavated 3D Aquaculture Fish Ponds + Twin NE Square Ponds with Sloped Dike Walls + Reflective Water */}
      {pondMeshes.map((pm) => (
        <group key={pm.id}>
          <mesh geometry={pm.dikeGeo} position={[0, -0.03, 0]} castShadow receiveShadow>
            <meshStandardMaterial
              map={tex.landAvailableMap}
              bumpMap={tex.landSurfaceBump}
              bumpScale={0.04}
              color="#7ea15c"
              roughness={0.92}
            />
          </mesh>
          <mesh geometry={pm.waterGeo} position={[0, -0.05, 0]} receiveShadow>
            <AnimatedWaterMaterial
              deepColor="#1e4441"
              shallowColor="#38665b"
              skyHorizon={lighting.skyHorizon}
              nightFactor={nightFactor}
            />
          </mesh>
          {pm.isMajorFishPond && (
            <group position={[pm.center[0], 0.01, pm.center[1]]} rotation={[0, 0.25, 0]}>
              <mesh castShadow>
                <boxGeometry args={[0.72, 0.09, 0.24]} />
                <meshStandardMaterial color="#e2e8f0" roughness={0.5} />
              </mesh>
              <mesh position={[0, 0.07, 0]}>
                <cylinderGeometry args={[0.07, 0.07, 0.65, 8]} />
                <meshStandardMaterial color="#1d4ed8" roughness={0.4} />
              </mesh>
            </group>
          )}
        </group>
      ))}

      {/* 2. East Rural Gravel Farm Spur Road */}
      <mesh geometry={eastFarmRoadGeo} receiveShadow>
        <meshStandardMaterial map={tex.concreteMap} color="#bba889" roughness={0.92} side={THREE.DoubleSide} />
      </mesh>

      {/* 3. Southern Turangi Irrigation Canal Water under NH-216 Bridge */}
      <mesh geometry={southCanalWaterGeo}>
        <AnimatedWaterMaterial
          deepColor="#173d40"
          shallowColor="#2c5e5d"
          skyHorizon={lighting.skyHorizon}
          nightFactor={nightFactor}
        />
      </mesh>

      {/* 4. Adjacent Southern Plotted Earthwork Plinth */}
      <mesh geometry={southNeighborPadGeo} position={[0, -0.015, 0]} receiveShadow>
        <meshStandardMaterial map={tex.landSoldMap} color="#d6b898" roughness={0.9} />
      </mesh>

      {/* 5. Real Map Small Structures: SW Concrete Pump Room + 2 Aquaculture Watchman Huts + Far NE Godowns */}
      <group position={[swPumpPos[0], 0, swPumpPos[1]]} rotation={[0, 0.14, 0]}>
        <mesh position={[0, 0.42, 0]} castShadow receiveShadow>
          <boxGeometry args={[1.15, 0.85, 1.05]} />
          <meshStandardMaterial map={tex.stuccoMap} color="#d4cfc5" roughness={0.88} />
        </mesh>
        <mesh position={[0, 0.89, 0]} castShadow>
          <boxGeometry args={[1.28, 0.08, 1.18]} />
          <meshStandardMaterial color="#64748b" roughness={0.75} />
        </mesh>
      </group>

      {[watchHut1, watchHut2].map(([wx, wz], idx) => (
        <group key={`wh${idx}`} position={[wx, 0.08, wz]} rotation={[0, 0.2, 0]}>
          <mesh position={[0, 0.48, 0]} castShadow receiveShadow>
            <boxGeometry args={[1.25, 0.95, 1.1]} />
            <meshStandardMaterial map={tex.stuccoMap} color="#f1f5f9" roughness={0.84} />
          </mesh>
          <mesh position={[0, 1.02, 0]} rotation={[0, 0, -0.08]} castShadow>
            <boxGeometry args={[1.42, 0.09, 1.26]} />
            <meshStandardMaterial color="#2563eb" roughness={0.5} metalness={0.3} />
          </mesh>
        </group>
      ))}

      {[northGodown1, northGodown2].map(([gx, gz], idx) => (
        <group key={`ng${idx}`} position={[gx, 0, gz]} rotation={[0, 0.15, 0]}>
          <mesh position={[0, 0.12, 0]} receiveShadow castShadow>
            <boxGeometry args={[8.4, 0.24, 5.6]} />
            <meshStandardMaterial color="#8c887d" roughness={0.88} />
          </mesh>
          <mesh position={[0, 1.38, 0]} castShadow receiveShadow>
            <boxGeometry args={[7.8, 2.35, 5.1]} />
            <meshStandardMaterial map={tex.stuccoMap} color="#dcd6ca" roughness={0.84} />
          </mesh>
          {/* Twin-sloped industrial gable roofs & rolling shutter bays */}
          <mesh position={[0, 2.75, -1.35]} rotation={[0.16, 0, 0]} castShadow>
            <boxGeometry args={[8.2, 0.12, 2.85]} />
            <meshStandardMaterial color={idx === 0 ? "#475569" : "#8c2d23"} metalness={0.42} roughness={0.48} />
          </mesh>
          <mesh position={[0, 2.75, 1.35]} rotation={[-0.16, 0, 0]} castShadow>
            <boxGeometry args={[8.2, 0.12, 2.85]} />
            <meshStandardMaterial color={idx === 0 ? "#475569" : "#8c2d23"} metalness={0.42} roughness={0.48} />
          </mesh>
          {[-2.0, 1.2].map((sx, si) => (
            <mesh key={si} position={[sx, 1.02, 2.57]}>
              <planeGeometry args={[1.9, 1.75]} />
              <meshStandardMaterial color="#334155" metalness={0.5} roughness={0.55} />
            </mesh>
          ))}
        </group>
      ))}
    </group>
  );
}
