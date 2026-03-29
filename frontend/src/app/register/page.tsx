"use client";

import { useState, useEffect, FormEvent } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { useAuthStore } from "@/stores/auth.store";
import { Alert, Button, Card, Input } from "@/components/ui";
import styles from "./page.module.css";

export default function RegisterPage() {
  const router = useRouter();
  const { register, user, loading: storeLoading, error, clearError } = useAuthStore();
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [localError, setLocalError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!storeLoading && user) {
      router.replace("/dashboard");
    }
  }, [user, storeLoading, router]);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setLocalError("");

    if (password !== confirmPassword) {
      setLocalError("Las contrasenas no coinciden");
      return;
    }

    setSubmitting(true);
    const success = await register(email, password, fullName);
    setSubmitting(false);
    if (success) {
      router.push("/dashboard");
    }
  }

  const displayError = localError || error;

  return (
    <main className={styles.container}>
      <Card className={styles.card}>
        <h1 className={styles.title}>Crear Cuenta</h1>
        <p className={styles.subtitle}>Gestor de Almacen</p>

        <form onSubmit={handleSubmit} className={styles.form}>
          {displayError && (
            <Alert
              variant="error"
              onClose={() => { setLocalError(""); clearError(); }}
            >
              {displayError}
            </Alert>
          )}

          <Input
            label="Nombre completo"
            id="fullName"
            type="text"
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
            placeholder="Juan Perez"
            required
            fullWidth
          />

          <Input
            label="Email"
            id="email"
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="correo@ejemplo.com"
            required
            fullWidth
          />

          <Input
            label="Contrasena"
            id="password"
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Minimo 6 caracteres"
            required
            minLength={6}
            fullWidth
          />

          <Input
            label="Confirmar contrasena"
            id="confirmPassword"
            type="password"
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
            placeholder="Repite tu contrasena"
            required
            minLength={6}
            fullWidth
          />

          <Button
            type="submit"
            variant="primary"
            size="lg"
            disabled={submitting}
            className={styles.submitBtn}
          >
            {submitting ? "Creando cuenta..." : "Registrarse"}
          </Button>
        </form>

        <p className={styles.footer}>
          Ya tienes cuenta?{" "}
          <Link href="/login" className={styles.link}>
            Inicia sesion
          </Link>
        </p>
      </Card>
    </main>
  );
}
