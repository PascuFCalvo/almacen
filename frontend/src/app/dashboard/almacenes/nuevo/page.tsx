"use client";

import { useState, FormEvent } from "react";
import { useRouter } from "next/navigation";
import { useWarehousesStore, WarehouseLayout } from "@/stores/warehouses.store";
import { PageHeader, Button, Card, Alert, Input, FormGrid } from "@/components/ui";
import styles from "./page.module.css";

const LAYOUTS: { value: WarehouseLayout; label: string; desc: string }[] = [
  { value: "aisles", label: "Pasillos", desc: "Pasillo > Estanteria > Posicion > Nivel (01-A-03-2)" },
  { value: "zones", label: "Zonas", desc: "Zona > Celda (REC-001, FRI-002)" },
  { value: "grid", label: "Grid", desc: "Fila > Columna > Nivel (2-3-2)" },
  { value: "blocks", label: "Bloques", desc: "Bloque > Profundidad > Altura (A-2-3)" },
];

export default function NuevoAlmacenPage() {
  const router = useRouter();
  const { createWarehouse, loading, error, clearError } = useWarehousesStore();
  const [name, setName] = useState("");
  const [layout, setLayout] = useState<WarehouseLayout>("aisles");

  // Aisles config
  const [aisles, setAisles] = useState(5);
  const [shelves, setShelves] = useState(4);
  const [positions, setPositions] = useState(10);
  const [levels, setLevels] = useState(3);

  // Zones config
  const [zones, setZones] = useState([
    { code: "REC", name: "Recepcion", cells: 10 },
    { code: "ALM", name: "Almacenaje", cells: 50 },
    { code: "FRI", name: "Frio", cells: 20 },
    { code: "EXP", name: "Expedicion", cells: 10 },
  ]);

  // Grid config
  const [rows, setRows] = useState(10);
  const [columns, setColumns] = useState(8);
  const [gridLevels, setGridLevels] = useState(3);

  // Blocks config
  const [blocks, setBlocks] = useState([
    { code: "A", name: "Materia Prima", depth: 5, height: 3 },
    { code: "B", name: "Producto Terminado", depth: 4, height: 2 },
  ]);

  function getConfig() {
    switch (layout) {
      case "aisles":
        return { aisles, shelves_per_aisle: shelves, positions_per_shelf: positions, levels_per_position: levels };
      case "zones":
        return { zones };
      case "grid":
        return { rows, columns, levels: gridLevels };
      case "blocks":
        return { blocks };
    }
  }

  function getTotalLocations(): number {
    switch (layout) {
      case "aisles": return aisles * shelves * positions * levels;
      case "zones": return zones.reduce((sum, z) => sum + z.cells, 0);
      case "grid": return rows * columns * gridLevels;
      case "blocks": return blocks.reduce((sum, b) => sum + b.depth * b.height, 0);
    }
  }

  function updateZone(index: number, field: string, value: string | number) {
    setZones(zones.map((z, i) => i === index ? { ...z, [field]: value } : z));
  }

  function updateBlock(index: number, field: string, value: string | number) {
    setBlocks(blocks.map((b, i) => i === index ? { ...b, [field]: value } : b));
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    const success = await createWarehouse({ name, layout, config: getConfig() });
    if (success) router.push("/dashboard/almacenes");
  }

  return (
    <div>
      <PageHeader
        title="Nuevo almacen"
        backHref="/dashboard/almacenes"
        backLabel="← Volver"
      />

      <Card>
        <form onSubmit={handleSubmit} className={styles.form}>
          {error && (
            <Alert variant="error" onClose={clearError}>
              {error}
            </Alert>
          )}

          <Input
            label="Nombre del almacen *"
            value={name}
            onChange={(e) => setName(e.target.value)}
            required
            placeholder="Ej: Almacen Principal"
          />

          <div>
            <label className={styles.label}>Tipo de layout *</label>
            <div className={styles.layoutGrid}>
              {LAYOUTS.map((l) => (
                <button
                  key={l.value}
                  type="button"
                  onClick={() => setLayout(l.value)}
                  className={styles.layoutCard}
                  style={{
                    borderColor: layout === l.value ? "#111" : "#ddd",
                    backgroundColor: layout === l.value ? "#f8f8f8" : "#fff",
                  }}
                >
                  <strong>{l.label}</strong>
                  <span className={styles.layoutDesc}>{l.desc}</span>
                </button>
              ))}
            </div>
          </div>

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
              {zones.map((z, i) => (
                <FormGrid key={i} className={styles.configGrid}>
                  <Input label="Codigo" value={z.code} onChange={(e) => updateZone(i, "code", e.target.value.toUpperCase())} />
                  <Input label="Nombre" value={z.name} onChange={(e) => updateZone(i, "name", e.target.value)} />
                  <Input label="Celdas" type="number" min={1} value={z.cells} onChange={(e) => updateZone(i, "cells", +e.target.value)} />
                  <Button type="button" variant="danger" size="sm" onClick={() => setZones(zones.filter((_, j) => j !== i))}>&times;</Button>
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
              {blocks.map((b, i) => (
                <FormGrid key={i} className={styles.configGrid}>
                  <Input label="Codigo" value={b.code} onChange={(e) => updateBlock(i, "code", e.target.value.toUpperCase())} />
                  <Input label="Nombre" value={b.name} onChange={(e) => updateBlock(i, "name", e.target.value)} />
                  <Input label="Profundidad" type="number" min={1} value={b.depth} onChange={(e) => updateBlock(i, "depth", +e.target.value)} />
                  <Input label="Altura" type="number" min={1} value={b.height} onChange={(e) => updateBlock(i, "height", +e.target.value)} />
                  <Button type="button" variant="danger" size="sm" onClick={() => setBlocks(blocks.filter((_, j) => j !== i))}>&times;</Button>
                </FormGrid>
              ))}
              <button type="button" onClick={() => setBlocks([...blocks, { code: "", name: "", depth: 3, height: 2 }])} className={styles.addItemBtn}>+ Agregar bloque</button>
            </div>
          )}

          <div className={styles.summary}>
            Se generaran <strong>{getTotalLocations().toLocaleString()}</strong> ubicaciones
          </div>

          <Button type="submit" variant="primary" disabled={loading} style={{ opacity: loading ? 0.7 : 1, width: "100%" }}>
            {loading ? "Creando..." : "Crear almacen"}
          </Button>
        </form>
      </Card>
    </div>
  );
}
