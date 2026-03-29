"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import dynamic from "next/dynamic";
import { useWarehousesStore, MemberRole, WarehouseLayout } from "@/stores/warehouses.store";
import { useUsersStore, UserProfile } from "@/stores/users.store";
import { LayoutBadge } from "@/components/ui/layout-badge";
import { ConfirmModal } from "@/components/ui/confirm-modal";
import { ReconfigureForm } from "@/components/warehouses/reconfigure-form";

const FloorPlan = dynamic(
  () => import("@/components/warehouses/floor-plan").then((m) => m.FloorPlan),
  { ssr: false },
);

const FloorPlan3D = dynamic(
  () => import("@/components/warehouses/floor-plan-3d").then((m) => m.FloorPlan3D),
  { ssr: false },
);
import { PageHeader, Button, Card, Alert, Tabs, TableWrapper, Table, Th, Tr, Td, TableEmpty, Select, Input } from "@/components/ui";
import styles from "./page.module.css";

export default function AlmacenDetallePage() {
  const { id } = useParams() as { id: string };
  const {
    selectedWarehouse, locations, members, loading, error,
    fetchWarehouse, fetchLocations, fetchMembers,
    updateWarehouse, reconfigureWarehouse, addMember, updateMemberRole, removeMember, clearError, clearSelected,
  } = useWarehousesStore();
  const { users, fetchUsers } = useUsersStore();

  const [showAddMember, setShowAddMember] = useState(false);
  const [selectedUserId, setSelectedUserId] = useState("");
  const [selectedRole, setSelectedRole] = useState<MemberRole>("operario");
  const [removeUserId, setRemoveUserId] = useState<string | null>(null);
  const [tab, setTab] = useState<"members" | "locations" | "floorplan" | "config">("members");
  const [editing, setEditing] = useState(false);
  const [editName, setEditName] = useState("");
  const [viewMode, setViewMode] = useState<"2d" | "3d">("2d");
  const [lostCodes, setLostCodes] = useState<string[]>([]);
  const [showAllLocations, setShowAllLocations] = useState(false);

  useEffect(() => {
    fetchWarehouse(id);
    fetchLocations(id);
    fetchMembers(id);
    fetchUsers();
    return () => clearSelected();
  }, [id, fetchWarehouse, fetchLocations, fetchMembers, fetchUsers, clearSelected]);

  const memberUserIds = new Set(members.map((m) => m.user_id));
  const availableUsers = users.filter((u) => !memberUserIds.has(u.id));

  async function handleAddMember() {
    if (!selectedUserId) return;
    const success = await addMember(id, selectedUserId, selectedRole);
    if (success) {
      setShowAddMember(false);
      setSelectedUserId("");
      setSelectedRole("operario");
    }
  }

  async function handleRemoveMember() {
    if (!removeUserId) return;
    await removeMember(id, removeUserId);
    setRemoveUserId(null);
  }

  if (loading && !selectedWarehouse) {
    return <p style={{ textAlign: "center", color: "#888", padding: "40px" }}>Cargando...</p>;
  }

  const occupiedCount = locations.filter((l) => l.occupied).length;

  const tabItems = [
    { key: "members", label: `Miembros (${members.length})` },
    { key: "locations", label: `Ubicaciones (${locations.length})` },
    { key: "floorplan", label: "Planta" },
    { key: "config", label: "Configuracion" },
  ];

  return (
    <div>
      <PageHeader
        title={selectedWarehouse?.name ?? ""}
        backHref="/dashboard/almacenes"
        backLabel="← Volver"
        actions={
          selectedWarehouse && !editing ? (
            <Button
              variant="secondary"
              size="sm"
              onClick={() => { setEditName(selectedWarehouse.name); setEditing(true); }}
            >
              Editar nombre
            </Button>
          ) : undefined
        }
      />

      {selectedWarehouse && editing && (
        <div className={styles.editingRow}>
          <Input
            value={editName}
            onChange={(e) => setEditName(e.target.value)}
            className={styles.editInput}
            autoFocus
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                updateWarehouse(id, { name: editName });
                setEditing(false);
              }
              if (e.key === "Escape") setEditing(false);
            }}
          />
          <Button
            variant="primary"
            size="sm"
            onClick={async () => { await updateWarehouse(id, { name: editName }); setEditing(false); }}
          >
            Guardar
          </Button>
          <Button variant="secondary" size="sm" onClick={() => setEditing(false)}>
            Cancelar
          </Button>
        </div>
      )}

      {selectedWarehouse && (
        <Card className={styles.headerCard}>
          <div className={styles.headerTop}>
            <LayoutBadge layout={selectedWarehouse.layout} />
          </div>
          <div className={styles.stats}>
            <div className={styles.stat}>
              <span className={styles.statValue}>{locations.length}</span>
              <span className={styles.statLabel}>Ubicaciones</span>
            </div>
            <div className={styles.stat}>
              <span className={styles.statValue}>{occupiedCount}</span>
              <span className={styles.statLabel}>Ocupadas</span>
            </div>
            <div className={styles.stat}>
              <span className={styles.statValue}>{locations.length - occupiedCount}</span>
              <span className={styles.statLabel}>Libres</span>
            </div>
            <div className={styles.stat}>
              <span className={styles.statValue}>{members.length}</span>
              <span className={styles.statLabel}>Miembros</span>
            </div>
          </div>
        </Card>
      )}

      {error && (
        <Alert variant="error" onClose={clearError}>
          {error}
        </Alert>
      )}

      <Tabs tabs={tabItems} active={tab} onChange={(key) => setTab(key as "members" | "locations" | "floorplan" | "config")} />

      {tab === "members" && (
        <Card className={styles.section}>
          <div className={styles.sectionHeader}>
            <h2 className={styles.sectionTitle}>Equipo</h2>
            <Button variant="primary" size="sm" onClick={() => setShowAddMember(true)}>+ Agregar miembro</Button>
          </div>

          {showAddMember && (
            <div className={styles.addMemberForm}>
              <Select
                value={selectedUserId}
                onChange={(e) => setSelectedUserId(e.target.value)}
              >
                <option value="">Seleccionar usuario...</option>
                {availableUsers.map((u) => (
                  <option key={u.id} value={u.id}>{u.full_name} ({u.email})</option>
                ))}
              </Select>
              <Select
                value={selectedRole}
                onChange={(e) => setSelectedRole(e.target.value as MemberRole)}
              >
                <option value="operario">Operario</option>
                <option value="manager">Manager</option>
              </Select>
              <Button variant="primary" size="sm" onClick={handleAddMember} disabled={!selectedUserId}>Agregar</Button>
              <Button variant="secondary" size="sm" onClick={() => setShowAddMember(false)}>Cancelar</Button>
            </div>
          )}

          <TableWrapper>
            <Table>
              <thead>
                <tr>
                  <Th>Nombre</Th>
                  <Th>Email</Th>
                  <Th>Rol almacen</Th>
                  <Th align="right">Acciones</Th>
                </tr>
              </thead>
              <tbody>
                {members.map((m) => (
                  <Tr key={m.id}>
                    <Td><strong>{m.profiles?.full_name || "—"}</strong></Td>
                    <Td>{m.profiles?.email || "—"}</Td>
                    <Td>
                      <select
                        value={m.role}
                        onChange={(e) => updateMemberRole(id, m.user_id, e.target.value as MemberRole)}
                        className={styles.roleSelect}
                      >
                        <option value="operario">Operario</option>
                        <option value="manager">Manager</option>
                      </select>
                    </Td>
                    <Td align="right">
                      <Button variant="danger" size="sm" onClick={() => setRemoveUserId(m.user_id)}>Quitar</Button>
                    </Td>
                  </Tr>
                ))}
                {members.length === 0 && (
                  <TableEmpty>Sin miembros asignados</TableEmpty>
                )}
              </tbody>
            </Table>
          </TableWrapper>
        </Card>
      )}

      {tab === "locations" && (
        <Card className={styles.section}>
          <h2 className={styles.sectionTitle}>Ubicaciones</h2>
          <div className={styles.locationsGrid}>
            {(showAllLocations ? locations : locations.slice(0, 100)).map((loc) => (
              <div
                key={loc.id}
                className={styles.locationChip}
                style={{
                  backgroundColor: loc.occupied ? "#fef2f2" : "#f0fdf4",
                  color: loc.occupied ? "#dc2626" : "#16a34a",
                  borderColor: loc.occupied ? "#fecaca" : "#bbf7d0",
                }}
                title={loc.label}
              >
                {loc.code}
              </div>
            ))}
            {!showAllLocations && locations.length > 100 && (
              <button onClick={() => setShowAllLocations(true)} className={styles.moreBtn}>
                +{locations.length - 100} mas
              </button>
            )}
            {showAllLocations && locations.length > 100 && (
              <button onClick={() => setShowAllLocations(false)} className={styles.moreBtn}>
                Mostrar menos
              </button>
            )}
          </div>
        </Card>
      )}

      {tab === "floorplan" && selectedWarehouse && (
        <Card className={styles.section}>
          <div className={styles.sectionHeader}>
            <h2 className={styles.sectionTitle} style={{ margin: 0 }}>Planta del almacen</h2>
            <div className={styles.viewToggle}>
              <button
                className={`${styles.toggleBtn} ${viewMode === "2d" ? styles.toggleActive : ""}`}
                onClick={() => setViewMode("2d")}
              >
                2D
              </button>
              <button
                className={`${styles.toggleBtn} ${viewMode === "3d" ? styles.toggleActive : ""}`}
                onClick={() => setViewMode("3d")}
              >
                3D
              </button>
            </div>
          </div>
          {viewMode === "2d" ? (
            <FloorPlan
              layout={selectedWarehouse.layout}
              config={selectedWarehouse.config}
              locations={locations}
            />
          ) : (
            <FloorPlan3D
              layout={selectedWarehouse.layout}
              config={selectedWarehouse.config}
              locations={locations}
            />
          )}
        </Card>
      )}

      {tab === "config" && selectedWarehouse && (
        <Card className={styles.section}>
          <h2 className={styles.sectionTitle}>Reconfigurar layout</h2>

          {lostCodes.length > 0 && (
            <Alert variant="warning" className={styles.lostCodesWarning}>
              <strong>Atencion:</strong> {lostCodes.length} ubicaciones ocupadas se perdieron porque ya no existen en la nueva configuracion:
              <div className={styles.lostCodesList}>
                {lostCodes.join(", ")}
              </div>
            </Alert>
          )}

          <ReconfigureForm
            currentLayout={selectedWarehouse.layout}
            currentConfig={selectedWarehouse.config}
            loading={loading}
            onSubmit={async (layout, config) => {
              const result = await reconfigureWarehouse(id, layout, config);
              if (result.success) {
                setLostCodes(result.lost_codes || []);
                if (!result.lost_codes?.length) {
                  setTab("locations");
                }
              }
            }}
          />
        </Card>
      )}

      <ConfirmModal
        open={removeUserId !== null}
        title="Quitar miembro"
        message="El usuario dejara de tener acceso a este almacen."
        confirmText="Quitar"
        onConfirm={handleRemoveMember}
        onCancel={() => setRemoveUserId(null)}
      />
    </div>
  );
}
