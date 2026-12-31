"use client";

import { useMemo } from "react";
import * as THREE from "three";
import {
  TURANGI_BUILDINGS,
  TURANGI_LANDMARKS,
  TURANGI_SPUR_ROADS,
  type SurroundingBuilding,
  type SurroundingLandmark,
} from "@/data/mahendraLayout";
import { buildRibbonGeometry } from "./SkyAndTerrain";
import { getTextureLibrary } from "./textures";
import type { GroundStyle } from "@/types/plot";

function RealHouseOrShedMesh({
  b,
  stuccoMap,
  concreteMap,
  nightFactor,
  maquette,
}: {
  b: SurroundingBuilding;
  stuccoMap: THREE.CanvasTexture;
  concreteMap: THREE.CanvasTexture;
  nightFactor: number;
  maquette: boolean;
}) {
  const floorH = 0.84;
  const totalH = b.floors * floorH;
  const w = b.width;
  const d = b.depth;

  const wallCol = maquette ? "#e8eaed" : b.wallColor;
  const accentCol = maquette ? "#cbd5e1" : b.accentColor;
  const roofCol = maquette ? "#d4d8de" : b.roofColor;
  const winGlow = nightFactor * (((b.id.charCodeAt(b.id.length - 1) % 3) + 1) * 0.42);

  if (b.kind === "shed") {
    return (
      <group position={[b.pos[0], 0, b.pos[1]]} rotation={[0, b.rot, 0]}>
        <mesh position={[0, 0.03, 0]} receiveShadow>
          <boxGeometry args={[w + 0.7, 0.06, d + 0.7]} />
          <meshStandardMaterial map={concreteMap} color="#b4aea2" roughness={0.9} />
        </mesh>
        <mesh position={[0, 0.56, 0]} castShadow receiveShadow>
          <boxGeometry args={[w, 1.05, d]} />
          <meshStandardMaterial map={stuccoMap} color={wallCol} roughness={0.82} />
        </mesh>
        {/* Sloped metal sheet roof */}
        <mesh position={[0, 1.15, 0]} rotation={[0, 0, -0.07]} castShadow>
          <boxGeometry args={[w + 0.25, 0.08, d + 0.25]} />
          <meshStandardMaterial color={maquette ? "#cbd5e1" : accentCol} roughness={0.6} metalness={0.35} />
        </mesh>
      </group>
    );
  }

  return (
    <group position={[b.pos[0], 0, b.pos[1]]} rotation={[0, b.rot, 0]}>
      <mesh position={[0, 0.03, 0]} receiveShadow>
        <boxGeometry args={[w + 0.9, 0.06, d + 1.0]} />
        <meshStandardMaterial map={concreteMap} color="#b7b2a8" roughness={0.88} />
      </mesh>

      {b.hasCompoundWall && !maquette && (
        <group>
          <mesh position={[-w * 0.5 - 0.36, 0.2, 0]} castShadow>
            <boxGeometry args={[0.08, 0.36, d + 0.95]} />
            <meshStandardMaterial color="#d6d0c4" roughness={0.86} />
          </mesh>
          <mesh position={[w * 0.5 + 0.36, 0.2, 0]} castShadow>
            <boxGeometry args={[0.08, 0.36, d + 0.95]} />
            <meshStandardMaterial color="#d6d0c4" roughness={0.86} />
          </mesh>
          <mesh position={[0, 0.2, -d * 0.5 - 0.44]} castShadow>
            <boxGeometry args={[w + 0.8, 0.36, 0.08]} />
            <meshStandardMaterial color="#d6d0c4" roughness={0.86} />
          </mesh>
        </group>
      )}

      <mesh position={[0, totalH * 0.5 + 0.05, 0]} castShadow receiveShadow>
        <boxGeometry args={[w, totalH, d]} />
        <meshStandardMaterial map={stuccoMap} color={wallCol} roughness={0.78} />
      </mesh>

      {Array.from({ length: b.floors }).map((_, fl) => {
        const yFloor = 0.06 + fl * floorH;
        const yMid = yFloor + floorH * 0.52;
        return (
          <group key={fl}>
            <mesh position={[0, yFloor + floorH - 0.03, 0]} castShadow>
              <boxGeometry args={[w + 0.1, 0.07, d + 0.1]} />
              <meshStandardMaterial color={roofCol} roughness={0.75} />
            </mesh>
            {[-w * 0.24, w * 0.2].map((wx, k) => (
              <group key={k} position={[wx, yMid, 0]}>
                <mesh position={[0, 0, d * 0.5 + 0.015]}>
                  <planeGeometry args={[0.34, 0.34]} />
                  <meshStandardMaterial
                    color={nightFactor > 0.2 ? "#fde68a" : "#1e293b"}
                    emissive="#fbbf24"
                    emissiveIntensity={winGlow}
                    roughness={0.2}
                    metalness={0.5}
                  />
                </mesh>
                <mesh position={[0, 0.2, d * 0.5 + 0.08]} castShadow>
                  <boxGeometry args={[0.42, 0.035, 0.14]} />
                  <meshStandardMaterial color="#f1f5f9" roughness={0.72} />
                </mesh>
              </group>
            ))}
          </group>
        );
      })}

      {/* Terrace Parapet & Water Tank */}
      <mesh position={[0, totalH + 0.13, 0]} castShadow>
        <boxGeometry args={[w + 0.05, 0.15, d + 0.05]} />
        <meshStandardMaterial color={roofCol} roughness={0.76} />
      </mesh>
      {!maquette && (
        <mesh position={[-w * 0.18, totalH + 0.32, -d * 0.15]} castShadow>
          <cylinderGeometry args={[0.14, 0.15, 0.28, 10]} />
          <meshStandardMaterial color="#1d4ed8" roughness={0.48} />
        </mesh>
      )}
    </group>
  );
}

function ActualUtilityOrWorkshopMesh({
  lm,
  maquette,
}: {
  lm: SurroundingLandmark;
  maquette: boolean;
}) {
  const tex = useMemo(() => getTextureLibrary(), []);

  return (
    <group position={[lm.pos[0], 0, lm.pos[1]]} rotation={[0, lm.rot, 0]}>
      <mesh position={[0, 0.035, 0]} receiveShadow>
        <boxGeometry args={[lm.halfW * 2 + 1.2, 0.07, lm.halfD * 2 + 1.2]} />
        <meshStandardMaterial map={tex.concreteMap} color={maquette ? "#e2e8f0" : "#b5afa3"} roughness={0.9} />
      </mesh>
      <mesh position={[0, 0.9, 0]} castShadow receiveShadow>
        <boxGeometry args={[lm.halfW * 1.75, 1.75, lm.halfD * 1.7]} />
        <meshStandardMaterial
          map={tex.stuccoMap}
          color={maquette ? "#f1f5f9" : lm.kind === "shed_works" ? "#e2e8f0" : "#fef3c7"}
          roughness={0.82}
        />
      </mesh>
      <mesh position={[0, 1.84, 0]} rotation={[0, 0, -0.05]} castShadow>
        <boxGeometry args={[lm.halfW * 1.86, 0.1, lm.halfD * 1.82]} />
        <meshStandardMaterial
          color={maquette ? "#cbd5e1" : lm.kind === "shed_works" ? "#475569" : "#92400e"}
          metalness={lm.kind === "shed_works" ? 0.45 : 0.15}
          roughness={0.55}
        />
      </mesh>
    </group>
  );
}

/**
 * Renders ONLY real surrounding houses, sheds, and farm cross-tracks matching 2026 Google Satellite
 * around Sri Mahendra Estates (no fictional extras!).
 */
export function TurangiSurroundings({
  groundStyle,
  nightFactor,
}: {
  groundStyle: GroundStyle;
  nightFactor: number;
}) {
  const tex = useMemo(() => getTextureLibrary(), []);
  const maquette = groundStyle === "maquette";

  const spurTrackGeos = useMemo(
    () => TURANGI_SPUR_ROADS.map((pts) => buildRibbonGeometry(pts, 2.2, 24, 0.02)),
    []
  );

  return (
    <group name="turangi-surroundings">
      {/* Unpaved / concrete east access tracks matching neighboring layout grid */}
      {groundStyle === "countryside" &&
        spurTrackGeos.map((geo, idx) => (
          <mesh key={`sr${idx}`} geometry={geo} receiveShadow>
            <meshStandardMaterial
              map={tex.concreteMap}
              color="#9b8d77"
              roughness={0.94}
              side={THREE.DoubleSide}
            />
          </mesh>
        ))}

      {/* Real neighboring sheds along Kovvuru Rd & east site office */}
      {TURANGI_LANDMARKS.map((lm) => (
        <ActualUtilityOrWorkshopMesh key={lm.id} lm={lm} maquette={maquette} />
      ))}

      {/* Real neighboring rural/suburban houses */}
      {TURANGI_BUILDINGS.map((b) => (
        <RealHouseOrShedMesh
          key={b.id}
          b={b}
          stuccoMap={tex.stuccoMap}
          concreteMap={tex.concreteMap}
          nightFactor={nightFactor}
          maquette={maquette}
        />
      ))}
    </group>
  );
}
