"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { useStockCountsStore, STATUS_LABELS, STATUS_COLORS } from "@/stores/stock-counts.store";
import { ConfirmModal } from "@/components/ui/confirm-modal";
import { PageHeader, Alert, Button, Select, TableWrapper, Table, Th, Tr, Td, TableEmpty } from "@/components/ui";
import styles from "./page.module.css";

function formatDate(d: string) {
  return new Date(d).toLocaleDateString("es-ES", { day: "2-digit", month: "2-digit", year: "numeric" });
}

export default function ConteosPage() {
  const router = useRouter();
  const { counts, loading, error, fetchCounts, deleteCount, clearError } = useStockCountsStore();
  const [filterStatus, setFilterStatus] = useState("");
  const [deleteId, setDeleteId] = useState<string | null>(null);

  useEffect(() => { fetchCounts({ status: filterStatus || undefined }); }, [fetchCounts, filterStatus]);

  async function handleDelete() {
    if (!deleteId) return;
    const ok = await deleteCount(deleteId);
    if (ok) setDeleteId(null);
  }

  return (
    <div>
      <PageHeader
        title="Conteos de inventario"
        subtitle={`${counts.length} conteos`}
        actions={<Link href="/dashboard/conteos/nuevo"><Button variant="primary">+ Nuevo conteo</Button></Link>}
      />

      {error && <Alert variant="error" onClose={clearError}>{error}</Alert>}

      <div className={styles.filterRow}>
        <Select value={filterStatus} onChange={(e) => setFilterStatus(e.target.value)}>
          <option value="">Todos los estados</option>
          <option value="pending">Pendiente</option>
          <option value="in_progress">En progreso</option>
          <option value="completed">Completado</option>
          <option value="applied">Ajustes aplicados</option>
        </Select>
      </div>

      {loading && counts.length === 0 ? <p className={styles.loading}>Cargando...</p> : (
        <TableWrapper>
          <Table>
            <thead><tr><Th>Almacen</Th><Th>Estado</Th><Th>Creado</Th><Th>Completado</Th><Th align="right">Acciones</Th></tr></thead>
            <tbody>
              {counts.map((c) => (
                <Tr key={c.id}>
                  <Td><span className={styles.warehouseName}>{c.warehouses?.name || "—"}</span></Td>
                  <Td>
                    <span className={styles.statusBadge} style={{ color: STATUS_COLORS[c.status], backgroundColor: STATUS_COLORS[c.status] + "15" }}>
                      {STATUS_LABELS[c.status]}
                    </span>
                  </Td>
                  <Td><span className={styles.date}>{formatDate(c.created_at)}</span></Td>
                  <Td><span className={styles.date}>{c.completed_at ? formatDate(c.completed_at) : "—"}</span></Td>
                  <Td align="right">
                    <Button variant="secondary" size="sm" onClick={() => router.push(`/dashboard/conteos/${c.id}`)}>Ver</Button>
                    {c.status !== "applied" && (
                      <Button variant="danger" size="sm" onClick={() => setDeleteId(c.id)} style={{ marginLeft: "6px" }}>Eliminar</Button>
                    )}
                  </Td>
                </Tr>
              ))}
              {counts.length === 0 && <TableEmpty>No hay conteos</TableEmpty>}
            </tbody>
          </Table>
        </TableWrapper>
      )}

      <ConfirmModal open={deleteId !== null} title="Eliminar conteo" message="Se eliminara el conteo y todas sus lineas." confirmText="Eliminar" onConfirm={handleDelete} onCancel={() => setDeleteId(null)} />
    </div>
  );
}
