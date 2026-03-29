"use client";

import { useState, useRef, useEffect, useMemo, useCallback } from "react";
import { Stage, Layer, Rect, Text, Line, Group } from "react-konva";
import type { KonvaEventObject } from "konva/lib/Node";
import type Konva from "konva";
import type { Location, WarehouseLayout } from "@/stores/warehouses.store";
import styles from "./floor-plan.module.css";

// ---- Types ----

interface FloorPlanProps {
  layout: WarehouseLayout;
  config: Record<string, unknown>;
  locations: Location[];
}

interface TooltipData {
  x: number;
  y: number;
  code: string;
  label: string;
  occupied: boolean;
}

// ---- Colors ----

const COLORS = {
  bg: "#f0f4f8",
  wall: "#334155",
  wallFill: "#e2e8f0",
  floor: "#f8fafc",
  aisle: "#e8ecf1",
  aisleStripe: "#cbd5e1",
  free: "#bbf7d0",
  freeFill: "#dcfce7",
  occupied: "#fecaca",
  occupiedFill: "#fee2e2",
  text: "#475569",
  textLight: "#94a3b8",
  gridLine: "#e2e8f0",
  zoneBorder: "#64748b",
  zoneFill: "#f1f5f9",
  door: "#f59e0b",
  arrow: "#94a3b8",
};

// ---- Helpers ----

function buildLocationMap(locations: Location[]): Map<string, Location> {
  const map = new Map<string, Location>();
  for (const loc of locations) map.set(loc.code, loc);
  return map;
}

const pad = (n: number, len: number) => String(n).padStart(len, "0");
const shelfLetter = (i: number) => String.fromCharCode(65 + i);

// ---- Aisles blueprint ----

function drawAisles(
  config: { aisles: number; shelves_per_aisle: number; positions_per_shelf: number; levels_per_position: number },
  locationMap: Map<string, Location>,
) {
  const SHELF_W = 28;
  const SHELF_H = 18;
  const SHELF_GAP = 2;
  const AISLE_HEIGHT = 30;
  const SHELF_BLOCK_H = config.shelves_per_aisle * (SHELF_H + SHELF_GAP);
  const ROW_H = SHELF_BLOCK_H + AISLE_HEIGHT;
  const MARGIN = 60;
  const LABEL_W = 50;

  const totalW = LABEL_W + config.positions_per_shelf * (SHELF_W + SHELF_GAP) + MARGIN * 2;
  const totalH = config.aisles * ROW_H + MARGIN * 2 + 40;

  const elements: React.ReactElement[] = [];
  const hitAreas: { x: number; y: number; w: number; h: number; code: string; label: string; occupied: boolean }[] = [];

  // Background + walls
  elements.push(<Rect key="bg" x={0} y={0} width={totalW} height={totalH} fill={COLORS.bg} />);
  elements.push(<Rect key="floor" x={MARGIN - 10} y={MARGIN - 10} width={totalW - MARGIN * 2 + 20} height={totalH - MARGIN * 2 + 10} fill={COLORS.floor} stroke={COLORS.wall} strokeWidth={3} cornerRadius={4} />);

  // Door
  const doorX = totalW / 2 - 30;
  elements.push(<Rect key="door" x={doorX} y={totalH - MARGIN + 2} width={60} height={8} fill={COLORS.door} cornerRadius={2} />);
  elements.push(<Text key="doorLabel" x={doorX} y={totalH - MARGIN + 13} width={60} text="ENTRADA" fontSize={8} fill={COLORS.door} align="center" fontStyle="bold" />);

  // Title
  elements.push(<Text key="title" x={MARGIN} y={MARGIN - 5} text="PLANO DE PLANTA — PASILLOS" fontSize={11} fill={COLORS.textLight} fontStyle="bold" letterSpacing={1} />);

  for (let a = 0; a < config.aisles; a++) {
    const baseY = MARGIN + 20 + a * ROW_H;
    const aisleNum = a + 1;

    // Aisle floor
    const aisleY = baseY + SHELF_BLOCK_H;
    elements.push(<Rect key={`aisle-${a}`} x={MARGIN + LABEL_W - 10} y={aisleY} width={config.positions_per_shelf * (SHELF_W + SHELF_GAP) + 20} height={AISLE_HEIGHT} fill={COLORS.aisle} cornerRadius={2} />);

    // Aisle stripes (dashed center line)
    const centerY = aisleY + AISLE_HEIGHT / 2;
    elements.push(<Line key={`stripe-${a}`} points={[MARGIN + LABEL_W - 5, centerY, MARGIN + LABEL_W + config.positions_per_shelf * (SHELF_W + SHELF_GAP) + 10, centerY]} stroke={COLORS.aisleStripe} strokeWidth={1} dash={[8, 6]} />);

    // Arrow in aisle
    const arrowY = centerY;
    const arrowX1 = MARGIN + LABEL_W;
    const arrowX2 = arrowX1 + 20;
    elements.push(<Line key={`arrow-${a}`} points={[arrowX1, arrowY, arrowX2, arrowY]} stroke={COLORS.arrow} strokeWidth={1.5} />);
    elements.push(<Line key={`arrowhead-${a}`} points={[arrowX2 - 4, arrowY - 3, arrowX2, arrowY, arrowX2 - 4, arrowY + 3]} stroke={COLORS.arrow} strokeWidth={1.5} />);

    // Aisle label
    elements.push(<Text key={`alabel-${a}`} x={MARGIN} y={aisleY + 8} text={`P${aisleNum}`} fontSize={13} fill={COLORS.text} fontStyle="bold" />);

    // Shelves
    for (let s = 0; s < config.shelves_per_aisle; s++) {
      const shelfY = baseY + s * (SHELF_H + SHELF_GAP);

      for (let p = 0; p < config.positions_per_shelf; p++) {
        const x = MARGIN + LABEL_W + p * (SHELF_W + SHELF_GAP);

        // Aggregate levels for this position
        let occupiedLevels = 0;
        const totalLevels = config.levels_per_position;
        for (let l = 1; l <= totalLevels; l++) {
          const code = `${pad(aisleNum, 2)}-${shelfLetter(s)}-${pad(p + 1, 2)}-${l}`;
          if (locationMap.get(code)?.occupied) occupiedLevels++;
        }

        const anyOccupied = occupiedLevels > 0;
        const fill = anyOccupied ? COLORS.occupiedFill : COLORS.freeFill;
        const stroke = anyOccupied ? COLORS.occupied : COLORS.free;

        elements.push(<Rect key={`shelf-${a}-${s}-${p}`} x={x} y={shelfY} width={SHELF_W} height={SHELF_H} fill={fill} stroke={stroke} strokeWidth={1.5} cornerRadius={2} />);

        // Level indicator dots
        if (totalLevels <= 5) {
          for (let l = 0; l < totalLevels; l++) {
            const dotX = x + 4 + l * 5;
            const dotY = shelfY + SHELF_H - 5;
            const code = `${pad(aisleNum, 2)}-${shelfLetter(s)}-${pad(p + 1, 2)}-${l + 1}`;
            const isOcc = locationMap.get(code)?.occupied;
            elements.push(<Rect key={`dot-${a}-${s}-${p}-${l}`} x={dotX} y={dotY} width={3} height={3} fill={isOcc ? "#ef4444" : "#22c55e"} cornerRadius={1} />);
          }
        }

        // Position label
        if (s === 0) {
          elements.push(<Text key={`plabel-${a}-${p}`} x={x} y={shelfY - 10} width={SHELF_W} text={`${p + 1}`} fontSize={8} fill={COLORS.textLight} align="center" />);
        }

        const summaryCode = `${pad(aisleNum, 2)}-${shelfLetter(s)}-${pad(p + 1, 2)}`;
        const summaryLabel = `Pasillo ${aisleNum}, Est. ${shelfLetter(s)}, Pos. ${p + 1} — ${occupiedLevels}/${totalLevels} niveles`;
        hitAreas.push({ x, y: shelfY, w: SHELF_W, h: SHELF_H, code: summaryCode, label: summaryLabel, occupied: anyOccupied });
      }

      // Shelf row label
      elements.push(<Text key={`slabel-${a}-${s}`} x={MARGIN + LABEL_W - 15} y={shelfY + 3} text={shelfLetter(s)} fontSize={10} fill={COLORS.textLight} fontStyle="bold" />);
    }
  }

  return { elements, hitAreas, width: totalW, height: totalH };
}

// ---- Zones blueprint ----

function drawZones(
  config: { zones: { code: string; name: string; cells: number }[] },
  locationMap: Map<string, Location>,
) {
  const CELL_SIZE = 22;
  const CELL_GAP = 3;
  const ZONE_PAD = 16;
  const ZONE_HEADER = 28;
  const MARGIN = 50;
  const ZONE_GAP = 20;

  // Calculate zone dimensions
  const zoneLayouts = config.zones.map((zone) => {
    const cols = Math.min(Math.ceil(Math.sqrt(zone.cells * 1.5)), 12);
    const rows = Math.ceil(zone.cells / cols);
    const w = cols * (CELL_SIZE + CELL_GAP) + ZONE_PAD * 2;
    const h = rows * (CELL_SIZE + CELL_GAP) + ZONE_PAD + ZONE_HEADER;
    return { ...zone, cols, rows, w, h };
  });

  // Arrange zones in rows
  const MAX_ROW_W = 700;
  const zonePositions: { x: number; y: number; zone: typeof zoneLayouts[0] }[] = [];
  let rowX = MARGIN;
  let rowY = MARGIN + 25;
  let rowMaxH = 0;

  for (const z of zoneLayouts) {
    if (rowX + z.w > MAX_ROW_W && rowX > MARGIN) {
      rowX = MARGIN;
      rowY += rowMaxH + ZONE_GAP;
      rowMaxH = 0;
    }
    zonePositions.push({ x: rowX, y: rowY, zone: z });
    rowX += z.w + ZONE_GAP;
    rowMaxH = Math.max(rowMaxH, z.h);
  }

  const totalW = Math.max(...zonePositions.map((z) => z.x + z.zone.w)) + MARGIN;
  const totalH = Math.max(...zonePositions.map((z) => z.y + z.zone.h)) + MARGIN;

  const elements: React.ReactElement[] = [];
  const hitAreas: { x: number; y: number; w: number; h: number; code: string; label: string; occupied: boolean }[] = [];

  elements.push(<Rect key="bg" x={0} y={0} width={totalW} height={totalH} fill={COLORS.bg} />);
  elements.push(<Rect key="floor" x={MARGIN - 10} y={MARGIN - 10} width={totalW - MARGIN * 2 + 20} height={totalH - MARGIN * 2 + 20} fill={COLORS.floor} stroke={COLORS.wall} strokeWidth={3} cornerRadius={4} />);
  elements.push(<Text key="title" x={MARGIN} y={MARGIN - 5} text="PLANO DE PLANTA — ZONAS" fontSize={11} fill={COLORS.textLight} fontStyle="bold" letterSpacing={1} />);

  for (const { x: zx, y: zy, zone } of zonePositions) {
    // Zone border
    elements.push(<Rect key={`zone-${zone.code}`} x={zx} y={zy} width={zone.w} height={zone.h} fill={COLORS.zoneFill} stroke={COLORS.zoneBorder} strokeWidth={2} dash={[6, 3]} cornerRadius={6} />);

    // Zone header
    elements.push(<Text key={`zh-${zone.code}`} x={zx + ZONE_PAD} y={zy + 8} text={`${zone.name} (${zone.code})`} fontSize={11} fill={COLORS.text} fontStyle="bold" />);

    // Cells
    let ci = 0;
    for (let r = 0; r < zone.rows; r++) {
      for (let c = 0; c < zone.cols && ci < zone.cells; c++, ci++) {
        const cx = zx + ZONE_PAD + c * (CELL_SIZE + CELL_GAP);
        const cy = zy + ZONE_HEADER + r * (CELL_SIZE + CELL_GAP);
        const code = `${zone.code}-${pad(ci + 1, 3)}`;
        const loc = locationMap.get(code);
        const occ = loc?.occupied ?? false;
        const fill = occ ? COLORS.occupiedFill : COLORS.freeFill;
        const stroke = occ ? COLORS.occupied : COLORS.free;

        elements.push(<Rect key={`cell-${code}`} x={cx} y={cy} width={CELL_SIZE} height={CELL_SIZE} fill={fill} stroke={stroke} strokeWidth={1.5} cornerRadius={2} />);
        hitAreas.push({ x: cx, y: cy, w: CELL_SIZE, h: CELL_SIZE, code, label: `${zone.name}, Celda ${ci + 1}`, occupied: occ });
      }
    }
  }

  // Door
  const doorX = totalW / 2 - 30;
  elements.push(<Rect key="door" x={doorX} y={totalH - MARGIN + 2} width={60} height={8} fill={COLORS.door} cornerRadius={2} />);
  elements.push(<Text key="doorLabel" x={doorX} y={totalH - MARGIN + 13} width={60} text="ENTRADA" fontSize={8} fill={COLORS.door} align="center" fontStyle="bold" />);

  return { elements, hitAreas, width: totalW, height: totalH };
}

// ---- Grid blueprint ----

function drawGrid(
  config: { rows: number; columns: number; levels: number },
  locationMap: Map<string, Location>,
) {
  const CELL_SIZE = 32;
  const CELL_GAP = 3;
  const MARGIN = 60;
  const LABEL_SIZE = 28;
  const LEVEL_GAP = 40;
  const LEVEL_HEADER = 24;

  const gridW = LABEL_SIZE + config.columns * (CELL_SIZE + CELL_GAP);
  const gridH = LABEL_SIZE + config.rows * (CELL_SIZE + CELL_GAP);
  const totalW = MARGIN * 2 + gridW;
  const totalH = MARGIN * 2 + config.levels * (gridH + LEVEL_GAP + LEVEL_HEADER) - LEVEL_GAP + 30;

  const elements: React.ReactElement[] = [];
  const hitAreas: { x: number; y: number; w: number; h: number; code: string; label: string; occupied: boolean }[] = [];

  elements.push(<Rect key="bg" x={0} y={0} width={totalW} height={totalH} fill={COLORS.bg} />);
  elements.push(<Rect key="floor" x={MARGIN - 10} y={MARGIN - 10} width={totalW - MARGIN * 2 + 20} height={totalH - MARGIN * 2 + 20} fill={COLORS.floor} stroke={COLORS.wall} strokeWidth={3} cornerRadius={4} />);
  elements.push(<Text key="title" x={MARGIN} y={MARGIN - 5} text="PLANO DE PLANTA — CUADRICULA" fontSize={11} fill={COLORS.textLight} fontStyle="bold" letterSpacing={1} />);

  for (let l = 0; l < config.levels; l++) {
    const level = l + 1;
    const baseY = MARGIN + 20 + l * (gridH + LEVEL_GAP + LEVEL_HEADER);

    // Level label
    elements.push(<Text key={`level-${l}`} x={MARGIN} y={baseY} text={`NIVEL ${level}`} fontSize={10} fill={COLORS.text} fontStyle="bold" letterSpacing={0.5} />);

    // Level background
    elements.push(<Rect key={`levelbg-${l}`} x={MARGIN + LABEL_SIZE - 5} y={baseY + LEVEL_HEADER - 5} width={config.columns * (CELL_SIZE + CELL_GAP) + 10} height={config.rows * (CELL_SIZE + CELL_GAP) + LABEL_SIZE + 5} fill={COLORS.zoneFill} stroke={COLORS.gridLine} strokeWidth={1} cornerRadius={4} />);

    // Column headers
    for (let c = 0; c < config.columns; c++) {
      const cx = MARGIN + LABEL_SIZE + c * (CELL_SIZE + CELL_GAP);
      elements.push(<Text key={`col-${l}-${c}`} x={cx} y={baseY + LEVEL_HEADER} width={CELL_SIZE} text={`C${c + 1}`} fontSize={9} fill={COLORS.textLight} align="center" fontStyle="bold" />);
    }

    // Rows
    for (let r = 0; r < config.rows; r++) {
      const ry = baseY + LEVEL_HEADER + LABEL_SIZE + r * (CELL_SIZE + CELL_GAP);

      // Row label
      elements.push(<Text key={`row-${l}-${r}`} x={MARGIN} y={ry + 10} text={`F${r + 1}`} fontSize={9} fill={COLORS.textLight} fontStyle="bold" />);

      for (let c = 0; c < config.columns; c++) {
        const cx = MARGIN + LABEL_SIZE + c * (CELL_SIZE + CELL_GAP);
        const code = `${r + 1}-${c + 1}-${level}`;
        const loc = locationMap.get(code);
        const occ = loc?.occupied ?? false;
        const fill = occ ? COLORS.occupiedFill : COLORS.freeFill;
        const stroke = occ ? COLORS.occupied : COLORS.free;

        elements.push(<Rect key={`grid-${code}`} x={cx} y={ry} width={CELL_SIZE} height={CELL_SIZE} fill={fill} stroke={stroke} strokeWidth={1.5} cornerRadius={3} />);
        hitAreas.push({ x: cx, y: ry, w: CELL_SIZE, h: CELL_SIZE, code, label: `Fila ${r + 1}, Columna ${c + 1}, Nivel ${level}`, occupied: occ });
      }
    }
  }

  return { elements, hitAreas, width: totalW, height: totalH };
}

// ---- Blocks blueprint ----

function drawBlocks(
  config: { blocks: { code: string; name: string; depth: number; height: number }[] },
  locationMap: Map<string, Location>,
) {
  const CELL_W = 32;
  const CELL_H = 24;
  const CELL_GAP = 3;
  const BLOCK_PAD = 16;
  const BLOCK_HEADER = 30;
  const BLOCK_GAP = 24;
  const MARGIN = 50;
  const LABEL_SIZE = 24;

  const blockLayouts = config.blocks.map((block) => {
    const w = LABEL_SIZE + block.depth * (CELL_W + CELL_GAP) + BLOCK_PAD * 2;
    const h = LABEL_SIZE + block.height * (CELL_H + CELL_GAP) + BLOCK_PAD + BLOCK_HEADER;
    return { ...block, w, h };
  });

  // Arrange blocks horizontally, wrap if needed
  const MAX_ROW_W = 750;
  const positions: { x: number; y: number; block: typeof blockLayouts[0] }[] = [];
  let rowX = MARGIN;
  let rowY = MARGIN + 25;
  let rowMaxH = 0;

  for (const b of blockLayouts) {
    if (rowX + b.w > MAX_ROW_W && rowX > MARGIN) {
      rowX = MARGIN;
      rowY += rowMaxH + BLOCK_GAP;
      rowMaxH = 0;
    }
    positions.push({ x: rowX, y: rowY, block: b });
    rowX += b.w + BLOCK_GAP;
    rowMaxH = Math.max(rowMaxH, b.h);
  }

  const totalW = Math.max(...positions.map((p) => p.x + p.block.w)) + MARGIN;
  const totalH = Math.max(...positions.map((p) => p.y + p.block.h)) + MARGIN;

  const elements: React.ReactElement[] = [];
  const hitAreas: { x: number; y: number; w: number; h: number; code: string; label: string; occupied: boolean }[] = [];

  elements.push(<Rect key="bg" x={0} y={0} width={totalW} height={totalH} fill={COLORS.bg} />);
  elements.push(<Rect key="floor" x={MARGIN - 10} y={MARGIN - 10} width={totalW - MARGIN * 2 + 20} height={totalH - MARGIN * 2 + 20} fill={COLORS.floor} stroke={COLORS.wall} strokeWidth={3} cornerRadius={4} />);
  elements.push(<Text key="title" x={MARGIN} y={MARGIN - 5} text="PLANO DE PLANTA — BLOQUES" fontSize={11} fill={COLORS.textLight} fontStyle="bold" letterSpacing={1} />);

  for (const { x: bx, y: by, block } of positions) {
    // Block border
    elements.push(<Rect key={`block-${block.code}`} x={bx} y={by} width={block.w} height={block.h} fill={COLORS.zoneFill} stroke={COLORS.zoneBorder} strokeWidth={2} cornerRadius={6} />);

    // Block header
    elements.push(<Text key={`bh-${block.code}`} x={bx + BLOCK_PAD} y={by + 10} text={`${block.name} (${block.code})`} fontSize={11} fill={COLORS.text} fontStyle="bold" />);

    // Depth headers
    for (let d = 0; d < block.depth; d++) {
      const dx = bx + BLOCK_PAD + LABEL_SIZE + d * (CELL_W + CELL_GAP);
      elements.push(<Text key={`dh-${block.code}-${d}`} x={dx} y={by + BLOCK_HEADER} width={CELL_W} text={`P${d + 1}`} fontSize={9} fill={COLORS.textLight} align="center" fontStyle="bold" />);
    }

    // Cells (top = highest, bottom = level 1)
    for (let h = 0; h < block.height; h++) {
      const heightNum = block.height - h;
      const cy = by + BLOCK_HEADER + LABEL_SIZE + h * (CELL_H + CELL_GAP);

      // Height label
      elements.push(<Text key={`hl-${block.code}-${h}`} x={bx + BLOCK_PAD} y={cy + 6} text={`A${heightNum}`} fontSize={9} fill={COLORS.textLight} fontStyle="bold" />);

      for (let d = 0; d < block.depth; d++) {
        const cx = bx + BLOCK_PAD + LABEL_SIZE + d * (CELL_W + CELL_GAP);
        const code = `${block.code}-${d + 1}-${heightNum}`;
        const loc = locationMap.get(code);
        const occ = loc?.occupied ?? false;
        const fill = occ ? COLORS.occupiedFill : COLORS.freeFill;
        const stroke = occ ? COLORS.occupied : COLORS.free;

        elements.push(<Rect key={`bc-${code}`} x={cx} y={cy} width={CELL_W} height={CELL_H} fill={fill} stroke={stroke} strokeWidth={1.5} cornerRadius={3} />);
        hitAreas.push({ x: cx, y: cy, w: CELL_W, h: CELL_H, code, label: `${block.name}, Prof. ${d + 1}, Alt. ${heightNum}`, occupied: occ });
      }
    }
  }

  return { elements, hitAreas, width: totalW, height: totalH };
}

// ---- Main component ----

export function FloorPlan({ layout, config, locations }: FloorPlanProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const stageRef = useRef<Konva.Stage>(null);
  const [tooltip, setTooltip] = useState<TooltipData | null>(null);
  const [stageSize, setStageSize] = useState({ width: 800, height: 600 });
  const [scale, setScale] = useState(1);
  const [position, setPosition] = useState({ x: 0, y: 0 });

  const locationMap = useMemo(() => buildLocationMap(locations), [locations]);

  const { elements, hitAreas, width: planW, height: planH } = useMemo(() => {
    switch (layout) {
      case "aisles":
        return drawAisles(
          config as { aisles: number; shelves_per_aisle: number; positions_per_shelf: number; levels_per_position: number },
          locationMap,
        );
      case "zones":
        return drawZones(config as { zones: { code: string; name: string; cells: number }[] }, locationMap);
      case "grid":
        return drawGrid(config as { rows: number; columns: number; levels: number }, locationMap);
      case "blocks":
        return drawBlocks(config as { blocks: { code: string; name: string; depth: number; height: number }[] }, locationMap);
    }
  }, [layout, config, locationMap]);

  // Fit to container
  useEffect(() => {
    if (!containerRef.current) return;
    const containerW = containerRef.current.offsetWidth;
    const fitScale = Math.min(containerW / planW, 1);
    setStageSize({ width: containerW, height: Math.max(planH * fitScale, 400) });
    setScale(fitScale);
    setPosition({ x: 0, y: 0 });
  }, [planW, planH]);

  // Wheel zoom
  const handleWheel = useCallback((e: KonvaEventObject<WheelEvent>) => {
    e.evt.preventDefault();
    const stage = stageRef.current;
    if (!stage) return;

    const oldScale = scale;
    const pointer = stage.getPointerPosition();
    if (!pointer) return;

    const scaleBy = 1.08;
    const newScale = e.evt.deltaY < 0 ? oldScale * scaleBy : oldScale / scaleBy;
    const clampedScale = Math.min(Math.max(newScale, 0.3), 3);

    const mousePointTo = {
      x: (pointer.x - position.x) / oldScale,
      y: (pointer.y - position.y) / oldScale,
    };

    setScale(clampedScale);
    setPosition({
      x: pointer.x - mousePointTo.x * clampedScale,
      y: pointer.y - mousePointTo.y * clampedScale,
    });
  }, [scale, position]);

  // Mouse move for tooltip
  const handleMouseMove = useCallback((e: KonvaEventObject<MouseEvent>) => {
    const stage = stageRef.current;
    if (!stage) return;
    const pointer = stage.getPointerPosition();
    if (!pointer) return;

    // Transform pointer to plan coordinates
    const px = (pointer.x - position.x) / scale;
    const py = (pointer.y - position.y) / scale;

    const hit = hitAreas.find(
      (a) => px >= a.x && px <= a.x + a.w && py >= a.y && py <= a.y + a.h,
    );

    if (hit) {
      setTooltip({
        x: e.evt.clientX + 14,
        y: e.evt.clientY - 14,
        code: hit.code,
        label: hit.label,
        occupied: hit.occupied,
      });
      const container = stage.container();
      container.style.cursor = "pointer";
    } else {
      setTooltip(null);
      const container = stage.container();
      container.style.cursor = "grab";
    }
  }, [hitAreas, scale, position]);

  const handleMouseLeave = useCallback(() => setTooltip(null), []);

  // Stats
  const occupied = locations.filter((l) => l.occupied).length;
  const total = locations.length;
  const pct = total > 0 ? Math.round((occupied / total) * 100) : 0;

  // Reset view
  const resetView = useCallback(() => {
    if (!containerRef.current) return;
    const containerW = containerRef.current.offsetWidth;
    const fitScale = Math.min(containerW / planW, 1);
    setScale(fitScale);
    setPosition({ x: 0, y: 0 });
  }, [planW]);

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

      <div className={styles.toolbar}>
        <div className={styles.legend}>
          <div className={styles.legendItem}>
            <span className={`${styles.legendDot} ${styles.legendFree}`} />
            Libre
          </div>
          <div className={styles.legendItem}>
            <span className={`${styles.legendDot} ${styles.legendOccupied}`} />
            Ocupada
          </div>
        </div>
        <div className={styles.controls}>
          <button className={styles.controlBtn} onClick={() => setScale((s) => Math.min(s * 1.2, 3))}>+</button>
          <button className={styles.controlBtn} onClick={() => setScale((s) => Math.max(s / 1.2, 0.3))}>−</button>
          <button className={styles.controlBtn} onClick={resetView}>Ajustar</button>
          <span className={styles.zoomLabel}>{Math.round(scale * 100)}%</span>
        </div>
      </div>

      <div ref={containerRef} className={styles.canvasWrapper}>
        <Stage
          ref={stageRef}
          width={stageSize.width}
          height={stageSize.height}
          scaleX={scale}
          scaleY={scale}
          x={position.x}
          y={position.y}
          draggable
          onWheel={handleWheel}
          onMouseMove={handleMouseMove}
          onMouseLeave={handleMouseLeave}
          onDragEnd={(e) => setPosition({ x: e.target.x(), y: e.target.y() })}
        >
          <Layer>
            <Group>{elements}</Group>
          </Layer>
        </Stage>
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
