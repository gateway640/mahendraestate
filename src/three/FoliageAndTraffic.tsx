"use client";

import { useEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import {
  EXISTING_DRAIN_CENTERLINE,
  STREET_LAMPS,
  TRAFFIC_INTERNAL_AVENUE,
  TRAFFIC_NH216_NORTHBOUND,
  TRAFFIC_NH216_SOUTHBOUND,
  TREE_PLACEMENTS,
  cadToScene,
  type TreePlacement,
} from "@/data/mahendraLayout";
import { getRealisticTextures } from "./proceduralAlphaTextures";
import { getTextureLibrary } from "./textures";
import { sampleRoadElevation } from "./carPhysics";
import type { GroundStyle, Point2D } from "@/types/plot";

function buildCurvedPalmFrondGeo(): THREE.BufferGeometry {
  const segs = 9;
  const len = 1.6;
  const width = 0.72;
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  for (let i = 0; i <= segs; i++) {
    const t = i / segs;
    const z = t * len;
    const y = Math.sin(t * Math.PI * 0.78) * 0.34 - t * t * 0.56;
    const w = width * 0.5 * (0.28 + Math.sin(t * Math.PI * 0.92) * 0.72);
    const foldDrop = w * 0.22;

    positions.push(-w, y - foldDrop, z, 0, y, z, w, y - foldDrop, z);
    uvs.push(0, t, 0.5, t, 1, t);

    if (i < segs) {
      const r = i * 3;
      indices.push(r, r + 3, r + 1, r + 1, r + 3, r + 4, r + 1, r + 4, r + 2, r + 2, r + 4, r + 5);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

function RealisticBroadleafTrees({ trees }: { trees: TreePlacement[] }) {
  const rTex = useMemo(() => getRealisticTextures(), []);
  const broadleaf = useMemo(
    () => trees.filter((t) => (t.kind === "broadleaf" || t.kind === "ornamental") && t.seed % 6 !== 0),
    [trees]
  );
  const floweringTrees = useMemo(
    () => trees.filter((t) => (t.kind === "broadleaf" || t.kind === "ornamental") && t.seed % 6 === 0),
    [trees]
  );

  const trunkRef = useRef<THREE.InstancedMesh>(null);
  const limbRef = useRef<THREE.InstancedMesh>(null);
  const cardsRef = useRef<THREE.InstancedMesh>(null);
  const flTrunkRef = useRef<THREE.InstancedMesh>(null);
  const flCardsRef = useRef<THREE.InstancedMesh>(null);
  const pitRef = useRef<THREE.InstancedMesh>(null);

  const limbsPerTree = 3;
  const cardsPerTree = 13;

  const cardGeo = useMemo(() => {
    const geo = new THREE.PlaneGeometry(1.24, 1.24, 2, 2);
    const pos = geo.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const y = pos.getY(i);
      pos.setZ(i, -(x * x + y * y) * 0.24);
    }
    geo.computeVertexNormals();
    return geo;
  }, []);

  useEffect(() => {
    if (!trunkRef.current || !limbRef.current || !cardsRef.current || broadleaf.length === 0) return;
    const dummy = new THREE.Object3D();
    const col = new THREE.Color();
    let li = 0;
    let ci = 0;

    broadleaf.forEach((t, idx) => {
      const [x, z] = t.pos;
      const sc = t.scale * (t.kind === "ornamental" ? 0.8 : 1.0);

      dummy.position.set(x, 0.62 * sc, z);
      dummy.rotation.set(Math.sin(t.seed) * 0.04, t.seed, Math.cos(t.seed) * 0.04);
      dummy.scale.set(sc, sc, sc);
      dummy.updateMatrix();
      trunkRef.current!.setMatrixAt(idx, dummy.matrix);

      if (pitRef.current) {
        dummy.position.set(x, 0.085, z);
        dummy.rotation.set(0, 0, 0);
        dummy.scale.set(1, 1, 1);
        dummy.updateMatrix();
        pitRef.current.setMatrixAt(idx, dummy.matrix);
      }

      for (let b = 0; b < limbsPerTree; b++) {
        const ang = t.seed + (b * Math.PI * 2) / limbsPerTree + Math.sin(t.seed * 2 + b) * 0.25;
        dummy.position.set(x + Math.cos(ang) * 0.16 * sc, 1.12 * sc, z + Math.sin(ang) * 0.16 * sc);
        dummy.rotation.set(Math.sin(ang) * 0.56, ang, -Math.cos(ang) * 0.56);
        dummy.scale.set(sc * 0.72, sc * 0.92, sc * 0.72);
        dummy.updateMatrix();
        limbRef.current!.setMatrixAt(li++, dummy.matrix);
      }

      for (let c = 0; c < cardsPerTree; c++) {
        const golden = c * 2.39996 + t.seed;
        const elev = c < 3 ? 1.94 : c < 9 ? 1.54 : 1.28;
        const radius = c < 2 ? 0.14 : c < 9 ? 0.45 : 0.6;
        dummy.position.set(
          x + Math.cos(golden) * radius * sc,
          (elev + Math.sin(t.seed + c) * 0.1) * sc,
          z + Math.sin(golden) * radius * sc
        );
        dummy.rotation.set(
          c < 3 ? -Math.PI * 0.42 + Math.sin(c) * 0.25 : Math.sin(golden) * 0.65 - 0.3,
          golden,
          Math.cos(golden * 1.4) * 0.5
        );
        const cScale = sc * (c < 3 ? 0.95 : 0.88 + (c % 3) * 0.12);
        dummy.scale.set(cScale, cScale, cScale);
        dummy.updateMatrix();
        cardsRef.current!.setMatrixAt(ci, dummy.matrix);

        const bright = c < 3 ? 1.08 : c < 9 ? 0.98 : 0.84;
        const hue = 0.28 + Math.sin(t.seed * 1.9 + c * 0.5) * 0.024;
        col.setHSL(hue, 0.36, 0.84 * bright);
        cardsRef.current!.setColorAt(ci, col);
        ci++;
      }
    });

    trunkRef.current.instanceMatrix.needsUpdate = true;
    limbRef.current.instanceMatrix.needsUpdate = true;
    cardsRef.current.instanceMatrix.needsUpdate = true;
    if (cardsRef.current.instanceColor) cardsRef.current.instanceColor.needsUpdate = true;
    if (pitRef.current) pitRef.current.instanceMatrix.needsUpdate = true;
  }, [broadleaf]);

  useEffect(() => {
    if (!flTrunkRef.current || !flCardsRef.current || floweringTrees.length === 0) return;
    const dummy = new THREE.Object3D();
    let fi = 0;
    floweringTrees.forEach((t, idx) => {
      const [x, z] = t.pos;
      const sc = t.scale * 0.92;
      dummy.position.set(x, 0.6 * sc, z);
      dummy.rotation.set(0, t.seed, 0);
      dummy.scale.set(sc, sc, sc);
      dummy.updateMatrix();
      flTrunkRef.current!.setMatrixAt(idx, dummy.matrix);

      for (let c = 0; c < cardsPerTree; c++) {
        const golden = c * 2.39996 + t.seed;
        const elev = c < 3 ? 1.88 : c < 9 ? 1.5 : 1.24;
        const radius = c < 2 ? 0.14 : c < 9 ? 0.44 : 0.58;
        dummy.position.set(
          x + Math.cos(golden) * radius * sc,
          (elev + Math.sin(t.seed + c) * 0.1) * sc,
          z + Math.sin(golden) * radius * sc
        );
        dummy.rotation.set(
          c < 3 ? -Math.PI * 0.42 : Math.sin(golden) * 0.65 - 0.3,
          golden,
          Math.cos(golden * 1.4) * 0.5
        );
        const cScale = sc * (c < 3 ? 0.94 : 0.88 + (c % 3) * 0.12);
        dummy.scale.set(cScale, cScale, cScale);
        dummy.updateMatrix();
        flCardsRef.current!.setMatrixAt(fi++, dummy.matrix);
      }
    });
    flTrunkRef.current.instanceMatrix.needsUpdate = true;
    flCardsRef.current.instanceMatrix.needsUpdate = true;
  }, [floweringTrees]);

  useFrame(({ clock }) => {
    const sway = Math.sin(clock.elapsedTime * 0.75) * 0.0008;
    if (cardsRef.current) cardsRef.current.rotation.z = sway;
    if (flCardsRef.current) flCardsRef.current.rotation.z = sway * 1.1;
  });

  if (broadleaf.length === 0) return null;

  return (
    <group>
      {/* Crisp whitewashed concrete/terracotta tree-guard rings around avenue trees */}
      <instancedMesh ref={pitRef} args={[undefined, undefined, broadleaf.length]} receiveShadow>
        <cylinderGeometry args={[0.33, 0.38, 0.08, 12]} />
        <meshStandardMaterial color="#f1ede4" roughness={0.82} />
      </instancedMesh>
      <instancedMesh ref={trunkRef} args={[undefined, undefined, broadleaf.length]} castShadow receiveShadow>
        <cylinderGeometry args={[0.068, 0.135, 1.24, 8]} />
        <meshStandardMaterial map={rTex.barkMap} bumpMap={rTex.barkBump} bumpScale={0.04} roughness={0.92} />
      </instancedMesh>
      <instancedMesh ref={limbRef} args={[undefined, undefined, broadleaf.length * limbsPerTree]} castShadow>
        <cylinderGeometry args={[0.03, 0.062, 0.76, 6]} />
        <meshStandardMaterial map={rTex.barkMap} roughness={0.92} />
      </instancedMesh>
      <instancedMesh ref={cardsRef} args={[cardGeo, undefined, broadleaf.length * cardsPerTree]} castShadow receiveShadow>
        <meshStandardMaterial
          map={rTex.broadleafClusterMap}
          alphaTest={0.4}
          side={THREE.DoubleSide}
          roughness={0.72}
          metalness={0.02}
        />
      </instancedMesh>

      {/* Vibrant Flowering Tropical Gulmohar & Bougainvillea Accent Trees */}
      {floweringTrees.length > 0 && (
        <>
          <instancedMesh ref={flTrunkRef} args={[undefined, undefined, floweringTrees.length]} castShadow>
            <cylinderGeometry args={[0.06, 0.125, 1.2, 8]} />
            <meshStandardMaterial map={rTex.barkMap} roughness={0.92} />
          </instancedMesh>
          <instancedMesh ref={flCardsRef} args={[cardGeo, undefined, floweringTrees.length * cardsPerTree]} castShadow receiveShadow>
            <meshStandardMaterial
              map={rTex.floweringClusterMap}
              alphaTest={0.4}
              side={THREE.DoubleSide}
              roughness={0.7}
            />
          </instancedMesh>
        </>
      )}
    </group>
  );
}

function SinglePalm({
  tree,
  frondGeo,
}: {
  tree: TreePlacement;
  frondGeo: THREE.BufferGeometry;
}) {
  const rTex = useMemo(() => getRealisticTextures(), []);
  const crownRef = useRef<THREE.Group>(null);
  const isPalmyra = tree.kind === "palmyra";
  const sc = tree.scale;
  const H = (isPalmyra ? 4.4 : 3.4) * sc;
  const leanX = Math.sin(tree.seed) * 0.28;
  const leanZ = Math.cos(tree.seed * 1.4) * 0.28;

  const trunkGeo = useMemo(() => {
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0, 0),
      new THREE.Vector3(leanX * 0.4, H * 0.38, leanZ * 0.4),
      new THREE.Vector3(leanX, H, leanZ),
    ]);
    return new THREE.TubeGeometry(curve, 12, (isPalmyra ? 0.14 : 0.11) * sc, 7, false);
  }, [H, leanX, leanZ, isPalmyra, sc]);

  const fronds = useMemo(
    () =>
      Array.from({ length: isPalmyra ? 11 : 15 }, (_, k) => ({
        yaw: (k / (isPalmyra ? 11 : 15)) * Math.PI * 2 + tree.seed * 0.3,
        pitch: k % 3 === 0 ? -0.32 : k % 2 === 0 ? -0.1 : 0.18,
        scale: (0.94 + (k % 3) * 0.1) * sc,
      })),
    [isPalmyra, sc, tree.seed]
  );

  useFrame(({ clock }) => {
    if (!crownRef.current) return;
    crownRef.current.rotation.z = Math.sin(clock.elapsedTime * 1.05 + tree.seed) * 0.032;
  });

  return (
    <group position={[tree.pos[0], 0.05, tree.pos[1]]}>
      <mesh geometry={trunkGeo} castShadow>
        <meshStandardMaterial map={rTex.barkMap} color="#d4b48e" roughness={0.88} />
      </mesh>
      <group ref={crownRef} position={[leanX, H, leanZ]}>
        {!isPalmyra &&
          [0, 1.4, 2.8, 4.2, 5.4].map((a, i) => (
            <mesh key={i} position={[Math.cos(a) * 0.16, -0.1, Math.sin(a) * 0.16]}>
              <sphereGeometry args={[0.095, 6, 6]} />
              <meshStandardMaterial color={i % 2 === 0 ? "#6aa826" : "#ca8a04"} roughness={0.68} />
            </mesh>
          ))}
        {fronds.map((f, i) => (
          <group key={i} rotation={[f.pitch, f.yaw, 0]} scale={[f.scale, f.scale, f.scale]}>
            <mesh geometry={frondGeo} castShadow>
              <meshStandardMaterial
                map={rTex.palmFrondMap}
                alphaTest={0.38}
                side={THREE.DoubleSide}
                roughness={0.74}
              />
            </mesh>
          </group>
        ))}
      </group>
    </group>
  );
}

function DrainBankReeds() {
  const rTex = useMemo(() => getRealisticTextures(), []);
  const meshRef = useRef<THREE.InstancedMesh>(null);

  const tufts = useMemo(() => {
    const curve = new THREE.CatmullRomCurve3(
      EXISTING_DRAIN_CENTERLINE.map(([x, z]) => new THREE.Vector3(x, 0.04, z))
    );
    const out: Array<{ pos: [number, number]; rot: number; sc: number }> = [];
    for (let i = 0; i < 42; i++) {
      const p = curve.getPointAt(i / 41);
      const side = i % 2 === 0 ? 1 : -1;
      out.push({ pos: [p.x + side * 1.1, p.z + side * 0.5], rot: i * 1.1, sc: 0.8 + (i % 3) * 0.22 });
    }
    return out;
  }, []);

  useEffect(() => {
    if (!meshRef.current) return;
    const dummy = new THREE.Object3D();
    tufts.forEach((t, i) => {
      dummy.position.set(t.pos[0], 0.25 * t.sc, t.pos[1]);
      dummy.rotation.set(0, t.rot, 0);
      dummy.scale.set(t.sc, t.sc, t.sc);
      dummy.updateMatrix();
      meshRef.current!.setMatrixAt(i, dummy.matrix);
    });
    meshRef.current.instanceMatrix.needsUpdate = true;
  }, [tufts]);

  return (
    <instancedMesh ref={meshRef} args={[undefined, undefined, tufts.length]}>
      <planeGeometry args={[0.75, 0.6]} />
      <meshStandardMaterial map={rTex.grassTuftMap} alphaTest={0.4} side={THREE.DoubleSide} roughness={0.85} />
    </instancedMesh>
  );
}

function SolarStreetLamps({ nightFactor }: { nightFactor: number }) {
  const tex = useMemo(() => getTextureLibrary(), []);
  const rTex = useMemo(() => getRealisticTextures(), []);

  return (
    <group>
      {STREET_LAMPS.map((lamp, idx) => (
        <group key={idx} position={[lamp.pos[0], 0.08, lamp.pos[1]]} rotation={[0, lamp.rotY, 0]}>
          <mesh position={[0, 0.1, 0]} castShadow receiveShadow>
            <cylinderGeometry args={[0.085, 0.115, 0.2, 8]} />
            <meshStandardMaterial color="#b4b0a8" roughness={0.88} />
          </mesh>
          <mesh position={[0, 0.98, 0]} castShadow>
            <cylinderGeometry args={[0.026, 0.05, 1.76, 8]} />
            <meshStandardMaterial color="#96a0ab" metalness={0.84} roughness={0.32} />
          </mesh>
          <mesh position={[0.25, 1.82, 0]} rotation={[0, 0, -0.22]} castShadow>
            <boxGeometry args={[0.5, 0.036, 0.04]} />
            <meshStandardMaterial color="#7b8591" metalness={0.8} roughness={0.34} />
          </mesh>
          <mesh position={[-0.02, 1.95, 0]} rotation={[0.24, 0, 0.12]} castShadow>
            <boxGeometry args={[0.3, 0.022, 0.22]} />
            <meshStandardMaterial map={rTex.solarPanelMap} metalness={0.68} roughness={0.18} />
          </mesh>
          <mesh position={[0.46, 1.75, 0]}>
            <boxGeometry args={[0.22, 0.048, 0.12]} />
            <meshStandardMaterial color="#2f353d" metalness={0.7} roughness={0.4} />
          </mesh>
          <mesh position={[0.46, 1.72, 0]}>
            <boxGeometry args={[0.18, 0.015, 0.09]} />
            <meshStandardMaterial
              color="#fff9e6"
              emissive="#ffd275"
              emissiveIntensity={0.15 + nightFactor * 3.8}
              toneMapped={false}
            />
          </mesh>
          {nightFactor > 0.15 && (
            <>
              <mesh position={[0.54, 0.03, 0]} rotation={[-Math.PI / 2, 0, 0]}>
                <planeGeometry args={[4.0, 4.0]} />
                <meshBasicMaterial
                  map={tex.softGlowMap}
                  color="#ffd285"
                  transparent
                  opacity={nightFactor * 0.65}
                  blending={THREE.AdditiveBlending}
                  depthWrite={false}
                />
              </mesh>
              <sprite position={[0.46, 1.7, 0]} scale={[1.2, 1.2, 1]}>
                <spriteMaterial
                  map={tex.softGlowMap}
                  color="#ffe099"
                  transparent
                  opacity={nightFactor * 0.8}
                  blending={THREE.AdditiveBlending}
                  depthWrite={false}
                />
              </sprite>
            </>
          )}
        </group>
      ))}
    </group>
  );
}

function buildCarGeo(kind: "sedan" | "suv" | "hatch"): THREE.ExtrudeGeometry {
  const s = new THREE.Shape();
  if (kind === "suv") {
    s.moveTo(-0.68, 0.12);
    s.lineTo(0.68, 0.12);
    s.quadraticCurveTo(0.73, 0.16, 0.72, 0.26);
    s.quadraticCurveTo(0.69, 0.34, 0.56, 0.36);
    s.lineTo(0.3, 0.38);
    s.quadraticCurveTo(0.18, 0.56, 0.08, 0.59);
    s.lineTo(-0.46, 0.59);
    s.quadraticCurveTo(-0.6, 0.56, -0.66, 0.38);
    s.lineTo(-0.7, 0.18);
  } else if (kind === "hatch") {
    s.moveTo(-0.54, 0.12);
    s.lineTo(0.56, 0.12);
    s.quadraticCurveTo(0.6, 0.16, 0.58, 0.24);
    s.quadraticCurveTo(0.54, 0.31, 0.42, 0.33);
    s.lineTo(0.22, 0.35);
    s.quadraticCurveTo(0.1, 0.5, 0.02, 0.53);
    s.lineTo(-0.36, 0.53);
    s.quadraticCurveTo(-0.49, 0.5, -0.54, 0.34);
    s.lineTo(-0.56, 0.18);
  } else {
    s.moveTo(-0.68, 0.12);
    s.lineTo(0.68, 0.12);
    s.quadraticCurveTo(0.73, 0.16, 0.71, 0.24);
    s.quadraticCurveTo(0.66, 0.3, 0.54, 0.32);
    s.lineTo(0.3, 0.33);
    s.quadraticCurveTo(0.18, 0.49, 0.06, 0.52);
    s.lineTo(-0.28, 0.52);
    s.quadraticCurveTo(-0.42, 0.49, -0.54, 0.35);
    s.lineTo(-0.66, 0.32);
    s.quadraticCurveTo(-0.71, 0.26, -0.7, 0.16);
  }
  s.closePath();

  const width = kind === "suv" ? 0.54 : 0.48;
  const geo = new THREE.ExtrudeGeometry(s, {
    depth: width,
    bevelEnabled: true,
    bevelThickness: 0.045,
    bevelSize: 0.028,
    bevelSegments: 3,
    curveSegments: 10,
  });
  geo.translate(0, 0, -width / 2);
  geo.rotateY(Math.PI / 2);
  return geo;
}

function VehicleMesh({
  kind,
  color,
  nightFactor,
}: {
  kind: "sedan" | "suv" | "hatch" | "bus";
  color: string;
  nightFactor: number;
}) {
  const tex = useMemo(() => getTextureLibrary(), []);
  const bodyGeo = useMemo(() => (kind === "bus" ? null : buildCarGeo(kind)), [kind]);

  if (kind === "bus") {
    return (
      <group>
        <mesh position={[0, 0.44, 0]} castShadow>
          <boxGeometry args={[0.78, 0.68, 2.38]} />
          <meshStandardMaterial color="#f4f6f8" metalness={0.35} roughness={0.28} />
        </mesh>
        <mesh position={[0, 0.32, 0]}>
          <boxGeometry args={[0.79, 0.22, 2.4]} />
          <meshStandardMaterial color="#16803d" roughness={0.36} />
        </mesh>
        <mesh position={[0, 0.62, 0.02]}>
          <boxGeometry args={[0.795, 0.24, 2.18]} />
          <meshPhysicalMaterial color="#1e3c5c" metalness={0.5} roughness={0.08} clearcoat={1} />
        </mesh>
        {nightFactor > 0.15 && (
          <mesh position={[0, 0.04, 2.9]} rotation={[-Math.PI / 2, 0, 0]}>
            <planeGeometry args={[1.9, 3.8]} />
            <meshBasicMaterial
              map={tex.softGlowMap}
              color="#fff1b8"
              transparent
              opacity={nightFactor * 0.72}
              blending={THREE.AdditiveBlending}
              depthWrite={false}
            />
          </mesh>
        )}
      </group>
    );
  }

  return (
    <group>
      {bodyGeo && (
        <mesh geometry={bodyGeo} castShadow>
          <meshPhysicalMaterial color={color} metalness={0.5} roughness={0.18} clearcoat={0.92} />
        </mesh>
      )}
      {/* Tinted Window Greenhouse Band */}
      <mesh position={[0, kind === "suv" ? 0.48 : 0.41, -0.09]}>
        <boxGeometry args={[kind === "suv" ? 0.555 : 0.495, 0.14, kind === "hatch" ? 0.46 : 0.62]} />
        <meshPhysicalMaterial color="#111827" metalness={0.5} roughness={0.08} clearcoat={1} />
      </mesh>
      {/* Front Chrome Grille & Headlights */}
      <mesh position={[0, 0.25, kind === "hatch" ? 0.58 : 0.7]}>
        <boxGeometry args={[0.32, 0.08, 0.025]} />
        <meshStandardMaterial color="#cbd5e1" metalness={0.85} roughness={0.2} />
      </mesh>
      {[-0.18, 0.18].map((hx, i) => (
        <mesh key={`vhl${i}`} position={[hx, 0.26, kind === "hatch" ? 0.585 : 0.705]}>
          <boxGeometry args={[0.09, 0.04, 0.02]} />
          <meshStandardMaterial color="#ffffff" emissive="#fef9c3" emissiveIntensity={1.2 + nightFactor * 2} toneMapped={false} />
        </mesh>
      ))}
      {[-0.18, 0.18].map((tx, i) => (
        <mesh key={`vtl${i}`} position={[tx, 0.26, kind === "hatch" ? -0.55 : -0.7]}>
          <boxGeometry args={[0.1, 0.04, 0.02]} />
          <meshBasicMaterial color="#ef4444" toneMapped={false} />
        </mesh>
      ))}
      {[
        [-0.25, 0.12, 0.42],
        [0.25, 0.12, 0.42],
        [-0.25, 0.12, -0.42],
        [0.25, 0.12, -0.42],
      ].map(([wx, wy, wz], i) => (
        <group key={i} position={[wx, wy, wz]} rotation={[0, 0, Math.PI / 2]}>
          <mesh>
            <cylinderGeometry args={[0.12, 0.12, 0.085, 12]} />
            <meshStandardMaterial color="#181a1f" roughness={0.82} />
          </mesh>
          <mesh>
            <cylinderGeometry args={[0.068, 0.068, 0.09, 8]} />
            <meshStandardMaterial color="#cbd5e1" metalness={0.85} roughness={0.22} />
          </mesh>
        </group>
      ))}
      {nightFactor > 0.15 && (
        <mesh position={[0, 0.04, 2.25]} rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[1.45, 2.8]} />
          <meshBasicMaterial
            map={tex.softGlowMap}
            color="#fff1b8"
            transparent
            opacity={nightFactor * 0.65}
            blending={THREE.AdditiveBlending}
            depthWrite={false}
          />
        </mesh>
      )}
    </group>
  );
}

function MovingVehicle({
  points,
  speed,
  offset,
  kind,
  color,
  nightFactor,
}: {
  points: Point2D[];
  speed: number;
  offset: number;
  kind: "sedan" | "suv" | "hatch" | "bus";
  color: string;
  nightFactor: number;
}) {
  const ref = useRef<THREE.Group>(null);
  const curve = useMemo(
    () =>
      new THREE.CatmullRomCurve3(
        points.map(([x, z]) => new THREE.Vector3(x, 0.085, z)),
        false,
        "catmullrom",
        0.35
      ),
    [points]
  );

  useFrame(({ clock }) => {
    if (!ref.current) return;
    const t = (clock.elapsedTime * speed + offset) % 1;
    const pos = curve.getPointAt(t);
    const look = curve.getPointAt(Math.min(0.999, t + 0.01));
    const frontSample = sampleRoadElevation(look.x, look.z);
    const curSample = sampleRoadElevation(pos.x, pos.z);
    pos.y = Math.max(pos.y, curSample.y - 0.01);
    ref.current.position.copy(pos);
    ref.current.lookAt(look.x, Math.max(look.y, frontSample.y - 0.01), look.z);
  });

  return (
    <group ref={ref}>
      <VehicleMesh kind={kind} color={color} nightFactor={nightFactor} />
    </group>
  );
}

function SimplePerson({
  position,
  rotationY = 0,
  shirtColor,
  pantsColor,
  isSaree = false,
}: {
  position: [number, number, number];
  rotationY?: number;
  shirtColor: string;
  pantsColor: string;
  isSaree?: boolean;
}) {
  return (
    <group position={position} rotation={[0, rotationY, 0]}>
      {isSaree ? (
        <mesh position={[0, 0.17, 0]} castShadow>
          <cylinderGeometry args={[0.058, 0.085, 0.32, 8]} />
          <meshStandardMaterial color={shirtColor} roughness={0.78} />
        </mesh>
      ) : (
        [-0.036, 0.036].map((lx, i) => (
          <mesh key={i} position={[lx, 0.14, 0]} castShadow>
            <cylinderGeometry args={[0.025, 0.021, 0.26, 7]} />
            <meshStandardMaterial color={pantsColor} roughness={0.86} />
          </mesh>
        ))
      )}
      <mesh position={[0, 0.36, 0]} castShadow>
        <boxGeometry args={[0.135, 0.19, 0.082]} />
        <meshStandardMaterial color={shirtColor} roughness={0.78} />
      </mesh>
      <mesh position={[0, 0.515, 0]} castShadow>
        <sphereGeometry args={[0.055, 8, 8]} />
        <meshStandardMaterial color="#b87d56" roughness={0.7} />
      </mesh>
    </group>
  );
}

function SoaringBirds() {
  const refs = useRef<Array<THREE.Group | null>>([]);
  const birds = useMemo(
    () => [
      { cx: -12, cz: -4, r: 22, spd: 0.22, y: 15, ph: 0 },
      { cx: -10, cz: -2, r: 24, spd: 0.2, y: 16.2, ph: 1.2 },
      { cx: 14, cz: 4, r: 20, spd: 0.25, y: 14.4, ph: 2.6 },
      { cx: 18, cz: 6, r: 22, spd: 0.24, y: 15.6, ph: 3.7 },
    ],
    []
  );

  useFrame(({ clock }) => {
    const t = clock.elapsedTime;
    birds.forEach((b, i) => {
      const g = refs.current[i];
      if (!g) return;
      const a = t * b.spd + b.ph;
      g.position.set(b.cx + Math.cos(a) * b.r, b.y + Math.sin(t + b.ph) * 0.4, b.cz + Math.sin(a) * b.r);
      g.rotation.y = -a;
    });
  });

  return (
    <group>
      {birds.map((_, i) => (
        <group key={i} ref={(el) => { refs.current[i] = el; }}>
          <mesh position={[-0.14, 0, 0]} rotation={[0, 0, 0.25]}>
            <boxGeometry args={[0.28, 0.015, 0.08]} />
            <meshStandardMaterial color="#2a2d34" />
          </mesh>
          <mesh position={[0.14, 0, 0]} rotation={[0, 0, -0.25]}>
            <boxGeometry args={[0.28, 0.015, 0.08]} />
            <meshStandardMaterial color="#2a2d34" />
          </mesh>
        </group>
      ))}
    </group>
  );
}

export function FoliageAndTraffic({
  showTreesAndPoles,
  showTraffic,
  groundStyle,
  nightFactor,
}: {
  showTreesAndPoles: boolean;
  showTraffic: boolean;
  groundStyle: GroundStyle;
  nightFactor: number;
}) {
  const palmFrondGeo = useMemo(() => buildCurvedPalmFrondGeo(), []);
  const palms = useMemo(
    () =>
      TREE_PLACEMENTS.filter((t) => {
        if (t.kind !== "coconut" && t.kind !== "palmyra") return false;
        if (groundStyle === "maquette") {
          return t.pos[0] > -46 && t.pos[0] < 44 && t.pos[1] > -18 && t.pos[1] < 17;
        }
        return true;
      }),
    [groundStyle]
  );

  const visibleBroadleaf = useMemo(
    () =>
      groundStyle === "maquette"
        ? TREE_PLACEMENTS.filter(
            (t) => t.pos[0] > -46 && t.pos[0] < 44 && t.pos[1] > -18 && t.pos[1] < 17
          )
        : TREE_PLACEMENTS,
    [groundStyle]
  );

  const guardPos = useMemo(() => cadToScene(851, -55), []);
  const gazeboGuest1 = useMemo(() => cadToScene(770, 50), []);
  const gazeboGuest2 = useMemo(() => cadToScene(780, 62), []);
  const parkVisitors = useMemo(() => [cadToScene(-38, 128), cadToScene(-30, 124)], []);
  const parkedCarPos = useMemo(() => cadToScene(802, 22), []);

  return (
    <group>
      {/* Parked Silver Visitor SUV near Gazebo & Utility */}
      <group position={[parkedCarPos[0], 0.12, parkedCarPos[1]]} rotation={[0, -0.45, 0]}>
        <VehicleMesh kind="suv" color="#d1d5db" nightFactor={0} />
      </group>
      {showTreesAndPoles && (
        <>
          <RealisticBroadleafTrees trees={visibleBroadleaf} />
          {palms.map((p, i) => (
            <SinglePalm key={i} tree={p} frondGeo={palmFrondGeo} />
          ))}
          {groundStyle !== "maquette" && <DrainBankReeds />}
          <SolarStreetLamps nightFactor={nightFactor} />
        </>
      )}

      {showTraffic && (
        <>
          {/* NH-216 Northbound & Southbound Highway Traffic */}
          <MovingVehicle points={TRAFFIC_NH216_NORTHBOUND} speed={0.075} offset={0.08} kind="suv" color="#e2e8f0" nightFactor={nightFactor} />
          <MovingVehicle points={TRAFFIC_NH216_NORTHBOUND} speed={0.068} offset={0.44} kind="sedan" color="#2563eb" nightFactor={nightFactor} />
          <MovingVehicle points={TRAFFIC_NH216_NORTHBOUND} speed={0.055} offset={0.78} kind="bus" color="#f8fafc" nightFactor={nightFactor} />
          <MovingVehicle points={TRAFFIC_NH216_SOUTHBOUND} speed={0.072} offset={0.22} kind="suv" color="#b91c1c" nightFactor={nightFactor} />
          <MovingVehicle points={TRAFFIC_NH216_SOUTHBOUND} speed={0.064} offset={0.62} kind="hatch" color="#f59e0b" nightFactor={nightFactor} />
          {/* Internal Visitor SUV Entering Twin-Gate Arch onto 40' Avenue */}
          <MovingVehicle points={TRAFFIC_INTERNAL_AVENUE} speed={0.036} offset={0.15} kind="suv" color="#d1d5db" nightFactor={nightFactor} />
        </>
      )}

      {/* Living Site Community (Guard, Gazebo Visitors, Park Family & Soaring Birds) */}
      <SimplePerson position={[guardPos[0], 0.1, guardPos[1]]} rotationY={1.4} shirtColor="#1e3a8a" pantsColor="#1f2937" />
      <SimplePerson position={[gazeboGuest1[0], 0.28, gazeboGuest1[1]]} rotationY={0.7} shirtColor="#0f766e" pantsColor="#1f2937" />
      <SimplePerson position={[gazeboGuest2[0], 0.28, gazeboGuest2[1]]} rotationY={-2.4} shirtColor="#d97706" pantsColor="#374151" isSaree />
      <SimplePerson position={[parkVisitors[0][0], 0.2, parkVisitors[0][1]]} rotationY={0.6} shirtColor="#2563eb" pantsColor="#1e293b" />
      <SimplePerson position={[parkVisitors[1][0], 0.2, parkVisitors[1][1]]} rotationY={-2.1} shirtColor="#be185d" pantsColor="#374151" isSaree />
      {groundStyle !== "maquette" && <SoaringBirds />}
    </group>
  );
}
