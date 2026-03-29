"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { useStockCountsStore, STATUS_LABELS, STATUS_COLORS } from "@/stores/stock-counts.store";
import { ConfirmModal } from "@/components/ui/confirm-modal";
import { PageHeader, Card, Alert, Button, TableWrapper, Table, Th, Tr, Td, TableEmpty } from "@/components/ui";
import styles from "./page.module.css";

function formatDate(d: string) {
  return new Date(d).toLocaleDateString("es-ES", { day: "2-digit", month: "2-digit", year: "numeric" });
}

export default function ConteoDetallePage() {
  const { id } = useParams() as { id: string };
  const { selectedCount, loading, error, fetchCount, countLine, completeCount, applyAdjustments, clearError, clearSelected } = useStockCountsStore();

  const [countValues, setCountValues] = useState<Record<string, string>>({});
  const [showApplyConfirm, setShowApplyConfirm] = useState(false);

  useEffect(() => { fetchCount(id); return () => clearSelected(); }, [id, fetchCount, clearSelected]);

  async function handleCount(lineId: string) {
    const qty = parseInt(countValues[lineId]);
    if (isNaN(qty) || qty < 0) return;
    const ok = await countLine(id, lineId, qty);
    if (ok) setCountValues((v) => ({ ...v, [lineId]: "" }));
  }

  if (loading && !selectedCount) return <p style={{ textAlign: "center", color: "#888", padding: "40px" }}>Cargando...</p>;
  if (!selectedCount) return <p style={{ textAlign: "center", color: "#888", padding: "40px" }}>Conteo no encontrado</p>;

  const isActive = selectedCount.status === "pending" || selectedCount.status === "in_progress";
  const allCounted = selectedCount.lines?.every((l) => l.actual_quantity != null) ?? false;
  const hasLines = (selectedCount.lines?.length ?? 0) > 0;
  const discrepancies = selectedCount.lines?.filter((l) => l.difference !== null && l.difference !== 0) || [];

  return (
    <div>
      <PageHeader title={`Conteo — ${selectedCount.warehouses?.name || ""}`} backHref="/dashboard/conteos" backLabel="← Volver" />

      {error && <Alert variant="error" onClose={clearError}>{error}</Alert>}

      <Card>
        <div className={styles.meta}>
          <span className={styles.metaItem}>
            <span className={styles.metaLabel}>Estado:</span>
            <span className={styles.statusBadge} style={{ color: STATUS_COLORS[selectedCount.status], backgroundColor: STATUS_COLORS[selectedCount.status] + "15" }}>
              {STATUS_LABELS[selectedCount.status]}
            </span>
          </span>
          <span className={styles.metaItem}><span className={styles.metaLabel}>Almacen:</span>{selectedCount.warehouses?.name}</span>
          <span className={styles.metaItem}><span className={styles.metaLabel}>Creado:</span>{formatDate(selectedCount.created_at)}</span>
          {selectedCount.completed_at && <span className={styles.metaItem}><span className={styles.metaLabel}>Completado:</span>{formatDate(selectedCount.completed_at)}</span>}
        </div>
        {selectedCount.notes && <p style={{ fontSize: "13px", color: "#666", fontStyle: "italic", margin: "8px 0 0" }}>{selectedCount.notes}</p>}
      </Card>

      <div className={styles.linesSection}>
        <h2 className={styles.linesTitle}>Lineas de conteo ({selectedCount.lines?.length || 0})</h2>

        <TableWrapper>
          <Table>
            <thead>
              <tr>
                <Th>Producto</Th>
                <Th>Ubicacion</Th>
                <Th align="right">Esperado</Th>
                <Th align="right">Real</Th>
                <Th align="right">Diferencia</Th>
                {isActive && <Th align="right">Contar</Th>}
              </tr>
            </thead>
            <tbody>
              {selectedCount.lines?.map((line) => (
                <Tr key={line.id}>
                  <Td><strong>{line.products?.name || "—"}</strong><br /><code style={{ fontSize: "12px" }}>{line.products?.sku}</code></Td>
                  <Td><code>{line.locations?.code || "—"}</code></Td>
                  <Td align="right">{line.expected_quantity}</Td>
                  <Td align="right">
                    {line.actual_quantity != null
                      ? <span className={line.difference === 0 ? styles.match : styles.mismatch}>{line.actual_quantity}</span>
                      : <span className={styles.pending}>Pendiente</span>}
                  </Td>
                  <Td align="right">
                    {line.difference != null
                      ? <span className={line.difference === 0 ? styles.match : styles.mismatch}>{line.difference > 0 ? `+${line.difference}` : line.difference}</span>
                      : "—"}
                  </Td>
                  {isActive && (
                    <Td align="right">
                      <input type="number" min={0} className={styles.qtyInput} placeholder="Qty"
                        value={countValues[line.id] || ""}
                        onChange={(e) => setCountValues((v) => ({ ...v, [line.id]: e.target.value }))}
                        onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); handleCount(line.id); } }}
                      />
                      <Button variant="primary" size="sm" onClick={() => handleCount(line.id)} disabled={!countValues[line.id]} style={{ marginLeft: "6px" }}>OK</Button>
                    </Td>
                  )}
                </Tr>
              ))}
              {!hasLines && <TableEmpty>Sin lineas</TableEmpty>}
            </tbody>
          </Table>
        </TableWrapper>
      </div>

      {isActive && allCounted && hasLines && (
        <div className={styles.actionBar}>
          <h3 className={styles.actionTitle}>Completar conteo</h3>
          <p className={styles.actionDesc}>
            Todas las lineas han sido contadas. {discrepancies.length > 0 ? `Se encontraron ${discrepancies.length} discrepancia(s).` : "No hay discrepancias."}
          </p>
          <Button variant="primary" onClick={() => completeCount(id)} disabled={loading}>
            {loading ? "Completando..." : "Completar conteo"}
          </Button>
        </div>
      )}

      {selectedCount.status === "completed" && (
        <div className={styles.actionBar}>
          <h3 className={styles.actionTitle}>Aplicar ajustes</h3>
          {discrepancies.length > 0 ? (
            <>
              <p className={styles.actionDesc}>{discrepancies.length} discrepancia(s) encontrada(s). Al aplicar se ajustara el inventario real.</p>
              <Button variant="primary" onClick={() => setShowApplyConfirm(true)} disabled={loading}>Aplicar ajustes al inventario</Button>
            </>
          ) : (
            <p className={styles.actionDesc}>No hay discrepancias. El inventario coincide con el conteo.</p>
          )}
        </div>
      )}

      {selectedCount.status === "applied" && hasLines && (
        <div className={`${styles.summary} ${discrepancies.length > 0 ? styles.summaryIssues : styles.summaryOk}`}>
          <div className={styles.summaryTitle}>{discrepancies.length > 0 ? `Ajustes aplicados (${discrepancies.length})` : "Sin discrepancias"}</div>
          {discrepancies.map((l) => (
            <p key={l.id} className={styles.summaryLine}>
              {l.products?.sku} en {l.locations?.code} — Esperado: {l.expected_quantity}, Real: {l.actual_quantity} (dif: {l.difference! > 0 ? `+${l.difference}` : l.difference})
            </p>
          ))}
        </div>
      )}

      <ConfirmModal open={showApplyConfirm} title="Aplicar ajustes" message={`Se ajustara el inventario de ${discrepancies.length} producto(s). Esta accion no se puede deshacer.`} confirmText="Aplicar" onConfirm={async () => { await applyAdjustments(id); setShowApplyConfirm(false); }} onCancel={() => setShowApplyConfirm(false)} />
    </div>
  );
}
