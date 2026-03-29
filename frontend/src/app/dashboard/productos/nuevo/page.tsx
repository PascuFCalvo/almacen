"use client";

import { useEffect, useState, FormEvent } from "react";
import { useRouter } from "next/navigation";
import { useProductsStore, ProductUnit } from "@/stores/products.store";
import { useCategoriesStore } from "@/stores/categories.store";
import {
  Button,
  Card,
  PageHeader,
  Alert,
  Input,
  Select,
  Textarea,
  FormGrid,
  Field,
} from "@/components/ui";

const UNITS: { value: ProductUnit; label: string }[] = [
  { value: "unidad", label: "Unidad" }, { value: "kg", label: "Kg" }, { value: "litro", label: "Litro" },
  { value: "metro", label: "Metro" }, { value: "caja", label: "Caja" }, { value: "palet", label: "Palet" },
];

export default function NuevoProductoPage() {
  const router = useRouter();
  const { createProduct, loading, error, clearError } = useProductsStore();
  const { categories, fetchCategories } = useCategoriesStore();

  const [sku, setSku] = useState("");
  const [name, setName] = useState("");
  const [barcode, setBarcode] = useState("");
  const [description, setDescription] = useState("");
  const [categoryId, setCategoryId] = useState("");
  const [supplier, setSupplier] = useState("");
  const [price, setPrice] = useState(0);
  const [unit, setUnit] = useState<ProductUnit>("unidad");
  const [weight, setWeight] = useState("");
  const [dimensions, setDimensions] = useState("");
  const [minStock, setMinStock] = useState(0);
  const [maxStock, setMaxStock] = useState(0);

  useEffect(() => { fetchCategories(); }, [fetchCategories]);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    const data: Record<string, unknown> = {
      sku, name, price, unit, min_stock: minStock, max_stock: maxStock,
      ...(barcode && { barcode }),
      ...(description && { description }),
      ...(categoryId && { category_id: categoryId }),
      ...(supplier && { supplier }),
      ...(weight && { weight: parseFloat(weight) }),
      ...(dimensions && { dimensions }),
    };
    const ok = await createProduct(data);
    if (ok) router.push("/dashboard/productos");
  }

  return (
    <div>
      <PageHeader
        title="Nuevo producto"
        backHref="/dashboard/productos"
        backLabel="← Volver"
      />

      <Card>
        <form onSubmit={handleSubmit}>
          {error && <div style={{ marginBottom: "16px" }}><Alert variant="error" onClose={clearError}>{error}</Alert></div>}

          <FormGrid>
            <Input label="SKU *" value={sku} onChange={(e) => setSku(e.target.value)} required placeholder="PROD-001" />
            <Input label="Codigo de barras" value={barcode} onChange={(e) => setBarcode(e.target.value)} />
            <Input label="Nombre *" fullWidth value={name} onChange={(e) => setName(e.target.value)} required />
            <Textarea label="Descripcion" fullWidth value={description} onChange={(e) => setDescription(e.target.value)} />
            <Select label="Categoria" value={categoryId} onChange={(e) => setCategoryId(e.target.value)}>
              <option value="">Sin categoria</option>
              {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </Select>
            <Input label="Proveedor" value={supplier} onChange={(e) => setSupplier(e.target.value)} />
            <Input label="Precio *" type="number" step="0.01" min="0" value={price} onChange={(e) => setPrice(+e.target.value)} />
            <Select label="Unidad" value={unit} onChange={(e) => setUnit(e.target.value as ProductUnit)}>
              {UNITS.map((u) => <option key={u.value} value={u.value}>{u.label}</option>)}
            </Select>
            <Input label="Peso (kg)" type="number" step="0.001" value={weight} onChange={(e) => setWeight(e.target.value)} />
            <Input label="Dimensiones" value={dimensions} onChange={(e) => setDimensions(e.target.value)} placeholder="10x20x30 mm" />
            <Input label="Stock minimo" type="number" min="0" value={minStock} onChange={(e) => setMinStock(+e.target.value)} />
            <Input label="Stock maximo" type="number" min="0" value={maxStock} onChange={(e) => setMaxStock(+e.target.value)} />
          </FormGrid>

          <Field fullWidth>
            <Button type="submit" variant="primary" size="lg" disabled={loading} style={{ width: "100%", marginTop: "8px" }}>
              {loading ? "Creando..." : "Crear producto"}
            </Button>
          </Field>
        </form>
      </Card>
    </div>
  );
}
