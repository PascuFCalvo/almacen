"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useAlertsStore, ALERT_LABELS, ALERT_COLORS, AlertType } from "@/stores/alerts.store";
import { PageHeader, Card, Alert, Select, TableWrapper, Table, Th, Tr, Td, TableEmpty, Button } from "@/components/ui";
import styles from "./page.module.css";

const TYPE_OPTIONS: { value: string; label: string }[] = [
  { value: "", label: "Todas las alertas" },
  { value: "below_min", label: "Bajo minimo" },
  { value: "above_max", label: "Sobre maximo" },
];

export default function AlertasPage() {
  const { data, loading, error, fetchAlerts, clearError } = useAlertsStore();

  const [filterType, setFilterType] = useState("");

  useEffect(() => { fetchAlerts(filterType || undefined); }, [fetchAlerts, filterType]);

  return (
    <div>
      <PageHeader title="Alertas de stock" subtitle="Productos fuera de rango" />

      {error && <Alert variant="error" onClose={clearError}>{error}</Alert>}

      {data && (
        <div className={styles.summaryGrid}>
          <Card className={styles.summaryCard}>
            <p className={styles.summaryNumber} style={{ color: data.total > 0 ? "#dc2626" : "#16a34a" }}>
              {data.total}
            </p>
            <p className={styles.summaryLabel}>Total alertas</p>
          </Card>
          <Card className={styles.summaryCard}>
            <p className={styles.summaryNumber} style={{ color: data.below_min > 0 ? "#dc2626" : "#16a34a" }}>
              {data.below_min}
            </p>
            <p className={styles.summaryLabel}>Bajo minimo</p>
          </Card>
          <Card className={styles.summaryCard}>
            <p className={styles.summaryNumber} style={{ color: data.above_max > 0 ? "#d97706" : "#16a34a" }}>
              {data.above_max}
            </p>
            <p className={styles.summaryLabel}>Sobre maximo</p>
          </Card>
        </div>
      )}

      <div className={styles.filterRow}>
        <Select value={filterType} onChange={(e) => setFilterType(e.target.value)}>
          {TYPE_OPTIONS.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
        </Select>
      </div>

      {loading ? (
        <p className={styles.loading}>Cargando...</p>
      ) : data && data.alerts.length > 0 ? (
        <TableWrapper>
          <Table>
            <thead>
              <tr>
                <Th>Producto</Th>
                <Th>Categoria</Th>
                <Th>Tipo</Th>
                <Th align="right">Stock actual</Th>
                <Th align="right">Min</Th>
                <Th align="right">Max</Th>
                <Th align="right">Diferencia</Th>
                <Th align="right">Acciones</Th>
              </tr>
            </thead>
            <tbody>
              {data.alerts.map((a) => (
                <Tr key={`${a.product_id}-${a.type}`}>
                  <Td>
                    <span className={styles.productName}>{a.name}</span>
                    <br />
                    <span className={styles.sku}>{a.sku}</span>
                  </Td>
                  <Td><span className={styles.category}>{a.category_name || "—"}</span></Td>
                  <Td>
                    <span
                      className={styles.alertBadge}
                      style={{ color: ALERT_COLORS[a.type], backgroundColor: ALERT_COLORS[a.type] + "15" }}
                    >
                      {ALERT_LABELS[a.type]}
                    </span>
                  </Td>
                  <Td align="right">
                    <span className={styles.stockCell} style={{ color: ALERT_COLORS[a.type] }}>
                      {a.total_stock}
                    </span>
                  </Td>
                  <Td align="right"><span className={styles.thresholdCell}>{a.min_stock || "—"}</span></Td>
                  <Td align="right"><span className={styles.thresholdCell}>{a.max_stock || "—"}</span></Td>
                  <Td align="right">
                    <span className={styles.diffCell} style={{ color: ALERT_COLORS[a.type] }}>
                      {a.type === "below_min" ? `-${a.difference}` : `+${a.difference}`}
                    </span>
                  </Td>
                  <Td align="right">
                    <Link href={`/dashboard/productos/${a.product_id}`}>
                      <Button variant="secondary" size="sm">Ver producto</Button>
                    </Link>
                  </Td>
                </Tr>
              ))}
            </tbody>
          </Table>
        </TableWrapper>
      ) : data ? (
        <div className={styles.empty}>
          <p className={styles.emptyText}>No hay alertas de stock activas</p>
        </div>
      ) : null}
    </div>
  );
}
