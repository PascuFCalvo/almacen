"use client";

import { useEffect, useState, FormEvent } from "react";
import { useRouter } from "next/navigation";
import { useReservationsStore, ProductAvailability } from "@/stores/reservations.store";
import { useProductsStore } from "@/stores/products.store";
import { Button, Card, PageHeader, Alert, Input, Select, Textarea, FormGrid, Field } from "@/components/ui";

export default function NuevaReservaPage() {
  const router = useRouter();
  const { createReservation, getProductAvailability, loading, error, clearError } = useReservationsStore();
  const { products, fetchProducts } = useProductsStore();

  const [productId, setProductId] = useState("");
  const [quantity, setQuantity] = useState(1);
  const [reason, setReason] = useState("");
  const [availability, setAvailability] = useState<ProductAvailability | null>(null);

  useEffect(() => { fetchProducts(); }, [fetchProducts]);

  useEffect(() => {
    if (productId) {
      getProductAvailability(productId).then(setAvailability);
    } else {
      setAvailability(null);
    }
  }, [productId, getProductAvailability]);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (!productId || !reason) return;
    const ok = await createReservation({ product_id: productId, quantity, reason });
    if (ok) router.push("/dashboard/reservas");
  }

  const maxQty = availability?.available_stock || 0;

  return (
    <div>
      <PageHeader title="Nueva reserva" backHref="/dashboard/reservas" backLabel="← Volver" />
      <Card>
        <form onSubmit={handleSubmit}>
          {error && <div style={{ marginBottom: "16px" }}><Alert variant="error" onClose={clearError}>{error}</Alert></div>}

          <FormGrid>
            <Select label="Producto *" value={productId} onChange={(e) => { setProductId(e.target.value); setQuantity(1); }}>
              <option value="">Seleccionar producto...</option>
              {products.map((p) => <option key={p.id} value={p.id}>{p.sku} - {p.name}</option>)}
            </Select>

            {availability && (
              <Field>
                <div style={{ fontSize: "13px", color: "#555", lineHeight: "1.8" }}>
                  <div>Stock total: <strong>{availability.total_stock}</strong></div>
                  <div>Reservado: <strong style={{ color: "#d97706" }}>{availability.reserved_stock}</strong></div>
                  <div>Disponible: <strong style={{ color: availability.available_stock > 0 ? "#16a34a" : "#dc2626" }}>{availability.available_stock}</strong></div>
                </div>
              </Field>
            )}

            <Input label={`Cantidad * (max ${maxQty})`} type="number" min={1} max={maxQty} value={quantity} onChange={(e) => setQuantity(Math.min(+e.target.value, maxQty))} disabled={!productId || maxQty === 0} />
            <Textarea label="Motivo *" fullWidth value={reason} onChange={(e) => setReason(e.target.value)} required placeholder="Ej: Pedido cliente X, Reserva para evento..." />
          </FormGrid>

          <Field fullWidth>
            <Button type="submit" variant="primary" size="lg" disabled={loading || !productId || !reason || maxQty === 0} style={{ width: "100%", marginTop: "8px" }}>
              {loading ? "Reservando..." : "Crear reserva"}
            </Button>
          </Field>
        </form>
      </Card>
    </div>
  );
}
