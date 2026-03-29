"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { useEntryOrdersStore, STATUS_LABELS, STATUS_COLORS } from "@/stores/entry-orders.store";
import { useWarehousesStore } from "@/stores/warehouses.store";
import { PageHeader, Card, Alert, Button, Select, TableWrapper, Table, Th, Tr, Td, TableEmpty } from "@/components/ui";
import styles from "./page.module.css";

function formatDate(d: string) {
  return new Date(d).toLocaleDateString("es-ES", { day: "2-digit", month: "2-digit", year: "numeric" });
}

export default function RecepcionDetallePage() {
  const { id } = useParams() as { id: string };
  const { selectedOrder, loading, error, fetchOrder, receiveLine, completeOrder, clearError, clearSelected } = useEntryOrdersStore();
  const { warehouses, locations, fetchWarehouses, fetchLocations } = useWarehousesStore();

  const [receiveValues, setReceiveValues] = useState<Record<string, string>>({});
  const [warehouseId, setWarehouseId] = useState("");
  const [locationId, setLocationId] = useState("");

  useEffect(() => {
    fetchOrder(id);
    fetchWarehouses();
    return () => clearSelected();
  }, [id, fetchOrder, fetchWarehouses, clearSelected]);

  useEffect(() => {
    if (warehouseId) fetchLocations(warehouseId);
  }, [warehouseId, fetchLocations]);

  async function handleReceive(lineId: string) {
    const qty = parseInt(receiveValues[lineId]);
    if (isNaN(qty) || qty < 0) return;
    const ok = await receiveLine(id, lineId, qty);
    if (ok) {
      setReceiveValues((v) => ({ ...v, [lineId]: "" }));
    }
  }

  async function handleComplete() {
    if (!warehouseId || !locationId) return;
    await completeOrder(id, warehouseId, locationId);
  }

  if (loading && !selectedOrder) {
    return <p style={{ textAlign: "center", color: "#888", padding: "40px" }}>Cargando...</p>;
  }

  if (!selectedOrder) {
    return <p style={{ textAlign: "center", color: "#888", padding: "40px" }}>Orden no encontrada</p>;
  }

  const isEditable = selectedOrder.status === "pending" || selectedOrder.status === "receiving";
  const isCompleted = selectedOrder.status === "completed" || selectedOrder.status === "completed_with_issues";
  const allLinesReceived = selectedOrder.lines?.every((l) => l.received_quantity != null) ?? false;
  const hasLines = (selectedOrder.lines?.length ?? 0) > 0;

  return (
    <div>
      <PageHeader
        title={`Recepcion — ${selectedOrder.supplier_name}`}
        backHref="/dashboard/recepciones"
        backLabel="← Volver"
      />

      {error && <Alert variant="error" onClose={clearError}>{error}</Alert>}

      <Card>
        <div className={styles.meta}>
          <span className={styles.metaItem}>
            <span className={styles.metaLabel}>Estado:</span>
            <span
              className={styles.statusBadge}
              style={{ color: STATUS_COLORS[selectedOrder.status], backgroundColor: STATUS_COLORS[selectedOrder.status] + "15" }}
            >
              {STATUS_LABELS[selectedOrder.status]}
            </span>
          </span>
          <span className={styles.metaItem}>
            <span className={styles.metaLabel}>Proveedor:</span>
            {selectedOrder.supplier_name}
          </span>
          {selectedOrder.expected_date && (
            <span className={styles.metaItem}>
              <span className={styles.metaLabel}>Fecha esperada:</span>
              {formatDate(selectedOrder.expected_date)}
            </span>
          )}
          <span className={styles.metaItem}>
            <span className={styles.metaLabel}>Creada:</span>
            {formatDate(selectedOrder.created_at)}
          </span>
        </div>
        {selectedOrder.notes && (
          <p style={{ fontSize: "13px", color: "#666", fontStyle: "italic", margin: "8px 0 0" }}>{selectedOrder.notes}</p>
        )}
      </Card>

      <div className={styles.linesSection}>
        <h2 className={styles.linesTitle}>Lineas del pedido</h2>

        <TableWrapper>
          <Table>
            <thead>
              <tr>
                <Th>Producto</Th>
                <Th>SKU</Th>
                <Th align="right">Esperada</Th>
                <Th align="right">Recibida</Th>
                {isEditable && <Th align="right">Registrar</Th>}
              </tr>
            </thead>
            <tbody>
              {selectedOrder.lines?.map((line) => (
                <Tr key={line.id}>
                  <Td><strong>{line.products?.name || "—"}</strong></Td>
                  <Td><code>{line.products?.sku || "—"}</code></Td>
                  <Td align="right">{line.expected_quantity}</Td>
                  <Td align="right">
                    {line.received_quantity != null ? (
                      <span className={line.received_quantity === line.expected_quantity ? styles.qtyMatch : styles.qtyMismatch}>
                        {line.received_quantity}
                      </span>
                    ) : (
                      <span className={styles.qtyPending}>Pendiente</span>
                    )}
                  </Td>
                  {isEditable && (
                    <Td align="right">
                      <input
                        type="number"
                        min={0}
                        className={styles.qtyInput}
                        placeholder="Qty"
                        value={receiveValues[line.id] || ""}
                        onChange={(e) => setReceiveValues((v) => ({ ...v, [line.id]: e.target.value }))}
                        onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); handleReceive(line.id); } }}
                      />
                      <Button
                        variant="primary"
                        size="sm"
                        onClick={() => handleReceive(line.id)}
                        disabled={!receiveValues[line.id]}
                        style={{ marginLeft: "6px" }}
                      >
                        OK
                      </Button>
                    </Td>
                  )}
                </Tr>
              ))}
              {!hasLines && <TableEmpty>Sin lineas</TableEmpty>}
            </tbody>
          </Table>
        </TableWrapper>
      </div>

      {isEditable && allLinesReceived && hasLines && (
        <div className={styles.completeSection}>
          <h3 className={styles.completeTitle}>Completar recepcion</h3>
          <p style={{ fontSize: "13px", color: "#666", marginBottom: "12px" }}>
            Todas las lineas han sido recibidas. Selecciona el almacen y ubicacion donde se ingresara el stock.
          </p>
          <div className={styles.completeRow}>
            <Select label="Almacen *" value={warehouseId} onChange={(e) => { setWarehouseId(e.target.value); setLocationId(""); }}>
              <option value="">Seleccionar...</option>
              {warehouses.map((w) => <option key={w.id} value={w.id}>{w.name}</option>)}
            </Select>
            <Select label="Ubicacion *" value={locationId} onChange={(e) => setLocationId(e.target.value)} disabled={!warehouseId}>
              <option value="">Seleccionar...</option>
              {locations.map((l) => <option key={l.id} value={l.id}>{l.code} - {l.label}</option>)}
            </Select>
            <Button variant="primary" onClick={handleComplete} disabled={!warehouseId || !locationId || loading}>
              {loading ? "Completando..." : "Completar recepcion"}
            </Button>
          </div>
        </div>
      )}

      {isCompleted && hasLines && (
        <div className={`${styles.summary} ${selectedOrder.status === "completed_with_issues" ? styles.summaryIssues : ""}`}>
          <div className={styles.summaryTitle}>
            {selectedOrder.status === "completed" ? "Recepcion completada correctamente" : "Recepcion completada con incidencias"}
          </div>
          {selectedOrder.lines?.map((line) => (
            <p key={line.id} className={styles.summaryLine}>
              {line.products?.sku} — Esperado: {line.expected_quantity}, Recibido: {line.received_quantity}
              {line.received_quantity !== line.expected_quantity && " ⚠"}
            </p>
          ))}
        </div>
      )}
    </div>
  );
}
