import type { WarehouseLayout } from "@/stores/warehouses.store";

const LAYOUT_CONFIG: Record<WarehouseLayout, { label: string; bg: string; text: string }> = {
  aisles: { label: "Pasillos", bg: "#eff6ff", text: "#2563eb" },
  zones: { label: "Zonas", bg: "#f0fdf4", text: "#16a34a" },
  grid: { label: "Grid", bg: "#fefce8", text: "#ca8a04" },
  blocks: { label: "Bloques", bg: "#fef2f2", text: "#dc2626" },
};

export function LayoutBadge({ layout }: { layout: WarehouseLayout }) {
  const config = LAYOUT_CONFIG[layout];
  return (
    <span
      style={{
        padding: "2px 10px",
        borderRadius: "12px",
        fontSize: "12px",
        fontWeight: 600,
        backgroundColor: config.bg,
        color: config.text,
      }}
    >
      {config.label}
    </span>
  );
}
