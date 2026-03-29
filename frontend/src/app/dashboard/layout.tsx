"use client";

import { ProtectedRoute } from "@/components/protected-route";
import { Sidebar } from "@/components/layout/sidebar";

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <ProtectedRoute>
      <div style={{ minHeight: "100vh", backgroundColor: "#f5f5f5", fontFamily: "system-ui, -apple-system, sans-serif" }}>
        <Sidebar />
        <div style={{ marginLeft: "220px", transition: "margin-left 0.2s" }}>
          <div style={{ padding: "24px 32px", maxWidth: "1100px", margin: "0 auto", marginTop: "52px" }}>
            {children}
          </div>
        </div>
      </div>
    </ProtectedRoute>
  );
}
