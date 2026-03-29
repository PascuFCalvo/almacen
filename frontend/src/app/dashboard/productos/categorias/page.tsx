"use client";

import { useEffect, useState } from "react";
import { useCategoriesStore } from "@/stores/categories.store";
import { ConfirmModal } from "@/components/ui/confirm-modal";
import {
  Button,
  PageHeader,
  Alert,
  TableWrapper,
  Table,
  Th,
  Tr,
  Td,
  TableEmpty,
} from "@/components/ui";
import styles from "./page.module.css";

export default function CategoriasPage() {
  const { categories, loading, error, fetchCategories, createCategory, updateCategory, deleteCategory, clearError } = useCategoriesStore();
  const [newName, setNewName] = useState("");
  const [newDesc, setNewDesc] = useState("");
  const [editId, setEditId] = useState<string | null>(null);
  const [editName, setEditName] = useState("");
  const [editDesc, setEditDesc] = useState("");
  const [deleteId, setDeleteId] = useState<string | null>(null);

  useEffect(() => { fetchCategories(); }, [fetchCategories]);

  async function handleCreate() {
    if (!newName.trim()) return;
    const ok = await createCategory(newName.trim(), newDesc.trim() || undefined);
    if (ok) { setNewName(""); setNewDesc(""); }
  }

  async function handleUpdate() {
    if (!editId || !editName.trim()) return;
    await updateCategory(editId, editName.trim(), editDesc.trim() || undefined);
    setEditId(null);
  }

  async function handleDelete() {
    if (!deleteId) return;
    await deleteCategory(deleteId);
    setDeleteId(null);
  }

  return (
    <div>
      <PageHeader
        title="Categorias"
        backHref="/dashboard/productos"
        backLabel="← Volver a productos"
      />

      {error && <Alert variant="error" onClose={clearError} className={styles.alertSpacing}>{error}</Alert>}

      <div className={styles.addForm}>
        <input placeholder="Nombre *" value={newName} onChange={(e) => setNewName(e.target.value)} className={styles.input}
          onKeyDown={(e) => e.key === "Enter" && handleCreate()} />
        <input placeholder="Descripcion (opcional)" value={newDesc} onChange={(e) => setNewDesc(e.target.value)} className={styles.inputWide} />
        <Button variant="primary" onClick={handleCreate} disabled={!newName.trim()}>Agregar</Button>
      </div>

      {loading && categories.length === 0 ? <p className={styles.loading}>Cargando...</p> : (
        <TableWrapper>
          <Table>
            <thead>
              <tr>
                <Th>Nombre</Th>
                <Th>Descripcion</Th>
                <Th align="right">Acciones</Th>
              </tr>
            </thead>
            <tbody>
              {categories.map((c) => (
                <Tr key={c.id}>
                  {editId === c.id ? (
                    <>
                      <Td><input value={editName} onChange={(e) => setEditName(e.target.value)} className={styles.editInput} autoFocus onKeyDown={(e) => e.key === "Enter" && handleUpdate()} /></Td>
                      <Td><input value={editDesc} onChange={(e) => setEditDesc(e.target.value)} className={styles.editInput} /></Td>
                      <Td align="right">
                        <Button variant="primary" size="sm" onClick={handleUpdate} style={{ marginRight: "6px" }}>Guardar</Button>
                        <Button variant="secondary" size="sm" onClick={() => setEditId(null)}>Cancelar</Button>
                      </Td>
                    </>
                  ) : (
                    <>
                      <Td><strong>{c.name}</strong></Td>
                      <Td>{c.description || "—"}</Td>
                      <Td align="right">
                        <Button variant="secondary" size="sm" onClick={() => { setEditId(c.id); setEditName(c.name); setEditDesc(c.description || ""); }} style={{ marginRight: "6px" }}>Editar</Button>
                        <Button variant="danger" size="sm" onClick={() => setDeleteId(c.id)}>Eliminar</Button>
                      </Td>
                    </>
                  )}
                </Tr>
              ))}
              {categories.length === 0 && <TableEmpty>No hay categorias</TableEmpty>}
            </tbody>
          </Table>
        </TableWrapper>
      )}

      <ConfirmModal open={deleteId !== null} title="Eliminar categoria" message="Los productos de esta categoria quedaran sin categoria." confirmText="Eliminar" onConfirm={handleDelete} onCancel={() => setDeleteId(null)} />
    </div>
  );
}
