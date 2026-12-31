"use client";

import { useEffect, useMemo, useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import { CAR_VISIT_POINTS, CAR_VISIT_STOPS } from "@/data/mahendraLayout";
import { useMahendraStore } from "@/store/useMahendraStore";
import { carSoundEngine } from "./carAudio";
import {
  buildWorldColliders,
  carManualInput,
  clearManualInput,
  createInitialPhysicsState,
  hasActiveManualInput,
  stepManualCarPhysics,
  stepSuspension,
  updateGearAndRpm,
  type CarPhysicsState,
} from "./carPhysics";

const _pos = new THREE.Vector3();
const _ahead = new THREE.Vector3();
const _lookTarget = new THREE.Vector3();
const _up = new THREE.Vector3(0, 1, 0);
const _right = new THREE.Vector3();
const _forward = new THREE.Vector3();

const STOP_WAYPOINT_INDICES = [0, 4, 6, 9, 20, 29, 38, 47, 55, 58];
const SPARK_COUNT = 18;
const SMOKE_COUNT = 28;
const DEFAULT_SCENE_FOV = 38;

function buildSculptedSuvGeo(): THREE.ExtrudeGeometry {
  const s = new THREE.Shape();
  s.moveTo(-0.68, 0.12);
  s.lineTo(0.68, 0.12);
  s.quadraticCurveTo(0.73, 0.16, 0.72, 0.26);
  s.quadraticCurveTo(0.69, 0.34, 0.56, 0.36);
  s.lineTo(0.3, 0.38);
  s.quadraticCurveTo(0.18, 0.56, 0.08, 0.59);
  s.lineTo(-0.46, 0.59);
  s.quadraticCurveTo(-0.6, 0.56, -0.66, 0.38);
  s.lineTo(-0.7, 0.18);
  s.closePath();

  const geo = new THREE.ExtrudeGeometry(s, {
    depth: 0.56,
    bevelEnabled: true,
    bevelThickness: 0.045,
    bevelSize: 0.028,
    bevelSegments: 3,
    curveSegments: 10,
  });
  geo.translate(0, 0, -0.28);
  geo.rotateY(Math.PI / 2);
  return geo;
}

interface ParticleState {
  active: boolean;
  life: number;
  maxLife: number;
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  size: number;
}

/**
 * Dual-Mode Real-Game SUV Driver Rig:
 * - Dynamic Speed-Warp Camera FOV (Free Fire / arcade racer sensation)
 * - Auto Tour (drives Twin-Gate Arch + all lanes with live Speed-Breaker bounce + engine/thump sound)
 * - Free Drive Game (WASD / Arrows / Space Drift / Shift Nitro / H Horn / R Reset)
 * - Twin Nitro Flames, Drift/Off-Road Tire Smoke, Brake & Reverse Lamps, Crash Spark Bursts
 */
export function CarVisitRig({ nightFactor }: { nightFactor: number }) {
  const { camera, gl } = useThree();

  const isCarVisiting = useMahendraStore((s) => s.isCarVisiting);
  const carVisitPaused = useMahendraStore((s) => s.carVisitPaused);
  const carVisitSpeed = useMahendraStore((s) => s.carVisitSpeed);
  const carCameraMode = useMahendraStore((s) => s.carCameraMode);
  const carDriveMode = useMahendraStore((s) => s.carDriveMode);
  const carJumpTarget = useMahendraStore((s) => s.carJumpTarget);
  const carResetNonce = useMahendraStore((s) => s.carResetNonce);
  const villaPlotIds = useMahendraStore((s) => s.villaPreviewPlotIds);

  const setCarTelemetry = useMahendraStore((s) => s.setCarTelemetry);
  const setCarVisitPaused = useMahendraStore((s) => s.setCarVisitPaused);
  const setCarDriveMode = useMahendraStore((s) => s.setCarDriveMode);
  const setCarCameraMode = useMahendraStore((s) => s.setCarCameraMode);
  const setCarPhysicsHud = useMahendraStore((s) => s.setCarPhysicsHud);
  const triggerCarImpact = useMahendraStore((s) => s.triggerCarImpact);
  const triggerCarReset = useMahendraStore((s) => s.triggerCarReset);

  const carGroupRef = useRef<THREE.Group>(null);
  const chassisRef = useRef<THREE.Group>(null);
  const wheelFLPivot = useRef<THREE.Group>(null);
  const wheelFRPivot = useRef<THREE.Group>(null);
  const wheelMeshes = useRef<Array<THREE.Group | null>>([]);
  const povHoodRef = useRef<THREE.Group>(null);
  const nitroFlamesRef = useRef<THREE.Group>(null);
  const tailMatRef = useRef<THREE.MeshBasicMaterial>(null);
  const revLampsRef = useRef<THREE.Group>(null);
  const sparkMeshRef = useRef<THREE.InstancedMesh>(null);
  const smokeMeshRef = useRef<THREE.InstancedMesh>(null);

  const progressRef = useRef(0);
  const lastReportedProgress = useRef(-1);
  const lastStopIdx = useRef(-1);
  const lastHudClock = useRef(0);
  const lastImpactHudClock = useRef(0);
  const lastSmokeSpawnClock = useRef(0);
  const smokeCursor = useRef(0);
  const handledJumpNonce = useRef(0);
  const handledResetNonce = useRef(0);

  const physRef = useRef<CarPhysicsState>(createInitialPhysicsState(0, 0, 0));
  const colliders = useMemo(() => buildWorldColliders(villaPlotIds), [villaPlotIds]);

  const lookYawOffset = useRef(0);
  const lookPitchOffset = useRef(0);
  const isDragging = useRef(false);
  const lastPointer = useRef<{ x: number; y: number }>({ x: 0, y: 0 });
  const prevWasVisiting = useRef(false);

  const suvGeo = useMemo(() => buildSculptedSuvGeo(), []);

  const sparks = useRef<ParticleState[]>(
    Array.from({ length: SPARK_COUNT }, () => ({
      active: false,
      life: 0,
      maxLife: 0.5,
      x: 0,
      y: -50,
      z: 0,
      vx: 0,
      vy: 0,
      vz: 0,
      size: 0.08,
    }))
  );
  const smokes = useRef<ParticleState[]>(
    Array.from({ length: SMOKE_COUNT }, () => ({
      active: false,
      life: 0,
      maxLife: 0.7,
      x: 0,
      y: -50,
      z: 0,
      vx: 0,
      vy: 0,
      vz: 0,
      size: 0.16,
    }))
  );
  const pDummy = useMemo(() => new THREE.Object3D(), []);

  const { curve, totalLen, stopProgresses } = useMemo(() => {
    const pts = CAR_VISIT_POINTS.map(([x, z]) => new THREE.Vector3(x, 0.1, z));
    const c = new THREE.CatmullRomCurve3(pts, false, "centripetal", 0.5);
    const len = c.getLength();

    const cumDist: number[] = [0];
    for (let i = 1; i < pts.length; i++) {
      cumDist.push(cumDist[i - 1] + pts[i].distanceTo(pts[i - 1]));
    }
    const totalChord = cumDist[cumDist.length - 1] || 1;
    const stops = STOP_WAYPOINT_INDICES.map((wIdx) =>
      THREE.MathUtils.clamp((cumDist[wIdx] ?? 0) / totalChord, 0, 0.995)
    );
    return { curve: c, totalLen: len, stopProgresses: stops };
  }, []);

  useEffect(() => {
    stopProgresses.forEach((p, i) => {
      if (CAR_VISIT_STOPS[i]) CAR_VISIT_STOPS[i].progress = p;
    });
  }, [stopProgresses]);

  const syncPhysicsToProgress = (u: number) => {
    const cl = THREE.MathUtils.clamp(u, 0, 0.999);
    curve.getPointAt(cl, _pos);
    curve.getPointAt(Math.min(0.9995, cl + 0.006), _ahead);
    const yaw = Math.atan2(_ahead.x - _pos.x, _ahead.z - _pos.z);
    progressRef.current = cl;
    physRef.current = createInitialPhysicsState(_pos.x, _pos.z, yaw);
  };

  useEffect(() => {
    if (isCarVisiting) {
      carSoundEngine.unlock();
      carSoundEngine.setActive(true);
      if (!prevWasVisiting.current) {
        syncPhysicsToProgress(carJumpTarget?.progress ?? 0);
      }
    } else {
      carSoundEngine.setActive(false);
      // Restore default architectural FOV when exiting Car Visit!
      if ("fov" in camera) {
        const persp = camera as THREE.PerspectiveCamera;
        if (Math.abs(persp.fov - DEFAULT_SCENE_FOV) > 0.1) {
          persp.fov = DEFAULT_SCENE_FOV;
          persp.updateProjectionMatrix();
        }
      }
    }
    prevWasVisiting.current = isCarVisiting;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isCarVisiting]);

  useEffect(() => {
    if (!carJumpTarget || carJumpTarget.nonce === handledJumpNonce.current) return;
    handledJumpNonce.current = carJumpTarget.nonce;
    syncPhysicsToProgress(carJumpTarget.progress);
    lookYawOffset.current = 0;
    lookPitchOffset.current = 0;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [carJumpTarget]);

  useEffect(() => {
    if (carResetNonce === handledResetNonce.current) return;
    handledResetNonce.current = carResetNonce;
    progressRef.current = stopProgresses[1] ?? 0.06;
    syncPhysicsToProgress(progressRef.current);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [carResetNonce]);

  // Keyboard listener for Free-Fire-style manual driving & sound unlock
  useEffect(() => {
    if (!isCarVisiting) {
      clearManualInput();
      return;
    }

    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA") return;

      carSoundEngine.unlock();
      let driveKey = false;
      switch (e.code) {
        case "KeyW":
        case "ArrowUp":
          carManualInput.forward = true;
          driveKey = true;
          break;
        case "KeyS":
        case "ArrowDown":
          carManualInput.backward = true;
          driveKey = true;
          break;
        case "KeyA":
        case "ArrowLeft":
          carManualInput.left = true;
          driveKey = true;
          break;
        case "KeyD":
        case "ArrowRight":
          carManualInput.right = true;
          driveKey = true;
          break;
        case "Space":
          carManualInput.brake = true;
          e.preventDefault();
          break;
        case "ShiftLeft":
        case "ShiftRight":
          carManualInput.boost = true;
          break;
        case "KeyH":
          carManualInput.horn = true;
          carSoundEngine.setHorn(true);
          break;
        case "KeyR":
          triggerCarReset();
          break;
        case "KeyC":
        case "KeyV": {
          const curCam = useMahendraStore.getState().carCameraMode;
          setCarCameraMode(curCam === "pov" ? "chase" : "pov");
          break;
        }
      }
      if (driveKey) {
        if (e.code.startsWith("Arrow")) e.preventDefault();
        if (useMahendraStore.getState().carDriveMode === "auto") {
          setCarDriveMode("manual");
        }
      }
    };

    const onKeyUp = (e: KeyboardEvent) => {
      switch (e.code) {
        case "KeyW":
        case "ArrowUp":
          carManualInput.forward = false;
          break;
        case "KeyS":
        case "ArrowDown":
          carManualInput.backward = false;
          break;
        case "KeyA":
        case "ArrowLeft":
          carManualInput.left = false;
          break;
        case "KeyD":
        case "ArrowRight":
          carManualInput.right = false;
          break;
        case "Space":
          carManualInput.brake = false;
          break;
        case "ShiftLeft":
        case "ShiftRight":
          carManualInput.boost = false;
          break;
        case "KeyH":
          carManualInput.horn = false;
          carSoundEngine.setHorn(false);
          break;
      }
    };

    const onBlur = () => {
      clearManualInput();
      carSoundEngine.setHorn(false);
    };

    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("keyup", onKeyUp);
    window.addEventListener("blur", onBlur);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("keyup", onKeyUp);
      window.removeEventListener("blur", onBlur);
      clearManualInput();
      carSoundEngine.setHorn(false);
    };
  }, [isCarVisiting, setCarCameraMode, setCarDriveMode, triggerCarReset]);

  useEffect(() => {
    if (!isCarVisiting) {
      lookYawOffset.current = 0;
      lookPitchOffset.current = 0;
      return;
    }
    const dom = gl.domElement;
    const onDown = (e: PointerEvent) => {
      carSoundEngine.unlock();
      isDragging.current = true;
      lastPointer.current = { x: e.clientX, y: e.clientY };
    };
    const onMove = (e: PointerEvent) => {
      if (!isDragging.current) return;
      const dx = e.clientX - lastPointer.current.x;
      const dy = e.clientY - lastPointer.current.y;
      lastPointer.current = { x: e.clientX, y: e.clientY };
      lookYawOffset.current = THREE.MathUtils.clamp(lookYawOffset.current - dx * 0.0048, -1.5, 1.5);
      lookPitchOffset.current = THREE.MathUtils.clamp(lookPitchOffset.current - dy * 0.003, -0.25, 0.45);
    };
    const onUp = () => {
      isDragging.current = false;
    };
    dom.addEventListener("pointerdown", onDown);
    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
    return () => {
      dom.removeEventListener("pointerdown", onDown);
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
    };
  }, [isCarVisiting, gl.domElement]);

  const spawnImpactSparks = (ix: number, iz: number, intensity: number) => {
    const list = sparks.current;
    for (let i = 0; i < SPARK_COUNT; i++) {
      const a = (i / SPARK_COUNT) * Math.PI * 2 + Math.random() * 0.4;
      const spd = (2.2 + Math.random() * 4.4) * (0.5 + intensity);
      list[i] = {
        active: true,
        life: 0,
        maxLife: 0.38 + Math.random() * 0.25,
        x: ix,
        y: 0.28 + Math.random() * 0.22,
        z: iz,
        vx: Math.cos(a) * spd,
        vy: 1.8 + Math.random() * 2.8 * (0.5 + intensity),
        vz: Math.sin(a) * spd,
        size: i % 2 === 0 ? 0.065 : 0.14,
      };
    }
  };

  const spawnTireSmoke = (wx: number, wy: number, wz: number, vx: number, vz: number, big: boolean) => {
    const p = smokes.current[smokeCursor.current % SMOKE_COUNT];
    smokeCursor.current++;
    p.active = true;
    p.life = 0;
    p.maxLife = big ? 0.72 : 0.52;
    p.x = wx + (Math.random() - 0.5) * 0.08;
    p.y = wy + 0.08;
    p.z = wz + (Math.random() - 0.5) * 0.08;
    p.vx = vx * 0.25 + (Math.random() - 0.5) * 0.55;
    p.vy = 0.45 + Math.random() * 0.55;
    p.vz = vz * 0.25 + (Math.random() - 0.5) * 0.55;
    p.size = big ? 0.24 : 0.16;
  };

  useFrame(({ clock }, delta) => {
    if (!isCarVisiting) return;

    const dt = Math.min(delta, 0.045);
    const now = clock.elapsedTime;
    const s = physRef.current;

    if (carDriveMode === "auto" && hasActiveManualInput()) {
      carSoundEngine.unlock();
      setCarDriveMode("manual");
    }

    let nearestProgress = progressRef.current;
    let boostActive = false;
    let skidAmount = 0;

    if (carDriveMode === "auto") {
      if (!carVisitPaused) {
        const step = (dt * 2.6 * carVisitSpeed) / Math.max(1, totalLen);
        progressRef.current += step;
        if (progressRef.current >= 1) {
          progressRef.current = 0.999;
          setCarVisitPaused(true);
        }
      }

      const u = THREE.MathUtils.clamp(progressRef.current, 0, 0.999);
      curve.getPointAt(u, _pos);
      curve.getPointAt(Math.min(0.9995, u + 0.006), _ahead);
      const nextU = Math.min(0.9995, u + 0.016);
      const further = curve.getPointAt(nextU);

      const yaw = Math.atan2(_ahead.x - _pos.x, _ahead.z - _pos.z);
      const furtherYaw = Math.atan2(further.x - _ahead.x, further.z - _ahead.z);
      let dYaw = furtherYaw - yaw;
      while (dYaw > Math.PI) dYaw -= Math.PI * 2;
      while (dYaw < -Math.PI) dYaw += Math.PI * 2;

      s.x = _pos.x;
      s.z = _pos.z;
      s.heading = yaw;
      s.speedSigned = carVisitPaused ? 0 : 2.6 * carVisitSpeed;
      s.vx = Math.sin(yaw) * s.speedSigned;
      s.vz = Math.cos(yaw) * s.speedSigned;
      s.steerAngle += (THREE.MathUtils.clamp(dYaw * 2.4, -0.5, 0.5) - s.steerAngle) * Math.min(1, dt * 8);
      s.wheelSpin += (s.speedSigned / 0.145) * dt;

      const susp = stepSuspension(s, dt, dYaw * s.speedSigned * 2.2, 0);
      updateGearAndRpm(s, Math.abs(s.speedSigned), !carVisitPaused, false, dt);

      if (susp.frontBump > 0) carSoundEngine.playSpeedBreakerThump("front", susp.frontBump);
      if (susp.rearBump > 0) carSoundEngine.playSpeedBreakerThump("rear", susp.rearBump);

      carSoundEngine.updateTelemetry({
        rpmNorm: s.rpmNorm,
        throttleNorm: carVisitPaused ? 0 : 0.42,
        speedRatio: Math.min(1, Math.abs(s.speedSigned) / 14),
        boostActive: false,
        skidAmount: 0,
        offRoad: susp.offRoad,
        paused: carVisitPaused,
      });

      nearestProgress = u;
    } else {
      const res = stepManualCarPhysics(s, carManualInput, dt, colliders);
      boostActive = res.boostActive;
      skidAmount = res.skidAmount;

      if (res.frontBump > 0) carSoundEngine.playSpeedBreakerThump("front", res.frontBump);
      if (res.rearBump > 0) carSoundEngine.playSpeedBreakerThump("rear", res.rearBump);
      if (res.gearShifted) carSoundEngine.playGearShift();

      if (res.hit && res.hit.intensity > 0.12) {
        spawnImpactSparks(res.hit.x, res.hit.z, res.hit.intensity);
        carSoundEngine.playCrash(res.hit.intensity);
        if (now - lastImpactHudClock.current > 0.3) {
          lastImpactHudClock.current = now;
          triggerCarImpact(res.hit.label, res.hit.intensity);
        }
      }

      carSoundEngine.updateTelemetry({
        rpmNorm: s.rpmNorm,
        throttleNorm: carManualInput.forward ? 1 : carManualInput.backward ? 0.65 : 0,
        speedRatio: Math.min(1, Math.abs(s.speedSigned) / 15.5),
        boostActive,
        skidAmount,
        offRoad: s.offRoad,
        paused: false,
      });

      // Spawn rear-tire drift smoke & off-road dust
      const absSpd = Math.abs(s.speedSigned);
      const shouldSmoke = skidAmount > 0.18 || (s.offRoad && absSpd > 2.6) || boostActive;
      if (shouldSmoke && now - lastSmokeSpawnClock.current > 0.04) {
        lastSmokeSpawnClock.current = now;
        const fx = Math.sin(s.heading);
        const fz = Math.cos(s.heading);
        const rx = -fz;
        const rz = fx;
        spawnTireSmoke(
          s.x - fx * 0.44 - rx * 0.28,
          s.suspY,
          s.z - fz * 0.44 - rz * 0.28,
          -s.vx,
          -s.vz,
          skidAmount > 0.35
        );
        spawnTireSmoke(
          s.x - fx * 0.44 + rx * 0.28,
          s.suspY,
          s.z - fz * 0.44 + rz * 0.28,
          -s.vx,
          -s.vz,
          skidAmount > 0.35
        );
      }

      let bestDist = Infinity;
      for (let i = 0; i < CAR_VISIT_POINTS.length; i++) {
        const pt = CAR_VISIT_POINTS[i];
        const d2 = (pt[0] - s.x) ** 2 + (pt[1] - s.z) ** 2;
        if (d2 < bestDist) {
          bestDist = d2;
          nearestProgress = i / Math.max(1, CAR_VISIT_POINTS.length - 1);
        }
      }
    }

    // Apply position & heading to Car Outer Group, pitch/roll suspension to Inner Chassis!
    const idleHum = Math.abs(s.speedSigned) < 0.12 ? Math.sin(now * 28) * 0.0014 : 0;
    if (carGroupRef.current) {
      carGroupRef.current.position.set(s.x, s.suspY + idleHum, s.z);
      carGroupRef.current.rotation.set(0, s.heading, 0);
    }
    if (chassisRef.current) {
      chassisRef.current.rotation.set(s.pitch, 0, s.roll);
    }
    if (povHoodRef.current) {
      povHoodRef.current.rotation.set(s.pitch * 0.72, 0, s.roll * 0.7);
    }

    // Toggle Nitro exhaust flames, bright brake lights & white reverse lamps!
    if (nitroFlamesRef.current) {
      nitroFlamesRef.current.visible = boostActive;
      if (boostActive) {
        const fScale = 0.85 + Math.sin(now * 48) * 0.25;
        nitroFlamesRef.current.scale.set(1, 1, fScale);
      }
    }
    if (tailMatRef.current) {
      const braking = carDriveMode === "manual" && (carManualInput.brake || (carManualInput.backward && s.speedSigned > 0.2));
      tailMatRef.current.color.set(braking ? "#ff3838" : "#b91c1c");
    }
    if (revLampsRef.current) {
      revLampsRef.current.visible = s.speedSigned < -0.2;
    }

    // Rotate & steer all 4 physical SUV wheels
    if (wheelFLPivot.current) wheelFLPivot.current.rotation.y = s.steerAngle;
    if (wheelFRPivot.current) wheelFRPivot.current.rotation.y = s.steerAngle;
    for (let i = 0; i < wheelMeshes.current.length; i++) {
      const wm = wheelMeshes.current[i];
      if (wm) wm.rotation.x = s.wheelSpin;
    }

    // Step 3D Crash Sparks
    if (sparkMeshRef.current) {
      const list = sparks.current;
      for (let i = 0; i < SPARK_COUNT; i++) {
        const p = list[i];
        if (!p.active) {
          pDummy.position.set(0, -50, 0);
          pDummy.scale.setScalar(0.001);
          pDummy.updateMatrix();
          sparkMeshRef.current.setMatrixAt(i, pDummy.matrix);
          continue;
        }
        p.life += dt;
        if (p.life >= p.maxLife) {
          p.active = false;
          pDummy.position.set(0, -50, 0);
          pDummy.scale.setScalar(0.001);
          pDummy.updateMatrix();
          sparkMeshRef.current.setMatrixAt(i, pDummy.matrix);
          continue;
        }
        p.vy -= 10.2 * dt;
        p.x += p.vx * dt;
        p.y = Math.max(0.08, p.y + p.vy * dt);
        p.z += p.vz * dt;
        const fade = 1 - p.life / p.maxLife;
        pDummy.position.set(p.x, p.y, p.z);
        pDummy.rotation.set(now * 8 + i, now * 5, i);
        pDummy.scale.setScalar(p.size * fade);
        pDummy.updateMatrix();
        sparkMeshRef.current.setMatrixAt(i, pDummy.matrix);
      }
      sparkMeshRef.current.instanceMatrix.needsUpdate = true;
    }

    // Step 3D Drift Smoke & Tire Dust
    if (smokeMeshRef.current) {
      const sList = smokes.current;
      for (let i = 0; i < SMOKE_COUNT; i++) {
        const p = sList[i];
        if (!p.active) {
          pDummy.position.set(0, -50, 0);
          pDummy.scale.setScalar(0.001);
          pDummy.updateMatrix();
          smokeMeshRef.current.setMatrixAt(i, pDummy.matrix);
          continue;
        }
        p.life += dt;
        if (p.life >= p.maxLife) {
          p.active = false;
          pDummy.position.set(0, -50, 0);
          pDummy.scale.setScalar(0.001);
          pDummy.updateMatrix();
          smokeMeshRef.current.setMatrixAt(i, pDummy.matrix);
          continue;
        }
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.z += p.vz * dt;
        const prog = p.life / p.maxLife;
        const scale = p.size * (0.6 + prog * 1.9) * (1 - prog * 0.65);
        pDummy.position.set(p.x, p.y, p.z);
        pDummy.rotation.set(i, now * 2, i * 0.7);
        pDummy.scale.setScalar(Math.max(0.005, scale));
        pDummy.updateMatrix();
        smokeMeshRef.current.setMatrixAt(i, pDummy.matrix);
      }
      smokeMeshRef.current.instanceMatrix.needsUpdate = true;
    }

    // Dynamic Speed-Warp Game Camera FOV!
    if ("fov" in camera) {
      const persp = camera as THREE.PerspectiveCamera;
      const baseFov = carCameraMode === "pov" ? 56 : 51;
      const speedFovBoost = Math.min(18, Math.abs(s.speedSigned) * 0.85 + (boostActive ? 6.5 : 0));
      const targetFov = baseFov + speedFovBoost;
      if (Math.abs(persp.fov - targetFov) > 0.08) {
        persp.fov += (targetFov - persp.fov) * Math.min(1, dt * 6.5);
        persp.updateProjectionMatrix();
      }
    }

    // Update Camera Rig (Chase SUV or Inside Car POV) with real suspension bob & crash shake!
    _forward.set(Math.sin(s.heading), 0, Math.cos(s.heading));
    _right.crossVectors(_forward, _up).normalize();

    if (!isDragging.current) {
      lookYawOffset.current *= Math.exp(-1.8 * dt);
      lookPitchOffset.current *= Math.exp(-1.8 * dt);
    }

    const shakeX = s.cameraShake > 0.01 ? Math.sin(now * 62) * 0.11 * s.cameraShake : 0;
    const shakeY = s.cameraShake > 0.01 ? Math.cos(now * 78) * 0.095 * s.cameraShake : 0;

    if (carCameraMode === "pov") {
      const eyePos = new THREE.Vector3(s.x, s.suspY + 0.6 + shakeY, s.z)
        .addScaledVector(_right, 0.08 + shakeX)
        .addScaledVector(_forward, -0.16);

      const lookDir = _forward.clone().applyAxisAngle(_up, lookYawOffset.current);
      const pitchLookOffset = -s.pitch * 5.2 + lookPitchOffset.current * 2.5;
      _lookTarget.copy(eyePos).addScaledVector(lookDir, 7.5);
      _lookTarget.y = s.suspY + 0.54 + pitchLookOffset;

      camera.position.lerp(eyePos, 1 - Math.exp(-20 * dt));
      camera.lookAt(_lookTarget);
    } else {
      const chaseDir = _forward.clone().applyAxisAngle(_up, lookYawOffset.current * 0.85);
      const speedPullback = Math.min(0.95, Math.abs(s.speedSigned) * 0.055 + (boostActive ? 0.35 : 0));
      const camGoal = new THREE.Vector3(
        s.x + shakeX,
        s.suspY + 1.56 + speedPullback * 0.25 + lookPitchOffset.current * 1.4 + shakeY,
        s.z
      ).addScaledVector(chaseDir, -(3.7 + speedPullback));

      _lookTarget.set(s.x, s.suspY + 0.45, s.z).addScaledVector(_forward, 3.6);
      camera.position.lerp(camGoal, 1 - Math.exp(-11 * dt));
      camera.lookAt(_lookTarget);
    }

    // Telemetry + HUD sync
    let activeIdx = 0;
    for (let i = 0; i < stopProgresses.length; i++) {
      if (nearestProgress >= stopProgresses[i] - 0.01) activeIdx = i;
    }
    if (
      Math.abs(nearestProgress - lastReportedProgress.current) > 0.008 ||
      activeIdx !== lastStopIdx.current
    ) {
      lastReportedProgress.current = nearestProgress;
      lastStopIdx.current = activeIdx;
      setCarTelemetry(nearestProgress, activeIdx);
    }

    if (now - lastHudClock.current > 0.065) {
      lastHudClock.current = now;
      const kmh = Math.round(Math.abs(s.speedSigned) * 6.8);
      const gear: "P" | "R" | "1" | "2" | "3" | "4" =
        s.speedSigned < -0.25
          ? "R"
          : kmh < 1 && carDriveMode === "auto" && carVisitPaused
            ? "P"
            : (`${s.gear}` as "1" | "2" | "3" | "4");
      const hdgDeg = Math.round(((s.heading * 180) / Math.PI + 360) % 360);
      setCarPhysicsHud(kmh, gear, s.rpmNorm, Math.round(s.nitro), [s.x, s.z], hdgDeg);
    }
  });

  if (!isCarVisiting) return null;

  return (
    <>
      {/* World-Space Crash Spark & Concrete Debris Burst */}
      <instancedMesh ref={sparkMeshRef} args={[undefined, undefined, SPARK_COUNT]} frustumCulled={false}>
        <dodecahedronGeometry args={[1, 0]} />
        <meshStandardMaterial
          color="#fbbf24"
          emissive="#f97316"
          emissiveIntensity={2.0}
          roughness={0.4}
          toneMapped={false}
        />
      </instancedMesh>

      {/* World-Space Tire Drift Smoke & Off-Road Dust Puffs */}
      <instancedMesh ref={smokeMeshRef} args={[undefined, undefined, SMOKE_COUNT]} frustumCulled={false}>
        <dodecahedronGeometry args={[1, 1]} />
        <meshStandardMaterial
          color="#cbd5e1"
          transparent
          opacity={0.42}
          roughness={0.95}
          depthWrite={false}
        />
      </instancedMesh>

      <group ref={carGroupRef}>
        {carCameraMode === "pov" ? (
          <group ref={povHoodRef}>
            <mesh position={[0, 0.25, 0.66]} rotation={[0.06, 0, 0]}>
              <boxGeometry args={[0.68, 0.04, 0.56]} />
              <meshPhysicalMaterial color="#dce2ea" metalness={0.55} roughness={0.22} clearcoat={0.9} />
            </mesh>
            <mesh position={[0, 0.275, 0.66]} rotation={[0.06, 0, 0]}>
              <boxGeometry args={[0.025, 0.01, 0.52]} />
              <meshStandardMaterial color="#b6c0cc" metalness={0.6} roughness={0.25} />
            </mesh>
            {[-0.36, 0.36].map((mx, i) => (
              <mesh key={i} position={[mx, 0.32, 0.34]}>
                <boxGeometry args={[0.065, 0.036, 0.04]} />
                <meshPhysicalMaterial color="#dce2ea" metalness={0.5} roughness={0.25} />
              </mesh>
            ))}
            {nightFactor > 0.1 && (
              <mesh position={[0, 0.03, 3.2]} rotation={[-Math.PI / 2, 0, 0]}>
                <planeGeometry args={[2.2, 4.4]} />
                <meshBasicMaterial color="#fff3c4" transparent opacity={nightFactor * 0.35} depthWrite={false} />
              </mesh>
            )}
          </group>
        ) : (
          <group ref={chassisRef}>
            {/* Pearl White Metallic Main Body Shell */}
            <mesh geometry={suvGeo} castShadow>
              <meshPhysicalMaterial color="#f8fafc" metalness={0.48} roughness={0.18} clearcoat={0.96} />
            </mesh>
            {/* Piano-Black Wraparound Cabin Greenhouse & Floating Roof */}
            <mesh position={[0, 0.49, -0.14]} castShadow>
              <boxGeometry args={[0.575, 0.17, 0.76]} />
              <meshPhysicalMaterial color="#0f172a" metalness={0.6} roughness={0.08} clearcoat={1} />
            </mesh>
            {/* Brushed Aluminum Roof Rails & Shark-Fin Antenna */}
            {[-0.22, 0.22].map((rx, i) => (
              <mesh key={`rr${i}`} position={[rx, 0.615, -0.18]}>
                <boxGeometry args={[0.032, 0.03, 0.68]} />
                <meshStandardMaterial color="#cbd5e1" metalness={0.85} roughness={0.22} />
              </mesh>
            ))}
            <mesh position={[0, 0.625, -0.44]}>
              <boxGeometry args={[0.03, 0.055, 0.09]} />
              <meshStandardMaterial color="#0f172a" roughness={0.3} />
            </mesh>
            {/* Rear Rooftop Spoiler */}
            <mesh position={[0, 0.59, -0.62]} rotation={[0.12, 0, 0]}>
              <boxGeometry args={[0.56, 0.03, 0.14]} />
              <meshPhysicalMaterial color="#0f172a" metalness={0.5} roughness={0.2} clearcoat={0.9} />
            </mesh>
            {/* Dual Silver Side-Step Running Boards */}
            {[-0.31, 0.31].map((sx, i) => (
              <mesh key={`ss${i}`} position={[sx, 0.14, 0.0]}>
                <boxGeometry args={[0.06, 0.03, 0.76]} />
                <meshStandardMaterial color="#94a3b8" metalness={0.8} roughness={0.3} />
              </mesh>
            ))}
            {/* Side ORVM Wing Mirrors */}
            {[-0.33, 0.33].map((mx, i) => (
              <mesh key={`orvm${i}`} position={[mx, 0.42, 0.24]}>
                <boxGeometry args={[0.085, 0.048, 0.06]} />
                <meshPhysicalMaterial color="#0f172a" metalness={0.45} roughness={0.2} />
              </mesh>
            ))}
            {/* Chrome Front Mesh Grille + Bright LED DRL Headlight Projectors + Silver Skidplate */}
            <mesh position={[0, 0.26, 0.715]}>
              <boxGeometry args={[0.38, 0.11, 0.03]} />
              <meshStandardMaterial color="#1e293b" metalness={0.75} roughness={0.25} />
            </mesh>
            <mesh position={[0, 0.27, 0.728]}>
              <boxGeometry args={[0.4, 0.025, 0.015]} />
              <meshStandardMaterial color="#e2e8f0" metalness={0.92} roughness={0.14} />
            </mesh>
            {[-0.22, 0.22].map((hx, i) => (
              <mesh key={`hl${i}`} position={[hx, 0.28, 0.718]}>
                <boxGeometry args={[0.12, 0.055, 0.025]} />
                <meshStandardMaterial
                  color="#ffffff"
                  emissive="#e0f2fe"
                  emissiveIntensity={1.6 + nightFactor * 2.5}
                  toneMapped={false}
                />
              </mesh>
            ))}
            {/* Rear Silver Diffuser Plate & Dual Chrome Exhaust Pipes */}
            <mesh position={[0, 0.15, -0.71]}>
              <boxGeometry args={[0.46, 0.07, 0.03]} />
              <meshStandardMaterial color="#94a3b8" metalness={0.78} roughness={0.28} />
            </mesh>
            {[-0.18, 0.18].map((ex, i) => (
              <mesh key={`ex${i}`} position={[ex, 0.16, -0.73]} rotation={[Math.PI / 2, 0, 0]}>
                <cylinderGeometry args={[0.028, 0.028, 0.08, 8]} />
                <meshStandardMaterial color="#e2e8f0" metalness={0.92} roughness={0.15} />
              </mesh>
            ))}

            {[
              { wx: -0.3, wz: 0.44, refPivot: wheelFLPivot, idx: 0 },
              { wx: 0.3, wz: 0.44, refPivot: wheelFRPivot, idx: 1 },
              { wx: -0.3, wz: -0.44, refPivot: null, idx: 2 },
              { wx: 0.3, wz: -0.44, refPivot: null, idx: 3 },
            ].map((w) => (
              <group key={w.idx} position={[w.wx, 0.135, w.wz]} ref={w.refPivot ?? undefined}>
                <group
                  ref={(el) => {
                    wheelMeshes.current[w.idx] = el;
                  }}
                >
                  <mesh rotation={[0, 0, Math.PI / 2]}>
                    <cylinderGeometry args={[0.135, 0.135, 0.095, 14]} />
                    <meshStandardMaterial color="#16191f" roughness={0.85} />
                  </mesh>
                  <mesh rotation={[0, 0, Math.PI / 2]}>
                    <cylinderGeometry args={[0.075, 0.075, 0.102, 8]} />
                    <meshStandardMaterial color="#cbd5e1" metalness={0.85} roughness={0.22} />
                  </mesh>
                  <mesh position={[w.wx > 0 ? 0.052 : -0.052, 0, 0]}>
                    <boxGeometry args={[0.01, 0.15, 0.025]} />
                    <meshStandardMaterial color="#334155" />
                  </mesh>
                </group>
              </group>
            ))}

            {/* Dynamic Red LED Brake / Tail Lamps */}
            <mesh position={[0, 0.31, -0.71]}>
              <boxGeometry args={[0.56, 0.055, 0.02]} />
              <meshBasicMaterial ref={tailMatRef} color="#b91c1c" toneMapped={false} />
            </mesh>
            {/* Reverse White Lamps */}
            <group ref={revLampsRef} visible={false}>
              {[-0.2, 0.2].map((rx, i) => (
                <mesh key={i} position={[rx, 0.24, -0.715]}>
                  <boxGeometry args={[0.11, 0.04, 0.02]} />
                  <meshBasicMaterial color="#ffffff" toneMapped={false} />
                </mesh>
              ))}
            </group>

            {/* Twin Blue/Orange Nitro Exhaust Flames */}
            <group ref={nitroFlamesRef} visible={false} position={[0, 0.16, -0.76]}>
              {[-0.18, 0.18].map((ex, i) => (
                <group key={i} position={[ex, 0, 0]}>
                  <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, -0.18]}>
                    <coneGeometry args={[0.055, 0.38, 10]} />
                    <meshBasicMaterial color="#38bdf8" transparent opacity={0.88} toneMapped={false} />
                  </mesh>
                  <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, -0.1]}>
                    <coneGeometry args={[0.032, 0.22, 8]} />
                    <meshBasicMaterial color="#fbbf24" toneMapped={false} />
                  </mesh>
                </group>
              ))}
            </group>

            {nightFactor > 0.1 && (
              <mesh position={[0, 0.03, 2.8]} rotation={[-Math.PI / 2, 0, 0]}>
                <planeGeometry args={[2.0, 4.0]} />
                <meshBasicMaterial color="#fff3c4" transparent opacity={nightFactor * 0.4} depthWrite={false} />
              </mesh>
            )}
          </group>
        )}
      </group>
    </>
  );
}
