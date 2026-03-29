"use client";

import { useState, FormEvent } from "react";
import { WarehouseLayout } from "@/stores/warehouses.store";
import { Button, Alert, Select, Input, FormGrid } from "@/components/ui";
import styles from "./reconfigure-form.module.css";

interface ReconfigureFormProps {
  currentLayout: WarehouseLayout;
  currentConfig: Record<string, unknown>;
  loading: boolean;
  onSubmit: (layout: WarehouseLayout, config: Record<string, unknown>) => Promise<void>;
}

export function ReconfigureForm({ currentLayout, currentConfig, loading, onSubmit }: ReconfigureFormProps) {
  const [layout, setLayout] = useState<WarehouseLayout>(currentLayout);

  // Aisles
  const aislesConf = currentLayout === "aisles" ? currentConfig : {};
  const [aisles, setAisles] = useState((aislesConf as any).aisles || 5);
  const [shelves, setShelves] = useState((aislesConf as any).shelves_per_aisle || 4);
  const [positions, setPositions] = useState((aislesConf as any).positions_per_shelf || 10);
  const [levels, setLevels] = useState((aislesConf as any).levels_per_position || 3);

  // Zones
  const [zones, setZones] = useState(
    currentLayout === "zones" && Array.isArray((currentConfig as any).zones)
      ? (currentConfig as any).zones
      : [{ code: "REC", name: "Recepcion", cells: 10 }, { code: "ALM", name: "Almacenaje", cells: 50 }]
  );

  // Grid
  const gridConf = currentLayout === "grid" ? currentConfig : {};
  const [rows, setRows] = useState((gridConf as any).rows || 10);
  const [columns, setColumns] = useState((gridConf as any).columns || 8);
  const [gridLevels, setGridLevels] = useState((gridConf as any).levels || 3);

  // Blocks
  const [blocks, setBlocks] = useState(
    currentLayout === "blocks" && Array.isArray((currentConfig as any).blocks)
      ? (currentConfig as any).blocks
      : [{ code: "A", name: "Materia Prima", depth: 5, height: 3 }]
  );

  function getConfig(): Record<string, unknown> {
    switch (layout) {
      case "aisles": return { aisles, shelves_per_aisle: shelves, positions_per_shelf: positions, levels_per_position: levels };
      case "zones": return { zones };
      case "grid": return { rows, columns, levels: gridLevels };
      case "blocks": return { blocks };
    }
  }

  function getTotal(): number {
    switch (layout) {
      case "aisles": return aisles * shelves * positions * levels;
      case "zones": return zones.reduce((s: number, z: any) => s + z.cells, 0);
      case "grid": return rows * columns * gridLevels;
      case "blocks": return blocks.reduce((s: number, b: any) => s + b.depth * b.height, 0);
    }
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    await onSubmit(layout, getConfig());
  }

  return (
    <form onSubmit={handleSubmit} className={styles.form}>
      <Alert variant="warning">
        Las ubicaciones ocupadas que coincidan por codigo se preservaran. Las que ya no existan en la nueva configuracion se perderan.
      </Alert>

      <Select
        label="Layout"
        value={layout}
        onChange={(e) => setLayout(e.target.value as WarehouseLayout)}
      >
        <option value="aisles">Pasillos (01-A-03-2)</option>
        <option value="zones">Zonas (REC-001)</option>
        <option value="grid">Grid (2-3-2)</option>
        <option value="blocks">Bloques (A-2-3)</option>
      </Select>

      {layout === "aisles" && (
        <FormGrid>
          <Input label="Pasillos" type="number" min={1} value={aisles} onChange={(e) => setAisles(+e.target.value)} />
          <Input label="Estanterias/pasillo" type="number" min={1} value={shelves} onChange={(e) => setShelves(+e.target.value)} />
          <Input label="Posiciones/estanteria" type="number" min={1} value={positions} onChange={(e) => setPositions(+e.target.value)} />
          <Input label="Niveles/posicion" type="number" min={1} value={levels} onChange={(e) => setLevels(+e.target.value)} />
        </FormGrid>
      )}

      {layout === "zones" && (
        <div>
          {zones.map((z: any, i: number) => (
            <FormGrid key={i} className={styles.configGrid}>
              <Input label="Codigo" value={z.code} onChange={(e: React.ChangeEvent<HTMLInputElement>) => setZones(zones.map((x: any, j: number) => j === i ? { ...x, code: e.target.value.toUpperCase() } : x))} />
              <Input label="Nombre" value={z.name} onChange={(e: React.ChangeEvent<HTMLInputElement>) => setZones(zones.map((x: any, j: number) => j === i ? { ...x, name: e.target.value } : x))} />
              <Input label="Celdas" type="number" min={1} value={z.cells} onChange={(e: React.ChangeEvent<HTMLInputElement>) => setZones(zones.map((x: any, j: number) => j === i ? { ...x, cells: +e.target.value } : x))} />
              <Button type="button" variant="danger" size="sm" onClick={() => setZones(zones.filter((_: any, j: number) => j !== i))}>&times;</Button>
            </FormGrid>
          ))}
          <button type="button" onClick={() => setZones([...zones, { code: "", name: "", cells: 10 }])} className={styles.addItemBtn}>+ Agregar zona</button>
        </div>
      )}

      {layout === "grid" && (
        <FormGrid>
          <Input label="Filas" type="number" min={1} value={rows} onChange={(e) => setRows(+e.target.value)} />
          <Input label="Columnas" type="number" min={1} value={columns} onChange={(e) => setColumns(+e.target.value)} />
          <Input label="Niveles" type="number" min={1} value={gridLevels} onChange={(e) => setGridLevels(+e.target.value)} />
        </FormGrid>
      )}

      {layout === "blocks" && (
        <div>
          {blocks.map((b: any, i: number) => (
            <FormGrid key={i} className={styles.configGrid}>
              <Input label="Codigo" value={b.code} onChange={(e: React.ChangeEvent<HTMLInputElement>) => setBlocks(blocks.map((x: any, j: number) => j === i ? { ...x, code: e.target.value.toUpperCase() } : x))} />
              <Input label="Nombre" value={b.name} onChange={(e: React.ChangeEvent<HTMLInputElement>) => setBlocks(blocks.map((x: any, j: number) => j === i ? { ...x, name: e.target.value } : x))} />
              <Input label="Profundidad" type="number" min={1} value={b.depth} onChange={(e: React.ChangeEvent<HTMLInputElement>) => setBlocks(blocks.map((x: any, j: number) => j === i ? { ...x, depth: +e.target.value } : x))} />
              <Input label="Altura" value={b.height} onChange={(e: React.ChangeEvent<HTMLInputElement>) => setBlocks(blocks.map((x: any, j: number) => j === i ? { ...x, height: +e.target.value } : x))} />
              <Button type="button" variant="danger" size="sm" onClick={() => setBlocks(blocks.filter((_: any, j: number) => j !== i))}>&times;</Button>
            </FormGrid>
          ))}
          <button type="button" onClick={() => setBlocks([...blocks, { code: "", name: "", depth: 3, height: 2 }])} className={styles.addItemBtn}>+ Agregar bloque</button>
        </div>
      )}

      <div className={styles.summary}>
        Se generaran <strong>{getTotal().toLocaleString()}</strong> ubicaciones
      </div>

      <Button type="submit" variant="primary" disabled={loading} style={{ opacity: loading ? 0.7 : 1 }}>
        {loading ? "Reconfigurando..." : "Aplicar reconfiguracion"}
      </Button>
    </form>
  );
}
