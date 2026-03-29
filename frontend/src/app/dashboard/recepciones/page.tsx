"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { useEntryOrdersStore, STATUS_LABELS, STATUS_COLORS, EntryOrderStatus } from "@/stores/entry-orders.store";
import { ConfirmModal } from "@/components/ui/confirm-modal";
import { PageHeader, Alert, Button, Select, TableWrapper, Table, Th, Tr, Td, TableEmpty } from "@/components/ui";
import styles from "./page.module.css";

const STATUS_OPTIONS: { value: string; label: string }[] = [
  { value: "", label: "Todos los estados" },
  { value: "pending", label: "Pendiente" },
  { value: "receiving", label: "En recepcion" },
  { value: "completed", label: "Completada" },
  { value: "completed_with_issues", label: "Con incidencias" },
];

function formatDate(d: string) {
  return new Date(d).toLocaleDateString("es-ES", { day: "2-digit", month: "2-digit", year: "numeric" });
}

export default function RecepcionesPage() {
  const router = useRouter();
  const { orders, loading, error, fetchOrders, deleteOrder, clearError } = useEntryOrdersStore();

  const [filterStatus, setFilterStatus] = useState("");
  const [deleteId, setDeleteId] = useState<string | null>(null);

  useEffect(() => { fetchOrders(filterStatus || undefined); }, [fetchOrders, filterStatus]);

  async function handleDelete() {
    if (!deleteId) return;
    const ok = await deleteOrder(deleteId);
    if (ok) setDeleteId(null);
  }

  return (
    <div>
      <PageHeader
        title="Recepciones"
        subtitle={`${orders.length} ordenes de entrada`}
        actions={
          <Link href="/dashboard/recepciones/nueva">
            <Button variant="primary">+ Nueva recepcion</Button>
          </Link>
        }
      />

      {error && <Alert variant="error" onClose={clearError}>{error}</Alert>}

      <div className={styles.filterRow}>
        <Select value={filterStatus} onChange={(e) => setFilterStatus(e.target.value)}>
          {STATUS_OPTIONS.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
        </Select>
      </div>

      {loading && orders.length === 0 ? (
        <p className={styles.loading}>Cargando...</p>
      ) : (
        <TableWrapper>
          <Table>
            <thead>
              <tr>
                <Th>Proveedor</Th>
                <Th>Fecha esperada</Th>
                <Th>Estado</Th>
                <Th>Creada</Th>
                <Th align="right">Acciones</Th>
              </tr>
            </thead>
            <tbody>
              {orders.map((o) => (
                <Tr key={o.id}>
                  <Td><span className={styles.supplierName}>{o.supplier_name}</span></Td>
                  <Td><span className={styles.date}>{o.expected_date ? formatDate(o.expected_date) : "—"}</span></Td>
                  <Td>
                    <span
                      className={styles.statusBadge}
                      style={{
                        color: STATUS_COLORS[o.status],
                        backgroundColor: STATUS_COLORS[o.status] + "15",
                      }}
                    >
                      {STATUS_LABELS[o.status]}
                    </span>
                  </Td>
                  <Td><span className={styles.date}>{formatDate(o.created_at)}</span></Td>
                  <Td align="right">
                    <Button variant="secondary" size="sm" onClick={() => router.push(`/dashboard/recepciones/${o.id}`)}>
                      Ver
                    </Button>
                    {o.status === "pending" && (
                      <Button variant="danger" size="sm" onClick={() => setDeleteId(o.id)} style={{ marginLeft: "6px" }}>
                        Eliminar
                      </Button>
                    )}
                  </Td>
                </Tr>
              ))}
              {orders.length === 0 && <TableEmpty>No hay ordenes de entrada</TableEmpty>}
            </tbody>
          </Table>
        </TableWrapper>
      )}

      <ConfirmModal
        open={deleteId !== null}
        title="Eliminar orden"
        message="Se eliminara la orden de entrada y todas sus lineas."
        confirmText="Eliminar"
        onConfirm={handleDelete}
        onCancel={() => setDeleteId(null)}
      />
    </div>
  );
}
