"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useReservationsStore, STATUS_LABELS, STATUS_COLORS } from "@/stores/reservations.store";
import { ConfirmModal } from "@/components/ui/confirm-modal";
import { PageHeader, Alert, Button, Select, TableWrapper, Table, Th, Tr, Td, TableEmpty } from "@/components/ui";
import styles from "./page.module.css";

function formatDate(d: string) {
  return new Date(d).toLocaleDateString("es-ES", { day: "2-digit", month: "2-digit", year: "numeric" });
}

export default function ReservasPage() {
  const { reservations, loading, error, fetchReservations, releaseReservation, convertReservation, deleteReservation, clearError } = useReservationsStore();

  const [filterStatus, setFilterStatus] = useState("");
  const [actionId, setActionId] = useState<string | null>(null);
  const [actionType, setActionType] = useState<"release" | "convert" | "delete">("release");

  useEffect(() => { fetchReservations({ status: filterStatus || undefined }); }, [fetchReservations, filterStatus]);

  async function handleAction() {
    if (!actionId) return;
    if (actionType === "release") await releaseReservation(actionId);
    else if (actionType === "convert") await convertReservation(actionId);
    else await deleteReservation(actionId);
    setActionId(null);
  }

  const modalMessages = {
    release: { title: "Liberar reserva", message: "El stock reservado volvera a estar disponible.", confirm: "Liberar" },
    convert: { title: "Convertir en salida", message: "La reserva se marcara como convertida.", confirm: "Convertir" },
    delete: { title: "Eliminar reserva", message: "Se eliminara la reserva.", confirm: "Eliminar" },
  };

  return (
    <div>
      <PageHeader
        title="Reservas de stock"
        subtitle={`${reservations.length} reservas`}
        actions={<Link href="/dashboard/reservas/nueva"><Button variant="primary">+ Nueva reserva</Button></Link>}
      />

      {error && <Alert variant="error" onClose={clearError}>{error}</Alert>}

      <div className={styles.filterRow}>
        <Select value={filterStatus} onChange={(e) => setFilterStatus(e.target.value)}>
          <option value="">Todos los estados</option>
          <option value="active">Activa</option>
          <option value="released">Liberada</option>
          <option value="converted">Convertida</option>
        </Select>
      </div>

      {loading && reservations.length === 0 ? <p className={styles.loading}>Cargando...</p> : (
        <TableWrapper>
          <Table>
            <thead><tr><Th>Producto</Th><Th>Cantidad</Th><Th>Motivo</Th><Th>Estado</Th><Th>Creada</Th><Th align="right">Acciones</Th></tr></thead>
            <tbody>
              {reservations.map((r) => (
                <Tr key={r.id}>
                  <Td>
                    <span className={styles.productName}>{r.products?.name || "—"}</span>
                    <br /><span className={styles.sku}>{r.products?.sku}</span>
                  </Td>
                  <Td><span className={styles.qty}>{r.quantity}</span></Td>
                  <Td><span className={styles.reason} title={r.reason}>{r.reason}</span></Td>
                  <Td>
                    <span className={styles.statusBadge} style={{ color: STATUS_COLORS[r.status], backgroundColor: STATUS_COLORS[r.status] + "15" }}>
                      {STATUS_LABELS[r.status]}
                    </span>
                  </Td>
                  <Td><span className={styles.date}>{formatDate(r.created_at)}</span></Td>
                  <Td align="right">
                    {r.status === "active" && (
                      <div className={styles.actions}>
                        <Button variant="secondary" size="sm" onClick={() => { setActionId(r.id); setActionType("release"); }}>Liberar</Button>
                        <Button variant="primary" size="sm" onClick={() => { setActionId(r.id); setActionType("convert"); }}>Convertir</Button>
                        <Button variant="danger" size="sm" onClick={() => { setActionId(r.id); setActionType("delete"); }}>Eliminar</Button>
                      </div>
                    )}
                  </Td>
                </Tr>
              ))}
              {reservations.length === 0 && <TableEmpty>No hay reservas</TableEmpty>}
            </tbody>
          </Table>
        </TableWrapper>
      )}

      <ConfirmModal open={actionId !== null} title={modalMessages[actionType].title} message={modalMessages[actionType].message} confirmText={modalMessages[actionType].confirm} onConfirm={handleAction} onCancel={() => setActionId(null)} />
    </div>
  );
}
