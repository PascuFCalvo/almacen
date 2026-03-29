"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { useProductsStore } from "@/stores/products.store";
import { useCategoriesStore } from "@/stores/categories.store";
import { ConfirmModal } from "@/components/ui/confirm-modal";
import {
  Button,
  PageHeader,
  TableWrapper,
  Table,
  Th,
  Tr,
  Td,
  TableEmpty,
} from "@/components/ui";
import styles from "./page.module.css";

export default function ProductosPage() {
  const router = useRouter();
  const { products, loading, fetchProducts, deleteProduct } = useProductsStore();
  const { categories, fetchCategories, createCategory } = useCategoriesStore();
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [filterCat, setFilterCat] = useState("");
  const [showNewCat, setShowNewCat] = useState(false);
  const [newCatName, setNewCatName] = useState("");
  const [newCatDesc, setNewCatDesc] = useState("");

  useEffect(() => { fetchProducts(); fetchCategories(); }, [fetchProducts, fetchCategories]);

  const filtered = products.filter((p) => {
    const matchSearch = p.name.toLowerCase().includes(search.toLowerCase())
      || p.sku.toLowerCase().includes(search.toLowerCase())
      || (p.supplier || "").toLowerCase().includes(search.toLowerCase());
    const matchCat = !filterCat || p.category_id === filterCat;
    return matchSearch && matchCat;
  });

  async function handleDelete() {
    if (!deleteId) return;
    await deleteProduct(deleteId);
    setDeleteId(null);
  }

  async function handleCreateCategory() {
    if (!newCatName.trim()) return;
    const success = await createCategory(newCatName.trim());
    if (success) {
      setNewCatName("");
      setShowNewCat(false);
    }
  }

  return (
    <div>
      <PageHeader
        title="Productos"
        subtitle={`${products.length} productos registrados`}
        actions={
          <div style={{ display: "flex", gap: "8px" }}>
            <Link href="/dashboard/productos/categorias">
              <Button variant="secondary">Categorias</Button>
            </Link>
            <Link href="/dashboard/productos/nuevo">
              <Button variant="primary">+ Nuevo producto</Button>
            </Link>
          </div>
        }
      />

      <div className={styles.filters}>
        <input
          type="text"
          placeholder="Buscar por nombre, SKU o proveedor..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className={styles.searchInput}
        />
        <select
          value={filterCat}
          onChange={(e) => setFilterCat(e.target.value)}
          className={styles.filterSelect}
        >
          <option value="">Todas las categorias</option>
          {categories.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </select>
        <Button
          variant="secondary"
          size="sm"
          onClick={() => setShowNewCat(!showNewCat)}
        >
          +
        </Button>
      </div>
      {showNewCat && (
        <div className={styles.newCatForm}>
          <input
            type="text"
            placeholder="Nombre de la categoria..."
            value={newCatName}
            onChange={(e) => setNewCatName(e.target.value)}
            className={styles.searchInput}
            autoFocus
            onKeyDown={(e) => {
              if (e.key === "Enter") handleCreateCategory();
              if (e.key === "Escape") setShowNewCat(false);
            }}
          />
          <Button variant="primary" size="sm" onClick={handleCreateCategory}>
            Guardar
          </Button>
          <Button
            variant="secondary"
            size="sm"
            onClick={() => setShowNewCat(false)}
          >
            Cancelar
          </Button>
        </div>
      )}

      {loading && products.length === 0 ? (
        <p className={styles.loading}>Cargando productos...</p>
      ) : (
        <TableWrapper>
          <Table>
            <thead>
              <tr>
                <Th>SKU</Th>
                <Th>Nombre</Th>
                <Th>Categoria</Th>
                <Th>Precio</Th>
                <Th>Unidad</Th>
                <Th align="right">Stock</Th>
                <Th align="right">Disponible</Th>
                <Th align="right">Acciones</Th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((p) => (
                <Tr key={p.id}>
                  <Td>
                    <code className={styles.sku}>{p.sku}</code>
                  </Td>
                  <Td>
                    <strong>{p.name}</strong>
                  </Td>
                  <Td>{p.categories?.name || "—"}</Td>
                  <Td>{p.price.toFixed(2)} &euro;</Td>
                  <Td>{p.unit}</Td>
                  <Td align="right">
                    <span style={{ fontWeight: 700 }}>{p.total_stock}</span>
                    {p.reserved_stock > 0 && (
                      <span style={{ fontSize: "11px", color: "#d97706", marginLeft: "4px" }}>({p.reserved_stock} res.)</span>
                    )}
                  </Td>
                  <Td align="right">
                    <span style={{
                      fontWeight: 700,
                      color: p.min_stock > 0 && p.available_stock < p.min_stock ? "#dc2626"
                        : p.max_stock > 0 && p.available_stock > p.max_stock ? "#d97706"
                        : "#16a34a"
                    }}>
                      {p.available_stock}
                    </span>
                  </Td>
                  <Td align="right">
                    <Button
                      variant="secondary"
                      size="sm"
                      onClick={() =>
                        router.push(`/dashboard/productos/${p.id}`)
                      }
                      style={{ marginRight: "6px" }}
                    >
                      Ver
                    </Button>
                    <Button
                      variant="danger"
                      size="sm"
                      onClick={() => setDeleteId(p.id)}
                    >
                      Eliminar
                    </Button>
                  </Td>
                </Tr>
              ))}
              {filtered.length === 0 && (
                <TableEmpty>No se encontraron productos</TableEmpty>
              )}
            </tbody>
          </Table>
        </TableWrapper>
      )}

      <ConfirmModal
        open={deleteId !== null}
        title="Eliminar producto"
        message="Se eliminara el producto y todo su inventario."
        confirmText="Eliminar"
        onConfirm={handleDelete}
        onCancel={() => setDeleteId(null)}
      />
    </div>
  );
}
