"use client";

import { useEffect, useState } from "react";
import { useMovementsStore, MOVEMENT_LABELS, MOVEMENT_COLORS } from "@/stores/movements.store";
import { useProductsStore } from "@/stores/products.store";
import { useWarehousesStore } from "@/stores/warehouses.store";
import { supabase } from "@/lib/supabase";
import { PageHeader, Alert, Tabs, Button, Select, Input, FormGrid, Field } from "@/components/ui";
import styles from "./page.module.css";

const TYPE_OPTIONS: { value: string; label: string }[] = [
  { value: "", label: "Todos los tipos" },
  ...Object.entries(MOVEMENT_LABELS).map(([value, label]) => ({ value, label })),
];

const TABS = [
  { key: "historial", label: "Historial" },
  { key: "entrada",   label: "Entrada" },
  { key: "salida",    label: "Salida" },
  { key: "mover",     label: "Mover" },
];

export default function MovimientosPage() {
  const { movements, loading, error, fetchMovements, stockEntry, stockExit, moveStock, clearError } = useMovementsStore();
  const { products, fetchProducts } = useProductsStore();
  const { warehouses, locations, fetchWarehouses, fetchLocations } = useWarehousesStore();

  const [filterType, setFilterType] = useState("");
  const [tab, setTab] = useState("historial");

  // Entry/Exit form
  const [productId, setProductId] = useState("");
  const [warehouseId, setWarehouseId] = useState("");
  const [locationId, setLocationId] = useState("");
  const [quantity, setQuantity] = useState(1);
  const [notes, setNotes] = useState("");

  // Move form
  const [moveProductId, setMoveProductId] = useState("");
  const [moveInventory, setMoveInventory] = useState<any[]>([]);
  const [fromEntryId, setFromEntryId] = useState("");
  const [toWarehouseId, setToWarehouseId] = useState("");
  const [toLocationId, setToLocationId] = useState("");
  const [moveQty, setMoveQty] = useState(1);
  const [moveNotes, setMoveNotes] = useState("");

  const [toLocations, setToLocations] = useState<typeof locations>([]);

  useEffect(() => { fetchMovements({ type: filterType || undefined, limit: 100 }); }, [fetchMovements, filterType]);
  useEffect(() => { fetchProducts(); fetchWarehouses(); }, [fetchProducts, fetchWarehouses]);
  useEffect(() => { if (warehouseId) fetchLocations(warehouseId); }, [warehouseId, fetchLocations]);

  // Cargar inventario del producto seleccionado para mover
  useEffect(() => {
    if (moveProductId) {
      supabase.auth.getSession().then(({ data: s }) => {
        fetch(`${process.env.NEXT_PUBLIC_API_URL || "http://localhost:3001/api"}/products/${moveProductId}/inventory`, {
          headers: { Authorization: `Bearer ${s.session?.access_token}` },
        }).then(r => r.ok ? r.json() : { entries: [] })
          .then(d => setMoveInventory(d.entries || []))
          .catch(() => setMoveInventory([]));
      });
    } else { setMoveInventory([]); }
    setFromEntryId("");
  }, [moveProductId]);

  useEffect(() => {
    if (toWarehouseId) {
      supabase.auth.getSession().then(({ data: s }) => {
        fetch(`${process.env.NEXT_PUBLIC_API_URL || "http://localhost:3001/api"}/warehouses/${toWarehouseId}/locations`, {
          headers: { Authorization: `Bearer ${s.session?.access_token}` },
        }).then(r => r.ok ? r.json() : []).then(setToLocations).catch(() => setToLocations([]));
      });
    } else { setToLocations([]); }
  }, [toWarehouseId]);

  async function handleEntry() {
    if (!productId || !warehouseId || !locationId) return;
    const ok = await stockEntry({ product_id: productId, warehouse_id: warehouseId, location_id: locationId, quantity, notes: notes || undefined });
    if (ok) { resetForm(); fetchMovements({ limit: 100 }); setTab("historial"); }
  }

  async function handleExit() {
    if (!productId || !warehouseId || !locationId) return;
    const ok = await stockExit({ product_id: productId, warehouse_id: warehouseId, location_id: locationId, quantity, notes: notes || undefined });
    if (ok) { resetForm(); fetchMovements({ limit: 100 }); setTab("historial"); }
  }

  async function handleMove() {
    const fromEntry = moveInventory.find((e) => e.id === fromEntryId);
    if (!moveProductId || !fromEntry || !toWarehouseId || !toLocationId) return;
    const ok = await moveStock({
      product_id: moveProductId,
      from_warehouse_id: fromEntry.warehouse_id, from_location_id: fromEntry.location_id,
      to_warehouse_id: toWarehouseId, to_location_id: toLocationId,
      quantity: moveQty, notes: moveNotes || undefined,
    });
    if (ok) { resetMoveForm(); fetchMovements({ limit: 100 }); setTab("historial"); }
  }

  const selectedFromEntry = moveInventory.find((e) => e.id === fromEntryId);
  const maxMoveQty = selectedFromEntry?.quantity || 1;

  function resetForm() { setProductId(""); setWarehouseId(""); setLocationId(""); setQuantity(1); setNotes(""); }
  function resetMoveForm() { setMoveProductId(""); setFromEntryId(""); setMoveInventory([]); setToWarehouseId(""); setToLocationId(""); setMoveQty(1); setMoveNotes(""); }

  function formatDate(d: string) { return new Date(d).toLocaleString("es-ES", { day: "2-digit", month: "2-digit", year: "numeric", hour: "2-digit", minute: "2-digit" }); }

  return (
    <div>
      <PageHeader title="Movimientos" />

      {error && <Alert variant="error" onClose={clearError}>{error}</Alert>}

      <Tabs tabs={TABS} active={tab} onChange={setTab} />

      {tab === "historial" && (
        <div className={styles.section}>
          <div className={styles["filter-row"]}>
            <Select value={filterType} onChange={(e) => setFilterType(e.target.value)}>
              {TYPE_OPTIONS.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
            </Select>
          </div>

          {loading ? <p className={styles.loading}>Cargando...</p> : (
            <div className={styles.timeline}>
              {movements.map((m) => (
                <div key={m.id} className={styles.entry}>
                  <div className={styles.dot} style={{ backgroundColor: MOVEMENT_COLORS[m.type] }} />
                  <div className={styles["entry-content"]}>
                    <div className={styles["entry-header"]}>
                      <span className={styles["type-badge"]} style={{ color: MOVEMENT_COLORS[m.type], backgroundColor: MOVEMENT_COLORS[m.type] + "15" }}>
                        {MOVEMENT_LABELS[m.type]}
                      </span>
                      <span className={styles.date}>{formatDate(m.created_at)}</span>
                    </div>
                    <div className={styles["entry-details"]}>
                      {m.products && <span><strong>{m.products.sku}</strong> {m.products.name}</span>}
                      {m.warehouses && <span className={styles.detail}>{m.warehouses.name}</span>}
                      {m.locations && <span className={styles.detail}><code>{m.locations.code}</code></span>}
                      {m.quantity !== null && <span className={styles.detail}>Cantidad: {m.quantity}</span>}
                      {m.previous_quantity !== null && <span className={styles.detail}>(antes: {m.previous_quantity})</span>}
                    </div>
                    {m.notes && <p className={styles.notes}>{m.notes}</p>}
                    {(m as any).user_full_name && <span className={styles.user}>por {(m as any).user_full_name}</span>}
                  </div>
                </div>
              ))}
              {movements.length === 0 && <p className={styles.empty}>Sin movimientos registrados</p>}
            </div>
          )}
        </div>
      )}

      {(tab === "entrada" || tab === "salida") && (
        <div className={styles.section}>
          <h2 className={styles["section-title"]}>{tab === "entrada" ? "Entrada de stock (proveedor)" : "Salida de stock (expedicion)"}</h2>
          <FormGrid>
            <Select label="Producto *" value={productId} onChange={(e) => setProductId(e.target.value)}>
              <option value="">Seleccionar...</option>
              {products.map((p) => <option key={p.id} value={p.id}>{p.sku} - {p.name}</option>)}
            </Select>
            <Select label="Almacen *" value={warehouseId} onChange={(e) => { setWarehouseId(e.target.value); setLocationId(""); }}>
              <option value="">Seleccionar...</option>
              {warehouses.map((w) => <option key={w.id} value={w.id}>{w.name}</option>)}
            </Select>
            <Select label="Ubicacion *" value={locationId} onChange={(e) => setLocationId(e.target.value)} disabled={!warehouseId}>
              <option value="">Seleccionar...</option>
              {locations.map((l) => <option key={l.id} value={l.id}>{l.code} - {l.label}</option>)}
            </Select>
            <Input label="Cantidad *" type="number" min={1} value={quantity} onChange={(e) => setQuantity(+e.target.value)} />
            <Input
              label="Notas"
              fullWidth
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder={tab === "entrada" ? "Ej: Proveedor X, Albaran #123" : "Ej: Pedido #456, Cliente Y"}
            />
          </FormGrid>
          <Button
            variant="primary"
            onClick={tab === "entrada" ? handleEntry : handleExit}
            disabled={!productId || !locationId}
            style={{ width: "100%" }}
          >
            {tab === "entrada" ? "Registrar entrada" : "Registrar salida"}
          </Button>
        </div>
      )}

      {tab === "mover" && (
        <div className={styles.section}>
          <h2 className={styles["section-title"]}>Mover stock entre ubicaciones</h2>
          <FormGrid>
            <Select label="Producto *" fullWidth value={moveProductId} onChange={(e) => setMoveProductId(e.target.value)}>
              <option value="">Seleccionar...</option>
              {products.map((p) => <option key={p.id} value={p.id}>{p.sku} - {p.name}</option>)}
            </Select>

            {moveProductId && moveInventory.length === 0 && (
              <Field fullWidth>
                <Alert variant="warning">Este producto no tiene stock en ninguna ubicacion.</Alert>
              </Field>
            )}

            {moveInventory.length > 0 && (
              <>
                <Select label="Origen (donde esta ahora) *" fullWidth value={fromEntryId} onChange={(e) => { setFromEntryId(e.target.value); setMoveQty(1); }}>
                  <option value="">Seleccionar ubicacion...</option>
                  {moveInventory.map((e) => (
                    <option key={e.id} value={e.id}>
                      {e.warehouses?.name} / {e.locations?.code} — {e.quantity} uds
                    </option>
                  ))}
                </Select>

                {selectedFromEntry && (
                  <Field fullWidth>
                    <Alert variant="info">
                      Stock disponible en origen: <strong>{selectedFromEntry.quantity}</strong> unidades
                    </Alert>
                  </Field>
                )}

                <Field fullWidth><span className={styles["label-bold"]}>Destino</span></Field>

                <Select label="Almacen destino *" value={toWarehouseId} onChange={(e) => { setToWarehouseId(e.target.value); setToLocationId(""); }}>
                  <option value="">Seleccionar...</option>
                  {warehouses.map((w) => <option key={w.id} value={w.id}>{w.name}</option>)}
                </Select>
                <Select label="Ubicacion destino *" value={toLocationId} onChange={(e) => setToLocationId(e.target.value)} disabled={!toWarehouseId}>
                  <option value="">Seleccionar...</option>
                  {toLocations.map((l: any) => <option key={l.id} value={l.id}>{l.code}</option>)}
                </Select>

                <Input label={`Cantidad * (max ${maxMoveQty})`} type="number" min={1} max={maxMoveQty} value={moveQty} onChange={(e) => setMoveQty(Math.min(+e.target.value, maxMoveQty))} />
                <Input label="Notas" value={moveNotes} onChange={(e) => setMoveNotes(e.target.value)} placeholder="Motivo del movimiento" />
              </>
            )}
          </FormGrid>
          {moveInventory.length > 0 && (
            <Button
              variant="primary"
              onClick={handleMove}
              disabled={!fromEntryId || !toLocationId}
              style={{ width: "100%" }}
            >
              Mover stock
            </Button>
          )}
        </div>
      )}
    </div>
  );
}
