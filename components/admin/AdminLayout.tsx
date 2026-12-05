"use client";

import React from "react";
import Sidebar from "@/components/admin/Sidebar";
import AdminRouteGuard from "@/components/admin/guards/AdminRouteGuard";

type AdminLayoutProps = {
  children: React.ReactNode;
  ownerOnly?: boolean;
};

export default function AdminLayout({
  children,
  ownerOnly = false,
}: AdminLayoutProps): React.JSX.Element {
  return (
    <AdminRouteGuard ownerOnly={ownerOnly}>
      <div className="flex min-h-screen bg-[#f7f1ea] text-[#241712]">
        <Sidebar />
        <main className="min-w-0 flex-1 p-4 sm:p-6 lg:p-8">{children}</main>
      </div>
    </AdminRouteGuard>
  );
}