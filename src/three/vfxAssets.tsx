"use client";

import { useEffect, useMemo } from "react";
import { useGLTF } from "@react-three/drei";
import * as THREE from "three";
import { getTextureLibrary } from "./textures";

const SUV_URL = "/models/suv_vfx.glb";
const LAMP_URL = "/models/streetlamp_vfx.glb";
const TRAFFIC_URL = "/models/traffic_vehicles_vfx.glb";
const GATES_URL = "/models/twin_gates_vfx.glb";
const WORLD_3DD_URL = "/models/turangi_3dd_world.glb";

useGLTF.preload(SUV_URL);
useGLTF.preload(LAMP_URL);
useGLTF.preload(TRAFFIC_URL);
useGLTF.preload(GATES_URL);
useGLTF.preload(WORLD_3DD_URL);

/**
 * Actual 3dd.blend Georeferenced Turangi Terrain (52,184-vert carved 3D relief mesh with 4K z19 Esri aerial map
 * + crisp procedural micro-terrain bump relief for normal-angle ground realism!).
 */
export function Turangi3ddWorldTerrain() {
  const { scene } = useGLTF(WORLD_3DD_URL);
  const tex = useMemo(() => getTextureLibrary(), []);

  const terrainObj = useMemo(() => {
    const c = scene.clone(true);
    const microBump = tex.paddyTerrainBump.clone();
    microBump.needsUpdate = true;
    microBump.wrapS = THREE.RepeatWrapping;
    microBump.wrapT = THREE.RepeatWrapping;
    microBump.repeat.set(64, 64);

    c.traverse((child) => {
      if ((child as THREE.Mesh).isMesh) {
        const mesh = child as THREE.Mesh;
        mesh.receiveShadow = true;
        mesh.castShadow = false;
        const mat = mesh.material as THREE.MeshStandardMaterial;
        if (mat && mat.isMeshStandardMaterial) {
          const clonedMat = mat.clone();
          clonedMat.bumpMap = microBump;
          clonedMat.bumpScale = 0.055;
          clonedMat.roughness = 0.93;
          clonedMat.metalness = 0.0;
          mesh.material = clonedMat;
        }
      }
    });
    return c;
  }, [scene, tex]);

  return (
    <group name="turangi-3dd-world">
      <primitive object={terrainObj} />
    </group>
  );
}

function enableShadows(obj: THREE.Object3D) {
  obj.traverse((child) => {
    if ((child as THREE.Mesh).isMesh) {
      child.castShadow = true;
      child.receiveShadow = true;
    }
  });
}

/**
 * Blender 5.3 Sculpted Octagonal Solar LED Streetlamp + Curved Tubular Neck + PV Panel
 */
export function VfxStreetLamp({
  position,
  rotY,
  nightFactor,
}: {
  position: [number, number, number];
  rotY: number;
  nightFactor: number;
}) {
  const { scene } = useGLTF(LAMP_URL);

  const { cloned, lensMat } = useMemo(() => {
    const c = scene.clone(true);
    let foundMat = null as THREE.MeshStandardMaterial | null;
    c.traverse((child) => {
      if ((child as THREE.Mesh).isMesh) {
        const mesh = child as THREE.Mesh;
        mesh.castShadow = true;
        mesh.receiveShadow = true;
        if (mesh.name.includes("LampLens")) {
          const orig = mesh.material as THREE.MeshStandardMaterial;
          if (orig) {
            const matCopy = orig.clone();
            mesh.material = matCopy;
            foundMat = matCopy;
          }
        }
      }
    });
    return { cloned: c, lensMat: foundMat };
  }, [scene]);

  useEffect(() => {
    if (!lensMat) return;
    lensMat.emissive.set("#ffd275");
    lensMat.emissiveIntensity = 0.25 + nightFactor * 4.2;
  }, [lensMat, nightFactor]);

  return (
    <group position={position} rotation={[0, rotY, 0]}>
      <primitive object={cloned} />
    </group>
  );
}

/**
 * Blender 5.3 Ornate Scrolled Wrought-Iron & Cast Brass Spear Gate Leaf
 */
export function VfxTwinGateWing({
  side,
  hingePos,
  openAngle,
}: {
  side: "left" | "right";
  hingePos: [number, number, number];
  openAngle: number;
}) {
  const { scene } = useGLTF(GATES_URL);

  const cloned = useMemo(() => {
    const nodeName = side === "left" ? "GateLeft_VFX" : "GateRight_VFX";
    const src = scene.getObjectByName(nodeName) ?? scene.children[side === "left" ? 0 : 1];
    const c = src ? src.clone(true) : new THREE.Group();
    c.position.set(0, 0, 0);
    enableShadows(c);
    return c;
  }, [scene, side]);

  return (
    <group position={hingePos} rotation={[0, openAngle, 0]}>
      <primitive object={cloned} />
    </group>
  );
}

/**
 * Blender 5.3 VFX Highway / Visitor Car (Sedan, Hatch, SUV, or Express Bus)
 */
export function VfxTrafficCar({
  kind,
  color,
  nightFactor,
}: {
  kind: "sedan" | "suv" | "hatch" | "bus";
  color: string;
  nightFactor: number;
}) {
  const { scene: suvScene } = useGLTF(SUV_URL);
  const { scene: trafficScene } = useGLTF(TRAFFIC_URL);

  const cloned = useMemo(() => {
    let base: THREE.Object3D | undefined;
    if (kind === "suv") {
      base = suvScene;
    } else if (kind === "bus") {
      base = trafficScene.getObjectByName("BusVFX");
    } else {
      base = trafficScene.getObjectByName("SedanVFX");
    }

    const c = base ? base.clone(true) : new THREE.Group();
    c.position.set(0, 0, 0);
    if (kind === "hatch") {
      c.scale.set(0.95, 1.04, 0.84);
    }

    c.traverse((child) => {
      if ((child as THREE.Mesh).isMesh) {
        const mesh = child as THREE.Mesh;
        mesh.castShadow = true;
        mesh.receiveShadow = true;
        const mName = mesh.name;
        if (mName.includes("SUV_Body") || mName.includes("Sedan_Shell")) {
          const orig = mesh.material as THREE.MeshStandardMaterial;
          if (orig) {
            const paint = orig.clone();
            paint.color.set(color);
            mesh.material = paint;
          }
        }
        if (mName.includes("Headlight") || mName.includes("_HL")) {
          const orig = mesh.material as THREE.MeshStandardMaterial;
          if (orig) {
            const mat = orig.clone();
            mat.emissiveIntensity = 1.4 + nightFactor * 2.5;
            mesh.material = mat;
          }
        }
      }
    });
    return c;
  }, [suvScene, trafficScene, kind, color, nightFactor]);

  return <primitive object={cloned} />;
}

/**
 * Blender 5.3 Interactive Rigged Player SUV (live wheel steer pivots, spinning rims, stationary brake calipers & dynamic brake light bar)
 */
export function useVfxSuvInstance(): {
  root: THREE.Object3D;
  wheelPivots: { fl: THREE.Object3D | null; fr: THREE.Object3D | null };
  spinMeshes: THREE.Object3D[];
  brakeMat: THREE.MeshStandardMaterial | null;
} {
  const { scene } = useGLTF(SUV_URL);

  return useMemo(() => {
    const root = scene.clone(true);
    let brakeMat = null as THREE.MeshStandardMaterial | null;
    const wheelPivots: {
      fl: THREE.Object3D | null;
      fr: THREE.Object3D | null;
    } = {
      fl: null,
      fr: null,
    };
    const spinMeshes: THREE.Object3D[] = [];

    root.traverse((child) => {
      if ((child as THREE.Mesh).isMesh) {
        const mesh = child as THREE.Mesh;
        mesh.castShadow = true;
        mesh.receiveShadow = true;
        if (mesh.name.includes("BrakeBar") && mesh.material) {
          const m = (mesh.material as THREE.MeshStandardMaterial).clone();
          mesh.material = m;
          brakeMat = m;
        }
        if (
          mesh.name.includes("_Tire") ||
          mesh.name.includes("_Treads") ||
          mesh.name.includes("_AlloyLip") ||
          mesh.name.includes("_CenterCap") ||
          mesh.name.includes("_Spokes") ||
          mesh.name.includes("_Barrel")
        ) {
          spinMeshes.push(mesh);
        }
      }
    });

    wheelPivots.fl = root.getObjectByName("Wheel_FL_Pivot") ?? null;
    wheelPivots.fr = root.getObjectByName("Wheel_FR_Pivot") ?? null;

    return { root, wheelPivots, spinMeshes, brakeMat };
  }, [scene]);
}
