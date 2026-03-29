"use client";

import { useRouter } from "next/navigation";
import { useUsersStore } from "@/stores/users.store";
import { UserForm, UserFormData } from "@/components/users/user-form";
import { PageHeader } from "@/components/ui";

export default function NuevoUsuarioPage() {
  const router = useRouter();
  const { createUser, loading, error, clearError } = useUsersStore();

  async function handleSubmit(data: UserFormData) {
    const success = await createUser({
      email: data.email,
      password: data.password,
      full_name: data.full_name,
      role: data.role,
      phone: data.phone || undefined,
    });

    if (success) {
      router.push("/dashboard/usuarios");
    }
  }

  return (
    <div>
      <PageHeader
        title="Nuevo usuario"
        backHref="/dashboard/usuarios"
        backLabel="← Volver"
      />

      <UserForm
        onSubmit={handleSubmit}
        loading={loading}
        error={error}
        onClearError={clearError}
      />
    </div>
  );
}
