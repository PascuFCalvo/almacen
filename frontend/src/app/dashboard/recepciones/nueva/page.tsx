"use client";

import { useEffect, useState, FormEvent } from "react";
import { useRouter } from "next/navigation";
import { useEntryOrdersStore } from "@/stores/entry-orders.store";
import { useProductsStore } from "@/stores/products.store";
import { Button, Card, PageHeader, Alert, Input, Select, Textarea, FormGrid, Field } from "@/components/ui";
import styles from "./page.module.css";

interface OrderLine {
  product_id: string;
  expected_quantity: number;
}

export default function NuevaRecepcionPage() {
  const router = useRouter();
  const { createOrder, loading, error, clearError } = useEntryOrdersStore();
  const { products, fetchProducts } = useProductsStore();

  const [supplierName, setSupplierName] = useState("");
  const [expectedDate, setExpectedDate] = useState("");
  const [notes, setNotes] = useState("");
  const [lines, setLines] = useState<OrderLine[]>([{ product_id: "", expected_quantity: 1 }]);

  useEffect(() => { fetchProducts(); }, [fetchProducts]);

  function addLine() {
    setLines([...lines, { product_id: "", expected_quantity: 1 }]);
  }

  function updateLine(index: number, field: keyof OrderLine, value: string | number) {
    setLines(lines.map((l, i) => i === index ? { ...l, [field]: value } : l));
  }

  function removeLine(index: number) {
    if (lines.length === 1) return;
    setLines(lines.filter((_, i) => i !== index));
  }

  const usedProductIds = new Set(lines.map((l) => l.product_id).filter(Boolean));

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    const validLines = lines.filter((l) => l.product_id && l.expected_quantity > 0);
    if (!validLines.length) return;

    const ok = await createOrder({
      supplier_name: supplierName,
      ...(expectedDate && { expected_date: expectedDate }),
      ...(notes && { notes }),
      lines: validLines,
    });
    if (ok) router.push("/dashboard/recepciones");
  }

  return (
    <div>
      <PageHeader title="Nueva recepcion" backHref="/dashboard/recepciones" backLabel="← Volver" />

      <Card>
        <form onSubmit={handleSubmit}>
          {error && <div style={{ marginBottom: "16px" }}><Alert variant="error" onClose={clearError}>{error}</Alert></div>}

          <FormGrid>
            <Input label="Proveedor *" value={supplierName} onChange={(e) => setSupplierName(e.target.value)} required placeholder="Nombre del proveedor" />
            <Input label="Fecha esperada" type="date" value={expectedDate} onChange={(e) => setExpectedDate(e.target.value)} />
            <Textarea label="Notas" fullWidth value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Observaciones sobre el pedido..." />
          </FormGrid>

          <h3 className={styles.linesTitle}>Lineas del pedido</h3>

          <div className={styles.linesContainer}>
            {lines.map((line, i) => (
              <div key={i} className={styles.lineRow}>
                <Select
                  value={line.product_id}
                  onChange={(e) => updateLine(i, "product_id", e.target.value)}
                >
                  <option value="">Seleccionar producto...</option>
                  {products
                    .filter((p) => p.id === line.product_id || !usedProductIds.has(p.id))
                    .map((p) => <option key={p.id} value={p.id}>{p.sku} - {p.name}</option>)}
                </Select>
                <Input
                  type="number"
                  min={1}
                  value={line.expected_quantity}
                  onChange={(e) => updateLine(i, "expected_quantity", +e.target.value)}
                  style={{ width: "100px" }}
                />
                <Button
                  type="button"
                  variant="danger"
                  size="sm"
                  onClick={() => removeLine(i)}
                  disabled={lines.length === 1}
                >
                  ×
                </Button>
              </div>
            ))}
          </div>

          <Button type="button" variant="secondary" size="sm" onClick={addLine} style={{ marginBottom: "20px" }}>
            + Agregar linea
          </Button>

          <Field fullWidth>
            <Button type="submit" variant="primary" size="lg" disabled={loading || !supplierName} style={{ width: "100%", marginTop: "8px" }}>
              {loading ? "Creando..." : "Crear orden de entrada"}
            </Button>
          </Field>
        </form>
      </Card>
    </div>
  );
}
