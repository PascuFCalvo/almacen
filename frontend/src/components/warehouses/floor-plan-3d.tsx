"use client";

import { useRef, useMemo, useState, useCallback } from "react";
import { Canvas, useThree, ThreeEvent } from "@react-three/fiber";
import { OrbitControls, Text as DreiText, Environment } from "@react-three/drei";
import * as THREE from "three";
import type { Location, WarehouseLayout } from "@/stores/warehouses.store";
import styles from "./floor-plan-3d.module.css";

// ---- Types ----

interface FloorPlan3DProps {
  layout: WarehouseLayout;
  config: Record<string, unknown>;
  locations: Location[];
}

interface CellData {
  position: [number, number, number];
  size: [number, number, number];
  code: string;
  label: string;
  occupied: boolean;
}

interface TooltipData {
  x: number;
  y: number;
  code: string;
  label: string;
  occupied: boolean;
}

// ---- Colors ----

const C = {
  free: new THREE.Color("#86efac"),
  freeDark: new THREE.Color("#22c55e"),
  occupied: new THREE.Color("#fca5a5"),
  occupiedDark: new THREE.Color("#ef4444"),
  floor: new THREE.Color("#e2e8f0"),
  wall: new THREE.Color("#94a3b8"),
  aisle: new THREE.Color("#cbd5e1"),
  shelf: new THREE.Color("#64748b"),
  zoneBorder: new THREE.Color("#475569"),
  label: "#475569",
};

// ---- Helpers ----

function buildLocationMap(locations: Location[]): Map<string, Location> {
  const map = new Map<string, Location>();
  for (const loc of locations) map.set(loc.code, loc);
  return map;
}

const pad = (n: number, len: number) => String(n).padStart(len, "0");
const shelfLetter = (i: number) => String.fromCharCode(65 + i);

// ---- Generate cells per layout ----

function generateAisleCells(
  config: { aisles: number; shelves_per_aisle: number; positions_per_shelf: number; levels_per_position: number },
  locationMap: Map<string, Location>,
): { cells: CellData[]; floorSize: [number, number]; cameraPos: [number, number, number] } {
  const UNIT = 1;
  const AISLE_W = 2;
  const SHELF_DEPTH = 0.8;
  const POS_W = UNIT;
  const LEVEL_H = 0.6;

  const cells: CellData[] = [];

  const totalDepth = config.positions_per_shelf * POS_W;
  const totalWidth =
    config.aisles * AISLE_W +
    config.aisles * config.shelves_per_aisle * SHELF_DEPTH;

  let currentZ = 0;

  for (let a = 0; a < config.aisles; a++) {
    const aisleNum = a + 1;

    for (let s = 0; s < config.shelves_per_aisle; s++) {
      const shelfZ = currentZ + s * SHELF_DEPTH;

      for (let p = 0; p < config.positions_per_shelf; p++) {
        for (let l = 0; l < config.levels_per_position; l++) {
          const code = `${pad(aisleNum, 2)}-${shelfLetter(s)}-${pad(p + 1, 2)}-${l + 1}`;
          const loc = locationMap.get(code);
          const occ = loc?.occupied ?? false;

          cells.push({
            position: [p * POS_W, l * LEVEL_H + LEVEL_H / 2, shelfZ],
            size: [POS_W * 0.9, LEVEL_H * 0.85, SHELF_DEPTH * 0.85],
            code,
            label: loc?.label ?? code,
            occupied: occ,
          });
        }
      }
    }

    currentZ += config.shelves_per_aisle * SHELF_DEPTH + AISLE_W;
  }

  const floorW = Math.max(totalDepth, 10);
  const floorD = Math.max(currentZ, 10);
  const camDist = Math.max(floorW, floorD) * 1.2;

  return {
    cells,
    floorSize: [floorW, floorD],
    cameraPos: [floorW / 2, camDist * 0.6, floorD + camDist * 0.4],
  };
}

function generateZoneCells(
  config: { zones: { code: string; name: string; cells: number }[] },
  locationMap: Map<string, Location>,
): { cells: CellData[]; floorSize: [number, number]; cameraPos: [number, number, number] } {
  const CELL_SIZE = 0.8;
  const GAP = 0.15;
  const ZONE_GAP = 2;
  const cells: CellData[] = [];

  let offsetX = 0;

  for (const zone of config.zones) {
    const cols = Math.min(Math.ceil(Math.sqrt(zone.cells * 1.5)), 10);
    const rows = Math.ceil(zone.cells / cols);

    let ci = 0;
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols && ci < zone.cells; c++, ci++) {
        const code = `${zone.code}-${pad(ci + 1, 3)}`;
        const loc = locationMap.get(code);
        const occ = loc?.occupied ?? false;

        cells.push({
          position: [offsetX + c * (CELL_SIZE + GAP), CELL_SIZE / 2, r * (CELL_SIZE + GAP)],
          size: [CELL_SIZE, CELL_SIZE, CELL_SIZE],
          code,
          label: loc?.label ?? code,
          occupied: occ,
        });
      }
    }

    offsetX += cols * (CELL_SIZE + GAP) + ZONE_GAP;
  }

  const floorW = Math.max(offsetX, 8);
  const floorD = 10;
  return {
    cells,
    floorSize: [floorW, floorD],
    cameraPos: [floorW / 2, floorW * 0.7, floorD + floorW * 0.3],
  };
}

function generateGridCells(
  config: { rows: number; columns: number; levels: number },
  locationMap: Map<string, Location>,
): { cells: CellData[]; floorSize: [number, number]; cameraPos: [number, number, number] } {
  const UNIT = 1;
  const LEVEL_H = 0.7;
  const GAP = 0.1;
  const cells: CellData[] = [];

  for (let r = 0; r < config.rows; r++) {
    for (let c = 0; c < config.columns; c++) {
      for (let l = 0; l < config.levels; l++) {
        const code = `${r + 1}-${c + 1}-${l + 1}`;
        const loc = locationMap.get(code);
        const occ = loc?.occupied ?? false;

        cells.push({
          position: [c * (UNIT + GAP), l * LEVEL_H + LEVEL_H / 2, r * (UNIT + GAP)],
          size: [UNIT * 0.9, LEVEL_H * 0.85, UNIT * 0.9],
          code,
          label: loc?.label ?? code,
          occupied: occ,
        });
      }
    }
  }

  const floorW = config.columns * (UNIT + GAP);
  const floorD = config.rows * (UNIT + GAP);
  const dist = Math.max(floorW, floorD) * 1.3;

  return {
    cells,
    floorSize: [floorW, floorD],
    cameraPos: [floorW / 2, dist * 0.6, floorD + dist * 0.3],
  };
}

function generateBlockCells(
  config: { blocks: { code: string; name: string; depth: number; height: number }[] },
  locationMap: Map<string, Location>,
): { cells: CellData[]; floorSize: [number, number]; cameraPos: [number, number, number] } {
  const UNIT = 1;
  const LEVEL_H = 0.7;
  const GAP = 0.1;
  const BLOCK_GAP = 2.5;
  const cells: CellData[] = [];

  let offsetX = 0;

  for (const block of config.blocks) {
    for (let d = 0; d < block.depth; d++) {
      for (let h = 0; h < block.height; h++) {
        const code = `${block.code}-${d + 1}-${h + 1}`;
        const loc = locationMap.get(code);
        const occ = loc?.occupied ?? false;

        cells.push({
          position: [offsetX + d * (UNIT + GAP), h * LEVEL_H + LEVEL_H / 2, 0],
          size: [UNIT * 0.9, LEVEL_H * 0.85, UNIT * 0.9],
          code,
          label: loc?.label ?? code,
          occupied: occ,
        });
      }
    }
    offsetX += block.depth * (UNIT + GAP) + BLOCK_GAP;
  }

  const floorW = Math.max(offsetX, 8);
  const floorD = 4;
  return {
    cells,
    floorSize: [floorW, floorD],
    cameraPos: [floorW / 2, floorW * 0.5, floorD + floorW * 0.4],
  };
}

// ---- 3D Cell (Box) ----

function StorageBox({ cell, onHover, onLeave }: {
  cell: CellData;
  onHover: (e: ThreeEvent<PointerEvent>, cell: CellData) => void;
  onLeave: () => void;
}) {
  const meshRef = useRef<THREE.Mesh>(null);
  const [hovered, setHovered] = useState(false);
  const { gl } = useThree();

  const baseColor = cell.occupied ? C.occupied : C.free;
  const edgeColor = cell.occupied ? C.occupiedDark : C.freeDark;

  const handlePointerOver = useCallback((e: ThreeEvent<PointerEvent>) => {
    e.stopPropagation();
    setHovered(true);
    gl.domElement.style.cursor = "pointer";
    onHover(e, cell);
  }, [gl, onHover, cell]);

  const handlePointerOut = useCallback(() => {
    setHovered(false);
    gl.domElement.style.cursor = "grab";
    onLeave();
  }, [gl, onLeave]);

  return (
    <group position={cell.position}>
      <mesh
        ref={meshRef}
        onPointerOver={handlePointerOver}
        onPointerOut={handlePointerOut}
        scale={hovered ? [1.08, 1.08, 1.08] : [1, 1, 1]}
      >
        <boxGeometry args={cell.size} />
        <meshStandardMaterial
          color={hovered ? edgeColor : baseColor}
          transparent
          opacity={hovered ? 1 : 0.85}
          roughness={0.4}
          metalness={0.1}
        />
      </mesh>
      <lineSegments>
        <edgesGeometry args={[new THREE.BoxGeometry(...cell.size)]} />
        <lineBasicMaterial color={edgeColor} transparent opacity={0.5} />
      </lineSegments>
    </group>
  );
}

// ---- Floor ----

function Floor({ size }: { size: [number, number] }) {
  const PADDING = 2;
  return (
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[size[0] / 2 - 0.5, -0.01, size[1] / 2 - 0.5]} receiveShadow>
      <planeGeometry args={[size[0] + PADDING * 2, size[1] + PADDING * 2]} />
      <meshStandardMaterial color={C.floor} roughness={0.8} />
    </mesh>
  );
}

// ---- Grid lines on floor ----

function FloorGrid({ size }: { size: [number, number] }) {
  return (
    <gridHelper
      args={[Math.max(size[0], size[1]) + 4, Math.max(size[0], size[1]) + 4, 0xcccccc, 0xe0e0e0]}
      position={[size[0] / 2 - 0.5, 0, size[1] / 2 - 0.5]}
    />
  );
}

// ---- Scene content ----

function SceneContent({ cells, floorSize, onHover, onLeave }: {
  cells: CellData[];
  floorSize: [number, number];
  onHover: (e: ThreeEvent<PointerEvent>, cell: CellData) => void;
  onLeave: () => void;
}) {
  return (
    <>
      <Floor size={floorSize} />
      <FloorGrid size={floorSize} />
      {cells.map((cell) => (
        <StorageBox key={cell.code} cell={cell} onHover={onHover} onLeave={onLeave} />
      ))}
    </>
  );
}

// ---- Main component ----

export function FloorPlan3D({ layout, config, locations }: FloorPlan3DProps) {
  const [tooltip, setTooltip] = useState<TooltipData | null>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  const locationMap = useMemo(() => buildLocationMap(locations), [locations]);

  const { cells, floorSize, cameraPos } = useMemo(() => {
    switch (layout) {
      case "aisles":
        return generateAisleCells(
          config as { aisles: number; shelves_per_aisle: number; positions_per_shelf: number; levels_per_position: number },
          locationMap,
        );
      case "zones":
        return generateZoneCells(config as { zones: { code: string; name: string; cells: number }[] }, locationMap);
      case "grid":
        return generateGridCells(config as { rows: number; columns: number; levels: number }, locationMap);
      case "blocks":
        return generateBlockCells(config as { blocks: { code: string; name: string; depth: number; height: number }[] }, locationMap);
    }
  }, [layout, config, locationMap]);

  const onHover = useCallback((e: ThreeEvent<PointerEvent>, cell: CellData) => {
    const rect = containerRef.current?.getBoundingClientRect();
    if (!rect) return;
    setTooltip({
      x: e.nativeEvent.clientX + 14,
      y: e.nativeEvent.clientY - 14,
      code: cell.code,
      label: cell.label,
      occupied: cell.occupied,
    });
  }, []);

  const onLeave = useCallback(() => setTooltip(null), []);

  const occupied = locations.filter((l) => l.occupied).length;
  const total = locations.length;
  const pct = total > 0 ? Math.round((occupied / total) * 100) : 0;

  return (
    <div className={styles.container}>
      <div className={styles.statsBar}>
        <div className={styles.statItem}>
          <span className={styles.statNumber}>{total}</span>
          <span className={styles.statText}>ubicaciones</span>
        </div>
        <div className={styles.statItem}>
          <span className={styles.statNumber}>{occupied}</span>
          <span className={styles.statText}>ocupadas</span>
        </div>
        <div className={styles.statItem}>
          <span className={styles.statNumber}>{total - occupied}</span>
          <span className={styles.statText}>libres</span>
        </div>
        <div className={styles.occupancyBar}>
          <div className={styles.barTrack}>
            <div className={styles.barFill} style={{ width: `${pct}%` }} />
          </div>
          <span className={styles.barPercent}>{pct}%</span>
        </div>
      </div>

      <div className={styles.legend}>
        <div className={styles.legendItem}>
          <span className={styles.legendDot} style={{ backgroundColor: "#86efac" }} />
          Libre
        </div>
        <div className={styles.legendItem}>
          <span className={styles.legendDot} style={{ backgroundColor: "#fca5a5" }} />
          Ocupada
        </div>
        <span className={styles.hint}>Arrastra para rotar · Scroll para zoom · Click derecho para mover</span>
      </div>

      <div ref={containerRef} className={styles.canvasWrapper}>
        <Canvas
          camera={{ position: cameraPos, fov: 50, near: 0.1, far: 500 }}
          style={{ background: "#f0f4f8" }}
        >
          <ambientLight intensity={0.6} />
          <directionalLight position={[10, 20, 10]} intensity={0.8} />
          <directionalLight position={[-5, 10, -5]} intensity={0.3} />
          <SceneContent cells={cells} floorSize={floorSize} onHover={onHover} onLeave={onLeave} />
          <OrbitControls
            target={[floorSize[0] / 2 - 0.5, 0, floorSize[1] / 2 - 0.5]}
            maxPolarAngle={Math.PI / 2.1}
            minDistance={2}
            maxDistance={100}
            enableDamping
            dampingFactor={0.1}
          />
        </Canvas>
      </div>

      {tooltip && (
        <div className={styles.tooltip} style={{ left: tooltip.x, top: tooltip.y }}>
          <div className={styles.tooltipCode}>{tooltip.code}</div>
          <div className={styles.tooltipLabel}>{tooltip.label}</div>
          <div className={styles.tooltipStatus} style={{ color: tooltip.occupied ? "#fca5a5" : "#86efac" }}>
            {tooltip.occupied ? "● Ocupada" : "● Libre"}
          </div>
        </div>
      )}
    </div>
  );
}
