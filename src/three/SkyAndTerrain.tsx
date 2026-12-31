"use client";

import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import {
  EXISTING_DRAIN_CENTERLINE,
  SITE_SURROUNDING_POINTS,
} from "@/data/mahendraLayout";
import type { SceneLightingState } from "./lightingConfig";
import { getTextureLibrary } from "./textures";
import type { GroundStyle, Point2D } from "@/types/plot";

/**
 * Real-time atmospheric GLSL sky dome with solar glow, drifting clouds, and evening stars.
 */
export function SkyDome({
  lighting,
  visible,
}: {
  lighting: SceneLightingState;
  visible: boolean;
}) {
  const matRef = useRef<THREE.ShaderMaterial>(null);

  const uniforms = useMemo(
    () => ({
      uTopColor: { value: new THREE.Color(lighting.skyTop) },
      uMidColor: { value: new THREE.Color(lighting.skyMid) },
      uHorizonColor: { value: new THREE.Color(lighting.skyHorizon) },
      uSunDir: { value: new THREE.Vector3(...lighting.sunPos).normalize() },
      uSunColor: { value: new THREE.Color(lighting.sunColor) },
      uTime: { value: 0 },
      uNight: { value: lighting.nightFactor },
    }),
    []
  );

  useFrame((_, delta) => {
    if (!matRef.current) return;
    matRef.current.uniforms.uTopColor.value.set(lighting.skyTop);
    matRef.current.uniforms.uMidColor.value.set(lighting.skyMid);
    matRef.current.uniforms.uHorizonColor.value.set(lighting.skyHorizon);
    matRef.current.uniforms.uSunDir.value.set(...lighting.sunPos).normalize();
    matRef.current.uniforms.uSunColor.value.set(lighting.sunColor);
    matRef.current.uniforms.uTime.value += delta;
    matRef.current.uniforms.uNight.value = lighting.nightFactor;
  });

  if (!visible) return null;

  return (
    <mesh name="sky-dome" scale={[-1, 1, 1]}>
      <sphereGeometry args={[480, 32, 20]} />
      <shaderMaterial
        ref={matRef}
        side={THREE.FrontSide}
        depthWrite={false}
        uniforms={uniforms}
        vertexShader={`
          varying vec3 vWorldDir;
          void main() {
            vWorldDir = normalize(position);
            gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
          }
        `}
        fragmentShader={`
          uniform vec3 uTopColor;
          uniform vec3 uMidColor;
          uniform vec3 uHorizonColor;
          uniform vec3 uSunDir;
          uniform vec3 uSunColor;
          uniform float uTime;
          uniform float uNight;
          varying vec3 vWorldDir;

          float hash(vec2 p) {
            return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
          }
          float noise(vec2 p) {
            vec2 i = floor(p);
            vec2 f = fract(p);
            vec2 u = f * f * (3.0 - 2.0 * f);
            return mix(
              mix(hash(i + vec2(0.0, 0.0)), hash(i + vec2(1.0, 0.0)), u.x),
              mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x),
              u.y
            );
          }

          void main() {
            float h = clamp(vWorldDir.y, 0.0, 1.0);
            vec3 col = mix(uHorizonColor, uMidColor, smoothstep(0.0, 0.28, h));
            col = mix(col, uTopColor, smoothstep(0.22, 0.85, h));

            float sunDot = max(dot(normalize(vWorldDir), normalize(uSunDir)), 0.0);
            float glow = pow(sunDot, 22.0) * (1.0 - uNight * 0.75) * 0.42;
            float disk = smoothstep(0.9982, 0.9994, sunDot) * (1.0 - uNight * 0.85);
            col += uSunColor * (glow + disk * 1.15);

            if (vWorldDir.y > 0.04) {
              vec2 cloudUv = vWorldDir.xz / (vWorldDir.y + 0.22) * 1.9 + vec2(uTime * 0.008, uTime * 0.003);
              float n = noise(cloudUv) * 0.6 + noise(cloudUv * 2.2 + 4.1) * 0.3 + noise(cloudUv * 4.5) * 0.1;
              float cloudMask = smoothstep(0.54, 0.79, n) * smoothstep(0.04, 0.22, vWorldDir.y);
              vec3 cloudCol = mix(vec3(1.0, 0.99, 0.96), vec3(0.32, 0.38, 0.56), uNight);
              col = mix(col, cloudCol, cloudMask * (0.48 - uNight * 0.28));
            }

            if (uNight > 0.25 && vWorldDir.y > 0.08) {
              vec2 sUv = floor(vWorldDir.xz / (vWorldDir.y + 0.15) * 160.0);
              float st = step(0.9968, hash(sUv)) * smoothstep(0.1, 0.45, vWorldDir.y);
              col += vec3(0.85, 0.9, 1.0) * st * uNight * 0.85;
            }

            gl_FragColor = vec4(col, 1.0);
          }
        `}
      />
    </mesh>
  );
}

/**
 * Builds a flat road/drain ribbon with +Y upward normals along a 2D curve.
 */
export function buildRibbonGeometry(
  points: Point2D[],
  width: number,
  segments = 64,
  y = 0
): THREE.BufferGeometry {
  const curve = new THREE.CatmullRomCurve3(
    points.map(([x, z]) => new THREE.Vector3(x, y, z)),
    false,
    "catmullrom",
    0.35
  );
  const spaced = curve.getSpacedPoints(segments);
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];
  const half = width * 0.5;
  let totalLen = 0;

  for (let i = 0; i < spaced.length; i++) {
    const p = spaced[i];
    if (i > 0) totalLen += p.distanceTo(spaced[i - 1]);
    const prev = spaced[Math.max(0, i - 1)];
    const next = spaced[Math.min(spaced.length - 1, i + 1)];
    const tangent = new THREE.Vector3().subVectors(next, prev).normalize();
    const right = new THREE.Vector3(-tangent.z, 0, tangent.x);

    positions.push(p.x - right.x * half, y, p.z - right.z * half);
    positions.push(p.x + right.x * half, y, p.z + right.z * half);
    uvs.push(0, totalLen / Math.max(width, 1), 1, totalLen / Math.max(width, 1));

    if (i < spaced.length - 1) {
      const base = i * 2;
      indices.push(base, base + 1, base + 2);
      indices.push(base + 1, base + 3, base + 2);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

function AnimatedWaterMaterial({
  deepColor,
  shallowColor,
  skyHorizon,
  nightFactor,
}: {
  deepColor: string;
  shallowColor: string;
  skyHorizon: string;
  nightFactor: number;
}) {
  const ref = useRef<THREE.ShaderMaterial>(null);

  const uniforms = useMemo(
    () => ({
      uTime: { value: 0 },
      uDeep: { value: new THREE.Color(deepColor) },
      uShallow: { value: new THREE.Color(shallowColor) },
      uSky: { value: new THREE.Color(skyHorizon) },
      uNight: { value: nightFactor },
    }),
    []
  );

  useFrame((_, delta) => {
    if (!ref.current) return;
    ref.current.uniforms.uTime.value += delta;
    ref.current.uniforms.uDeep.value.set(deepColor);
    ref.current.uniforms.uShallow.value.set(shallowColor);
    ref.current.uniforms.uSky.value.set(skyHorizon);
    ref.current.uniforms.uNight.value = nightFactor;
  });

  return (
    <shaderMaterial
      ref={ref}
      transparent
      side={THREE.DoubleSide}
      uniforms={uniforms}
      vertexShader={`
        varying vec2 vUv;
        varying vec3 vWorldPos;
        void main() {
          vUv = uv;
          vec4 wp = modelMatrix * vec4(position, 1.0);
          vWorldPos = wp.xyz;
          gl_Position = projectionMatrix * viewMatrix * wp;
        }
      `}
      fragmentShader={`
        uniform float uTime;
        uniform vec3 uDeep;
        uniform vec3 uShallow;
        uniform vec3 uSky;
        uniform float uNight;
        varying vec2 vUv;
        varying vec3 vWorldPos;

        float hash2(vec2 p) {
          return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
        }
        float vnoise(vec2 p) {
          vec2 i = floor(p);
          vec2 f = fract(p);
          vec2 u = f * f * (3.0 - 2.0 * f);
          return mix(
            mix(hash2(i), hash2(i + vec2(1.0, 0.0)), u.x),
            mix(hash2(i + vec2(0.0, 1.0)), hash2(i + vec2(1.0, 1.0)), u.x),
            u.y
          );
        }

        void main() {
          vec2 p = vWorldPos.xz * 0.72;
          float n1 = vnoise(p + vec2(uTime * 0.22, -uTime * 0.14));
          float n2 = vnoise(p * 2.1 + vec2(-uTime * 0.3, uTime * 0.24));
          float ripple = n1 * 0.55 + n2 * 0.45;
          float edge = abs(vUv.x - 0.5) * 2.0;
          vec3 base = mix(uDeep, uShallow, smoothstep(0.4, 1.0, edge) * 0.45 + ripple * 0.35);
          float glint = pow(clamp(ripple, 0.0, 1.0), 5.0) * (0.52 - uNight * 0.35);
          vec3 col = mix(base, uSky, 0.22 + glint * 0.48);
          col *= (1.0 - uNight * 0.5);
          gl_FragColor = vec4(col, 0.94);
        }
      `}
    />
  );
}

/**
 * Turangi / Godavari Delta Terrain, Geo-Aligned Satellite Ground, Existing Drain,
 * and Northeast Aquaculture Ponds across NH-216!
 */
export function TerrainAndWater({
  groundStyle,
  lighting,
}: {
  groundStyle: GroundStyle;
  lighting: SceneLightingState;
}) {
  const tex = useMemo(() => getTextureLibrary(), []);

  // Flat Godavari delta agricultural terrain with sunken Existing Drain channel!
  const terrainGeo = useMemo(() => {
    const geo = new THREE.PlaneGeometry(540, 540, 140, 140);
    geo.rotateX(-Math.PI / 2);
    const pos = geo.attributes.position as THREE.BufferAttribute;
    const drainCurve = new THREE.CatmullRomCurve3(
      EXISTING_DRAIN_CENTERLINE.map(([x, z]) => new THREE.Vector3(x, 0, z))
    );
    const drainSamples = drainCurve.getSpacedPoints(48);

    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const z = pos.getZ(i);
      let minDrainDist = 999;
      for (const dp of drainSamples) {
        const d = Math.hypot(x - dp.x, z - dp.z);
        if (d < minDrainDist) minDrainDist = d;
      }

      const distOut = Math.hypot(
        Math.max(0, Math.max(-60 - x, x - 75)),
        Math.max(0, Math.max(-42 - z, z - 42))
      );

      // Carve realistic sunken earthen trench along Existing Drain (y = -0.22 center)
      const drainDip =
        minDrainDist < 2.2
          ? -0.22 * (1 - THREE.MathUtils.smoothstep(minDrainDist, 0.7, 2.2))
          : 0;

      if (distOut < 12) {
        pos.setY(i, -0.025 + drainDip);
      } else {
        const rise = Math.min(2.8, Math.max(0, (distOut - 55) * 0.02));
        const ripple = Math.sin(x * 0.025) * Math.cos(z * 0.025) * 0.55 * Math.min(1, distOut / 95);
        pos.setY(i, -0.025 + rise + ripple + drainDip);
      }
    }
    geo.computeVertexNormals();
    return geo;
  }, []);

  // Sunken Existing Drain bank & deep natural agricultural canal water
  const drainBankGeo = useMemo(
    () => buildRibbonGeometry(EXISTING_DRAIN_CENTERLINE, 3.0, 64, -0.09),
    []
  );
  const drainWaterGeo = useMemo(
    () => buildRibbonGeometry(EXISTING_DRAIN_CENTERLINE, 1.5, 64, -0.045),
    []
  );

  // 3D Raised Earthen Paddy Bunds surrounding the estate in Turangi fields!
  const paddyBunds = useMemo(
    () => [
      { pos: [-78, 0.03, -8] as [number, number, number], w: 46, d: 0.45, rot: 0.04 },
      { pos: [-78, 0.03, 18] as [number, number, number], w: 48, d: 0.45, rot: 0.04 },
      { pos: [-66, 0.03, 4] as [number, number, number], w: 0.45, d: 54, rot: 0.08 },
      { pos: [-96, 0.03, 6] as [number, number, number], w: 0.45, d: 58, rot: 0.05 },
      { pos: [-12, 0.03, 34] as [number, number, number], w: 92, d: 0.48, rot: -0.02 },
      { pos: [-4, 0.03, 56] as [number, number, number], w: 108, d: 0.48, rot: 0.02 },
      { pos: [-34, 0.03, 45] as [number, number, number], w: 0.48, d: 38, rot: 0.05 },
      { pos: [12, 0.03, 45] as [number, number, number], w: 0.48, d: 38, rot: 0.05 },
      { pos: [-10, 0.03, -34] as [number, number, number], w: 95, d: 0.48, rot: -0.06 },
      { pos: [-36, 0.03, -46] as [number, number, number], w: 0.48, d: 36, rot: 0.03 },
      { pos: [8, 0.03, -44] as [number, number, number], w: 0.48, d: 38, rot: 0.03 },
    ],
    []
  );

  const pond1 = SITE_SURROUNDING_POINTS.northPond1;
  const pond2 = SITE_SURROUNDING_POINTS.northPond2;

  return (
    <group>
      {groundStyle === "countryside" && (
        <>
          <mesh geometry={terrainGeo} receiveShadow name="countryside-terrain">
            <meshStandardMaterial
              map={tex.paddyTerrainMap}
              bumpMap={tex.paddyTerrainBump}
              bumpScale={0.07}
              roughness={0.94}
              metalness={0}
              color="#9cb57d"
            />
          </mesh>

          {/* Real 3D Earthen Paddy Bund Ridges surrounding the site */}
          {paddyBunds.map((b, i) => (
            <mesh key={`pb${i}`} position={b.pos} rotation={[0, b.rot, 0]} receiveShadow castShadow>
              <boxGeometry args={[b.w, 0.14, b.d]} />
              <meshStandardMaterial color="#677c43" roughness={0.96} />
            </mesh>
          ))}

          {/* Northeast Aquaculture / Fish Ponds across NH-216 (verified on satellite!) */}
          {[
            { pos: pond1, w: 18, d: 13 },
            { pos: pond2, w: 19, d: 13 },
          ].map((p, idx) => (
            <group key={idx} position={[p.pos[0], 0, p.pos[1]]}>
              {/* Raised earthen bund border */}
              <mesh position={[0, 0.04, 0]} receiveShadow>
                <boxGeometry args={[p.w + 1.8, 0.14, p.d + 1.8]} />
                <meshStandardMaterial color="#807452" roughness={0.95} />
              </mesh>
              <mesh position={[0, 0.115, 0]} rotation={[-Math.PI / 2, 0, 0]}>
                <planeGeometry args={[p.w, p.d]} />
                <AnimatedWaterMaterial
                  deepColor="#255d5e"
                  shallowColor="#43877f"
                  skyHorizon={lighting.skyHorizon}
                  nightFactor={lighting.nightFactor}
                />
              </mesh>
            </group>
          ))}
        </>
      )}

      {groundStyle === "satellite" && (
        <mesh
          position={[0, -0.02, 0]}
          rotation={[-Math.PI / 2, 0, 0]}
          receiveShadow
          name="satellite-terrain"
        >
          <planeGeometry args={[440, 440]} />
          <meshStandardMaterial
            map={tex.satelliteGroundMap}
            roughness={0.92}
            metalness={0}
          />
        </mesh>
      )}

      {groundStyle === "maquette" && (
        <mesh
          position={[0, -0.025, 0]}
          rotation={[-Math.PI / 2, 0, 0]}
          receiveShadow
          name="maquette-ground"
        >
          <planeGeometry args={[440, 440]} />
          <meshStandardMaterial color={lighting.maquetteBg} roughness={0.92} metalness={0} />
        </mesh>
      )}

      {/* Sunken Existing Drain (authentic coastal agricultural channel!) */}
      <mesh geometry={drainBankGeo} receiveShadow>
        <meshStandardMaterial color="#495f34" roughness={0.96} side={THREE.DoubleSide} />
      </mesh>
      <mesh geometry={drainWaterGeo}>
        <AnimatedWaterMaterial
          deepColor="#1f4c4d"
          shallowColor="#366c67"
          skyHorizon={lighting.skyHorizon}
          nightFactor={lighting.nightFactor}
        />
      </mesh>
    </group>
  );
}
