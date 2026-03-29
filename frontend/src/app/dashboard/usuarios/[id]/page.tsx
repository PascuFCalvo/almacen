"use client";

import { useEffect } from "react";
import { useParams, useRouter } from "next/navigation";
import { useUsersStore } from "@/stores/users.store";
import { UserForm, UserFormData } from "@/components/users/user-form";
import { PageHeader } from "@/components/ui";
import styles from "./page.module.css";

export default function EditarUsuarioPage() {
  const params = useParams();
  const router = useRouter();
  const id = params.id as string;
  const { selectedUser, loading, error, fetchUser, updateUser, clearError, clearSelectedUser } =
    useUsersStore();

  useEffect(() => {
    fetchUser(id);
    return () => clearSelectedUser();
  }, [id, fetchUser, clearSelectedUser]);

  async function handleSubmit(data: UserFormData) {
    const success = await updateUser(id, {
      full_name: data.full_name,
      role: data.role,
      phone: data.phone || undefined,
    });

    if (success) {
      router.push("/dashboard/usuarios");
    }
  }

  if (loading && !selectedUser) {
    return <p className={styles.loading}>Cargando...</p>;
  }

  return (
    <div>
      <PageHeader
        title="Editar usuario"
        subtitle={selectedUser?.email}
        backHref="/dashboard/usuarios"
        backLabel="← Volver"
      />

      <UserForm
        user={selectedUser}
        onSubmit={handleSubmit}
        loading={loading}
        error={error}
        onClearError={clearError}
      />
    </div>
  );
}
