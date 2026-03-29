"use client";

import Link from "next/link";
import { useAuthStore } from "@/stores/auth.store";
import { GlobalSearch } from "./global-search";
import styles from "./navbar.module.css";

export function Navbar() {
  const { user, profile, logout } = useAuthStore();

  return (
    <nav className={styles.nav}>
      <div className={styles.left}>
        <Link href="/dashboard" className={styles.logo}>Almacen</Link>
        <Link href="/dashboard/almacenes" className={styles.navLink}>Almacenes</Link>
        <Link href="/dashboard/productos" className={styles.navLink}>Productos</Link>
        <Link href="/dashboard/movimientos" className={styles.navLink}>Movimientos</Link>
        <Link href="/dashboard/usuarios" className={styles.navLink}>Usuarios</Link>
      </div>
      <div className={styles.right}>
        <GlobalSearch />
        <span className={styles.userInfo}>
          {profile?.full_name ?? user?.email}
          {profile?.role && (
            <span className={styles.badge}>{profile.role}</span>
          )}
        </span>
        <button onClick={logout} className={styles.logoutBtn}>
          Cerrar sesion
        </button>
      </div>
    </nav>
  );
}
