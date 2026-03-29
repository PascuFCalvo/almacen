"use client";

import { useEffect, useState, FormEvent } from "react";
import { useRouter } from "next/navigation";
import { useStockCountsStore } from "@/stores/stock-counts.store";
import { useWarehousesStore } from "@/stores/warehouses.store";
import { Button, Card, PageHeader, Alert, Select, Textarea, FormGrid, Field } from "@/components/ui";

export default function NuevoConteoPage() {
  const router = useRouter();
  const { createCount, loading, error, clearError } = useStockCountsStore();
  const { warehouses, fetchWarehouses } = useWarehousesStore();

  const [warehouseId, setWarehouseId] = useState("");
  const [notes, setNotes] = useState("");

  useEffect(() => { fetchWarehouses(); }, [fetchWarehouses]);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (!warehouseId) return;
    const ok = await createCount(warehouseId, notes || undefined);
    if (ok) router.push("/dashboard/conteos");
  }

  return (
    <div>
      <PageHeader title="Nuevo conteo" backHref="/dashboard/conteos" backLabel="← Volver" />
      <Card>
        <form onSubmit={handleSubmit}>
          {error && <div style={{ marginBottom: "16px" }}><Alert variant="error" onClose={clearError}>{error}</Alert></div>}
          <FormGrid>
            <Select label="Almacen *" value={warehouseId} onChange={(e) => setWarehouseId(e.target.value)}>
              <option value="">Seleccionar almacen...</option>
              {warehouses.map((w) => <option key={w.id} value={w.id}>{w.name}</option>)}
            </Select>
            <Textarea label="Notas" fullWidth value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Observaciones sobre el conteo..." />
          </FormGrid>
          <Field fullWidth>
            <Button type="submit" variant="primary" size="lg" disabled={loading || !warehouseId} style={{ width: "100%", marginTop: "8px" }}>
              {loading ? "Generando..." : "Generar conteo"}
            </Button>
          </Field>
          <p style={{ fontSize: "12px", color: "#888", marginTop: "8px" }}>Se generaran lineas para todo el inventario del almacen seleccionado.</p>
        </form>
      </Card>
    </div>
  );
}
