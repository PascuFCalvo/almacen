"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useUsersStore } from "@/stores/users.store";
import { useAuthStore } from "@/stores/auth.store";
import { RoleBadge } from "@/components/ui/role-badge";
import { ConfirmModal } from "@/components/ui/confirm-modal";
import {
  Button,
  PageHeader,
  Alert,
  TableWrapper,
  Table,
  Th,
  Tr,
  Td,
  TableEmpty,
  Input,
} from "@/components/ui";
import styles from "./page.module.css";

export default function UsuariosPage() {
  const router = useRouter();
  const { users, loading, error, fetchUsers, deleteUser, clearError } = useUsersStore();
  const currentUser = useAuthStore((s) => s.user);
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [search, setSearch] = useState("");

  useEffect(() => {
    fetchUsers();
  }, [fetchUsers]);

  async function handleDelete() {
    if (!deleteId) return;
    const success = await deleteUser(deleteId);
    if (success) setDeleteId(null);
  }

  const filtered = users.filter(
    (u) =>
      u.full_name.toLowerCase().includes(search.toLowerCase()) ||
      u.email.toLowerCase().includes(search.toLowerCase()) ||
      u.role.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div>
      <PageHeader
        title="Usuarios"
        subtitle={`${users.length} usuarios registrados`}
        actions={
          <Button variant="primary" onClick={() => router.push("/dashboard/usuarios/nuevo")}>
            + Nuevo usuario
          </Button>
        }
      />

      {error && (
        <Alert variant="error" onClose={clearError}>
          {error}
        </Alert>
      )}

      <div className={styles["search-bar"]}>
        <Input
          type="text"
          placeholder="Buscar por nombre, email o rol..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          fullWidth
        />
      </div>

      {loading && users.length === 0 ? (
        <p className={styles.loading}>Cargando usuarios...</p>
      ) : (
        <TableWrapper>
          <Table>
            <thead>
              <tr>
                <Th>Nombre</Th>
                <Th>Email</Th>
                <Th>Rol</Th>
                <Th>Telefono</Th>
                <Th align="right">Acciones</Th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((user) => (
                <Tr key={user.id}>
                  <Td>
                    <span className={styles.name}>{user.full_name}</span>
                  </Td>
                  <Td>{user.email}</Td>
                  <Td>
                    <RoleBadge role={user.role} />
                  </Td>
                  <Td>{user.phone || "—"}</Td>
                  <Td align="right">
                    <Button
                      variant="secondary"
                      size="sm"
                      onClick={() => router.push(`/dashboard/usuarios/${user.id}`)}
                    >
                      Editar
                    </Button>
                    {user.id !== currentUser?.id && (
                      <Button
                        variant="danger"
                        size="sm"
                        onClick={() => setDeleteId(user.id)}
                        style={{ marginLeft: "6px" }}
                      >
                        Eliminar
                      </Button>
                    )}
                  </Td>
                </Tr>
              ))}
              {filtered.length === 0 && (
                <TableEmpty>No se encontraron usuarios</TableEmpty>
              )}
            </tbody>
          </Table>
        </TableWrapper>
      )}

      <ConfirmModal
        open={deleteId !== null}
        title="Eliminar usuario"
        message="Esta accion no se puede deshacer. Se eliminara el usuario y todos sus datos."
        confirmText="Eliminar"
        onConfirm={handleDelete}
        onCancel={() => setDeleteId(null)}
      />
    </div>
  );
}
