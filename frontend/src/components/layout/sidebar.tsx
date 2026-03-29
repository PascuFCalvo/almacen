"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { useAuthStore } from "@/stores/auth.store";
import { useAlertsStore } from "@/stores/alerts.store";
import { GlobalSearch } from "./global-search";
import styles from "./sidebar.module.css";

interface NavItem {
  href: string;
  icon: string;
  label: string;
  exact?: boolean;
  alertBadge?: boolean;
}

interface NavSection {
  label: string;
  items: NavItem[];
}

const NAV_SECTIONS: NavSection[] = [
  {
    label: "General",
    items: [
      { href: "/dashboard", icon: "\u2302", label: "Dashboard", exact: true },
    ],
  },
  {
    label: "Inventario",
    items: [
      { href: "/dashboard/almacenes", icon: "\u25A3", label: "Almacenes" },
      { href: "/dashboard/productos", icon: "\u25CB", label: "Productos" },
      { href: "/dashboard/lotes", icon: "\u229A", label: "Lotes" },
      { href: "/dashboard/series", icon: "#", label: "N. de serie" },
    ],
  },
  {
    label: "Operaciones",
    items: [
      { href: "/dashboard/recepciones", icon: "\u2193", label: "Recepciones" },
      { href: "/dashboard/expediciones", icon: "\u2191", label: "Expediciones" },
      { href: "/dashboard/movimientos", icon: "\u21C4", label: "Movimientos" },
    ],
  },
  {
    label: "Control",
    items: [
      { href: "/dashboard/conteos", icon: "\u2611", label: "Conteos" },
      { href: "/dashboard/reservas", icon: "\u29BF", label: "Reservas" },
      { href: "/dashboard/alertas", icon: "\u26A0", label: "Alertas", alertBadge: true },
    ],
  },
  {
    label: "Sistema",
    items: [
      { href: "/dashboard/usuarios", icon: "\u263A", label: "Usuarios" },
    ],
  },
];

export function Sidebar() {
  const pathname = usePathname();
  const { user, profile, logout } = useAuthStore();
  const { data: alertsData, fetchAlerts } = useAlertsStore();
  const [collapsed, setCollapsed] = useState(false);

  useEffect(() => { fetchAlerts(); }, [fetchAlerts]);

  const alertCount = alertsData?.total ?? 0;

  function isActive(href: string, exact?: boolean) {
    if (exact) return pathname === href;
    return pathname.startsWith(href);
  }

  return (
    <>
      {/* Overlay for mobile/collapsed */}
      {!collapsed && (
        <div
          className={`${styles.overlay} ${!collapsed ? "" : ""}`}
          onClick={() => setCollapsed(true)}
        />
      )}

      {/* Sidebar */}
      <aside className={`${styles.sidebar} ${collapsed ? styles.sidebarCollapsed : ""}`}>
        <div className={styles.header}>
          <Link href="/dashboard" className={styles.logo}>Almacen</Link>
          <button className={styles.collapseBtn} onClick={() => setCollapsed(true)} title="Cerrar menu">
            ✕
          </button>
        </div>

        <nav className={styles.nav}>
          {NAV_SECTIONS.map((section) => (
            <div key={section.label} className={styles.section}>
              <span className={styles.sectionLabel}>{section.label}</span>
              {section.items.map((item) => (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`${styles.navLink} ${isActive(item.href, item.exact) ? styles.navLinkActive : ""}`}
                >
                  <span className={styles.navIcon}>{item.icon}</span>
                  {item.label}
                  {item.alertBadge && alertCount > 0 && (
                    <span className={styles.alertBadge}>{alertCount}</span>
                  )}
                </Link>
              ))}
            </div>
          ))}
        </nav>

        <div className={styles.userSection}>
          <span className={styles.userName}>{profile?.full_name ?? user?.email}</span>
          {profile?.role && <span className={styles.userRole}>{profile.role}</span>}
          <button onClick={logout} className={styles.logoutBtn}>Cerrar sesion</button>
        </div>
      </aside>

      {/* Topbar */}
      <div className={`${styles.topbar} ${collapsed ? styles.topbarExpanded : ""}`}>
        <div className={styles.topbarLeft}>
          {collapsed && (
            <button className={`${styles.menuBtn} ${styles.menuBtnVisible}`} onClick={() => setCollapsed(false)}>
              ☰
            </button>
          )}
          <GlobalSearch />
        </div>
      </div>
    </>
  );
}
