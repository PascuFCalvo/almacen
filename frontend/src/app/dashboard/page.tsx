"use client";

import Link from "next/link";
import { useEffect } from "react";
import { useAuthStore } from "@/stores/auth.store";
import { useProductsStore } from "@/stores/products.store";
import { useWarehousesStore } from "@/stores/warehouses.store";
import { useMovementsStore, MOVEMENT_COLORS, MOVEMENT_LABELS } from "@/stores/movements.store";
import { useAlertsStore } from "@/stores/alerts.store";
import { PageHeader, Card, TableWrapper, Table, Th, Tr, Td, TableEmpty } from "@/components/ui";
import styles from "./page.module.css";

export default function DashboardPage() {
  const { profile } = useAuthStore();

  const { products, fetchProducts } = useProductsStore();
  const { warehouses, fetchWarehouses } = useWarehousesStore();
  const { movements, fetchMovements } = useMovementsStore();
  const { data: alertsData, fetchAlerts } = useAlertsStore();

  useEffect(() => {
    fetchProducts();
    fetchWarehouses();
    fetchMovements();
    fetchAlerts();
  }, [fetchProducts, fetchWarehouses, fetchMovements, fetchAlerts]);

  const totalProducts = products.length;
  const totalWarehouses = warehouses.length;
  const recentMovements = movements.slice(0, 5);
  const alertCount = alertsData?.total ?? 0;

  return (
    <div>
      <PageHeader
        title="Dashboard"
        subtitle={`Bienvenido, ${profile?.full_name ?? "usuario"}`}
      />

      <div className={styles.grid}>
        <Link href="/dashboard/almacenes" style={{ textDecoration: "none" }}>
          <Card>
            <h3 className={styles.cardTitle}>Almacenes</h3>
            <p className={styles.cardDesc}>Configurar layouts y ubicaciones</p>
          </Card>
        </Link>
        <Link href="/dashboard/productos" style={{ textDecoration: "none" }}>
          <Card>
            <h3 className={styles.cardTitle}>Productos</h3>
            <p className={styles.cardDesc}>Gestionar inventario</p>
          </Card>
        </Link>
        <Link href="/dashboard/movimientos" style={{ textDecoration: "none" }}>
          <Card>
            <h3 className={styles.cardTitle}>Movimientos</h3>
            <p className={styles.cardDesc}>Entradas, salidas y traslados</p>
          </Card>
        </Link>
        <Link href="/dashboard/usuarios" style={{ textDecoration: "none" }}>
          <Card>
            <h3 className={styles.cardTitle}>Usuarios</h3>
            <p className={styles.cardDesc}>Gestionar equipo</p>
          </Card>
        </Link>
      </div>

      <div>
        <h2 className={styles.sectionTitle}>Resumen</h2>
      </div>

      <div className={styles.grid}>
        <Link href="/dashboard/almacenes" style={{ textDecoration: "none" }}>
          <Card>
            <p className={styles.cardNumber}>{totalWarehouses}</p>
            <h3 className={styles.cardTitle}>Almacenes</h3>
            <p className={styles.cardDesc}>Configurar layouts y ubicaciones</p>
          </Card>
        </Link>
        <Link href="/dashboard/productos" style={{ textDecoration: "none" }}>
          <Card>
            <p className={styles.cardNumber}>{totalProducts}</p>
            <h3 className={styles.cardTitle}>Productos</h3>
            <p className={styles.cardDesc}>Gestionar inventario</p>
          </Card>
        </Link>
        <Link href="/dashboard/movimientos" style={{ textDecoration: "none" }}>
          <Card>
            <p className={styles.cardNumber}>{movements.length}</p>
            <h3 className={styles.cardTitle}>Movimientos</h3>
            <p className={styles.cardDesc}>Entradas, salidas y traslados</p>
          </Card>
        </Link>
        <Link href="/dashboard/alertas" style={{ textDecoration: "none" }}>
          <Card>
            <p
              className={styles.cardNumber}
              style={{ color: alertCount > 0 ? "#e53e3e" : "#38a169" }}
            >
              {alertCount}
            </p>
            <h3 className={styles.cardTitle}>Alertas stock</h3>
            <p className={styles.cardDesc}>Productos fuera de rango</p>
          </Card>
        </Link>
      </div>

      <div className={styles.mt32}>
        <h2 className={styles.sectionTitleInline}>Ultimos movimientos</h2>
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
                    <span
                      className={styles.typeBadge}
                      style={{ color: MOVEMENT_COLORS[m.type] }}
                    >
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
