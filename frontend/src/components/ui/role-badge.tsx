import type { UserRole } from "@/stores/users.store";

const ROLE_COLORS: Record<UserRole, { bg: string; text: string }> = {
  admin: { bg: "#fef2f2", text: "#dc2626" },
  supervisor: { bg: "#fffbeb", text: "#d97706" },
  almacenero: { bg: "#f0fdf4", text: "#16a34a" },
};

const ROLE_LABELS: Record<UserRole, string> = {
  admin: "Admin",
  supervisor: "Supervisor",
  almacenero: "Almacenero",
};

export function RoleBadge({ role }: { role: UserRole }) {
  const colors = ROLE_COLORS[role];
  return (
    <span
      style={{
        padding: "2px 10px",
        borderRadius: "12px",
        fontSize: "12px",
        fontWeight: 600,
        backgroundColor: colors.bg,
        color: colors.text,
      }}
    >
      {ROLE_LABELS[role]}
    </span>
  );
}
