"use client";

import { useMemo, useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import { MAHENDRA_PLOTS } from "@/data/mahendraLayout";
import { getEffectivePlotStatus, useMahendraStore } from "@/store/useMahendraStore";
import { getPlotLabelTexture, getTextureLibrary } from "./textures";
import { getRealisticTextures } from "./proceduralAlphaTextures";
import { VariedPlotVilla } from "./HouseStyles";
import type { PlotDefinition, PlotStyle, ViewMode } from "@/types/plot";

const OPEN_STAKE_PLOTS = new Set(["2", "10", "19", "24", "35", "43", "59", "64", "74", "78"]);
const FENCED_SOLD_PLOTS = new Set(["1", "6", "16", "31", "39", "49", "57", "67", "76", "77", "80"]);

function getStakePlacement(plot: PlotDefinition): { pos: [number, number]; rotY: number } {
  const [cx, cz] = plot.center;
  if (plot.facing.includes("West")) {
    return { pos: [plot.bounds.minX + 0.32, cz + plot.bounds.depth * 0.2], rotY: -Math.PI / 2 };
  }
  if (plot.facing.includes("East")) {
    return { pos: [plot.bounds.maxX - 0.32, cz + plot.bounds.depth * 0.2], rotY: Math.PI / 2 };
  }
  if (plot.facing.includes("South")) {
    return { pos: [cx + plot.bounds.width * 0.2, plot.bounds.maxZ - 0.32], rotY: 0 };
  }
  return { pos: [cx + plot.bounds.width * 0.2, plot.bounds.minZ + 0.32], rotY: Math.PI };
}

/**
 * Individual Water Tap Connection on every single plot (ప్రతి ప్లాట్ కి వాటర్ టాప్ కనెక్షన్)!
 */
function PlotWaterTapPost({ pos, topY }: { pos: [number, number]; topY: number }) {
  return (
    <group position={[pos[0], topY, pos[1]]}>
      <mesh position={[0, 0.07, 0]} castShadow>
        <boxGeometry args={[0.12, 0.14, 0.12]} />
        <meshStandardMaterial color="#cbd5e1" roughness={0.82} />
      </mesh>
      <mesh position={[0, 0.19, 0]}>
        <cylinderGeometry args={[0.02, 0.024, 0.18, 6]} />
        <meshStandardMaterial color="#0284c7" roughness={0.4} />
      </mesh>
      <mesh position={[0.036, 0.27, 0]} rotation={[0, 0, Math.PI / 2]}>
        <cylinderGeometry args={[0.013, 0.013, 0.07, 6]} />
        <meshStandardMaterial color="#d97706" metalness={0.85} roughness={0.25} />
      </mesh>
    </group>
  );
}

/**
 * Subtle precast concrete boundary fence posts around select Sold plots.
 */
function BuyerFencePosts({ plot, topY }: { plot: PlotDefinition; topY: number }) {
  const { posts, rails } = useMemo(() => {
    const pList: Array<[number, number]> = [];
    const rList: Array<{ mid: [number, number]; len: number; rotY: number }> = [];
    const [cx, cz] = plot.center;
    const inset = plot.polygon.map(([x, z]) => [
      x + (cx - x) * 0.055,
      z + (cz - z) * 0.055,
    ] as [number, number]);

    for (let i = 0; i < inset.length; i++) {
      const a = inset[i];
      const b = inset[(i + 1) % inset.length];
      const dx = b[0] - a[0];
      const dz = b[1] - a[1];
      const len = Math.hypot(dx, dz);
      const count = Math.max(1, Math.floor(len / 1.45));
      for (let k = 0; k < count; k++) {
        const t = k / count;
        pList.push([a[0] + dx * t, a[1] + dz * t]);
      }
      rList.push({
        mid: [(a[0] + b[0]) * 0.5, (a[1] + b[1]) * 0.5],
        len,
        rotY: -Math.atan2(dz, dx),
      });
    }
    return { posts: pList, rails: rList };
  }, [plot.polygon, plot.center]);

  return (
    <group>
      {posts.map(([px, pz], i) => (
        <mesh key={`fp${i}`} position={[px, topY + 0.15, pz]} castShadow>
          <boxGeometry args={[0.06, 0.3, 0.06]} />
          <meshStandardMaterial color="#d2cec4" roughness={0.9} />
        </mesh>
      ))}
      {rails.map((r, i) => (
        <group key={`fr${i}`} position={[r.mid[0], topY, r.mid[1]]} rotation={[0, r.rotY, 0]}>
          <mesh position={[0, 0.14, 0]}>
            <boxGeometry args={[r.len, 0.022, 0.022]} />
            <meshStandardMaterial color="#8c887e" roughness={0.7} />
          </mesh>
          <mesh position={[0, 0.24, 0]}>
            <boxGeometry args={[r.len, 0.02, 0.02]} />
            <meshStandardMaterial color="#70757c" metalness={0.55} roughness={0.45} />
          </mesh>
        </group>
      ))}
    </group>
  );
}

function DemarcationCurbRing({
  plot,
  topY,
  color,
  emissive = "#000000",
  emissiveIntensity = 0,
}: {
  plot: PlotDefinition;
  topY: number;
  color: string;
  emissive?: string;
  emissiveIntensity?: number;
}) {
  const geo = useMemo(() => {
    const [cx, cz] = plot.center;
    const insetPts = plot.polygon.map(([x, z]) =>
      new THREE.Vector3(x + (cx - x) * 0.025, topY + 0.02, z + (cz - z) * 0.025)
    );
    const curve = new THREE.CatmullRomCurve3(insetPts, true, "catmullrom", 0.02);
    return new THREE.TubeGeometry(curve, Math.max(24, plot.polygon.length * 10), 0.04, 4, true);
  }, [plot.polygon, plot.center, topY]);

  return (
    <mesh geometry={geo} receiveShadow>
      <meshStandardMaterial
        color={color}
        roughness={0.62}
        emissive={emissive}
        emissiveIntensity={emissiveIntensity}
      />
    </mesh>
  );
}

function SinglePlotSlab({
  plot,
  isSelected,
  isHovered,
  isFilteredOut,
  isCompared,
  hasVillaPreview,
  status,
  plotStyle,
  showLabels,
  viewMode,
  nightFactor,
  flipLabelsRef,
  onSelect,
  onHover,
}: {
  plot: PlotDefinition;
  isSelected: boolean;
  isHovered: boolean;
  isFilteredOut: boolean;
  isCompared: boolean;
  hasVillaPreview: boolean;
  status: "available" | "sold";
  plotStyle: PlotStyle;
  showLabels: boolean;
  viewMode: ViewMode;
  nightFactor: number;
  flipLabelsRef: React.MutableRefObject<boolean>;
  onSelect: (id: string) => void;
  onHover: (id: string | null) => void;
}) {
  const tex = useMemo(() => getTextureLibrary(), []);
  const groupRef = useRef<THREE.Group>(null);
  const labelRef = useRef<THREE.Mesh>(null);
  const beaconRef = useRef<THREE.Mesh>(null);

  const isRealLand = plotStyle === "real_land";

  const { extrudeGeo, edgeGeo } = useMemo(() => {
    const shape = new THREE.Shape();
    plot.polygon.forEach(([x, z], i) => {
      if (i === 0) shape.moveTo(x, -z);
      else shape.lineTo(x, -z);
    });
    shape.closePath();

    const geo = new THREE.ExtrudeGeometry(shape, {
      depth: 0.065,
      bevelEnabled: true,
      bevelThickness: 0.014,
      bevelSize: 0.014,
      bevelSegments: 2,
    });
    geo.rotateX(-Math.PI / 2);

    const pts = [...plot.polygon, plot.polygon[0]].map(([x, z]) => new THREE.Vector3(x, 0.083, z));
    const eGeo = new THREE.BufferGeometry().setFromPoints(pts);

    return { extrudeGeo: geo, edgeGeo: eGeo };
  }, [plot.polygon]);

  const labelTex = useMemo(
    () => getPlotLabelTexture(plot.id, isSelected, status, plotStyle, isFilteredOut),
    [plot.id, isSelected, status, plotStyle, isFilteredOut]
  );

  const naturalMicroOffset = useMemo(() => {
    if (!isRealLand || hasVillaPreview) return 0;
    return ((plot.numericOrder * 17) % 5) * 0.003;
  }, [isRealLand, hasVillaPreview, plot.numericOrder]);

  const targetY = isSelected
    ? 0.095
    : isHovered && !isFilteredOut
      ? 0.075
      : isFilteredOut
        ? 0.01
        : status === "available"
          ? 0.055 + naturalMicroOffset
          : 0.048 + naturalMicroOffset;

  const currentY = useRef(targetY);

  useFrame(({ clock }) => {
    if (groupRef.current) {
      currentY.current += (targetY - currentY.current) * 0.16;
      groupRef.current.position.y = currentY.current;
    }
    if (labelRef.current) {
      labelRef.current.rotation.z = viewMode === "top" ? 0 : flipLabelsRef.current ? Math.PI : 0;
    }
    if (beaconRef.current && isSelected) {
      const pulse = 1 + Math.sin(clock.elapsedTime * 3.4) * 0.14;
      beaconRef.current.scale.set(pulse, pulse, 1);
    }
  });

  const surfaceMap = isRealLand
    ? isSelected
      ? tex.landSelectedMap
      : isFilteredOut
        ? tex.landDimMap
        : status === "available"
          ? tex.landAvailableMap
          : tex.landSoldMap
    : isSelected
      ? tex.plotSelectedMap
      : isFilteredOut
        ? tex.plotDimMap
        : status === "available"
          ? tex.plotAvailableMap
          : tex.plotSoldMap;

  const landTint = useMemo(() => {
    if (isSelected) return "#ffd54f";
    if (isFilteredOut) return "#d2cfc6";
    if (isRealLand) {
      const h = (plot.numericOrder * 31) % 7;
      if (status === "available") {
        const shades = ["#f2faeb", "#e4f2d9", "#ebf7e1", "#daecd0", "#f4f9ec", "#e2f0d6", "#eef6e4"];
        return isHovered ? "#d6ffcf" : shades[h];
      }
      const earthShades = ["#f5ece4", "#ebd9cc", "#f2e4d8", "#e5d0c0", "#f7ece2", "#e8d5c7", "#efe0d3"];
      return isHovered ? "#ffe2cc" : earthShades[h];
    }
    return status === "available"
      ? isHovered
        ? "#6ee093"
        : "#5ac47e"
      : isHovered
        ? "#f56663"
        : "#e24744";
  }, [isSelected, isFilteredOut, isRealLand, status, isHovered, plot.numericOrder]);

  const curbColor = isSelected
    ? "#fbbf24"
    : isCompared
      ? "#38bdf8"
      : isFilteredOut
        ? "#a8a69e"
        : status === "available"
          ? "#22c55e"
          : "#d94f43";

  const outlineColor = isSelected
    ? "#fff8d6"
    : isCompared
      ? "#38bdf8"
      : isHovered
        ? "#fde68a"
        : isRealLand
          ? status === "available"
            ? "#1e6e3e"
            : "#6b3828"
          : "#21252d";

  const lScale = plot.labelScale ?? 0.9;
  const slabTopY = 0.08;
  const stake = useMemo(() => getStakePlacement(plot), [plot]);

  return (
    <group ref={groupRef}>
      <mesh
        geometry={extrudeGeo}
        castShadow
        receiveShadow
        onClick={(e) => {
          e.stopPropagation();
          onSelect(plot.id);
        }}
        onPointerOver={(e) => {
          e.stopPropagation();
          onHover(plot.id);
          document.body.style.cursor = "pointer";
        }}
        onPointerOut={(e) => {
          e.stopPropagation();
          onHover(null);
          document.body.style.cursor = "auto";
        }}
      >
        <meshStandardMaterial
          map={surfaceMap}
          bumpMap={isRealLand ? tex.landSurfaceBump : tex.plotSurfaceBump}
          bumpScale={isRealLand ? 0.045 : 0.014}
          color={landTint}
          roughness={isSelected ? 0.42 : isRealLand ? 0.94 : 0.56}
          metalness={isSelected ? 0.08 : 0.02}
          emissive={isSelected ? "#f59e0b" : isHovered && !isFilteredOut ? curbColor : "#000000"}
          emissiveIntensity={
            isSelected
              ? 0.22 + nightFactor * 0.2
              : isHovered && !isFilteredOut
                ? 0.14
                : nightFactor * (isRealLand ? 0.02 : status === "available" ? 0.08 : 0.04)
          }
        />
      </mesh>

      <lineLoop geometry={edgeGeo}>
        <lineBasicMaterial color={outlineColor} />
      </lineLoop>

      {(isRealLand || isSelected || isCompared) && !hasVillaPreview && (
        <DemarcationCurbRing
          plot={plot}
          topY={slabTopY}
          color={curbColor}
          emissive={
            isSelected
              ? "#f59e0b"
              : isCompared
                ? "#38bdf8"
                : status === "available" && nightFactor > 0.15
                  ? "#22c55e"
                  : "#000000"
          }
          emissiveIntensity={isSelected || isCompared ? 0.45 : nightFactor * 0.22}
        />
      )}

      {/* White FMB Survey Corner Boundary Stones */}
      {!isFilteredOut &&
        plot.polygon.map(([px, pz], i) => {
          const ix = px + (plot.center[0] - px) * 0.08;
          const iz = pz + (plot.center[1] - pz) * 0.08;
          return (
            <group key={i} position={[ix, slabTopY + 0.04, iz]}>
              <mesh castShadow>
                <boxGeometry args={[0.1, 0.09, 0.1]} />
                <meshStandardMaterial color="#f2f1ec" roughness={0.78} />
              </mesh>
              <mesh position={[0, 0.05, 0]}>
                <boxGeometry args={[0.104, 0.022, 0.104]} />
                <meshStandardMaterial color={curbColor} roughness={0.5} />
              </mesh>
            </group>
          );
        })}

      {/* Individual Water Tap Connection on Every Plot */}
      {!isFilteredOut && <PlotWaterTapPost pos={plot.waterTapPos} topY={slabTopY} />}

      {/* Real-Estate Twin-Post Aluminum "FOR SALE / OPEN PLOT" Card Signboard */}
      {isRealLand && !isFilteredOut && !hasVillaPreview && status === "available" && OPEN_STAKE_PLOTS.has(plot.id) && (
        <group position={[stake.pos[0], slabTopY, stake.pos[1]]} rotation={[0, stake.rotY, 0]}>
          {[-0.14, 0.14].map((px, pi) => (
            <mesh key={pi} position={[px, 0.22, 0]} castShadow>
              <cylinderGeometry args={[0.016, 0.018, 0.44, 6]} />
              <meshStandardMaterial color="#cbd5e1" metalness={0.75} roughness={0.3} />
            </mesh>
          ))}
          <mesh position={[0, 0.38, 0.025]} castShadow>
            <boxGeometry args={[0.46, 0.23, 0.032]} />
            <meshStandardMaterial color="#0f172a" roughness={0.45} />
          </mesh>
          <mesh position={[0, 0.38, 0.044]}>
            <planeGeometry args={[0.43, 0.2]} />
            <meshStandardMaterial map={tex.openStakeMap} roughness={0.32} />
          </mesh>
        </group>
      )}

      {/* Buyer Concrete Boundary Posts on Select Sold Corner Plots */}
      {isRealLand && !isFilteredOut && !hasVillaPreview && status === "sold" && FENCED_SOLD_PLOTS.has(plot.id) && (
        <BuyerFencePosts plot={plot} topY={slabTopY} />
      )}

      {isSelected && (
        <mesh
          ref={beaconRef}
          position={[plot.center[0], slabTopY + 0.036, plot.center[1]]}
          rotation={[-Math.PI / 2, 0, 0]}
        >
          <ringGeometry
            args={[
              Math.min(plot.bounds.width, plot.bounds.depth) * 0.36,
              Math.min(plot.bounds.width, plot.bounds.depth) * 0.44,
              32,
            ]}
          />
          <meshBasicMaterial color="#fff7c2" transparent opacity={0.9} depthWrite={false} />
        </mesh>
      )}

      {showLabels && (!hasVillaPreview || viewMode === "top") && (
        <mesh
          ref={labelRef}
          position={[
            plot.center[0],
            viewMode === "top" && hasVillaPreview ? slabTopY + 2.45 : slabTopY + 0.034,
            plot.center[1],
          ]}
          rotation={[-Math.PI / 2, 0, 0]}
          renderOrder={viewMode === "top" && hasVillaPreview ? 5 : 2}
        >
          <planeGeometry args={[lScale * 2.1, lScale * 1.32]} />
          <meshBasicMaterial map={labelTex} transparent depthWrite={false} polygonOffset polygonOffsetFactor={-1} />
        </mesh>
      )}

      {hasVillaPreview && !isFilteredOut && (
        <group
          onClick={(e) => {
            e.stopPropagation();
            onSelect(plot.id);
          }}
          onPointerOver={(e) => {
            e.stopPropagation();
            onHover(plot.id);
            document.body.style.cursor = "pointer";
          }}
          onPointerOut={(e) => {
            e.stopPropagation();
            onHover(null);
            document.body.style.cursor = "auto";
          }}
        >
          <VariedPlotVilla
            plot={plot}
            topY={slabTopY}
            status={status}
            nightFactor={nightFactor}
          />
        </group>
      )}
    </group>
  );
}

export function PlotsLayer({ nightFactor }: { nightFactor: number }) {
  const { camera } = useThree();
  const statuses = useMahendraStore((s) => s.statuses);
  const localOverrides = useMahendraStore((s) => s.localOverrides);
  const selectedPlotId = useMahendraStore((s) => s.selectedPlotId);
  const hoveredPlotId = useMahendraStore((s) => s.hoveredPlotId);
  const comparedPlotIds = useMahendraStore((s) => s.comparedPlotIds);
  const villaPreviewPlotIds = useMahendraStore((s) => s.villaPreviewPlotIds);
  const filterMode = useMahendraStore((s) => s.filterMode);
  const facingFilter = useMahendraStore((s) => s.facingFilter);
  const blockFilter = useMahendraStore((s) => s.blockFilter);
  const plotStyle = useMahendraStore((s) => s.plotStyle);
  const showLabels = useMahendraStore((s) => s.showLabels);
  const viewMode = useMahendraStore((s) => s.viewMode);
  const selectPlot = useMahendraStore((s) => s.selectPlot);
  const setHoveredPlot = useMahendraStore((s) => s.setHoveredPlot);

  const flipLabelsRef = useRef(false);
  useFrame(() => {
    const relZ = camera.position.z;
    if (!flipLabelsRef.current && relZ < -6) flipLabelsRef.current = true;
    else if (flipLabelsRef.current && relZ > 6) flipLabelsRef.current = false;
  });

  return (
    <group name="mahendra-plots">
      {MAHENDRA_PLOTS.map((plot) => {
        const status = getEffectivePlotStatus(plot.id, statuses, localOverrides);
        const matchesStatus = filterMode === "all" || filterMode === status;
        const matchesBlock = blockFilter === "all" || plot.block === blockFilter;
        const matchesFacing =
          facingFilter === "all"
            ? true
            : facingFilter === "Corner"
              ? plot.kind === "Corner"
              : plot.facing.includes(facingFilter);

        const isFilteredOut = !(matchesStatus && matchesBlock && matchesFacing);

        return (
          <SinglePlotSlab
            key={plot.id}
            plot={plot}
            status={status}
            plotStyle={plotStyle}
            isSelected={selectedPlotId === plot.id}
            isHovered={hoveredPlotId === plot.id}
            isCompared={comparedPlotIds.includes(plot.id)}
            hasVillaPreview={villaPreviewPlotIds.includes(plot.id)}
            isFilteredOut={isFilteredOut}
            showLabels={showLabels}
            viewMode={viewMode}
            nightFactor={nightFactor}
            flipLabelsRef={flipLabelsRef}
            onSelect={(id) => selectPlot(id, true)}
            onHover={setHoveredPlot}
          />
        );
      })}
    </group>
  );
}
