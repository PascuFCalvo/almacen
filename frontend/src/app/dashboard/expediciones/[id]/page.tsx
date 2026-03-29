"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { useExitOrdersStore, STATUS_LABELS, STATUS_COLORS } from "@/stores/exit-orders.store";
import { PageHeader, Card, Alert, Button, TableWrapper, Table, Th, Tr, Td, TableEmpty } from "@/components/ui";
import styles from "./page.module.css";

function formatDate(d: string) {
  return new Date(d).toLocaleDateString("es-ES", { day: "2-digit", month: "2-digit", year: "numeric" });
}

export default function ExpedicionDetallePage() {
  const { id } = useParams() as { id: string };
  const { selectedOrder, loading, error, fetchOrder, pickLine, completeOrder, clearError, clearSelected } = useExitOrdersStore();

  const [pickValues, setPickValues] = useState<Record<string, string>>({});

  useEffect(() => {
    fetchOrder(id);
    return () => clearSelected();
  }, [id, fetchOrder, clearSelected]);

  async function handlePick(lineId: string) {
    const qty = parseInt(pickValues[lineId]);
    if (isNaN(qty) || qty < 0) return;
    const ok = await pickLine(id, lineId, qty);
    if (ok) {
      setPickValues((v) => ({ ...v, [lineId]: "" }));
    }
  }

  async function handleComplete() {
    await completeOrder(id);
  }

  if (loading && !selectedOrder) {
    return <p style={{ textAlign: "center", color: "#888", padding: "40px" }}>Cargando...</p>;
  }

  if (!selectedOrder) {
    return <p style={{ textAlign: "center", color: "#888", padding: "40px" }}>Orden no encontrada</p>;
  }

  const isEditable = selectedOrder.status === "pending" || selectedOrder.status === "picking";
  const isCompleted = selectedOrder.status === "completed" || selectedOrder.status === "completed_with_issues";
  const allLinesPicked = selectedOrder.lines?.every((l) => l.picked_quantity != null) ?? false;
  const hasLines = (selectedOrder.lines?.length ?? 0) > 0;

  return (
    <div>
      <PageHeader
        title={`Expedicion — ${selectedOrder.customer_name}`}
        backHref="/dashboard/expediciones"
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
            <span className={styles.metaLabel}>Cliente:</span>
            {selectedOrder.customer_name}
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
        <h2 className={styles.linesTitle}>Picking list</h2>

        <TableWrapper>
          <Table>
            <thead>
              <tr>
                <Th>Producto</Th>
                <Th>SKU</Th>
                <Th>Ubicacion</Th>
                <Th align="right">Solicitada</Th>
                <Th align="right">Preparada</Th>
                {isEditable && <Th align="right">Registrar</Th>}
              </tr>
            </thead>
            <tbody>
              {selectedOrder.lines?.map((line) => (
                <Tr key={line.id}>
                  <Td><strong>{line.products?.name || "—"}</strong></Td>
                  <Td><code>{line.products?.sku || "—"}</code></Td>
                  <Td><code>{line.locations?.code || "—"}</code></Td>
                  <Td align="right">{line.requested_quantity}</Td>
                  <Td align="right">
                    {line.picked_quantity != null ? (
                      <span className={line.picked_quantity === line.requested_quantity ? styles.qtyMatch : styles.qtyMismatch}>
                        {line.picked_quantity}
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
                        value={pickValues[line.id] || ""}
                        onChange={(e) => setPickValues((v) => ({ ...v, [line.id]: e.target.value }))}
                        onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); handlePick(line.id); } }}
                      />
                      <Button
                        variant="primary"
                        size="sm"
                        onClick={() => handlePick(line.id)}
                        disabled={!pickValues[line.id]}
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

      {isEditable && allLinesPicked && hasLines && (
        <div className={styles.completeSection}>
          <h3 className={styles.completeTitle}>Confirmar expedicion</h3>
          <p style={{ fontSize: "13px", color: "#666", marginBottom: "12px" }}>
            Todas las lineas han sido preparadas. Al confirmar se descontara el stock del inventario.
          </p>
          <Button variant="primary" onClick={handleComplete} disabled={loading}>
            {loading ? "Procesando..." : "Confirmar expedicion"}
          </Button>
        </div>
      )}

      {isCompleted && hasLines && (
        <div className={`${styles.summary} ${selectedOrder.status === "completed_with_issues" ? styles.summaryIssues : ""}`}>
          <div className={styles.summaryTitle}>
            {selectedOrder.status === "completed" ? "Expedicion completada correctamente" : "Expedicion completada con incidencias"}
          </div>
          {selectedOrder.lines?.map((line) => (
            <p key={line.id} className={styles.summaryLine}>
              {line.products?.sku} — Solicitado: {line.requested_quantity}, Preparado: {line.picked_quantity}
              {line.picked_quantity !== line.requested_quantity && " ⚠"}
            </p>
          ))}
        </div>
      )}
    </div>
  );
}
