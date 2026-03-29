"use client";

import Link from "next/link";
import { useEffect } from "react";
import { useAuthStore } from "@/stores/auth.store";
import { useProductsStore } from "@/stores/products.store";
import { useWarehousesStore } from "@/stores/warehouses.store";
import { useMovementsStore, MOVEMENT_COLORS, MOVEMENT_LABELS } from "@/stores/movements.store";
import { useAlertsStore } from "@/stores/alerts.store";
import { useEntryOrdersStore } from "@/stores/entry-orders.store";
import { useExitOrdersStore } from "@/stores/exit-orders.store";
import { PageHeader, Card, TableWrapper, Table, Th, Tr, Td, TableEmpty } from "@/components/ui";
import styles from "./page.module.css";

export default function DashboardPage() {
  const { profile } = useAuthStore();
  const { products, fetchProducts } = useProductsStore();
  const { warehouses, fetchWarehouses } = useWarehousesStore();
  const { movements, fetchMovements } = useMovementsStore();
  const { data: alertsData, fetchAlerts } = useAlertsStore();
  const { orders: entryOrders, fetchOrders: fetchEntryOrders } = useEntryOrdersStore();
  const { orders: exitOrders, fetchOrders: fetchExitOrders } = useExitOrdersStore();

  useEffect(() => {
    fetchProducts();
    fetchWarehouses();
    fetchMovements({ limit: 10 });
    fetchAlerts();
    fetchEntryOrders("pending");
    fetchExitOrders("pending");
  }, [fetchProducts, fetchWarehouses, fetchMovements, fetchAlerts, fetchEntryOrders, fetchExitOrders]);

  const alertCount = alertsData?.total ?? 0;
  const recentMovements = movements.slice(0, 5);

  return (
    <div>
      <PageHeader
        title={`Bienvenido, ${profile?.full_name ?? "usuario"}`}
        subtitle="Panel de control"
      />

      <div className={styles.kpiGrid}>
        <Link href="/dashboard/almacenes" style={{ textDecoration: "none" }}>
          <Card className={styles.kpiCard}>
            <p className={styles.kpiNumber}>{warehouses.length}</p>
            <p className={styles.kpiLabel}>Almacenes</p>
          </Card>
        </Link>
        <Link href="/dashboard/productos" style={{ textDecoration: "none" }}>
          <Card className={styles.kpiCard}>
            <p className={styles.kpiNumber}>{products.length}</p>
            <p className={styles.kpiLabel}>Productos</p>
          </Card>
        </Link>
        <Link href="/dashboard/movimientos" style={{ textDecoration: "none" }}>
          <Card className={styles.kpiCard}>
            <p className={styles.kpiNumber}>{movements.length}</p>
            <p className={styles.kpiLabel}>Movimientos</p>
          </Card>
        </Link>
        <Link href="/dashboard/alertas" style={{ textDecoration: "none" }}>
          <Card className={styles.kpiCard}>
            <p className={styles.kpiNumber} style={{ color: alertCount > 0 ? "#dc2626" : "#16a34a" }}>{alertCount}</p>
            <p className={styles.kpiLabel}>Alertas stock</p>
          </Card>
        </Link>
      </div>

      <div className={styles.twoCol}>
        <div>
          <h2 className={styles.sectionTitle}>Recepciones pendientes</h2>
          {entryOrders.length > 0 ? (
            <Card>
              {entryOrders.slice(0, 5).map((o) => (
                <Link key={o.id} href={`/dashboard/recepciones/${o.id}`} className={styles.pendingItem}>
                  <span className={styles.pendingName}>{o.supplier_name}</span>
                  <span className={styles.pendingDate}>{new Date(o.created_at).toLocaleDateString("es-ES")}</span>
                </Link>
              ))}
              {entryOrders.length > 5 && (
                <Link href="/dashboard/recepciones" className={styles.pendingMore}>Ver todas ({entryOrders.length})</Link>
              )}
            </Card>
          ) : (
            <Card><p className={styles.emptyText}>Sin recepciones pendientes</p></Card>
          )}
        </div>
        <div>
          <h2 className={styles.sectionTitle}>Expediciones pendientes</h2>
          {exitOrders.length > 0 ? (
            <Card>
              {exitOrders.slice(0, 5).map((o) => (
                <Link key={o.id} href={`/dashboard/expediciones/${o.id}`} className={styles.pendingItem}>
                  <span className={styles.pendingName}>{o.customer_name}</span>
                  <span className={styles.pendingDate}>{new Date(o.created_at).toLocaleDateString("es-ES")}</span>
                </Link>
              ))}
              {exitOrders.length > 5 && (
                <Link href="/dashboard/expediciones" className={styles.pendingMore}>Ver todas ({exitOrders.length})</Link>
              )}
            </Card>
          ) : (
            <Card><p className={styles.emptyText}>Sin expediciones pendientes</p></Card>
          )}
        </div>
      </div>

      <div className={styles.mt24}>
        <h2 className={styles.sectionTitle}>Ultimos movimientos</h2>
        <TableWrapper>
          <Table>
            <thead>
              <tr>
                <Th>Tipo</Th>
                <Th>Producto</Th>
                <Th align="right">Cantidad</Th>
                <Th>Usuario</Th>
                <Th>Fecha</Th>
              </tr>
            </thead>
            <tbody>
              {recentMovements.map((m) => (
                <Tr key={m.id}>
                  <Td>
                    <span className={styles.typeBadge} style={{ color: MOVEMENT_COLORS[m.type] }}>
                      {MOVEMENT_LABELS[m.type]}
                    </span>
                  </Td>
                  <Td>{m.products?.name ?? "—"}</Td>
                  <Td align="right">{m.quantity ?? "—"}</Td>
                  <Td>{m.user_full_name ?? "—"}</Td>
                  <Td>{new Date(m.created_at).toLocaleDateString("es-ES")}</Td>
                </Tr>
              ))}
              {recentMovements.length === 0 && (
                <TableEmpty>Sin movimientos recientes</TableEmpty>
              )}
            </tbody>
          </Table>
        </TableWrapper>
      </div>
    </div>
  );
}
