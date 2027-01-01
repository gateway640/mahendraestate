import {
  AVENUE_40FT_POLY,
  BILLBOARD_POS,
  BLOCK_CURB_PADS,
  COMPOUND_WALL_POINTS,
  CULVERT_BRIDGE_POS,
  ENTRANCE_ARCH_POS,
  GAZEBO_POS,
  INTERNAL_30FT_ROADS,
  NH216_HIGHWAY_CENTERLINE,
  PLOT_MAP,
  SITE_SURROUNDING_POINTS,
  SPEED_BREAKER_SPECS,
  TREE_PLACEMENTS,
  TURANGI_BUILDINGS,
  TURANGI_LANDMARKS,
  cadToScene,
} from "@/data/mahendraLayout";
import { distToPolyline2D } from "@/data/turangiMapFeatures";
import type { Point2D } from "@/types/plot";

export interface CarManualInput {
  forward: boolean;
  backward: boolean;
  left: boolean;
  right: boolean;
  brake: boolean;
  boost: boolean;
  horn: boolean;
}

// Shared mutable input object updated by keyboard + on-screen Free Drive HUD at 60fps with zero React re-renders
export const carManualInput: CarManualInput = {
  forward: false,
  backward: false,
  left: false,
  right: false,
  brake: false,
  boost: false,
  horn: false,
};

export function hasActiveManualInput(): boolean {
  return (
    carManualInput.forward ||
    carManualInput.backward ||
    carManualInput.left ||
    carManualInput.right ||
    carManualInput.brake ||
    carManualInput.boost
  );
}

export function clearManualInput() {
  carManualInput.forward = false;
  carManualInput.backward = false;
  carManualInput.left = false;
  carManualInput.right = false;
  carManualInput.brake = false;
  carManualInput.boost = false;
  carManualInput.horn = false;
}

export interface CircleCollider {
  kind: "circle";
  x: number;
  z: number;
  r: number;
  label: string;
}

export interface SegmentCollider {
  kind: "segment";
  ax: number;
  az: number;
  bx: number;
  bz: number;
  r: number;
  label: string;
}

export interface OBBCollider {
  kind: "obb";
  cx: number;
  cz: number;
  hw: number;
  hd: number;
  rotY: number;
  label: string;
}

export type WorldCollider = CircleCollider | SegmentCollider | OBBCollider;

function pointInPolygon2D(x: number, z: number, poly: Point2D[]): boolean {
  let inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const xi = poly[i][0];
    const zi = poly[i][1];
    const xj = poly[j][0];
    const zj = poly[j][1];
    const intersect =
      zi > z !== zj > z && x < ((xj - xi) * (z - zi)) / (zj - zi || 1e-9) + xi;
    if (intersect) inside = !inside;
  }
  return inside;
}

/**
 * Exact 3D ground surface height at any world (x, z) including:
 * - Speed breakers (cosine dome matching RoadsAndDrainage meshes millimeter-for-millimeter)
 * - Entrance Culvert Bridge gentle arch deck
 * - Internal 40' Avenue & 30' CC Lanes
 * - Raised Plot & Curb slabs (gives real curb hop in manual Free Drive!)
 * - NH-216 asphalt & rough countryside bund texture
 */
export function sampleRoadElevation(x: number, z: number): {
  y: number;
  onSpeedBreaker: boolean;
  breakerId: string | null;
  offRoad: boolean;
} {
  let y = 0.05; // Base countryside / NH-216 crown
  let onSpeedBreaker = false;
  let breakerId: string | null = null;
  let offRoad = false;

  // Check if inside smooth CC road network or NH-216 highway (across full 1.2km curve!)
  const onAvenue = pointInPolygon2D(x, z, AVENUE_40FT_POLY);
  const onLane = !onAvenue && INTERNAL_30FT_ROADS.some((poly) => pointInPolygon2D(x, z, poly));
  const nearHighway = distToPolyline2D(x, z, NH216_HIGHWAY_CENTERLINE) <= 2.9;
  if (onAvenue || onLane) {
    y = 0.1;
  } else if (nearHighway) {
    y = 0.065;
  } else {
    offRoad = true;
    // Check raised concrete block curb slabs & plots (driving off-road hops the curb!)
    const onCurb = BLOCK_CURB_PADS.some((poly) => pointInPolygon2D(x, z, poly));
    if (onCurb) {
      y = 0.165;
    } else if (x > 34 && x < 45 && Math.abs(z - 12.5) < 4) {
      y = 0.055 + Math.sin(x * 1.4) * Math.cos(z * 1.4) * 0.014;
    } else {
      y = 0.035 + Math.sin(x * 1.15) * Math.cos(z * 1.15) * 0.022;
    }
  }

  // Entrance Culvert Bridge over Existing Drain gentle arch crown
  const [cx, cz] = CULVERT_BRIDGE_POS;
  if (Math.abs(x - cx - 0.35) < 2.25 && Math.abs(z - cz) < 2.15) {
    const t = Math.abs(x - cx - 0.35) / 2.25;
    const arch = Math.cos(t * Math.PI * 0.5) * 0.042;
    y = Math.max(y, 0.1 + arch);
  }

  // Speed Breakers (exact match with SPEED_BREAKER_SPECS geometry)
  for (const sb of SPEED_BREAKER_SPECS) {
    const dx = x - sb.pos[0];
    const dz = z - sb.pos[1];
    // Inverse transform of group rotation [0, sb.rot, 0]
    const cos = Math.cos(sb.rot);
    const sin = Math.sin(sb.rot);
    const lx = dx * cos - dz * sin;
    const lz = dx * sin + dz * cos;
    const halfW = sb.width * 0.5 + 0.08;
    const halfChord = sb.chord * 0.5;
    if (Math.abs(lx) <= halfW && Math.abs(lz) <= halfChord) {
      const h = sb.height * Math.max(0, Math.cos((lz / halfChord) * (Math.PI * 0.5)));
      y = 0.098 + h;
      onSpeedBreaker = true;
      breakerId = sb.id;
      break;
    }
  }

  return { y, onSpeedBreaker, breakerId, offRoad };
}

/**
 * Builds world obstacle colliders matching visible 3D meshes:
 * Compound Wall perimeter, Twin-Gate Arch Pillars & Center Pillar, Guard Cabin,
 * Utility OHT + Transformer Yard, Billboard, Gazebo, Street Trees, Landmarks, Buildings & Villas.
 */
export function buildWorldColliders(villaPlotIds: string[]): WorldCollider[] {
  const cols: WorldCollider[] = [];

  // 1. Precast Compound Wall segments
  for (let i = 0; i < COMPOUND_WALL_POINTS.length - 1; i++) {
    const [ax, az] = COMPOUND_WALL_POINTS[i];
    const [bx, bz] = COMPOUND_WALL_POINTS[i + 1];
    if (Math.hypot(bx - ax, bz - az) > 0.08) {
      cols.push({ kind: "segment", ax, az, bx, bz, r: 0.16, label: "Compound Wall" });
    }
  }

  // 2. Entrance Arch Pillars, Central Twin-Gate Divider Pillar & Guard Cabin (calibrated flush to 40' Avenue!)
  const [archX, archZ] = ENTRANCE_ARCH_POS;
  cols.push({ kind: "obb", cx: archX, cz: archZ - 2.08, hw: 0.44, hd: 0.46, rotY: 0, label: "Entrance Arch Pillar" });
  cols.push({ kind: "obb", cx: archX, cz: archZ + 2.08, hw: 0.44, hd: 0.46, rotY: 0, label: "Entrance Arch Pillar" });
  cols.push({ kind: "circle", x: archX + 0.06, z: archZ, r: 0.2, label: "Twin-Gate Center Pillar" });
  cols.push({ kind: "obb", cx: archX - 0.22, cz: archZ + 2.92, hw: 0.62, hd: 0.58, rotY: 0, label: "Security Guard Cabin" });

  // 3. Utility Zone (OHT & Transformer)
  const [ux, uz] = cadToScene(777, 15);
  cols.push({ kind: "obb", cx: ux, cz: uz, hw: 1.9, hd: 1.4, rotY: 0, label: "Utility OHT & Transformer" });

  // 4. Live Status Billboard & Gazebo
  cols.push({ kind: "circle", x: BILLBOARD_POS[0], z: BILLBOARD_POS[1] - 0.2, r: 1.35, label: "Status Billboard" });
  cols.push({ kind: "circle", x: GAZEBO_POS[0], z: GAZEBO_POS[1], r: 1.45, label: "Visitor Gazebo" });

  // 5. West Children's Park play equipment
  cols.push({ kind: "circle", x: cadToScene(-50, 128)[0], z: cadToScene(-50, 128)[1], r: 0.9, label: "Park Play Equipment" });
  cols.push({ kind: "circle", x: cadToScene(-32, 108)[0], z: cadToScene(-32, 108)[1], r: 0.85, label: "Park Play Equipment" });

  // 6. All trees & coconut palms (trunk radius)
  for (const t of TREE_PLACEMENTS) {
    cols.push({
      kind: "circle",
      x: t.pos[0],
      z: t.pos[1],
      r: t.kind === "coconut" || t.kind === "palmyra" ? 0.24 : 0.22,
      label: t.kind === "coconut" ? "Coconut Palm" : "Avenue Tree",
    });
  }

  // 7. Baptist Community Hall + Sri Satyam Car Care opposite NH-216 + parked silver visitor SUV
  const [bhx, bhz] = SITE_SURROUNDING_POINTS.baptistHall;
  cols.push({
    kind: "obb",
    cx: bhx,
    cz: bhz,
    hw: 2.9,
    hd: 1.8,
    rotY: 0.175,
    label: "Baptist Community Hall",
  });
  const [scx, scz] = SITE_SURROUNDING_POINTS.satyamCarCare;
  cols.push({
    kind: "obb",
    cx: scx,
    cz: scz,
    hw: 3.4,
    hd: 2.1,
    rotY: 0.175,
    label: "Sri Satyam Car Care",
  });
  const [pkx, pkz] = cadToScene(802, 22);
  cols.push({ kind: "circle", x: pkx, z: pkz, r: 0.55, label: "Parked Visitor SUV" });

  // 8. Surrounding Landmarks & Neighborhood Buildings
  for (const lm of TURANGI_LANDMARKS) {
    cols.push({
      kind: "obb",
      cx: lm.pos[0],
      cz: lm.pos[1],
      hw: lm.halfW * 0.85,
      hd: lm.halfD * 0.85,
      rotY: lm.rot,
      label: lm.label,
    });
  }
  for (const b of TURANGI_BUILDINGS) {
    cols.push({
      kind: "obb",
      cx: b.pos[0],
      cz: b.pos[1],
      hw: b.width * 0.54,
      hd: b.depth * 0.54,
      rotY: b.rot,
      label: b.kind === "shed" ? "Roadside Shed" : "Neighborhood House",
    });
  }

  // 9. Placed 3D Houses / Villas inside the estate plots
  for (const pid of villaPlotIds) {
    const plot = PLOT_MAP[pid];
    if (!plot) continue;
    cols.push({
      kind: "obb",
      cx: plot.center[0],
      cz: plot.center[1],
      hw: Math.max(0.75, plot.bounds.width * 0.28),
      hd: Math.max(0.75, plot.bounds.depth * 0.28),
      rotY: 0,
      label: `Plot ${pid} House`,
    });
  }

  return cols;
}

export interface CarPhysicsState {
  x: number;
  z: number;
  heading: number; // Radians, world +Z = 0, +X = PI/2 (matches atan2(fx, fz))
  vx: number;
  vz: number;
  speedSigned: number; // Forward/reverse signed scalar speed (world units / sec)
  steerAngle: number; // Front wheel steer angle (radians)
  wheelSpin: number; // Rolling tire angle
  // Spring-damper suspension state
  suspY: number;
  suspVelY: number;
  pitch: number; // Positive tilts nose down; negative tilts nose up
  pitchVel: number;
  roll: number; // Body lean in corners / asymmetric bumps
  rollVel: number;
  cameraShake: number;
  prevFrontY: number;
  prevRearY: number;
  frontBumpCooldown: number;
  rearBumpCooldown: number;
  nitro: number;
  gear: 1 | 2 | 3 | 4;
  rpmNorm: number;
  lateralSlip: number;
  offRoad: boolean;
}

export function createInitialPhysicsState(x = 0, z = 0, heading = 0): CarPhysicsState {
  const { y, offRoad } = sampleRoadElevation(x, z);
  return {
    x,
    z,
    heading,
    vx: 0,
    vz: 0,
    speedSigned: 0,
    steerAngle: 0,
    wheelSpin: 0,
    suspY: y,
    suspVelY: 0,
    pitch: 0,
    pitchVel: 0,
    roll: 0,
    rollVel: 0,
    cameraShake: 0,
    prevFrontY: y,
    prevRearY: y,
    frontBumpCooldown: 0,
    rearBumpCooldown: 0,
    nitro: 100,
    gear: 1,
    rpmNorm: 0.14,
    lateralSlip: 0,
    offRoad,
  };
}

export interface ImpactEvent {
  x: number;
  z: number;
  intensity: number; // 0..1
  label: string;
}

const CAR_COLLIDER_RADIUS = 0.4;
const WHEELBASE_HALF = 0.42;
const TRACK_HALF = 0.24;

function resolveCollisions(
  x: number,
  z: number,
  vx: number,
  vz: number,
  colliders: WorldCollider[]
): { x: number; z: number; vx: number; vz: number; hit: ImpactEvent | null } {
  let px = x;
  let pz = z;
  let pvx = vx;
  let pvz = vz;
  let strongestHit: ImpactEvent | null = null;

  const applyPush = (nx: number, nz: number, pen: number, label: string) => {
    px += nx * pen;
    pz += nz * pen;
    const vn = pvx * nx + pvz * nz;
    if (vn < -0.15) {
      const impactMag = Math.min(1, Math.abs(vn) / 6.5);
      // Reflect normal velocity with realistic elastic dash restitution + preserve sliding tangent
      const restitution = vn < -1.8 ? 0.45 : 0.22;
      pvx -= (1 + restitution) * vn * nx;
      pvz -= (1 + restitution) * vn * nz;
      pvx *= 0.84;
      pvz *= 0.84;
      if (!strongestHit || impactMag > strongestHit.intensity) {
        strongestHit = {
          x: px - nx * CAR_COLLIDER_RADIUS,
          z: pz - nz * CAR_COLLIDER_RADIUS,
          intensity: impactMag,
          label,
        };
      }
    }
  };

  for (let i = 0; i < colliders.length; i++) {
    const c = colliders[i];
    if (c.kind === "circle") {
      const dx = px - c.x;
      const dz = pz - c.z;
      const minDist = CAR_COLLIDER_RADIUS + c.r;
      const d2 = dx * dx + dz * dz;
      if (d2 < minDist * minDist && d2 > 1e-8) {
        const d = Math.sqrt(d2);
        applyPush(dx / d, dz / d, minDist - d, c.label);
      }
    } else if (c.kind === "segment") {
      const abx = c.bx - c.ax;
      const abz = c.bz - c.az;
      const abLen2 = abx * abx + abz * abz || 1e-6;
      const t = Math.max(0, Math.min(1, ((px - c.ax) * abx + (pz - c.az) * abz) / abLen2));
      const qx = c.ax + t * abx;
      const qz = c.az + t * abz;
      const dx = px - qx;
      const dz = pz - qz;
      const minDist = CAR_COLLIDER_RADIUS + c.r;
      const d2 = dx * dx + dz * dz;
      if (d2 < minDist * minDist && d2 > 1e-8) {
        const d = Math.sqrt(d2);
        applyPush(dx / d, dz / d, minDist - d, c.label);
      }
    } else {
      // OBB in world XZ
      const dx = px - c.cx;
      const dz = pz - c.cz;
      // Quick bounding sphere reject
      const boundR = Math.hypot(c.hw, c.hd) + CAR_COLLIDER_RADIUS;
      if (dx * dx + dz * dz > boundR * boundR) continue;
      const cos = Math.cos(c.rotY);
      const sin = Math.sin(c.rotY);
      const lx = dx * cos - dz * sin;
      const lz = dx * sin + dz * cos;
      const clx = Math.max(-c.hw, Math.min(c.hw, lx));
      const clz = Math.max(-c.hd, Math.min(c.hd, lz));
      const rx = lx - clx;
      const rz = lz - clz;
      const d2 = rx * rx + rz * rz;
      if (d2 < CAR_COLLIDER_RADIUS * CAR_COLLIDER_RADIUS) {
        let lnx = 0;
        let lnz = 0;
        let pen = 0;
        if (d2 > 1e-8) {
          const d = Math.sqrt(d2);
          lnx = rx / d;
          lnz = rz / d;
          pen = CAR_COLLIDER_RADIUS - d;
        } else {
          // Center inside OBB: push out closest face
          const ox = c.hw - Math.abs(lx);
          const oz = c.hd - Math.abs(lz);
          if (ox < oz) {
            lnx = lx >= 0 ? 1 : -1;
            pen = ox + CAR_COLLIDER_RADIUS;
          } else {
            lnz = lz >= 0 ? 1 : -1;
            pen = oz + CAR_COLLIDER_RADIUS;
          }
        }
        // Transform local normal back to world (+rotY)
        const wnx = lnx * cos + lnz * sin;
        const wnz = -lnx * sin + lnz * cos;
        applyPush(wnx, wnz, pen, c.label);
      }
    }
  }

  // Keep car inside drivable world playable region
  const minX = -82;
  const maxX = 112;
  const minZ = -90;
  const maxZ = 82;
  if (px < minX) {
    applyPush(1, 0, minX - px, "Turangi Boundary");
  } else if (px > maxX) {
    applyPush(-1, 0, px - maxX, "Turangi Boundary");
  }
  if (pz < minZ) {
    applyPush(0, 1, minZ - pz, "Turangi Boundary");
  } else if (pz > maxZ) {
    applyPush(0, -1, pz - maxZ, "Turangi Boundary");
  }

  return { x: px, z: pz, vx: pvx, vz: pvz, hit: strongestHit };
}

/**
 * Updates 2-axle damped spring-damper suspension + chassis pitch & roll for ANY car pose.
 * Used in both Auto Tour (so speed breakers physically bounce the car!) and Manual Free Drive!
 */
export function stepSuspension(
  s: CarPhysicsState,
  dt: number,
  lateralAccel = 0,
  longAccel = 0
): { frontBump: number; rearBump: number; offRoad: boolean } {
  const fx = Math.sin(s.heading);
  const fz = Math.cos(s.heading);
  const rx = -fz; // Right vector
  const rz = fx;

  const sFL = sampleRoadElevation(s.x + fx * WHEELBASE_HALF - rx * TRACK_HALF, s.z + fz * WHEELBASE_HALF - rz * TRACK_HALF);
  const sFR = sampleRoadElevation(s.x + fx * WHEELBASE_HALF + rx * TRACK_HALF, s.z + fz * WHEELBASE_HALF + rz * TRACK_HALF);
  const sRL = sampleRoadElevation(s.x - fx * WHEELBASE_HALF - rx * TRACK_HALF, s.z - fz * WHEELBASE_HALF - rz * TRACK_HALF);
  const sRR = sampleRoadElevation(s.x - fx * WHEELBASE_HALF + rx * TRACK_HALF, s.z - fz * WHEELBASE_HALF + rz * TRACK_HALF);

  const frontY = (sFL.y + sFR.y) * 0.5;
  const rearY = (sRL.y + sRR.y) * 0.5;
  const leftY = (sFL.y + sRL.y) * 0.5;
  const rightY = (sFR.y + sRR.y) * 0.5;
  const targetY = (frontY + rearY) * 0.5;

  const absSpeed = Math.abs(s.speedSigned);
  const dFront = frontY - s.prevFrontY;
  const dRear = rearY - s.prevRearY;
  s.prevFrontY = frontY;
  s.prevRearY = rearY;
  s.offRoad = sFL.offRoad || sFR.offRoad;
  s.frontBumpCooldown = Math.max(0, s.frontBumpCooldown - dt);
  s.rearBumpCooldown = Math.max(0, s.rearBumpCooldown - dt);

  let frontBump = 0;
  let rearBump = 0;

  // Dynamic upward kick when front/rear axle strikes a speed breaker or curb at speed!
  if ((sFL.onSpeedBreaker || sFR.onSpeedBreaker || dFront > 0.02) && dFront > 0.01 && absSpeed > 0.7) {
    const kick = Math.min(2.1, dFront * absSpeed * 5.2);
    s.suspVelY += kick * 0.54;
    s.pitchVel -= kick * 1.65;
    if (s.frontBumpCooldown <= 0 && (sFL.onSpeedBreaker || sFR.onSpeedBreaker || dFront > 0.025)) {
      frontBump = Math.max(0.35, Math.min(1, kick * 0.85));
      s.frontBumpCooldown = 0.24;
    }
  }
  if ((sRL.onSpeedBreaker || sRR.onSpeedBreaker || dRear > 0.02) && dRear > 0.01 && absSpeed > 0.7) {
    const kick = Math.min(2.0, dRear * absSpeed * 4.9);
    s.suspVelY += kick * 0.5;
    s.pitchVel += kick * 1.55;
    if (s.rearBumpCooldown <= 0 && (sRL.onSpeedBreaker || sRR.onSpeedBreaker || dRear > 0.025)) {
      rearBump = Math.max(0.35, Math.min(1, kick * 0.8));
      s.rearBumpCooldown = 0.24;
    }
  }

  // Terrain slope target + acceleration squat / brake dive
  const roadPitch = Math.atan2(rearY - frontY, WHEELBASE_HALF * 2);
  const targetPitch = roadPitch + longAccel * 0.0085;

  const roadRoll = Math.atan2(leftY - rightY, TRACK_HALF * 2);
  const targetRoll = roadRoll + Math.max(-0.12, Math.min(0.12, lateralAccel * 0.013));

  // Under-damped spring-damper integration (crisp real car bounce)
  const kY = 170;
  const cY = 14.2;
  const ay = (targetY - s.suspY) * kY - s.suspVelY * cY;
  s.suspVelY += ay * dt;
  s.suspY += s.suspVelY * dt;
  if (s.suspY < targetY - 0.03) {
    s.suspY = targetY - 0.03;
    s.suspVelY = Math.max(0, s.suspVelY * -0.28);
  }

  const kRot = 132;
  const cRot = 12.5;
  const aPitch = (targetPitch - s.pitch) * kRot - s.pitchVel * cRot;
  s.pitchVel += aPitch * dt;
  s.pitch += s.pitchVel * dt;

  const aRoll = (targetRoll - s.roll) * kRot - s.rollVel * cRot;
  s.rollVel += aRoll * dt;
  s.roll += s.rollVel * dt;

  s.cameraShake = Math.max(0, s.cameraShake - dt * 2.5);

  return { frontBump, rearBump, offRoad: s.offRoad };
}

/** Smooth 4-speed automatic gear curve & realistic engine RPM */
export function updateGearAndRpm(s: CarPhysicsState, speedAbs: number, throttle: boolean, boostActive: boolean, dt: number): boolean {
  let targetGear: 1 | 2 | 3 | 4 = 1;
  if (speedAbs > 10.5) targetGear = 4;
  else if (speedAbs > 6.8) targetGear = 3;
  else if (speedAbs > 3.2) targetGear = 2;

  const shifted = targetGear !== s.gear && speedAbs > 1.5;
  s.gear = targetGear;

  const gearRanges: Record<number, [number, number]> = {
    1: [0, 3.8],
    2: [2.4, 7.6],
    3: [5.5, 11.4],
    4: [8.8, 16.2],
  };
  const [gMin, gMax] = gearRanges[s.gear];
  const baseRpm = Math.max(0.14, Math.min(1, (speedAbs - gMin) / (gMax - gMin)));
  const targetRpm = Math.min(1, (throttle ? 0.22 : 0.12) + baseRpm * 0.78 + (boostActive ? 0.14 : 0));
  s.rpmNorm += (targetRpm - s.rpmNorm) * Math.min(1, dt * 8.5);
  return shifted;
}

/**
 * Full Free-Fire-Style Manual Driving Physics Step (WASD / Arrows / Space Handbrake / Shift Nitro Boost)
 */
export function stepManualCarPhysics(
  s: CarPhysicsState,
  input: CarManualInput,
  dt: number,
  colliders: WorldCollider[]
): {
  hit: ImpactEvent | null;
  frontBump: number;
  rearBump: number;
  boostActive: boolean;
  gearShifted: boolean;
  skidAmount: number;
} {
  const clampedDt = Math.min(dt, 0.045);

  const fx = Math.sin(s.heading);
  const fz = Math.cos(s.heading);

  const boostActive = input.boost && input.forward && s.nitro > 2 && !input.brake;
  if (boostActive) {
    s.nitro = Math.max(0, s.nitro - 22 * clampedDt);
  } else {
    s.nitro = Math.min(100, s.nitro + 12 * clampedDt);
  }

  const maxSpeedFwd = boostActive ? 16.2 : 11.2; // ~72 km/h normal -> ~106 km/h Nitro!
  const maxSpeedRev = -5.0;
  const accel = boostActive ? 16.5 : 9.4;

  const signedAlongHeading = s.vx * fx + s.vz * fz;
  let longAccel = 0;

  if (input.forward && !input.brake) {
    longAccel = accel;
  } else if (input.backward) {
    if (signedAlongHeading > 0.35) {
      longAccel = -16.0;
    } else {
      longAccel = -6.2;
    }
  } else if (input.brake) {
    longAccel = -Math.sign(signedAlongHeading) * Math.min(18, Math.abs(signedAlongHeading) * 15);
  }

  const steerRate = input.brake ? 0.68 : 0.6;
  const targetSteer = (input.left ? 1 : 0) * steerRate - (input.right ? 1 : 0) * steerRate;
  s.steerAngle += (targetSteer - s.steerAngle) * Math.min(1, clampedDt * 11.0);

  const rx = -fz;
  const rz = fx;
  let forwardVel = s.vx * fx + s.vz * fz;
  let lateralVel = s.vx * rx + s.vz * rz;

  forwardVel += longAccel * clampedDt;

  if (!input.forward && !input.backward) {
    forwardVel *= Math.exp(-(input.brake ? 8.5 : 1.75) * clampedDt);
  }
  forwardVel = Math.max(maxSpeedRev, Math.min(maxSpeedFwd, forwardVel));

  // Handbrake drops lateral tire grip so rear slides into fun Free-Fire drift!
  const lateralGrip = input.brake ? 2.6 : 11.0;
  lateralVel *= Math.exp(-lateralGrip * clampedDt);
  s.lateralSlip = Math.abs(lateralVel);

  const turnSpeed = (forwardVel / 0.86) * Math.tan(s.steerAngle);
  s.heading += turnSpeed * clampedDt;

  const nfx = Math.sin(s.heading);
  const nfz = Math.cos(s.heading);
  const nrx = -nfz;
  const nrz = nfx;

  s.vx = nfx * forwardVel + nrx * lateralVel;
  s.vz = nfz * forwardVel + nrz * lateralVel;

  const nextX = s.x + s.vx * clampedDt;
  const nextZ = s.z + s.vz * clampedDt;

  const resolved = resolveCollisions(nextX, nextZ, s.vx, s.vz, colliders);
  s.x = resolved.x;
  s.z = resolved.z;
  s.vx = resolved.vx;
  s.vz = resolved.vz;

  s.speedSigned = s.vx * nfx + s.vz * nfz;
  s.wheelSpin += (s.speedSigned / 0.145) * clampedDt;

  if (resolved.hit) {
    const bump = resolved.hit.intensity;
    s.pitchVel += (s.speedSigned >= 0 ? 1 : -1) * (3.2 + bump * 5.2);
    s.rollVel += (Math.random() - 0.5) * bump * 4.4;
    s.suspVelY += 0.3 + bump * 0.55;
    s.cameraShake = Math.min(1, s.cameraShake + 0.4 + bump * 0.65);
  }

  const lateralAccel = turnSpeed * forwardVel;
  const susp = stepSuspension(s, clampedDt, lateralAccel, longAccel);
  const gearShifted = updateGearAndRpm(s, Math.abs(s.speedSigned), input.forward, boostActive, clampedDt);

  const speedAbs = Math.abs(s.speedSigned);
  const skidAmount = Math.min(
    1,
    (input.brake && speedAbs > 1.5 ? speedAbs * 0.14 : 0) + Math.max(0, s.lateralSlip - 0.9) * 0.35
  );

  return {
    hit: resolved.hit,
    frontBump: susp.frontBump,
    rearBump: susp.rearBump,
    boostActive,
    gearShifted,
    skidAmount,
  };
}
