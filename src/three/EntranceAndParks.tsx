"use client";

import { useEffect, useMemo, useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import {
  BILLBOARD_POS,
  ENTRANCE_ARCH_POS,
  GAZEBO_POS,
  OPEN_SPACE_NE,
  OPEN_SPACE_WEST,
  cadToScene,
} from "@/data/mahendraLayout";
import { getTextureLibrary, paintBillboardCanvas } from "./textures";
import { getRealisticTextures } from "./proceduralAlphaTextures";
import { VfxTwinGateWing } from "./vfxAssets";
import type { Point2D } from "@/types/plot";

/**
 * Grand "SRI MAHENDRA ESTATES" Two-Gate Entrance Arch spanning the 40'-0" East Entrance off NH-216!
 * Features luxury laser-cut twin gates with brass finials, automated RFID boom barriers,
 * fluted travertine & granite portal towers with vertical LED cove strips, Security Gatehouse + AC,
 * CCTV surveillance & overflowing colorful bougainvillea/marigold planters!
 */
export function MahendraEntranceArch({ nightFactor }: { nightFactor: number }) {
  const tex = useMemo(() => getTextureLibrary(), []);
  const rTex = useMemo(() => getRealisticTextures(), []);
  const [ax, az] = ENTRANCE_ARCH_POS;

  return (
    <group position={[ax, 0, az]} rotation={[0, Math.PI / 2, 0]}>
      {/* Twin Monumental Stone-Clad & Illuminated Portal Pillars flush on 40' Avenue curbs (+-2.08) */}
      {[-2.08, 2.08].map((x, i) => (
        <group key={i} position={[x, 0, 0]}>
          {/* Stepped Polished Granite Plinth */}
          <mesh position={[0, 0.14, 0]} castShadow receiveShadow>
            <boxGeometry args={[1.04, 0.28, 1.1]} />
            <meshStandardMaterial map={tex.graniteMap} color="#2c333f" roughness={0.55} metalness={0.2} />
          </mesh>
          <mesh position={[0, 0.34, 0]} castShadow receiveShadow>
            <boxGeometry args={[0.9, 0.14, 0.96]} />
            <meshStandardMaterial color="#e8e2d7" roughness={0.62} />
          </mesh>
          {/* Main Travertine Masonry Shaft */}
          <mesh position={[0, 1.44, 0]} castShadow receiveShadow>
            <boxGeometry args={[0.78, 2.1, 0.84]} />
            <meshStandardMaterial map={rTex.stoneBlockMap} color="#ebe5da" roughness={0.7} />
          </mesh>
          {/* Dark Cladded Center Vertical Groove + Glowing Warm Golden Cove Strip */}
          <mesh position={[0, 1.44, 0.43]}>
            <boxGeometry args={[0.2, 1.88, 0.03]} />
            <meshStandardMaterial color="#181d25" roughness={0.45} />
          </mesh>
          <mesh position={[0, 1.44, 0.448]}>
            <boxGeometry args={[0.04, 1.8, 0.015]} />
            <meshStandardMaterial
              color="#fef08a"
              emissive="#f59e0b"
              emissiveIntensity={0.35 + nightFactor * 2.8}
              toneMapped={false}
            />
          </mesh>
          <mesh position={[0, 1.44, -0.43]}>
            <boxGeometry args={[0.2, 1.88, 0.03]} />
            <meshStandardMaterial color="#181d25" roughness={0.45} />
          </mesh>
          {/* Pillar Crown Cap */}
          <mesh position={[0, 2.54, 0]} castShadow>
            <boxGeometry args={[0.96, 0.16, 1.0]} />
            <meshStandardMaterial color="#f5f1e8" roughness={0.55} />
          </mesh>
          {/* Overflowing Botanical Entrance Planter Box Base */}
          <mesh position={[0, 0.2, 0.78]} castShadow receiveShadow>
            <boxGeometry args={[0.96, 0.4, 0.5]} />
            <meshStandardMaterial color="#e5ded2" roughness={0.78} />
          </mesh>
          <mesh position={[0, 0.42, 0.78]}>
            <boxGeometry args={[0.88, 0.12, 0.42]} />
            <meshStandardMaterial color="#2f6626" roughness={0.92} />
          </mesh>
          <group position={[0, 0.48, 0.78]}>
            {[
              { x: -0.28, z: -0.06, sc: 0.14, c: "#166534" },
              { x: -0.1, z: 0.04, sc: 0.18, c: "#15803d" },
              { x: 0.12, z: -0.04, sc: 0.16, c: "#22c55e" },
              { x: 0.29, z: 0.05, sc: 0.13, c: "#15803d" },
            ].map((sh, k) => (
              <mesh key={`sh${k}`} position={[sh.x, sh.sc * 0.45, sh.z]} castShadow>
                <icosahedronGeometry args={[sh.sc, 0]} />
                <meshStandardMaterial color={sh.c} roughness={0.9} />
              </mesh>
            ))}
            {[
              [-0.3, 0.12, 0.04, "#f43f5e"],
              [-0.2, 0.16, -0.06, "#ec4899"],
              [-0.08, 0.2, 0.08, "#f59e0b"],
              [0.05, 0.18, -0.04, "#fbbf24"],
              [0.18, 0.19, 0.06, "#f43f5e"],
              [0.29, 0.14, -0.03, "#ec4899"],
            ].map(([fx, fy, fz, fc], k) => (
              <mesh key={`bl${k}`} position={[fx as number, fy as number, fz as number]}>
                <dodecahedronGeometry args={[0.045, 0]} />
                <meshStandardMaterial color={fc as string} roughness={0.65} />
              </mesh>
            ))}
          </group>
        </group>
      ))}

      {/* Main Cantilevered Architectural Charcoal & Gold Fascia Canopy Beam */}
      <mesh position={[0, 2.9, 0]} castShadow receiveShadow>
        <boxGeometry args={[5.4, 0.74, 0.98]} />
        <meshStandardMaterial color="#1e242e" metalness={0.38} roughness={0.38} />
      </mesh>
      <mesh position={[0, 3.31, 0]} castShadow>
        <boxGeometry args={[5.68, 0.15, 1.12]} />
        <meshStandardMaterial color="#f5f1e8" roughness={0.55} />
      </mesh>
      <mesh position={[0, 3.22, 0]}>
        <boxGeometry args={[5.7, 0.04, 1.14]} />
        <meshStandardMaterial color="#eab308" metalness={0.75} roughness={0.22} />
      </mesh>

      {/* Architectural Cream & Charcoal Wing Walls tucked cleanly to Estate compound perimeter */}
      {[-2.74, 2.74].map((wx, i) => (
        <group key={`ww${i}`} position={[wx, 0, 0]}>
          <mesh position={[0, 0.62, 0]} castShadow receiveShadow>
            <boxGeometry args={[0.76, 1.24, 0.26]} />
            <meshStandardMaterial map={rTex.stoneBlockMap} color="#efeae0" roughness={0.75} />
          </mesh>
          <mesh position={[0, 1.27, 0]} castShadow>
            <boxGeometry args={[0.82, 0.07, 0.32]} />
            <meshStandardMaterial color="#334155" roughness={0.6} />
          </mesh>
          <mesh position={[0, 0.32, 0.38]} castShadow>
            <boxGeometry args={[0.72, 0.34, 0.34]} />
            <meshStandardMaterial color="#15803d" roughness={0.85} />
          </mesh>
        </group>
      ))}

      {/* Warm Teak-Wood Ceiling Soffit Under Arch */}
      <mesh position={[0, 2.5, 0]}>
        <boxGeometry args={[3.9, 0.045, 0.9]} />
        <meshStandardMaterial map={rTex.shutterWoodMap} color="#b4713c" roughness={0.6} />
      </mesh>

      {/* Crisp Illuminated Portal Signs (NH-216 Front & Estate Inside) */}
      <mesh position={[0, 2.9, 0.505]}>
        <planeGeometry args={[4.8, 0.6]} />
        <meshStandardMaterial
          map={tex.entranceSignMap}
          emissive="#ffffff"
          emissiveMap={tex.entranceSignMap}
          emissiveIntensity={0.14 + nightFactor * 1.4}
          roughness={0.28}
        />
      </mesh>
      <mesh position={[0, 2.9, -0.505]} rotation={[0, Math.PI, 0]}>
        <planeGeometry args={[4.8, 0.6]} />
        <meshStandardMaterial
          map={tex.entranceSignMap}
          emissive="#ffffff"
          emissiveMap={tex.entranceSignMap}
          emissiveIntensity={0.14 + nightFactor * 1.4}
          roughness={0.28}
        />
      </mesh>

      {/* Recessed Canopy Downlights */}
      {[-1.5, 0, 1.5].map((lx, i) => (
        <mesh key={i} position={[lx, 2.45, 0]}>
          <cylinderGeometry args={[0.09, 0.09, 0.03, 12]} />
          <meshStandardMaterial
            color="#fff8dc"
            emissive="#ffd278"
            emissiveIntensity={0.35 + nightFactor * 3.5}
            toneMapped={false}
          />
        </mesh>
      ))}
      {nightFactor > 0.2 && (
        <pointLight
          position={[0, 2.25, 0.35]}
          color="#ffd180"
          intensity={nightFactor * 6.5}
          distance={15}
          decay={2}
        />
      )}

      {/* TWIN-GATE PORTAL FEATURE (ఎంట్రన్స్ ఆర్చ్ రెండు గేట్లు సదుపాయం): Sleek Low Granite Bullnose Divider + Compact RFID Boom Kiosks + Blender Wrought-Iron Gates */}
      <group position={[0, 0, 0.06]}>
        <mesh position={[0, 0.45, 0]} castShadow>
          <boxGeometry args={[0.24, 0.9, 0.26]} />
          <meshStandardMaterial map={rTex.stoneBlockMap} color="#e5ded2" roughness={0.72} />
        </mesh>
        <mesh position={[0, 0.93, 0]} castShadow>
          <boxGeometry args={[0.3, 0.07, 0.32]} />
          <meshStandardMaterial color="#1e293b" roughness={0.5} />
        </mesh>
        <mesh position={[0, 1.0, 0]}>
          <sphereGeometry args={[0.055, 10, 10]} />
          <meshStandardMaterial
            color="#f59e0b"
            emissive="#f59e0b"
            emissiveIntensity={0.45 + nightFactor * 2.5}
            toneMapped={false}
          />
        </mesh>
        {/* Sleek Low Automated RFID Boom Barrier Cabinets */}
        {[-0.2, 0.2].map((bxOff, bi) => (
          <group key={bi} position={[bxOff, 0.28, 0.24]}>
            <mesh castShadow>
              <boxGeometry args={[0.11, 0.56, 0.13]} />
              <meshStandardMaterial color="#e59a0e" roughness={0.38} />
            </mesh>
            <group position={[0, 0.2, 0]} rotation={[0, 0, bi === 0 ? 1.44 : -1.44]}>
              {[0, 0.28, 0.56, 0.84].map((rSeg, ri) => (
                <mesh key={ri} position={[bi === 0 ? -rSeg - 0.14 : rSeg + 0.14, 0, 0]}>
                  <boxGeometry args={[0.27, 0.038, 0.025]} />
                  <meshStandardMaterial color={ri % 2 === 0 ? "#ef4444" : "#f8fafc"} roughness={0.4} />
                </mesh>
              ))}
            </group>
          </group>
        ))}
      </group>

      {/* Left Gate Leaf (Entry Lane) & Right Gate Leaf (Exit Lane) — Blender 5.3 Sculpted Scrolled Wrought-Iron & Brass VFX Gates! */}
      <VfxTwinGateWing side="left" hingePos={[-1.68, 0.58, 0.06]} openAngle={1.36} />
      <VfxTwinGateWing side="right" hingePos={[1.68, 0.58, 0.06]} openAngle={-1.36} />

      {/* Architectural Security Guard Cabin + Aluminum Windows + AC Unit + CCTV Camera */}
      <group position={[-2.92, 0, -0.22]}>
        <mesh position={[0, 0.1, 0]} receiveShadow>
          <boxGeometry args={[1.26, 0.2, 1.36]} />
          <meshStandardMaterial map={tex.graniteMap} color="#333b48" roughness={0.65} />
        </mesh>
        <mesh position={[0, 0.72, 0]} castShadow receiveShadow>
          <boxGeometry args={[1.08, 1.12, 1.18]} />
          <meshStandardMaterial map={tex.stuccoMap} color="#faf6ee" roughness={0.76} />
        </mesh>
        {/* Cantilevered Charcoal Aluminum Roof Slab + Gold Reveal */}
        <mesh position={[0, 1.34, 0]} castShadow>
          <boxGeometry args={[1.44, 0.14, 1.52]} />
          <meshStandardMaterial color="#1e242e" metalness={0.5} roughness={0.42} />
        </mesh>
        {/* Tinted Glazed Security Window Facing Entry Gate */}
        <mesh position={[0.55, 0.8, 0]} rotation={[0, Math.PI / 2, 0]}>
          <planeGeometry args={[0.8, 0.5]} />
          <meshPhysicalMaterial
            color={nightFactor > 0.2 ? "#ffdda0" : "#38bdf8"}
            emissive="#ffcf82"
            emissiveIntensity={0.08 + nightFactor * 1.9}
            metalness={0.35}
            roughness={0.1}
            clearcoat={1}
          />
        </mesh>
        {/* AC Compressor Outdoor Unit Mounted on Cabin Side */}
        <mesh position={[-0.08, 0.94, -0.66]} castShadow>
          <boxGeometry args={[0.38, 0.26, 0.16]} />
          <meshStandardMaterial color="#e2e8f0" roughness={0.48} />
        </mesh>
        {/* Mounted CCTV Dome/Bullet Camera */}
        <group position={[0.48, 1.56, 0.56]} rotation={[0.32, 0.45, 0]}>
          <mesh>
            <cylinderGeometry args={[0.045, 0.055, 0.24, 8]} />
            <meshStandardMaterial color="#f8fafc" roughness={0.35} />
          </mesh>
          <mesh position={[0, 0.13, 0]}>
            <sphereGeometry args={[0.036, 8, 8]} />
            <meshStandardMaterial color="#111827" metalness={0.8} roughness={0.2} />
          </mesh>
        </group>
      </group>
    </group>
  );
}

/**
 * Live-Synced Steel-Truss Architectural Entrance Billboard facing NH-216!
 */
export function LiveStatusBillboard({
  availableIds,
  soldCount,
  nightFactor,
}: {
  availableIds: string[];
  soldCount: number;
  nightFactor: number;
}) {
  const groupRef = useRef<THREE.Group>(null);
  const { camera } = useThree();
  const [bx, bz] = BILLBOARD_POS;

  const { canvas, texture } = useMemo(() => {
    const c = document.createElement("canvas");
    c.width = 1024;
    c.height = 680;
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 12;
    return { canvas: c, texture: t };
  }, []);

  useEffect(() => {
    paintBillboardCanvas(canvas, availableIds, soldCount);
    texture.needsUpdate = true;
  }, [canvas, texture, availableIds, soldCount]);

  useEffect(() => {
    return () => {
      texture.dispose();
    };
  }, [texture]);

  useFrame(() => {
    if (!groupRef.current) return;
    const dx = camera.position.x - groupRef.current.position.x;
    const dz = camera.position.z - groupRef.current.position.z;
    const clampedYaw = Math.max(-0.45, Math.min(1.85, Math.atan2(dx, dz)));
    groupRef.current.rotation.y += (clampedYaw - groupRef.current.rotation.y) * 0.08;
  });

  return (
    <group ref={groupRef} position={[bx, 0, bz]}>
      {/* Ground concrete plinth anchoring billboard stanchions cleanly */}
      <mesh position={[0, 0.05, -0.26]} receiveShadow castShadow>
        <boxGeometry args={[3.15, 0.1, 0.96]} />
        <meshStandardMaterial color="#b4afa4" roughness={0.86} />
      </mesh>
      {/* Twin Heavy Bolted H-Beam Stanchions + Concrete Pedestals */}
      {[-1.2, 1.2].map((x, i) => (
        <group key={i} position={[x, 0, -0.26]}>
          <mesh position={[0, 0.16, 0]} castShadow receiveShadow>
            <boxGeometry args={[0.48, 0.32, 0.48]} />
            <meshStandardMaterial color="#8d9196" roughness={0.82} />
          </mesh>
          <mesh position={[0, 1.72, 0]} castShadow>
            <cylinderGeometry args={[0.095, 0.115, 3.2, 12]} />
            <meshStandardMaterial color="#334155" metalness={0.8} roughness={0.32} />
          </mesh>
        </group>
      ))}
      {/* Rear Structural Steel Cross-Bracing Truss */}
      <mesh position={[0, 1.15, -0.26]}>
        <boxGeometry args={[2.45, 0.08, 0.08]} />
        <meshStandardMaterial color="#475569" metalness={0.75} roughness={0.38} />
      </mesh>
      <mesh position={[0, 2.0, -0.26]} rotation={[0, 0, 0.42]}>
        <boxGeometry args={[2.8, 0.06, 0.06]} />
        <meshStandardMaterial color="#475569" metalness={0.75} roughness={0.38} />
      </mesh>
      <mesh position={[0, 2.0, -0.26]} rotation={[0, 0, -0.42]}>
        <boxGeometry args={[2.8, 0.06, 0.06]} />
        <meshStandardMaterial color="#475569" metalness={0.75} roughness={0.38} />
      </mesh>

      {/* Galvanized Framing Cabinet & Backside */}
      <mesh position={[0, 3.0, -0.06]} castShadow>
        <boxGeometry args={[4.05, 2.75, 0.16]} />
        <meshStandardMaterial color="#1e242d" metalness={0.72} roughness={0.36} />
      </mesh>
      <mesh position={[0, 3.0, 0.032]}>
        <planeGeometry args={[3.86, 2.58]} />
        <meshStandardMaterial
          map={texture}
          emissive="#ffffff"
          emissiveMap={texture}
          emissiveIntensity={0.08 + nightFactor * 0.72}
          roughness={0.35}
        />
      </mesh>

      {/* 3 Articulated Overhead Floodlight Arms */}
      {[-1.25, 0, 1.25].map((fx, i) => (
        <group key={i} position={[fx, 4.44, 0.3]}>
          <mesh position={[0, -0.04, -0.22]}>
            <boxGeometry args={[0.045, 0.045, 0.44]} />
            <meshStandardMaterial color="#323740" metalness={0.78} roughness={0.35} />
          </mesh>
          <mesh position={[0, 0, 0.02]} rotation={[0.5, 0, 0]}>
            <boxGeometry args={[0.3, 0.075, 0.15]} />
            <meshStandardMaterial
              color="#fff6dd"
              emissive="#ffe29e"
              emissiveIntensity={0.28 + nightFactor * 3.2}
              toneMapped={false}
            />
          </mesh>
        </group>
      ))}
    </group>
  );
}

/**
 * Authentic Thatched Palm-Leaf Visitor Gazebo Hut at the NE Open Space near NH-216
 */
function ThatchedVisitorGazebo({ nightFactor }: { nightFactor: number }) {
  const rTex = useMemo(() => getRealisticTextures(), []);
  const [gx, gz] = GAZEBO_POS;
  const posts = useMemo(() => Array.from({ length: 6 }, (_, i) => (i / 6) * Math.PI * 2), []);

  return (
    <group position={[gx, 0.16, gz]}>
      <mesh position={[0, 0.06, 0]} receiveShadow castShadow>
        <cylinderGeometry args={[1.4, 1.5, 0.12, 18]} />
        <meshStandardMaterial color="#dfd8cb" roughness={0.86} />
      </mesh>
      <mesh position={[0, 0.34, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[1.18, 0.032, 6, 18, Math.PI * 1.5]} />
        <meshStandardMaterial color="#7a512d" roughness={0.82} />
      </mesh>
      {posts.map((a, i) => (
        <mesh key={i} position={[Math.cos(a) * 1.18, 0.68, Math.sin(a) * 1.18]} castShadow>
          <cylinderGeometry args={[0.044, 0.052, 1.24, 8]} />
          <meshStandardMaterial color="#5c3d22" roughness={0.88} />
        </mesh>
      ))}
      <mesh position={[0, 1.54, 0]} castShadow>
        <coneGeometry args={[1.76, 1.05, 18]} />
        <meshStandardMaterial
          map={rTex.thatchMap}
          bumpMap={rTex.thatchBump}
          bumpScale={0.08}
          color="#c9a562"
          roughness={0.94}
        />
      </mesh>
      <mesh position={[0, 2.02, 0]} castShadow>
        <coneGeometry args={[0.64, 0.42, 14]} />
        <meshStandardMaterial map={rTex.thatchMap} color="#a98646" roughness={0.94} />
      </mesh>
      <mesh position={[0, 0.36, 0]} castShadow>
        <cylinderGeometry args={[0.38, 0.38, 0.04, 12]} />
        <meshStandardMaterial color="#8c5a32" roughness={0.76} />
      </mesh>
      <mesh position={[0, 0.22, 0]}>
        <cylinderGeometry args={[0.06, 0.08, 0.28, 8]} />
        <meshStandardMaterial color="#4a311c" roughness={0.85} />
      </mesh>
      <mesh position={[0, 1.08, 0]}>
        <sphereGeometry args={[0.085, 8, 8]} />
        <meshStandardMaterial
          color="#fff4d1"
          emissive="#ffbe55"
          emissiveIntensity={0.3 + nightFactor * 3.5}
          toneMapped={false}
        />
      </mesh>
    </group>
  );
}

/**
 * Bright Primary-Colored Children's Playground Equipment + Timber Benches + Garden Flowers
 */
function PlaygroundEquipment({
  position,
  rotationY = 0,
  nightFactor,
}: {
  position: [number, number, number];
  rotationY?: number;
  nightFactor: number;
}) {
  return (
    <group position={position} rotation={[0, rotationY, 0]}>
      {/* Twin Swing Set A-Frame */}
      <group position={[-1.4, 0, 0]}>
        {[-0.65, 0.65].map((sx, i) => (
          <group key={i} position={[sx, 0, 0]}>
            <mesh position={[0, 0.44, 0.22]} rotation={[-0.25, 0, 0]} castShadow>
              <cylinderGeometry args={[0.032, 0.032, 0.96, 6]} />
              <meshStandardMaterial color="#ef4444" roughness={0.38} />
            </mesh>
            <mesh position={[0, 0.44, -0.22]} rotation={[0.25, 0, 0]} castShadow>
              <cylinderGeometry args={[0.032, 0.032, 0.96, 6]} />
              <meshStandardMaterial color="#ef4444" roughness={0.38} />
            </mesh>
          </group>
        ))}
        <mesh position={[0, 0.88, 0]} rotation={[0, 0, Math.PI / 2]} castShadow>
          <cylinderGeometry args={[0.035, 0.035, 1.38, 8]} />
          <meshStandardMaterial color="#facc15" roughness={0.34} />
        </mesh>
        {[-0.28, 0.28].map((px, i) => (
          <group key={i} position={[px, 0.48, 0]}>
            <mesh position={[-0.08, 0.08, 0]}>
              <cylinderGeometry args={[0.008, 0.008, 0.62, 4]} />
              <meshStandardMaterial color="#cbd5e1" metalness={0.8} />
            </mesh>
            <mesh position={[0.08, 0.08, 0]}>
              <cylinderGeometry args={[0.008, 0.008, 0.62, 4]} />
              <meshStandardMaterial color="#cbd5e1" metalness={0.8} />
            </mesh>
            <mesh position={[0, -0.22, 0]} castShadow>
              <boxGeometry args={[0.24, 0.03, 0.14]} />
              <meshStandardMaterial color="#2563eb" roughness={0.4} />
            </mesh>
          </group>
        ))}
      </group>

      {/* Sunny Yellow & Royal Blue Slide */}
      <group position={[0.4, 0, 0.2]}>
        {[-0.18, 0.18].map((sx, i) => (
          <mesh key={i} position={[sx, 0.36, -0.35]} rotation={[0.2, 0, 0]} castShadow>
            <cylinderGeometry args={[0.025, 0.025, 0.78, 6]} />
            <meshStandardMaterial color="#2563eb" roughness={0.38} />
          </mesh>
        ))}
        <mesh position={[0, 0.68, -0.25]} castShadow>
          <boxGeometry args={[0.42, 0.05, 0.32]} />
          <meshStandardMaterial color="#f97316" roughness={0.38} />
        </mesh>
        <mesh position={[0, 0.36, 0.32]} rotation={[0.62, 0, 0]} castShadow>
          <boxGeometry args={[0.36, 0.04, 1.05]} />
          <meshStandardMaterial color="#facc15" roughness={0.28} />
        </mesh>
      </group>

      {/* Coral-Red & Bright Green Seesaw */}
      <group position={[1.85, 0, -0.2]}>
        <mesh position={[0, 0.15, 0]}>
          <cylinderGeometry args={[0.04, 0.08, 0.3, 8]} />
          <meshStandardMaterial color="#16a34a" roughness={0.4} />
        </mesh>
        <mesh position={[0, 0.3, 0]} rotation={[0, 0, 0.16]} castShadow>
          <boxGeometry args={[1.45, 0.04, 0.18]} />
          <meshStandardMaterial color="#ef4444" roughness={0.36} />
        </mesh>
      </group>

      {/* Painted Teak Benches + Garden Flower Shrubs */}
      {[-1.2, 1.2].map((bx, i) => (
        <group key={i} position={[bx, 0, -1.25]}>
          <mesh position={[0, 0.18, 0]} castShadow>
            <boxGeometry args={[0.85, 0.05, 0.32]} />
            <meshStandardMaterial color="#9a6432" roughness={0.75} />
          </mesh>
          <mesh position={[0, 0.34, -0.14]} rotation={[-0.18, 0, 0]} castShadow>
            <boxGeometry args={[0.85, 0.24, 0.04]} />
            <meshStandardMaterial color="#9a6432" roughness={0.75} />
          </mesh>
          {[-0.34, 0.34].map((lx, k) => (
            <mesh key={k} position={[lx, 0.09, 0]}>
              <boxGeometry args={[0.05, 0.18, 0.3]} />
              <meshStandardMaterial color="#1f2937" metalness={0.6} roughness={0.4} />
            </mesh>
          ))}
        </group>
      ))}

      {/* Bright Flower Cluster Bushes */}
      {[
        [-2.35, -0.7, "#ec4899"],
        [2.45, 0.75, "#facc15"],
        [-0.3, 1.35, "#f97316"],
      ].map(([fx, fz, col], i) => (
        <mesh key={`flw${i}`} position={[fx as number, 0.14, fz as number]} castShadow>
          <dodecahedronGeometry args={[0.2, 1]} />
          <meshStandardMaterial color={col as string} roughness={0.75} />
        </mesh>
      ))}

      {/* Solar Garden Bollard Lights */}
      {[-2.2, 0, 2.2].map((lx, i) => (
        <group key={i} position={[lx, 0, 1.15]}>
          <mesh position={[0, 0.18, 0]} castShadow>
            <cylinderGeometry args={[0.04, 0.048, 0.36, 8]} />
            <meshStandardMaterial color="#1f2937" metalness={0.7} roughness={0.38} />
          </mesh>
          <mesh position={[0, 0.38, 0]}>
            <cylinderGeometry args={[0.042, 0.042, 0.09, 8]} />
            <meshStandardMaterial
              color="#fff6d6"
              emissive="#ffd478"
              emissiveIntensity={0.25 + nightFactor * 3.2}
              toneMapped={false}
            />
          </mesh>
        </group>
      ))}
    </group>
  );
}

function buildParkGeo(poly: Point2D[], depth = 0.18) {
  const shape = new THREE.Shape();
  poly.forEach(([x, z], i) => {
    if (i === 0) shape.moveTo(x, -z);
    else shape.lineTo(x, -z);
  });
  shape.closePath();
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: true,
    bevelThickness: 0.025,
    bevelSize: 0.025,
    bevelSegments: 2,
  });
  geo.rotateX(-Math.PI / 2);
  return geo;
}

/**
 * Both Official KAUDA Open Space Children's Parks:
 * - West Park (A.C. 0.292 C): Red paver track, bright playground, twin-post park board, flowers
 * - NE Park (A.C. 0.257 C): Thatched Gazebo + 6 Coconut Palms + playground + twin-post board
 */
export function LandscapedParks({ nightFactor }: { nightFactor: number }) {
  const tex = useMemo(() => getTextureLibrary(), []);
  const rTex = useMemo(() => getRealisticTextures(), []);

  const westParkGeo = useMemo(() => buildParkGeo(OPEN_SPACE_WEST, 0.17), []);
  const neParkGeo = useMemo(() => buildParkGeo(OPEN_SPACE_NE, 0.17), []);

  const westCenter = useMemo(() => cadToScene(-34, 132), []);
  const westSignPos = useMemo(() => cadToScene(-15, 195), []);
  const nePlayPos = useMemo(() => cadToScene(705, 165), []);
  const neSignPos = useMemo(() => cadToScene(690, 212), []);

  return (
    <group>
      {/* West Children's Park (0.292 C) */}
      <mesh geometry={westParkGeo} position={[0, 0.01, 0]} receiveShadow>
        <meshStandardMaterial map={tex.landAvailableMap} color="#58b954" roughness={0.88} />
      </mesh>
      <mesh position={[westCenter[0], 0.198, westCenter[1]]} rotation={[-Math.PI / 2, 0, -0.32]} receiveShadow>
        <ringGeometry args={[3.2, 4.15, 32]} />
        <meshStandardMaterial map={rTex.paverRedMap} roughness={0.82} />
      </mesh>
      <PlaygroundEquipment position={[westCenter[0], 0.2, westCenter[1]]} rotationY={0.35} nightFactor={nightFactor} />
      {/* Twin-Post Steel Park Notice Board */}
      <group position={[westSignPos[0], 0.19, westSignPos[1]]} rotation={[0, 0.5, 0]}>
        {[-0.62, 0.62].map((px, i) => (
          <mesh key={i} position={[px, 0.58, 0]} castShadow>
            <cylinderGeometry args={[0.032, 0.038, 1.16, 8]} />
            <meshStandardMaterial color="#334155" metalness={0.75} />
          </mesh>
        ))}
        <mesh position={[0, 1.05, 0]} castShadow>
          <boxGeometry args={[1.65, 0.44, 0.06]} />
          <meshStandardMaterial color="#0f172a" metalness={0.5} />
        </mesh>
        <mesh position={[0, 1.05, 0.036]}>
          <planeGeometry args={[1.56, 0.38]} />
          <meshStandardMaterial map={tex.parkSignMap} roughness={0.36} />
        </mesh>
      </group>

      {/* Northeast Park (0.257 C) + Authentic Thatched Gazebo Hut */}
      <mesh geometry={neParkGeo} position={[0, 0.01, 0]} receiveShadow>
        <meshStandardMaterial map={tex.landAvailableMap} color="#58b954" roughness={0.88} />
      </mesh>
      <mesh position={[nePlayPos[0] + 1.2, 0.196, nePlayPos[1] + 4.4]} rotation={[-Math.PI / 2, 0, 0.52]} receiveShadow>
        <planeGeometry args={[1.05, 7.6]} />
        <meshStandardMaterial map={rTex.paverRedMap} roughness={0.82} />
      </mesh>
      <PlaygroundEquipment position={[nePlayPos[0], 0.2, nePlayPos[1]]} rotationY={-0.6} nightFactor={nightFactor} />
      <ThatchedVisitorGazebo nightFactor={nightFactor} />
      <group position={[neSignPos[0], 0.19, neSignPos[1]]} rotation={[0, 0.85, 0]}>
        {[-0.62, 0.62].map((px, i) => (
          <mesh key={i} position={[px, 0.58, 0]} castShadow>
            <cylinderGeometry args={[0.032, 0.038, 1.16, 8]} />
            <meshStandardMaterial color="#334155" metalness={0.75} />
          </mesh>
        ))}
        <mesh position={[0, 1.05, 0]} castShadow>
          <boxGeometry args={[1.65, 0.44, 0.06]} />
          <meshStandardMaterial color="#0f172a" metalness={0.5} />
        </mesh>
        <mesh position={[0, 1.05, 0.036]}>
          <planeGeometry args={[1.56, 0.38]} />
          <meshStandardMaterial map={tex.parkSignMap} roughness={0.36} />
        </mesh>
      </group>
    </group>
  );
}
