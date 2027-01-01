"use client";

import { useEffect, useMemo } from "react";
import { useGLTF } from "@react-three/drei";
import * as THREE from "three";
import { VfxTrafficCar } from "./vfxAssets";
import type { PlotDefinition } from "@/types/plot";

const VILLAS_VFX_URL = "/models/villas_vfx.glb";
useGLTF.preload(VILLAS_VFX_URL);

export type VillaStyleId = 0 | 1 | 2 | 3 | 4 | 5;

const NATURAL_STUCCO_TINTS = [
  "#f4efe6", // Warm limewash ivory
  "#efe5d4", // Sun-warmed sandstone cream
  "#eef1ee", // Coastal sage chalk
  "#f3eadf", // Travertine sand
  "#eaedf0", // Cool limestone grey-white
  "#f6efe4", // Warm buttercream stucco
];

const ROOF_TERRACOTTA_TINTS = ["#a64526", "#913b20", "#b55233", "#7d351d"];
const ROOF_SLATE_TINTS = ["#2c3440", "#38414f", "#242b35", "#434c59"];

const OCCUPIED_DRIVEWAY_CARS = new Set(["1", "6", "16", "28", "33", "39", "46", "53", "61", "69", "73", "77"]);

export function getPlotHouseStyle(plot: PlotDefinition): VillaStyleId {
  const idx = (plot.numericOrder * 5 + (plot.block.charCodeAt(plot.block.length - 1) || 0)) % 6;
  return idx as VillaStyleId;
}

export function computePlotHouseTransform(plot: PlotDefinition): {
  pos: [number, number];
  rotY: number;
  sx: number;
  sy: number;
  sz: number;
} {
  let rotY = 0;
  let frontageSpan = plot.bounds.width;
  let depthSpan = plot.bounds.depth;

  if (plot.facing.includes("Northeast")) {
    rotY = Math.PI * 0.72;
    frontageSpan = Math.min(plot.bounds.width, plot.bounds.depth) * 0.9;
    depthSpan = Math.min(plot.bounds.width, plot.bounds.depth) * 0.85;
  } else if (plot.facing.includes("East")) {
    rotY = Math.PI / 2;
    frontageSpan = plot.bounds.depth;
    depthSpan = plot.bounds.width;
  } else if (plot.facing.includes("West")) {
    rotY = -Math.PI / 2;
    frontageSpan = plot.bounds.depth;
    depthSpan = plot.bounds.width;
  } else if (plot.facing.includes("North")) {
    rotY = Math.PI;
  } else {
    rotY = 0; // South
  }

  const marginFactor =
    plot.id === "67"
      ? 0.56
      : plot.id === "31" || plot.id === "6"
        ? 0.65
        : plot.kind === "Irregular"
          ? 0.68
          : plot.kind === "Corner"
            ? 0.74
            : 0.76;

  // Base footprint inside Blender villas_vfx.glb: width ~1.88, total porch-to-rear ~2.32
  const sx = THREE.MathUtils.clamp((frontageSpan * marginFactor) / 1.88, 0.56, 1.15);
  const sz = THREE.MathUtils.clamp((depthSpan * marginFactor) / 2.34, 0.58, 1.2);
  const sy = THREE.MathUtils.clamp((sx + sz) * 0.5, 0.68, 1.06);

  return {
    pos: plot.center,
    rotY,
    sx,
    sy,
    sz,
  };
}

/**
 * Photorealistic Blender 5.3 Sculpted Villa Instance fitted cleanly per plot,
 * with natural architectural palettes, curved tiled roofs, recessed aluminum mullions,
 * glass balconies, sandstone piers, solar PV racks & evening interior window warmth.
 */
export function VariedPlotVilla({
  plot,
  topY,
  status,
  nightFactor,
}: {
  plot: PlotDefinition;
  topY: number;
  status: "available" | "sold";
  nightFactor: number;
}) {
  const { scene } = useGLTF(VILLAS_VFX_URL);
  const styleId = useMemo(() => getPlotHouseStyle(plot), [plot]);
  const tf = useMemo(() => computePlotHouseTransform(plot), [plot]);

  const { villaObj, glassMat } = useMemo(() => {
    const nodeName = `VillaStyle_${styleId}`;
    const src = scene.getObjectByName(nodeName) ?? scene.children[styleId] ?? scene.children[0];
    const cloned = src ? src.clone(true) : new THREE.Group();
    cloned.position.set(0, 0, 0);
    cloned.rotation.set(0, 0, 0);
    cloned.scale.set(1, 1, 1);

    const wallTint = NATURAL_STUCCO_TINTS[(plot.numericOrder * 3 + styleId) % NATURAL_STUCCO_TINTS.length];
    const tileTint = ROOF_TERRACOTTA_TINTS[(plot.numericOrder + styleId) % ROOF_TERRACOTTA_TINTS.length];
    const slateTint = ROOF_SLATE_TINTS[(plot.numericOrder + styleId) % ROOF_SLATE_TINTS.length];

    let foundGlass: THREE.MeshStandardMaterial | null = null;

    cloned.traverse((child) => {
      if ((child as THREE.Mesh).isMesh) {
        const mesh = child as THREE.Mesh;
        mesh.castShadow = true;
        mesh.receiveShadow = true;

        const applyMatVariation = (m: THREE.Material): THREE.Material => {
          const mat = m as THREE.MeshStandardMaterial;
          if (!mat || !mat.isMeshStandardMaterial) return m;

          if (mat.name.includes("V_StuccoMain")) {
            const copy = mat.clone();
            copy.color.set(wallTint);
            return copy;
          }
          if (mat.name.includes("V_RoofTile")) {
            const copy = mat.clone();
            copy.color.set(tileTint);
            return copy;
          }
          if (mat.name.includes("V_RoofSlate")) {
            const copy = mat.clone();
            copy.color.set(slateTint);
            return copy;
          }
          if (mat.name.includes("V_Glass")) {
            const copy = mat.clone();
            foundGlass = copy;
            return copy;
          }
          return mat;
        };

        if (Array.isArray(mesh.material)) {
          mesh.material = mesh.material.map(applyMatVariation);
        } else if (mesh.material) {
          mesh.material = applyMatVariation(mesh.material);
        }
      }
    });

    return { villaObj: cloned, glassMat: foundGlass as THREE.MeshStandardMaterial | null };
  }, [scene, styleId, plot.numericOrder]);

  useEffect(() => {
    if (!glassMat) return;
    glassMat.emissive.set(nightFactor > 0.15 ? "#ffcf82" : "#6ca2d4");
    glassMat.emissiveIntensity = 0.08 + nightFactor * 1.95;
  }, [glassMat, nightFactor]);

  const showResidentCar =
    status === "sold" && OCCUPIED_DRIVEWAY_CARS.has(plot.id) && Math.min(tf.sx, tf.sz) >= 0.72;
  const carColor = plot.numericOrder % 3 === 0 ? "#e2e8f0" : plot.numericOrder % 2 === 0 ? "#334155" : "#991b1b";

  return (
    <group
      position={[tf.pos[0], topY, tf.pos[1]]}
      rotation={[0, tf.rotY, 0]}
      scale={[tf.sx, tf.sy, tf.sz]}
    >
      <primitive object={villaObj} />
      {showResidentCar && (
        <group position={[0.42, 0.04, 0.94]} rotation={[0, -Math.PI * 0.5, 0]} scale={[0.38, 0.38, 0.38]}>
          <VfxTrafficCar kind="sedan" color={carColor} nightFactor={nightFactor} />
        </group>
      )}
    </group>
  );
}
