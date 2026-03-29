"use client";

import { useState, useRef, useEffect } from "react";
import { useRouter } from "next/navigation";
import { useProductsStore } from "@/stores/products.store";
import { useWarehousesStore } from "@/stores/warehouses.store";
import styles from "./global-search.module.css";


export function GlobalSearch() {
const [query, setQuery] = useState("");
const { products } = useProductsStore();
const { warehouses } = useWarehousesStore();
const {fetchProducts} = useProductsStore();
const {fetchWarehouses} = useWarehousesStore();
const router = useRouter();
const wrapperRef = useRef<HTMLDivElement>(null);


useEffect(() => {
    fetchProducts();
    fetchWarehouses();
}, [fetchProducts, fetchWarehouses]);

useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
    if (wrapperRef.current && !wrapperRef.current.contains(event.target as Node)) {
        setQuery("");
    }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => {
    document.removeEventListener("mousedown", handleClickOutside);
    };
}, []);

function handleSelect(href: string) {
    setQuery("");
    router.push(href);
}

const results =
query.length < 2
    ? []
    : [
        ...products
        .filter(
            (p) =>
            p.name.toLowerCase().includes(query.toLowerCase()) ||
            p.sku.toLowerCase().includes(query.toLowerCase()),
        )
        .slice(0, 5)
        .map((p) => ({
            id: p.id,
            title: p.name,
            subtitle: p.sku,
            type: "producto" as const,
            href: `/dashboard/productos/${p.id}`,
        })),
        ...warehouses
        .filter((w) => w.name.toLowerCase().includes(query.toLowerCase()))
        .slice(0, 3)
        .map((w) => ({
            id: w.id,
            title: w.name,
            subtitle: w.layout,
            type: "almacen" as const,
            href: `/dashboard/almacenes/${w.id}`,
        })),
    ];

return (
<div className={styles.wrapper} ref={wrapperRef}>
    <input
    type="text"
    placeholder="Buscar productos, almacenes..."
    value={query}
    onChange={(e) => setQuery(e.target.value)}
    className={styles.input}
    />

    {results.length > 0 && (
    <div className={styles.dropdown}>
        {results.map((r) => (
        <div key={r.id} onClick={() => handleSelect(r.href)} className={styles.resultItem}>
            <span className={styles.resultType}>{r.type}</span>
            <span className={styles.resultTitle}>{r.title}</span>
            <span className={styles.resultSubtitle}>{r.subtitle}</span>
        </div>
        ))}
    </div>
    )}
</div>
);
}
