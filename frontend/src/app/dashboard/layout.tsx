"use client";

import { ProtectedRoute } from "@/components/protected-route";
import { Navbar } from "@/components/layout/navbar";

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <ProtectedRoute>
      <div style={{ minHeight: "100vh", backgroundColor: "#f5f5f5", fontFamily: "system-ui, -apple-system, sans-serif" }}>
        <Navbar />
        <div style={{ padding: "32px 24px", maxWidth: "960px", margin: "0 auto" }}>
          {children}
        </div>
      </div>
    </ProtectedRoute>
  );
}
