"use client";

import { Suspense, useEffect, useMemo, useRef } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { Environment, Lightformer, OrbitControls } from "@react-three/drei";
import * as THREE from "three";
import type { OrbitControls as OrbitControlsImpl } from "three-stdlib";
import { MAHENDRA_PLOTS, PLOT_MAP } from "@/data/mahendraLayout";
import { getEffectivePlotStatus, useMahendraStore } from "@/store/useMahendraStore";
import { computeLightingState } from "./lightingConfig";
import { SkyDome, TerrainAndWater } from "./SkyAndTerrain";
import { RoadsAndDrainage } from "./RoadsAndDrainage";
import { LandscapedParks, LiveStatusBillboard, MahendraEntranceArch } from "./EntranceAndParks";
import { PlotsLayer } from "./PlotsAndVillas";
import { FoliageAndTraffic } from "./FoliageAndTraffic";
import { CarVisitRig } from "./CarVisitRig";
import { TurangiSurroundings } from "./TurangiSurroundings";

/**
 * Aspect-aware camera framing so all 5.49 acres (West Park 0.292C -> NH-216 & 2-Gate Arch)
 * fit crisply on any desktop, tablet, or mobile screen.
 */
function computeFitCamera(mode: "hero" | "top", width: number, height: number, fovDeg = 38) {
  const aspect = Math.max(0.5, width / Math.max(1, height));
  const vFov = (fovDeg * Math.PI) / 180;
  const hFov = 2 * Math.atan(Math.tan(vFov / 2) * aspect);

  const boxW = mode === "top" ? 112 : 118;
  const boxH = mode === "top" ? 56 : 54;

  const distV = (boxH * 0.5) / Math.tan(vFov / 2);
  const distH = (boxW * 0.5) / Math.tan(hFov / 2);
  const dist = Math.max(distV, distH);

  if (mode === "top") {
    return {
      target: new THREE.Vector3(2.0, 0, -0.5),
      pos: new THREE.Vector3(2.0, dist * 1.08, -0.49),
    };
  }
  const elev = 0.62;
  return {
    target: new THREE.Vector3(2.0, 0, 0.5),
    pos: new THREE.Vector3(
      7.5,
      Math.sin(elev) * dist,
      0.5 + Math.cos(elev) * dist
    ),
  };
}

function CameraRig() {
  const { camera, size } = useThree();
  const controlsRef = useRef<OrbitControlsImpl>(null);

  const cameraCommand = useMahendraStore((s) => s.cameraCommand);
  const isTouring = useMahendraStore((s) => s.isTouring);
  const isCarVisiting = useMahendraStore((s) => s.isCarVisiting);
  const viewMode = useMahendraStore((s) => s.viewMode);
  const setTouring = useMahendraStore((s) => s.setTouring);
  const setCompassDeg = useMahendraStore((s) => s.setCompassDeg);

  const goalPos = useRef<THREE.Vector3 | null>(null);
  const goalTarget = useRef<THREE.Vector3 | null>(null);
  const lastCompass = useRef(0);
  const handledNonce = useRef(0);
  const didInitialFit = useRef(false);

  useEffect(() => {
    if (didInitialFit.current || !controlsRef.current) return;
    didInitialFit.current = true;
    const fit = computeFitCamera("hero", size.width, size.height, 38);
    camera.position.copy(fit.pos);
    controlsRef.current.target.copy(fit.target);
    controlsRef.current.update();
  }, [camera, size.width, size.height]);

  useEffect(() => {
    if (!cameraCommand || cameraCommand.nonce === handledNonce.current) return;
    handledNonce.current = cameraCommand.nonce;
    const ctrl = controlsRef.current;

    if (cameraCommand.type === "hero") {
      const fit = computeFitCamera("hero", size.width, size.height, 38);
      goalPos.current = fit.pos;
      goalTarget.current = fit.target;
    } else if (cameraCommand.type === "top") {
      const fit = computeFitCamera("top", size.width, size.height, 38);
      goalPos.current = fit.pos;
      goalTarget.current = fit.target;
    } else if (cameraCommand.type === "north" && ctrl) {
      const dist = camera.position.distanceTo(ctrl.target);
      const y = Math.max(12, camera.position.y - ctrl.target.y);
      const horiz = Math.sqrt(Math.max(0.1, dist * dist - y * y));
      goalTarget.current = ctrl.target.clone();
      goalPos.current = new THREE.Vector3(ctrl.target.x, ctrl.target.y + y, ctrl.target.z + horiz);
    } else if (cameraCommand.type === "zoom" && ctrl) {
      const dir = new THREE.Vector3().subVectors(camera.position, ctrl.target).normalize();
      const curDist = camera.position.distanceTo(ctrl.target);
      const nextDist = Math.max(8, Math.min(240, curDist + cameraCommand.delta));
      goalTarget.current = ctrl.target.clone();
      goalPos.current = ctrl.target.clone().addScaledVector(dir, nextDist);
    } else if (cameraCommand.type === "focusPlot") {
      const plot = PLOT_MAP[cameraCommand.plotId];
      if (plot) {
        const [px, pz] = plot.center;
        const drawerShift = typeof window !== "undefined" && window.innerWidth >= 900 ? 2.4 : 0;
        const target = new THREE.Vector3(px + drawerShift, 0.2, pz);
        const span = Math.max(plot.bounds.width, plot.bounds.depth);
        const dist = Math.max(12.0, span * 2.55);
        goalTarget.current = target;
        if (viewMode === "top") {
          goalPos.current = new THREE.Vector3(target.x, Math.max(18, dist * 1.6), target.z + 0.02);
        } else {
          goalPos.current = new THREE.Vector3(target.x - 1.5, dist * 0.72, target.z + dist * 0.96);
        }
      }
    } else if (cameraCommand.type === "focusPoint") {
      goalTarget.current = new THREE.Vector3(...cameraCommand.target);
      goalPos.current = new THREE.Vector3(
        cameraCommand.target[0] + cameraCommand.offset[0],
        cameraCommand.target[1] + cameraCommand.offset[1],
        cameraCommand.target[2] + cameraCommand.offset[2]
      );
    }
  }, [cameraCommand, camera, viewMode, size.width, size.height]);

  useFrame((_, delta) => {
    const ctrl = controlsRef.current;
    if (!ctrl || isCarVisiting) return;

    if (goalPos.current && goalTarget.current) {
      const t = 1 - Math.exp(-5.5 * Math.min(delta, 0.05));
      camera.position.lerp(goalPos.current, t);
      ctrl.target.lerp(goalTarget.current, t);
      if (
        camera.position.distanceTo(goalPos.current) < 0.08 &&
        ctrl.target.distanceTo(goalTarget.current) < 0.08
      ) {
        camera.position.copy(goalPos.current);
        ctrl.target.copy(goalTarget.current);
        goalPos.current = null;
        goalTarget.current = null;
      }
      ctrl.update();
    } else if (isTouring) {
      const offset = new THREE.Vector3().subVectors(camera.position, ctrl.target);
      offset.applyAxisAngle(THREE.Object3D.DEFAULT_UP, delta * 0.16);
      camera.position.copy(ctrl.target).add(offset);
      ctrl.update();
    }

    const az = ctrl.getAzimuthalAngle();
    const deg = (az * 180) / Math.PI;
    if (Math.abs(deg - lastCompass.current) > 0.7) {
      lastCompass.current = deg;
      setCompassDeg(deg);
    }
  });

  return (
    <OrbitControls
      ref={controlsRef}
      makeDefault
      enabled={!isCarVisiting}
      target={[2.0, 0, 0.5]}
      enableDamping
      dampingFactor={0.075}
      minDistance={7.5}
      maxDistance={240}
      maxPolarAngle={viewMode === "top" ? 0.08 : Math.PI * 0.465}
      minPolarAngle={0.02}
      enableRotate={viewMode !== "top"}
      panSpeed={1.1}
      zoomSpeed={1.05}
      onStart={() => {
        goalPos.current = null;
        goalTarget.current = null;
        if (isTouring) setTouring(false);
      }}
    />
  );
}

function ExposureController({ exposure }: { exposure: number }) {
  const { gl } = useThree();
  useEffect(() => {
    gl.toneMappingExposure = exposure;
  }, [gl, exposure]);
  return null;
}

function SceneReadySignal() {
  const setSceneReady = useMahendraStore((s) => s.setSceneReady);
  const fired = useRef(false);
  useFrame(() => {
    if (!fired.current) {
      fired.current = true;
      setTimeout(() => setSceneReady(true), 120);
    }
  });
  return null;
}

function InnerWorld() {
  const sunHour = useMahendraStore((s) => s.sunHour);
  const groundStyle = useMahendraStore((s) => s.groundStyle);
  const showTreesAndPoles = useMahendraStore((s) => s.showTreesAndPoles);
  const showTraffic = useMahendraStore((s) => s.showTraffic);
  const statuses = useMahendraStore((s) => s.statuses);
  const localOverrides = useMahendraStore((s) => s.localOverrides);
  const selectPlot = useMahendraStore((s) => s.selectPlot);

  const lighting = useMemo(() => computeLightingState(sunHour), [sunHour]);

  const { availableIds, soldCount } = useMemo(() => {
    const avail: string[] = [];
    let sold = 0;
    for (const p of MAHENDRA_PLOTS) {
      if (getEffectivePlotStatus(p.id, statuses, localOverrides) === "available") {
        avail.push(p.id);
      } else {
        sold++;
      }
    }
    return { availableIds: avail, soldCount: sold };
  }, [statuses, localOverrides]);

  const bgColor = groundStyle === "maquette" ? lighting.maquetteBg : lighting.fogColor;

  return (
    <>
      <ExposureController exposure={lighting.exposure} />
      <SceneReadySignal />

      <color attach="background" args={[bgColor]} />
      <fog
        attach="fog"
        args={[
          bgColor,
          groundStyle === "maquette" ? 150 : lighting.fogNear,
          groundStyle === "maquette" ? 300 : lighting.fogFar,
        ]}
      />

      <SkyDome lighting={lighting} visible={groundStyle !== "maquette"} />

      <Environment resolution={256} frames={1} environmentIntensity={lighting.envIntensity}>
        <Lightformer
          form="ring"
          intensity={1.6}
          color="#b8d9ff"
          position={[0, 14, 0]}
          rotation={[Math.PI / 2, 0, 0]}
          scale={28}
        />
        <Lightformer
          form="circle"
          intensity={2.8}
          color="#fff4d6"
          position={[18, 12, 16]}
          scale={10}
        />
        <Lightformer
          form="rect"
          intensity={0.75}
          color="#7f9b6e"
          position={[0, -8, 0]}
          rotation={[-Math.PI / 2, 0, 0]}
          scale={[40, 40, 1]}
        />
      </Environment>

      <ambientLight intensity={lighting.ambientIntensity} />
      <hemisphereLight args={[lighting.hemiSky, lighting.hemiGround, lighting.hemiIntensity]} />

      <directionalLight
        position={lighting.sunPos}
        color={lighting.sunColor}
        intensity={lighting.sunIntensity}
        castShadow
        shadow-mapSize={[4096, 4096]}
        shadow-camera-left={-64}
        shadow-camera-right={68}
        shadow-camera-top={42}
        shadow-camera-bottom={-42}
        shadow-camera-near={10}
        shadow-camera-far={210}
        shadow-bias={-0.00028}
        shadow-normalBias={0.04}
      />

      <directionalLight
        position={lighting.fillPos}
        color={lighting.fillColor}
        intensity={lighting.fillIntensity}
      />

      <group
        onClick={(e) => {
          if (
            e.object.name === "countryside-terrain" ||
            e.object.name === "satellite-terrain" ||
            e.object.name === "maquette-ground" ||
            e.object.name === "horizon-terrain" ||
            e.object.name.includes("StudioOSM")
          ) {
            selectPlot(null);
          }
        }}
      >
        <TerrainAndWater groundStyle={groundStyle} lighting={lighting} />
      </group>

      <Suspense fallback={null}>
        <RoadsAndDrainage groundStyle={groundStyle} nightFactor={lighting.nightFactor} />
        <TurangiSurroundings groundStyle={groundStyle} nightFactor={lighting.nightFactor} />
        <LandscapedParks nightFactor={lighting.nightFactor} />
        <MahendraEntranceArch nightFactor={lighting.nightFactor} />
        <LiveStatusBillboard
          availableIds={availableIds}
          soldCount={soldCount}
          nightFactor={lighting.nightFactor}
        />

        <PlotsLayer nightFactor={lighting.nightFactor} />

        <FoliageAndTraffic
          showTreesAndPoles={showTreesAndPoles}
          showTraffic={showTraffic}
          groundStyle={groundStyle}
          nightFactor={lighting.nightFactor}
        />

        <CarVisitRig nightFactor={lighting.nightFactor} />
      </Suspense>

      <CameraRig />
    </>
  );
}

export function MahendraScene() {
  return (
    <div className="fixed inset-0 w-full h-full">
      <Canvas
        shadows="percentage"
        dpr={[1, 2]}
        camera={{
          position: [7.5, 68, 98],
          fov: 38,
          near: 0.15,
          far: 700,
        }}
        gl={{
          antialias: true,
          powerPreference: "high-performance",
          toneMapping: THREE.ACESFilmicToneMapping,
          toneMappingExposure: 1.04,
        }}
      >
        <InnerWorld />
      </Canvas>
    </div>
  );
}
