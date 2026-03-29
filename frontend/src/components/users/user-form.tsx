"use client";

import { useState, FormEvent } from "react";
import type { UserRole, UserProfile } from "@/stores/users.store";
import { Alert, Button, Card, FormGrid, Input, Select } from "@/components/ui";
import styles from "./user-form.module.css";

interface UserFormProps {
  user?: UserProfile | null;
  onSubmit: (data: UserFormData) => Promise<void>;
  loading: boolean;
  error: string | null;
  onClearError: () => void;
}

export interface UserFormData {
  email: string;
  password: string;
  full_name: string;
  role: UserRole;
  phone: string;
}

const ROLES: { value: UserRole; label: string }[] = [
  { value: "almacenero", label: "Almacenero" },
  { value: "supervisor", label: "Supervisor" },
  { value: "admin", label: "Administrador" },
];

export function UserForm({ user, onSubmit, loading, error, onClearError }: UserFormProps) {
  const isEditing = !!user;
  const [fullName, setFullName] = useState(user?.full_name ?? "");
  const [email, setEmail] = useState(user?.email ?? "");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState<UserRole>(user?.role ?? "almacenero");
  const [phone, setPhone] = useState(user?.phone ?? "");

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    await onSubmit({ email, password, full_name: fullName, role, phone });
  }

  return (
    <Card>
      <form onSubmit={handleSubmit}>
        {error && (
          <Alert variant="error" onClose={onClearError} className={styles["alert-spacing"]}>
            {error}
          </Alert>
        )}

        <FormGrid>
          <Input
            label="Nombre completo *"
            type="text"
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
            required
          />

          <Input
            label="Email *"
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
            disabled={isEditing}
          />

          {!isEditing && (
            <Input
              label="Contrasena *"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              minLength={6}
              placeholder="Minimo 6 caracteres"
            />
          )}

          <Select
            label="Rol *"
            value={role}
            onChange={(e) => setRole(e.target.value as UserRole)}
          >
            {ROLES.map((r) => (
              <option key={r.value} value={r.value}>
                {r.label}
              </option>
            ))}
          </Select>

          <Input
            label="Telefono"
            type="tel"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            placeholder="Opcional"
          />
        </FormGrid>

        <div className={styles.actions}>
          <Button
            type="submit"
            variant="primary"
            disabled={loading}
            style={{ opacity: loading ? 0.7 : 1 }}
          >
            {loading
              ? isEditing ? "Guardando..." : "Creando..."
              : isEditing ? "Guardar cambios" : "Crear usuario"
            }
          </Button>
        </div>
      </form>
    </Card>
  );
}
