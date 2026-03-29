"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useWarehousesStore } from "@/stores/warehouses.store";
import { LayoutBadge } from "@/components/ui/layout-badge";
import { ConfirmModal } from "@/components/ui/confirm-modal";
import { PageHeader, Button, Card, Alert } from "@/components/ui";
import styles from "./page.module.css";

export default function AlmacenesPage() {
  const router = useRouter();
  const { warehouses, loading, error, fetchWarehouses, deleteWarehouse, clearError } = useWarehousesStore();
  const [deleteId, setDeleteId] = useState<string | null>(null);

  useEffect(() => {
    fetchWarehouses();
  }, [fetchWarehouses]);

  async function handleDelete() {
    if (!deleteId) return;
    await deleteWarehouse(deleteId);
    setDeleteId(null);
  }

  return (
    <div>
      <PageHeader
        title="Almacenes"
        subtitle={`${warehouses.length} almacenes configurados`}
        actions={
          <Button variant="primary" onClick={() => router.push("/dashboard/almacenes/nuevo")}>
            + Nuevo almacen
          </Button>
        }
      />

      {error && (
        <Alert variant="error" onClose={clearError}>
          {error}
        </Alert>
      )}

      {loading && warehouses.length === 0 ? (
        <p className={styles.loading}>Cargando almacenes...</p>
      ) : (
        <div className={styles.grid}>
          {warehouses.map((wh) => (
            <Card key={wh.id}>
              <div className={styles.cardHeader}>
                <h3 className={styles.cardTitle}>{wh.name}</h3>
                <LayoutBadge layout={wh.layout} />
              </div>
              <p className={styles.cardDate}>
                Creado: {new Date(wh.created_at).toLocaleDateString("es-ES")}
              </p>
              <div className={styles.cardActions}>
                <Button variant="secondary" size="sm" onClick={() => router.push(`/dashboard/almacenes/${wh.id}`)}>
                  Ver detalle
                </Button>
                <Button variant="danger" size="sm" onClick={() => setDeleteId(wh.id)}>
                  Eliminar
                </Button>
              </div>
            </Card>
          ))}
          {warehouses.length === 0 && !loading && (
            <p className={styles.empty}>No hay almacenes. Crea el primero.</p>
          )}
        </div>
      )}

      <ConfirmModal
        open={deleteId !== null}
        title="Eliminar almacen"
        message="Se eliminaran todas las ubicaciones y asignaciones de este almacen."
        confirmText="Eliminar"
        onConfirm={handleDelete}
        onCancel={() => setDeleteId(null)}
      />
    </div>
  );
}
