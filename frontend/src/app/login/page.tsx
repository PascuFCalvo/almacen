"use client";

import { useState, useEffect, FormEvent } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { useAuthStore } from "@/stores/auth.store";
import { Alert, Button, Card, Input } from "@/components/ui";
import styles from "./page.module.css";

export default function LoginPage() {
  const router = useRouter();
  const { login, user, loading: storeLoading, error, clearError } = useAuthStore();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!storeLoading && user) {
      router.replace("/dashboard");
    }
  }, [user, storeLoading, router]);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    const success = await login(email, password);
    setSubmitting(false);
    if (success) {
      router.push("/dashboard");
    }
  }

  return (
    <main className={styles.container}>
      <Card className={styles.card}>
        <h1 className={styles.title}>Iniciar Sesion</h1>
        <p className={styles.subtitle}>Gestor de Almacen</p>

        <form onSubmit={handleSubmit} className={styles.form}>
          {error && (
            <Alert variant="error" onClose={clearError}>
              {error}
            </Alert>
          )}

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
            placeholder="Tu contrasena"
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
            {submitting ? "Ingresando..." : "Ingresar"}
          </Button>
        </form>

        <p className={styles.footer}>
          No tienes cuenta?{" "}
          <Link href="/register" className={styles.link}>
            Registrate
          </Link>
        </p>
      </Card>
    </main>
  );
}
