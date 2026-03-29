"use client";

import { useEffect, useState } from "react";
import { useBatchesStore } from "@/stores/batches.store";
import { useProductsStore } from "@/stores/products.store";
import { ConfirmModal } from "@/components/ui/confirm-modal";
import { PageHeader, Card, Alert, Button, Select, Input, Tabs, TableWrapper, Table, Th, Tr, Td, TableEmpty } from "@/components/ui";
import styles from "./page.module.css";

function formatDate(d: string) {
  return new Date(d).toLocaleDateString("es-ES", { day: "2-digit", month: "2-digit", year: "numeric" });
}

const TABS = [
  { key: "list", label: "Lotes" },
  { key: "expiry", label: "Caducidades" },
];

export default function LotesPage() {
  const { batches, expiryData, loading, error, fetchBatches, createBatch, deleteBatch, fetchExpiryAlerts, clearError } = useBatchesStore();
  const { products, fetchProducts } = useProductsStore();

  const [tab, setTab] = useState("list");
  const [filterProduct, setFilterProduct] = useState("");
  const [expiryDays, setExpiryDays] = useState(30);
  const [deleteId, setDeleteId] = useState<string | null>(null);

  // Create form
  const [showCreate, setShowCreate] = useState(false);
  const [newProductId, setNewProductId] = useState("");
  const [newBatchNumber, setNewBatchNumber] = useState("");
  const [newExpiryDate, setNewExpiryDate] = useState("");
  const [newMfgDate, setNewMfgDate] = useState("");

  useEffect(() => { fetchProducts(); }, [fetchProducts]);
  useEffect(() => { fetchBatches(filterProduct || undefined); }, [fetchBatches, filterProduct]);
  useEffect(() => { if (tab === "expiry") fetchExpiryAlerts(expiryDays); }, [tab, expiryDays, fetchExpiryAlerts]);

  async function handleCreate() {
    if (!newProductId || !newBatchNumber) return;
    const ok = await createBatch({
      product_id: newProductId,
      batch_number: newBatchNumber,
      ...(newExpiryDate && { expiry_date: newExpiryDate }),
      ...(newMfgDate && { manufacturing_date: newMfgDate }),
    });
    if (ok) {
      setNewProductId(""); setNewBatchNumber(""); setNewExpiryDate(""); setNewMfgDate("");
      setShowCreate(false);
      fetchBatches(filterProduct || undefined);
    }
  }

  async function handleDelete() {
    if (!deleteId) return;
    await deleteBatch(deleteId);
    setDeleteId(null);
  }

  return (
    <div>
      <PageHeader title="Lotes y caducidades" actions={<Button variant="primary" onClick={() => setShowCreate(!showCreate)}>+ Nuevo lote</Button>} />

      {error && <Alert variant="error" onClose={clearError}>{error}</Alert>}

      {showCreate && (
        <div className={styles.createForm}>
          <Select value={newProductId} onChange={(e) => setNewProductId(e.target.value)}>
            <option value="">Producto...</option>
            {products.map((p) => <option key={p.id} value={p.id}>{p.sku} - {p.name}</option>)}
          </Select>
          <Input placeholder="Numero de lote *" value={newBatchNumber} onChange={(e) => setNewBatchNumber(e.target.value)} />
          <Input type="date" value={newExpiryDate} onChange={(e) => setNewExpiryDate(e.target.value)} label="Caducidad" />
          <Input type="date" value={newMfgDate} onChange={(e) => setNewMfgDate(e.target.value)} label="Fabricacion" />
          <Button variant="primary" size="sm" onClick={handleCreate} disabled={!newProductId || !newBatchNumber || loading}>Crear</Button>
          <Button variant="secondary" size="sm" onClick={() => setShowCreate(false)}>Cancelar</Button>
        </div>
      )}

      <Tabs tabs={TABS} active={tab} onChange={setTab} />

      {tab === "list" && (
        <>
          <div className={styles.filterRow}>
            <Select value={filterProduct} onChange={(e) => setFilterProduct(e.target.value)}>
              <option value="">Todos los productos</option>
              {products.map((p) => <option key={p.id} value={p.id}>{p.sku} - {p.name}</option>)}
            </Select>
          </div>

          {loading ? <p className={styles.loading}>Cargando...</p> : (
            <TableWrapper>
              <Table>
                <thead><tr><Th>Lote</Th><Th>Producto</Th><Th>Caducidad</Th><Th>Fabricacion</Th><Th align="right">Stock</Th><Th align="right">Acciones</Th></tr></thead>
                <tbody>
                  {batches.map((b) => {
                    const daysLeft = b.expiry_date ? Math.ceil((new Date(b.expiry_date).getTime() - Date.now()) / (1000 * 60 * 60 * 24)) : null;
                    return (
                      <Tr key={b.id}>
                        <Td><span className={styles.batchNumber}>{b.batch_number}</span></Td>
                        <Td>
                          <span className={styles.productName}>{b.products?.name}</span>
                          <br /><span className={styles.sku}>{b.products?.sku}</span>
                        </Td>
                        <Td>
                          {b.expiry_date ? (
                            <span className={daysLeft !== null && daysLeft <= 0 ? styles.expiring : daysLeft !== null && daysLeft <= 30 ? styles.expiringWarning : styles.ok}>
                              {formatDate(b.expiry_date)}
                              {daysLeft !== null && ` (${daysLeft <= 0 ? "vencido" : `${daysLeft}d`})`}
                            </span>
                          ) : "—"}
                        </Td>
                        <Td><span className={styles.date}>{b.manufacturing_date ? formatDate(b.manufacturing_date) : "—"}</span></Td>
                        <Td align="right"><span className={styles.qty}>{b.total_quantity}</span></Td>
                        <Td align="right">
                          <Button variant="danger" size="sm" onClick={() => setDeleteId(b.id)}>Eliminar</Button>
                        </Td>
                      </Tr>
                    );
                  })}
                  {batches.length === 0 && <TableEmpty>No hay lotes registrados</TableEmpty>}
                </tbody>
              </Table>
            </TableWrapper>
          )}
        </>
      )}

      {tab === "expiry" && (
        <>
          <div className={styles.filterRow}>
            <Select value={String(expiryDays)} onChange={(e) => setExpiryDays(+e.target.value)}>
              <option value="7">Proximos 7 dias</option>
              <option value="15">Proximos 15 dias</option>
              <option value="30">Proximos 30 dias</option>
              <option value="60">Proximos 60 dias</option>
              <option value="90">Proximos 90 dias</option>
            </Select>
          </div>

          {expiryData && (
            <div className={styles.summaryGrid}>
              <Card className={styles.summaryCard}>
                <p className={styles.summaryNumber} style={{ color: expiryData.total > 0 ? "#dc2626" : "#16a34a" }}>{expiryData.total}</p>
                <p className={styles.summaryLabel}>Total alertas</p>
              </Card>
              <Card className={styles.summaryCard}>
                <p className={styles.summaryNumber} style={{ color: expiryData.expired > 0 ? "#dc2626" : "#16a34a" }}>{expiryData.expired}</p>
                <p className={styles.summaryLabel}>Vencidos</p>
              </Card>
              <Card className={styles.summaryCard}>
                <p className={styles.summaryNumber} style={{ color: expiryData.expiring_soon > 0 ? "#d97706" : "#16a34a" }}>{expiryData.expiring_soon}</p>
                <p className={styles.summaryLabel}>Por vencer</p>
              </Card>
            </div>
          )}

          <TableWrapper>
            <Table>
              <thead><tr><Th>Lote</Th><Th>Producto</Th><Th>Caducidad</Th><Th align="right">Dias</Th><Th align="right">Stock</Th></tr></thead>
              <tbody>
                {expiryData?.alerts.map((a) => (
                  <Tr key={a.batch_id}>
                    <Td><span className={styles.batchNumber}>{a.batch_number}</span></Td>
                    <Td><span className={styles.productName}>{a.product_name}</span><br /><span className={styles.sku}>{a.sku}</span></Td>
                    <Td><span className={a.days_remaining <= 0 ? styles.expiring : styles.expiringWarning}>{formatDate(a.expiry_date)}</span></Td>
                    <Td align="right">
                      <span className={a.days_remaining <= 0 ? styles.expiring : styles.expiringWarning}>
                        {a.days_remaining <= 0 ? "Vencido" : `${a.days_remaining}d`}
                      </span>
                    </Td>
                    <Td align="right"><span className={styles.qty}>{a.total_quantity}</span></Td>
                  </Tr>
                ))}
                {(!expiryData || expiryData.alerts.length === 0) && <TableEmpty>No hay alertas de caducidad</TableEmpty>}
              </tbody>
            </Table>
          </TableWrapper>
        </>
      )}

      <ConfirmModal open={deleteId !== null} title="Eliminar lote" message="Se eliminara el lote." confirmText="Eliminar" onConfirm={handleDelete} onCancel={() => setDeleteId(null)} />
    </div>
  );
}
