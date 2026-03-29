"use client";

import { useEffect, useState, FormEvent } from "react";
import { useParams, useRouter } from "next/navigation";
import { useProductsStore, ProductUnit } from "@/stores/products.store";
import { useCategoriesStore } from "@/stores/categories.store";
import { useWarehousesStore } from "@/stores/warehouses.store";
import { MOVEMENT_LABELS, MOVEMENT_COLORS, MovementType } from "@/stores/movements.store";
import { ConfirmModal } from "@/components/ui/confirm-modal";
import {
  Button,
  Card,
  PageHeader,
  Alert,
  Badge,
  Tabs,
  TableWrapper,
  Table,
  Th,
  Tr,
  Td,
  TableEmpty,
  Input,
  Select,
  FormGrid,
  Field,
} from "@/components/ui";
import styles from "./page.module.css";

const UNITS: { value: ProductUnit; label: string }[] = [
  { value: "unidad", label: "Unidad" }, { value: "kg", label: "Kg" }, { value: "litro", label: "Litro" },
  { value: "metro", label: "Metro" }, { value: "caja", label: "Caja" }, { value: "palet", label: "Palet" },
];

export default function ProductoDetallePage() {
  const { id } = useParams() as { id: string };
  const router = useRouter();
  const {
    selectedProduct, inventory, totalStock, loading, error,
    fetchProduct, fetchInventory, updateProduct,
    addToLocation, updateQuantity, removeFromLocation,
    fetchTimeline, fetchSuggestedLocations,
    clearError, clearSelected,
  } = useProductsStore();
  const { categories, fetchCategories } = useCategoriesStore();
  const { warehouses, locations, fetchWarehouses, fetchLocations } = useWarehousesStore();

  const [tab, setTab] = useState<"info" | "inventory" | "timeline">("inventory");
  const [editing, setEditing] = useState(false);
  const [editData, setEditData] = useState<Record<string, unknown>>({});

  // Add to location form
  const [showAdd, setShowAdd] = useState(false);
  const [addWarehouseId, setAddWarehouseId] = useState("");
  const [addLocationId, setAddLocationId] = useState("");
  const [addQty, setAddQty] = useState(1);

  // Edit quantity
  const [editQtyId, setEditQtyId] = useState<string | null>(null);
  const [editQtyValue, setEditQtyValue] = useState(0);

  const [removeId, setRemoveId] = useState<string | null>(null);

  // Timeline
  const [timeline, setTimeline] = useState<any[]>([]);
  const [timelineType, setTimelineType] = useState("");
  const [timelineFrom, setTimelineFrom] = useState("");
  const [timelineTo, setTimelineTo] = useState("");

  // Suggestions
  const [suggestions, setSuggestions] = useState<any[]>([]);

  useEffect(() => {
    fetchProduct(id);
    fetchInventory(id);
    fetchCategories();
    fetchWarehouses();
    return () => clearSelected();
  }, [id, fetchProduct, fetchInventory, fetchCategories, fetchWarehouses, clearSelected]);

  useEffect(() => {
    if (addWarehouseId) {
      fetchLocations(addWarehouseId);
      fetchSuggestedLocations(id, addWarehouseId).then(setSuggestions);
    } else {
      setSuggestions([]);
    }
  }, [addWarehouseId, fetchLocations, fetchSuggestedLocations, id]);

  useEffect(() => {
    if (tab === "timeline") {
      fetchTimeline(id, {
        type: timelineType || undefined,
        from: timelineFrom || undefined,
        to: timelineTo || undefined,
      }).then(setTimeline);
    }
  }, [tab, id, timelineType, timelineFrom, timelineTo, fetchTimeline]);

  function startEdit() {
    if (!selectedProduct) return;
    setEditData({
      name: selectedProduct.name,
      sku: selectedProduct.sku,
      barcode: selectedProduct.barcode || "",
      description: selectedProduct.description || "",
      category_id: selectedProduct.category_id || "",
      supplier: selectedProduct.supplier || "",
      price: selectedProduct.price,
      unit: selectedProduct.unit,
      weight: selectedProduct.weight || "",
      dimensions: selectedProduct.dimensions || "",
      min_stock: selectedProduct.min_stock,
    });
    setEditing(true);
  }

  async function handleSave(e: FormEvent) {
    e.preventDefault();
    const data = { ...editData };
    if (!data.barcode) delete data.barcode;
    if (!data.description) delete data.description;
    if (!data.category_id) data.category_id = null;
    if (!data.supplier) delete data.supplier;
    if (!data.weight) delete data.weight; else data.weight = parseFloat(data.weight as string);
    if (!data.dimensions) delete data.dimensions;
    const ok = await updateProduct(id, data);
    if (ok) setEditing(false);
  }

  async function handleAddToLocation() {
    if (!addLocationId || !addWarehouseId) return;
    const ok = await addToLocation(id, addLocationId, addWarehouseId, addQty);
    if (ok) { setShowAdd(false); setAddWarehouseId(""); setAddLocationId(""); setAddQty(1); }
  }

  async function handleUpdateQty() {
    if (!editQtyId) return;
    await updateQuantity(id, editQtyId, editQtyValue);
    setEditQtyId(null);
  }

  async function handleRemove() {
    if (!removeId) return;
    await removeFromLocation(id, removeId);
    setRemoveId(null);
  }

  if (loading && !selectedProduct) return <p className={styles.loadingText}>Cargando...</p>;

  const p = selectedProduct;
  const usedLocationIds = new Set(inventory.map((e) => e.location_id));
  const availableLocations = locations.filter((l) => !usedLocationIds.has(l.id) && !l.occupied);

  return (
    <div>
      <PageHeader
        title={p?.name ?? ""}
        backHref="/dashboard/productos"
        backLabel="← Volver"
      />

      {p && (
        <Card style={{ marginBottom: "20px" }}>
          <div className={styles.headerTop}>
            <div>
              <code className={styles.skuBig}>{p.sku}</code>
              {p.categories?.name && (
                <span style={{ marginLeft: "8px" }}><Badge color="blue">{p.categories.name}</Badge></span>
              )}
            </div>
            <div className={styles.stockBox}>
              <span className={styles.stockValue}>{totalStock}</span>
              <span className={styles.stockLabel}>Stock total ({p.unit})</span>
              {totalStock < p.min_stock && <span className={styles.stockWarning}>Bajo minimo ({p.min_stock})</span>}
            </div>
          </div>
        </Card>
      )}

      {error && <Alert variant="error" onClose={clearError} className={styles.alertSpacing}>{error}</Alert>}

      <Tabs
        tabs={[
          { key: "inventory", label: `Inventario (${inventory.length})` },
          { key: "timeline", label: "Historial" },
          { key: "info", label: "Informacion" },
        ]}
        active={tab}
        onChange={(key) => setTab(key as "info" | "inventory" | "timeline")}
      />

      {tab === "inventory" && (
        <Card className={styles.section}>
          <div className={styles.sectionHeader}>
            <h2 className={styles.sectionTitle}>Ubicaciones</h2>
            <Button variant="primary" size="sm" onClick={() => setShowAdd(true)}>+ Asignar ubicacion</Button>
          </div>

          {showAdd && (
            <>
              <div className={styles.addForm}>
                <select value={addWarehouseId} onChange={(e) => { setAddWarehouseId(e.target.value); setAddLocationId(""); }} className={styles.select}>
                  <option value="">Almacen...</option>
                  {warehouses.map((w) => <option key={w.id} value={w.id}>{w.name}</option>)}
                </select>
                <select value={addLocationId} onChange={(e) => setAddLocationId(e.target.value)} className={styles.select} disabled={!addWarehouseId}>
                  <option value="">Ubicacion...</option>
                  {availableLocations.map((l) => <option key={l.id} value={l.id}>{l.code} - {l.label}</option>)}
                </select>
                <input type="number" min={1} value={addQty} onChange={(e) => setAddQty(+e.target.value)} className={styles.selectSmall} />
                <Button variant="primary" size="sm" onClick={handleAddToLocation} disabled={!addLocationId}>Asignar</Button>
                <Button variant="secondary" size="sm" onClick={() => setShowAdd(false)}>Cancelar</Button>
              </div>
              {suggestions.length > 0 && addWarehouseId && (
                <div className={styles.suggestionsBox}>
                  <span className={styles.suggestionsTitle}>Ubicaciones sugeridas:</span>
                  <div className={styles.suggestionsRow}>
                    {suggestions.map((s: any) => (
                      <button
                        key={s.id}
                        className={styles.suggestionChip}
                        onClick={() => setAddLocationId(s.id)}
                        style={{ borderColor: addLocationId === s.id ? "#2563eb" : "#ddd", backgroundColor: addLocationId === s.id ? "#eff6ff" : "#fff" }}
                      >
                        <code>{s.code}</code>
                        <span className={styles.suggestionScore}>{s.score}pts</span>
                        {s.reasons.length > 0 && <span className={styles.suggestionReasons}>{s.reasons[0]}</span>}
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </>
          )}

          <TableWrapper>
            <Table>
              <thead><tr>
                <Th>Almacen</Th>
                <Th>Ubicacion</Th>
                <Th>Cantidad</Th>
                <Th align="right">Acciones</Th>
              </tr></thead>
              <tbody>
                {inventory.map((e) => (
                  <Tr key={e.id}>
                    <Td>{e.warehouses?.name || "—"}</Td>
                    <Td><code className={styles.locCode}>{e.locations?.code}</code> {e.locations?.label}</Td>
                    <Td>
                      {editQtyId === e.id ? (
                        <div className={styles.qtyEditRow}>
                          <input type="number" min={0} value={editQtyValue} onChange={(ev) => setEditQtyValue(+ev.target.value)} className={styles.selectSmall} autoFocus onKeyDown={(ev) => ev.key === "Enter" && handleUpdateQty()} />
                          <Button variant="secondary" size="sm" onClick={handleUpdateQty}>Ok</Button>
                          <Button variant="secondary" size="sm" onClick={() => setEditQtyId(null)}>X</Button>
                        </div>
                      ) : (
                        <button onClick={() => { setEditQtyId(e.id); setEditQtyValue(e.quantity); }} className={styles.qtyBtn}>{e.quantity}</button>
                      )}
                    </Td>
                    <Td align="right">
                      <Button variant="danger" size="sm" onClick={() => setRemoveId(e.id)}>Quitar</Button>
                    </Td>
                  </Tr>
                ))}
                {inventory.length === 0 && <TableEmpty>Sin ubicaciones asignadas</TableEmpty>}
              </tbody>
            </Table>
          </TableWrapper>
        </Card>
      )}

      {tab === "info" && p && (
        <Card className={styles.section}>
          <div className={styles.sectionHeader}>
            <h2 className={styles.sectionTitle}>Datos del producto</h2>
            {!editing && <Button variant="secondary" size="sm" onClick={startEdit}>Editar</Button>}
          </div>

          {editing ? (
            <form onSubmit={handleSave}>
              <FormGrid>
                <Input label="SKU" value={editData.sku as string} onChange={(e) => setEditData({ ...editData, sku: e.target.value })} required />
                <Input label="Barcode" value={editData.barcode as string} onChange={(e) => setEditData({ ...editData, barcode: e.target.value })} />
                <Input label="Nombre" fullWidth value={editData.name as string} onChange={(e) => setEditData({ ...editData, name: e.target.value })} required />
                <Select label="Categoria" value={editData.category_id as string} onChange={(e) => setEditData({ ...editData, category_id: e.target.value })}>
                  <option value="">Sin categoria</option>{categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
                </Select>
                <Input label="Proveedor" value={editData.supplier as string} onChange={(e) => setEditData({ ...editData, supplier: e.target.value })} />
                <Input label="Precio" type="number" step="0.01" value={editData.price as number} onChange={(e) => setEditData({ ...editData, price: +e.target.value })} />
                <Select label="Unidad" value={editData.unit as string} onChange={(e) => setEditData({ ...editData, unit: e.target.value })}>
                  {UNITS.map((u) => <option key={u.value} value={u.value}>{u.label}</option>)}
                </Select>
                <Input label="Peso (kg)" value={editData.weight as string} onChange={(e) => setEditData({ ...editData, weight: e.target.value })} />
                <Input label="Dimensiones" value={editData.dimensions as string} onChange={(e) => setEditData({ ...editData, dimensions: e.target.value })} />
                <Input label="Stock minimo" type="number" value={editData.min_stock as number} onChange={(e) => setEditData({ ...editData, min_stock: +e.target.value })} />
                <Field fullWidth>
                  <div className={styles.fieldActions}>
                    <Button type="button" variant="secondary" onClick={() => setEditing(false)}>Cancelar</Button>
                    <Button type="submit" variant="primary" disabled={loading}>{loading ? "Guardando..." : "Guardar"}</Button>
                  </div>
                </Field>
              </FormGrid>
            </form>
          ) : (
            <div className={styles.infoGrid}>
              <div><span className={styles.infoLabel}>SKU</span><span>{p.sku}</span></div>
              <div><span className={styles.infoLabel}>Barcode</span><span>{p.barcode || "—"}</span></div>
              <div><span className={styles.infoLabel}>Categoria</span><span>{p.categories?.name || "—"}</span></div>
              <div><span className={styles.infoLabel}>Proveedor</span><span>{p.supplier || "—"}</span></div>
              <div><span className={styles.infoLabel}>Precio</span><span>{p.price.toFixed(2)} &euro;</span></div>
              <div><span className={styles.infoLabel}>Unidad</span><span>{p.unit}</span></div>
              <div><span className={styles.infoLabel}>Peso</span><span>{p.weight ? `${p.weight} kg` : "—"}</span></div>
              <div><span className={styles.infoLabel}>Dimensiones</span><span>{p.dimensions || "—"}</span></div>
              <div><span className={styles.infoLabel}>Stock minimo</span><span>{p.min_stock}</span></div>
              {p.description && <div className={styles.infoGridFullWidth}><span className={styles.infoLabel}>Descripcion</span><p style={{ margin: "4px 0 0", fontSize: "14px" }}>{p.description}</p></div>}
            </div>
          )}
        </Card>
      )}

      {tab === "timeline" && (
        <Card className={styles.section}>
          <h2 className={styles.sectionTitle}>Historial del producto</h2>
          <div className={styles.timelineFilters}>
            <select value={timelineType} onChange={(e) => setTimelineType(e.target.value)} className={styles.select}>
              <option value="">Todos los tipos</option>
              {Object.entries(MOVEMENT_LABELS).map(([value, label]) => (
                <option key={value} value={value}>{label}</option>
              ))}
            </select>
            <input type="date" value={timelineFrom} onChange={(e) => setTimelineFrom(e.target.value)} className={styles.select} />
            <input type="date" value={timelineTo} onChange={(e) => setTimelineTo(e.target.value)} className={styles.select} />
          </div>
          <div className={styles.timeline}>
            {timeline.map((m: any) => (
              <div key={m.id} className={styles.timelineEntry}>
                <div className={styles.timelineDot} style={{ backgroundColor: MOVEMENT_COLORS[m.type as MovementType] || "#888" }} />
                <div className={styles.timelineContent}>
                  <div className={styles.timelineHeader}>
                    <span className={styles.timelineBadge} style={{ color: MOVEMENT_COLORS[m.type as MovementType], backgroundColor: (MOVEMENT_COLORS[m.type as MovementType] || "#888") + "15" }}>
                      {MOVEMENT_LABELS[m.type as MovementType] || m.type}
                    </span>
                    <span className={styles.timelineDate}>
                      {new Date(m.created_at).toLocaleString("es-ES", { day: "2-digit", month: "2-digit", year: "numeric", hour: "2-digit", minute: "2-digit" })}
                    </span>
                  </div>
                  <div className={styles.timelineDetails}>
                    {m.warehouse_name && <span>{m.warehouse_name}</span>}
                    {m.location_code && <span><code>{m.location_code}</code></span>}
                    {m.quantity != null && <span>Cantidad: {m.quantity}</span>}
                    {m.previous_quantity != null && <span>(antes: {m.previous_quantity})</span>}
                  </div>
                  {m.notes && <p className={styles.timelineNotes}>{m.notes}</p>}
                  {m.user_full_name && <span className={styles.timelineUser}>por {m.user_full_name}</span>}
                </div>
              </div>
            ))}
            {timeline.length === 0 && <p className={styles.timelineEmpty}>Sin movimientos registrados</p>}
          </div>
        </Card>
      )}

      <ConfirmModal open={removeId !== null} title="Quitar de ubicacion" message="Se eliminara el producto de esta ubicacion." confirmText="Quitar" onConfirm={handleRemove} onCancel={() => setRemoveId(null)} />
    </div>
  );
}
