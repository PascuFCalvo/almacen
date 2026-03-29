"use client";

import { useEffect, useState, FormEvent } from "react";
import { useRouter } from "next/navigation";
import { useExitOrdersStore } from "@/stores/exit-orders.store";
import { useProductsStore } from "@/stores/products.store";
import { supabase } from "@/lib/supabase";
import { Button, Card, PageHeader, Alert, Input, Select, Textarea, FormGrid, Field } from "@/components/ui";
import styles from "./page.module.css";

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:3001/api";

interface InventoryEntry {
  id: string;
  warehouse_id: string;
  location_id: string;
  quantity: number;
  warehouses?: { name: string } | null;
  locations?: { code: string } | null;
}

interface OrderLine {
  product_id: string;
  warehouse_id: string;
  location_id: string;
  requested_quantity: number;
  _inventory: InventoryEntry[];
  _loadingInv: boolean;
}

export default function NuevaExpedicionPage() {
  const router = useRouter();
  const { createOrder, loading, error, clearError } = useExitOrdersStore();
  const { products, fetchProducts } = useProductsStore();

  const [customerName, setCustomerName] = useState("");
  const [expectedDate, setExpectedDate] = useState("");
  const [notes, setNotes] = useState("");
  const [lines, setLines] = useState<OrderLine[]>([{
    product_id: "", warehouse_id: "", location_id: "", requested_quantity: 1, _inventory: [], _loadingInv: false,
  }]);

  useEffect(() => { fetchProducts(); }, [fetchProducts]);

  async function loadInventory(index: number, productId: string) {
    if (!productId) {
      setLines((prev) => prev.map((l, i) => i === index ? { ...l, product_id: productId, _inventory: [], warehouse_id: "", location_id: "" } : l));
      return;
    }

    setLines((prev) => prev.map((l, i) => i === index ? { ...l, product_id: productId, _loadingInv: true, warehouse_id: "", location_id: "" } : l));

    const { data: session } = await supabase.auth.getSession();
    const res = await fetch(`${API_URL}/products/${productId}/inventory`, {
      headers: { Authorization: `Bearer ${session.session?.access_token}` },
    });

    const inv = res.ok ? await res.json() : { entries: [] };
    setLines((prev) => prev.map((l, i) => i === index
      ? { ...l, _inventory: (inv.entries || []).filter((e: InventoryEntry) => e.quantity > 0), _loadingInv: false }
      : l));
  }

  function selectLocation(index: number, entryId: string) {
    const line = lines[index];
    const entry = line._inventory.find((e) => e.id === entryId);
    if (!entry) return;
    setLines((prev) => prev.map((l, i) => i === index
      ? { ...l, warehouse_id: entry.warehouse_id, location_id: entry.location_id }
      : l));
  }

  function updateQuantity(index: number, qty: number) {
    setLines((prev) => prev.map((l, i) => i === index ? { ...l, requested_quantity: qty } : l));
  }

  function addLine() {
    setLines([...lines, { product_id: "", warehouse_id: "", location_id: "", requested_quantity: 1, _inventory: [], _loadingInv: false }]);
  }

  function removeLine(index: number) {
    if (lines.length === 1) return;
    setLines(lines.filter((_, i) => i !== index));
  }

  const usedProductIds = new Set(lines.map((l) => l.product_id).filter(Boolean));

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    const validLines = lines
      .filter((l) => l.product_id && l.warehouse_id && l.location_id && l.requested_quantity > 0)
      .map(({ product_id, warehouse_id, location_id, requested_quantity }) => ({
        product_id, warehouse_id, location_id, requested_quantity,
      }));

    if (!validLines.length) return;

    const ok = await createOrder({
      customer_name: customerName,
      ...(expectedDate && { expected_date: expectedDate }),
      ...(notes && { notes }),
      lines: validLines,
    });
    if (ok) router.push("/dashboard/expediciones");
  }

  return (
    <div>
      <PageHeader title="Nueva expedicion" backHref="/dashboard/expediciones" backLabel="← Volver" />

      <Card>
        <form onSubmit={handleSubmit}>
          {error && <div style={{ marginBottom: "16px" }}><Alert variant="error" onClose={clearError}>{error}</Alert></div>}

          <FormGrid>
            <Input label="Cliente / Destino *" value={customerName} onChange={(e) => setCustomerName(e.target.value)} required placeholder="Nombre del cliente o destino" />
            <Input label="Fecha esperada" type="date" value={expectedDate} onChange={(e) => setExpectedDate(e.target.value)} />
            <Textarea label="Notas" fullWidth value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Observaciones sobre el envio..." />
          </FormGrid>

          <h3 className={styles.linesTitle}>Lineas de expedicion</h3>

          <div className={styles.linesContainer}>
            {lines.map((line, i) => {
              const selectedEntry = line._inventory.find((e) => e.location_id === line.location_id);
              const maxQty = selectedEntry?.quantity || 1;

              return (
                <div key={i} className={styles.lineRow}>
                  <select
                    value={line.product_id}
                    onChange={(e) => loadInventory(i, e.target.value)}
                    style={{ padding: "6px 8px", borderRadius: "4px", border: "1px solid #ddd", flex: 1, minWidth: "180px" }}
                  >
                    <option value="">Seleccionar producto...</option>
                    {products
                      .filter((p) => p.id === line.product_id || !usedProductIds.has(p.id))
                      .map((p) => <option key={p.id} value={p.id}>{p.sku} - {p.name}</option>)}
                  </select>

                  {line.product_id && !line._loadingInv && line._inventory.length > 0 && (
                    <select
                      value={line._inventory.find((e) => e.location_id === line.location_id)?.id || ""}
                      onChange={(e) => selectLocation(i, e.target.value)}
                      className={styles.locationSelect}
                      style={{ padding: "6px 8px", borderRadius: "4px", border: "1px solid #ddd" }}
                    >
                      <option value="">Ubicacion...</option>
                      {line._inventory.map((inv) => (
                        <option key={inv.id} value={inv.id}>
                          {inv.warehouses?.name} / {inv.locations?.code} ({inv.quantity} uds)
                        </option>
                      ))}
                    </select>
                  )}

                  {line.product_id && !line._loadingInv && line._inventory.length === 0 && (
                    <span className={styles.stockHint}>Sin stock</span>
                  )}

                  {line._loadingInv && <span className={styles.stockHint}>Cargando...</span>}

                  {line.location_id && (
                    <>
                      <Input
                        type="number"
                        min={1}
                        max={maxQty}
                        value={line.requested_quantity}
                        onChange={(e) => updateQuantity(i, Math.min(+e.target.value, maxQty))}
                        style={{ width: "90px" }}
                      />
                      <span className={styles.stockHint}>max {maxQty}</span>
                    </>
                  )}

                  <Button type="button" variant="danger" size="sm" onClick={() => removeLine(i)} disabled={lines.length === 1}>
                    ×
                  </Button>
                </div>
              );
            })}
          </div>

          <Button type="button" variant="secondary" size="sm" onClick={addLine} style={{ marginBottom: "20px" }}>
            + Agregar linea
          </Button>

          <Field fullWidth>
            <Button type="submit" variant="primary" size="lg" disabled={loading || !customerName} style={{ width: "100%", marginTop: "8px" }}>
              {loading ? "Creando..." : "Crear orden de salida"}
            </Button>
          </Field>
        </form>
      </Card>
    </div>
  );
}
