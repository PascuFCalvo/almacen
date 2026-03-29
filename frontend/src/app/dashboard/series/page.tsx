"use client";

import { useEffect, useState } from "react";
import { useSerialNumbersStore, STATUS_LABELS, STATUS_COLORS, SerialStatus } from "@/stores/serial-numbers.store";
import { useProductsStore } from "@/stores/products.store";
import { useWarehousesStore } from "@/stores/warehouses.store";
import { ConfirmModal } from "@/components/ui/confirm-modal";
import { PageHeader, Card, Alert, Button, Select, Input, Tabs, TableWrapper, Table, Th, Tr, Td, TableEmpty } from "@/components/ui";
import styles from "./page.module.css";

const TABS = [
  { key: "list", label: "Listado" },
  { key: "register", label: "Registrar" },
  { key: "lookup", label: "Buscar" },
];

const STATUS_OPTIONS: SerialStatus[] = ["in_stock", "reserved", "shipped", "returned", "defective"];

function formatDate(d: string) {
  return new Date(d).toLocaleDateString("es-ES", { day: "2-digit", month: "2-digit", year: "numeric" });
}

export default function SeriesPage() {
  const { serials, selectedSerial, loading, error, fetchSerials, lookupSerial, createSerials, updateStatus, deleteSerial, clearError, clearSelected } = useSerialNumbersStore();
  const { products, fetchProducts } = useProductsStore();
  const { warehouses, locations, fetchWarehouses, fetchLocations } = useWarehousesStore();

  const [tab, setTab] = useState("list");
  const [filterProduct, setFilterProduct] = useState("");
  const [filterStatus, setFilterStatus] = useState("");
  const [searchText, setSearchText] = useState("");
  const [deleteId, setDeleteId] = useState<string | null>(null);

  // Register form
  const [regProductId, setRegProductId] = useState("");
  const [regWarehouseId, setRegWarehouseId] = useState("");
  const [regLocationId, setRegLocationId] = useState("");
  const [regSerials, setRegSerials] = useState("");

  // Lookup
  const [lookupInput, setLookupInput] = useState("");

  useEffect(() => { fetchProducts(); fetchWarehouses(); }, [fetchProducts, fetchWarehouses]);
  useEffect(() => { fetchSerials({ product_id: filterProduct || undefined, status: filterStatus || undefined, search: searchText || undefined }); }, [fetchSerials, filterProduct, filterStatus, searchText]);
  useEffect(() => { if (regWarehouseId) fetchLocations(regWarehouseId); }, [regWarehouseId, fetchLocations]);

  async function handleRegister() {
    const serialList = regSerials.split("\n").map((s) => s.trim()).filter(Boolean);
    if (!regProductId || serialList.length === 0) return;
    const ok = await createSerials({
      product_id: regProductId,
      serials: serialList,
      ...(regWarehouseId && { warehouse_id: regWarehouseId }),
      ...(regLocationId && { location_id: regLocationId }),
    });
    if (ok) {
      setRegSerials(""); setTab("list");
      fetchSerials({});
    }
  }

  async function handleLookup() {
    if (!lookupInput.trim()) return;
    await lookupSerial(lookupInput.trim());
  }

  async function handleStatusChange(id: string, newStatus: string) {
    const ok = await updateStatus(id, { status: newStatus });
    if (ok) fetchSerials({ product_id: filterProduct || undefined, status: filterStatus || undefined });
  }

  return (
    <div>
      <PageHeader title="Numeros de serie" />

      {error && <Alert variant="error" onClose={clearError}>{error}</Alert>}

      <Tabs tabs={TABS} active={tab} onChange={(k) => { setTab(k); if (k !== "lookup") clearSelected(); }} />

      {tab === "list" && (
        <>
          <div className={styles.filterRow}>
            <input type="text" placeholder="Buscar serial..." value={searchText} onChange={(e) => setSearchText(e.target.value)} className={styles.searchInput} />
            <Select value={filterProduct} onChange={(e) => setFilterProduct(e.target.value)}>
              <option value="">Todos los productos</option>
              {products.map((p) => <option key={p.id} value={p.id}>{p.sku} - {p.name}</option>)}
            </Select>
            <Select value={filterStatus} onChange={(e) => setFilterStatus(e.target.value)}>
              <option value="">Todos los estados</option>
              {STATUS_OPTIONS.map((s) => <option key={s} value={s}>{STATUS_LABELS[s]}</option>)}
            </Select>
          </div>

          {loading ? <p className={styles.loading}>Cargando...</p> : (
            <TableWrapper>
              <Table>
                <thead><tr><Th>Serial</Th><Th>Producto</Th><Th>Ubicacion</Th><Th>Lote</Th><Th>Estado</Th><Th align="right">Acciones</Th></tr></thead>
                <tbody>
                  {serials.map((s) => (
                    <Tr key={s.id}>
                      <Td><span className={styles.serial}>{s.serial}</span></Td>
                      <Td><span className={styles.productName}>{s.products?.name}</span><br /><span className={styles.sku}>{s.products?.sku}</span></Td>
                      <Td><span className={styles.location}>{s.warehouses?.name ? `${s.warehouses.name} / ${s.locations?.code || "—"}` : "—"}</span></Td>
                      <Td><span className={styles.sku}>{s.batches?.batch_number || "—"}</span></Td>
                      <Td>
                        <select
                          value={s.status}
                          onChange={(e) => handleStatusChange(s.id, e.target.value)}
                          style={{ padding: "2px 6px", borderRadius: "4px", border: "1px solid #ddd", fontSize: "12px", color: STATUS_COLORS[s.status], fontWeight: 600 }}
                        >
                          {STATUS_OPTIONS.map((st) => <option key={st} value={st}>{STATUS_LABELS[st]}</option>)}
                        </select>
                      </Td>
                      <Td align="right">
                        <Button variant="danger" size="sm" onClick={() => setDeleteId(s.id)}>Eliminar</Button>
                      </Td>
                    </Tr>
                  ))}
                  {serials.length === 0 && <TableEmpty>No hay numeros de serie</TableEmpty>}
                </tbody>
              </Table>
            </TableWrapper>
          )}
        </>
      )}

      {tab === "register" && (
        <Card>
          <div className={styles.createRow}>
            <Select label="Producto *" value={regProductId} onChange={(e) => setRegProductId(e.target.value)}>
              <option value="">Seleccionar...</option>
              {products.map((p) => <option key={p.id} value={p.id}>{p.sku} - {p.name}</option>)}
            </Select>
            <Select label="Almacen" value={regWarehouseId} onChange={(e) => { setRegWarehouseId(e.target.value); setRegLocationId(""); }}>
              <option value="">Opcional...</option>
              {warehouses.map((w) => <option key={w.id} value={w.id}>{w.name}</option>)}
            </Select>
            <Select label="Ubicacion" value={regLocationId} onChange={(e) => setRegLocationId(e.target.value)} disabled={!regWarehouseId}>
              <option value="">Opcional...</option>
              {locations.map((l) => <option key={l.id} value={l.id}>{l.code}</option>)}
            </Select>
          </div>
          <label style={{ fontSize: "13px", fontWeight: 600, color: "#333", marginBottom: "4px", display: "block" }}>Numeros de serie (uno por linea) *</label>
          <textarea
            className={styles.serialsInput}
            value={regSerials}
            onChange={(e) => setRegSerials(e.target.value)}
            placeholder={"SN-001\nSN-002\nSN-003"}
          />
          <p className={styles.serialsHint}>{regSerials.split("\n").filter((s) => s.trim()).length} serial(es) para registrar</p>
          <Button variant="primary" onClick={handleRegister} disabled={loading || !regProductId || !regSerials.trim()} style={{ marginTop: "12px" }}>
            {loading ? "Registrando..." : "Registrar serials"}
          </Button>
        </Card>
      )}

      {tab === "lookup" && (
        <>
          <div className={styles.lookupRow}>
            <input
              type="text"
              placeholder="Buscar numero de serie exacto..."
              value={lookupInput}
              onChange={(e) => setLookupInput(e.target.value)}
              className={styles.searchInput}
              onKeyDown={(e) => { if (e.key === "Enter") handleLookup(); }}
            />
            <Button variant="primary" onClick={handleLookup} disabled={loading || !lookupInput.trim()}>Buscar</Button>
          </div>

          {selectedSerial && (
            <Card className={styles.detailCard}>
              <div className={styles.detailGrid}>
                <div><span className={styles.detailLabel}>Serial</span><div className={styles.detailValue} style={{ fontFamily: "monospace" }}>{selectedSerial.serial}</div></div>
                <div><span className={styles.detailLabel}>Producto</span><div className={styles.detailValue}>{selectedSerial.products?.name}</div></div>
                <div><span className={styles.detailLabel}>SKU</span><div className={styles.detailValue}>{selectedSerial.products?.sku}</div></div>
                <div><span className={styles.detailLabel}>Estado</span><div className={styles.detailValue}>
                  <span className={styles.statusBadge} style={{ color: STATUS_COLORS[selectedSerial.status], backgroundColor: STATUS_COLORS[selectedSerial.status] + "15" }}>
                    {STATUS_LABELS[selectedSerial.status]}
                  </span>
                </div></div>
                <div><span className={styles.detailLabel}>Almacen</span><div className={styles.detailValue}>{selectedSerial.warehouses?.name || "—"}</div></div>
                <div><span className={styles.detailLabel}>Ubicacion</span><div className={styles.detailValue}>{selectedSerial.locations?.code || "—"}</div></div>
                <div><span className={styles.detailLabel}>Lote</span><div className={styles.detailValue}>{selectedSerial.batches?.batch_number || "—"}</div></div>
                <div><span className={styles.detailLabel}>Registrado</span><div className={styles.detailValue}>{formatDate(selectedSerial.created_at)}</div></div>
              </div>
              {selectedSerial.notes && <p style={{ fontSize: "13px", color: "#666", marginTop: "12px", fontStyle: "italic" }}>{selectedSerial.notes}</p>}

              {selectedSerial.movements && selectedSerial.movements.length > 0 && (
                <div style={{ marginTop: "20px" }}>
                  <h3 style={{ fontSize: "16px", fontWeight: 600, marginBottom: "8px" }}>Historial del producto</h3>
                  <TableWrapper>
                    <Table>
                      <thead><tr><Th>Tipo</Th><Th>Cantidad</Th><Th>Fecha</Th></tr></thead>
                      <tbody>
                        {selectedSerial.movements.map((m: any) => (
                          <Tr key={m.id}>
                            <Td>{m.type}</Td>
                            <Td>{m.quantity ?? "—"}</Td>
                            <Td>{formatDate(m.created_at)}</Td>
                          </Tr>
                        ))}
                      </tbody>
                    </Table>
                  </TableWrapper>
                </div>
              )}
            </Card>
          )}
        </>
      )}

      <ConfirmModal open={deleteId !== null} title="Eliminar serial" message="Se eliminara el numero de serie." confirmText="Eliminar" onConfirm={async () => { if (deleteId) { await deleteSerial(deleteId); setDeleteId(null); } }} onCancel={() => setDeleteId(null)} />
    </div>
  );
}
