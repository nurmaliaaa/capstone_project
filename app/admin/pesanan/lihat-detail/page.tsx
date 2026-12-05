"use client";

import React, { useState, useEffect, useCallback } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@supabase/supabase-js";
import AdminLayout from "@/components/admin/AdminLayout";
import OrdersListView, {
  INITIAL_ORDERS,
  OrderItem,
} from "@/components/admin/OrdersListView";
import {
  User,
  Phone,
  MapPin,
  Truck,
  Package,
  Printer,
  X,
  Check,
} from "lucide-react";

import { supabase } from "@/lib/supabase";

const PLACEHOLDER_IMG = "/images/products/placeholder.jpg";

function formatRupiah(val: number) {
  return `Rp ${Number(val || 0).toLocaleString("id-ID")}`;
}

export default function LihatDetailPage(): React.JSX.Element {
  const router = useRouter();
  const [orderId, setOrderId] = useState<string>("1");

  const [orders, setOrders] = useState<OrderItem[]>(INITIAL_ORDERS);
  const [searchQuery, setSearchQuery] = useState("");
  const [dropdownStatus, setDropdownStatus] = useState<string>("Semua");
  const [activeTab, setActiveTab] = useState<string>("Semua");
  const [dateRangeLabel, setDateRangeLabel] = useState<string>(
    "1 Agu 2024 - 15 Agu 2024"
  );
  const [page, setPage] = useState<number>(1);

  const activeOrder =
    orders.find((o) => o.id === orderId) || orders[0] || INITIAL_ORDERS[0];

  const [resiInput, setResiInput] = useState<string>(
    activeOrder.trackingCode || "JNE-88290192"
  );
  const [isSaving, setIsSaving] = useState<boolean>(false);
  const [savedNotice, setSavedNotice] = useState<boolean>(false);

  useEffect(() => {
    if (typeof window !== "undefined") {
      const savedId = sessionStorage.getItem("selected_order_id");
      if (savedId) {
        setOrderId(savedId);
      }
    }
  }, []);

  useEffect(() => {
    setResiInput(activeOrder.trackingCode || "");
    setSavedNotice(false);
  }, [activeOrder.id, activeOrder.trackingCode]);

  const loadOrders = useCallback(async () => {
    try {
      const { data, error } = await supabase
        .from("orders")
        .select("*")
        .order("created_at", { ascending: false });

      if (!error && data && data.length > 0) {
        const mapped: OrderItem[] = data.map((row, idx) => {
          const created = row.created_at ? new Date(row.created_at) : null;
          const tracking = row.tracking_code || row.resi || "";
          const rawStatus = String(row.status || "Sedang dikemas").toLowerCase();
          const status: OrderItem["status"] = rawStatus.includes("belum")
            ? "Belum bayar"
            : rawStatus.includes("kirim")
            ? "Dikirim"
            : rawStatus.includes("selesai")
            ? "Selesai"
            : rawStatus.includes("batal")
            ? "Dibatalkan"
            : "Sedang dikemas";

          return {
            id: String(row.id ?? idx + 1),
            rowNo: String(idx + 1).padStart(2, "0"),
            orderCode: row.order_code || `#LVN-${98421 - idx}`,
            serviceBadge: row.service_type === "Express" ? "Express" : "Regular",
            dateLabel:
              row.date_label ||
              (created
                ? created.toLocaleDateString("id-ID", {
                    day: "numeric",
                    month: "short",
                    year: "numeric",
                  })
                : "14 Agu 2024"),
            timeLabel:
              row.time_label ||
              (created
                ? `${created.toLocaleTimeString("id-ID", {
                    hour: "2-digit",
                    minute: "2-digit",
                  })} WIB`
                : "14:20 WIB"),
            customerName: row.customer_name || "Pelanggan Levana",
            customerRoleOrCampus: row.campus || row.customer_note || "",
            customerCity: row.city || "",
            customerPhone: row.phone || row.customer_phone || "",
            customerAddress:
              row.shipping_address ||
              row.address ||
              "Jl. Margonda Raya, Beji, Kota Depok, Jawa Barat",
            itemTitle:
              row.item_title || row.product_summary || "Silk Touch - Burgundy",
            itemMeta: row.item_meta || "Qty: 1 pcs • Mini Pashmina",
            itemImage: row.item_image || row.image_url || PLACEHOLDER_IMG,
            courierName: row.courier_name || row.shipping_courier || "JNE Reguler",
            courierEta: row.courier_eta || "Estimasi 2–3 Hari",
            shippingCost: Number(row.shipping_cost ?? 18000),
            trackingCode: tracking || undefined,
            totalPrice: Number(row.total_amount ?? row.total_price ?? 0),
            paymentMethod:
              row.payment_method || row.payment_channel || "BCA Virtual Account",
            paymentStatus: status === "Belum bayar" ? "Menunggu" : "Berhasil",
            status,
            statusSubtext:
              row.status_subtext ||
              (tracking
                ? tracking
                : status === "Sedang dikemas"
                ? "Siap Dikemas"
                : status === "Selesai"
                ? "Diterima Customer"
                : undefined),
          };
        });
        setOrders(mapped);
      }
    } catch {
      // Pertahankan INITIAL_ORDERS jika tabel belum siap
    }
  }, []);

  useEffect(() => {
    loadOrders();
  }, [loadOrders]);

  const handleClose = () => {
    router.push("/admin/pesanan");
  };

  const handleSelectOrderFromList = (order: OrderItem) => {
    if (typeof window !== "undefined") {
      sessionStorage.setItem("selected_order_id", String(order.id));
    }
    setOrderId(String(order.id));
  };

  const handleSaveTracking = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSaving(true);
    setSavedNotice(false);

    const trimmed = resiInput.trim();
    try {
      await supabase
        .from("orders")
        .update({
          tracking_code: trimmed,
          status: trimmed ? "Dikirim" : activeOrder.status,
        })
        .eq("id", activeOrder.id);
    } catch {
      // Abaikan jika masih menggunakan data lokal
    } finally {
      setOrders((prev) =>
        prev.map((item) =>
          item.id === activeOrder.id
            ? {
                ...item,
                trackingCode: trimmed || undefined,
                status: trimmed ? "Dikirim" : item.status,
                statusSubtext: trimmed || item.statusSubtext,
              }
            : item
        )
      );
      setIsSaving(false);
      setSavedNotice(true);
    }
  };

  const subtotal = Math.max(
    0,
    activeOrder.totalPrice - activeOrder.shippingCost
  );

  return (
    <AdminLayout>
      <div className="relative">
        <OrdersListView
          orders={orders}
          isUsingFallback={orders === INITIAL_ORDERS}
          searchQuery={searchQuery}
          onSearchChange={setSearchQuery}
          dropdownStatus={dropdownStatus}
          onDropdownStatusChange={setDropdownStatus}
          activeTab={activeTab}
          onActiveTabChange={setActiveTab}
          dateRangeLabel={dateRangeLabel}
          onDateRangeChange={setDateRangeLabel}
          page={page}
          onPageChange={setPage}
          onSelectOrder={handleSelectOrderFromList}
        />

        {/* Overlay lembut di atas konten halaman Daftar Pesanan */}
        <div
          onClick={handleClose}
          className="fixed inset-x-0 top-16 bottom-0 z-30 bg-black/25"
        />

        {/* Drawer Detail Pesanan di Sisi Kanan */}
        <aside className="fixed top-16 right-0 bottom-0 z-40 flex w-full max-w-[540px] flex-col justify-between border-l border-[#e8dfd3] bg-[#fdfaf7] shadow-2xl">
          <div className="flex items-start justify-between border-b border-[#eee3d9] bg-white px-6 py-4">
            <div>
              <div className="flex items-center gap-2.5">
                <h2 className="font-serif text-xl font-bold text-[#2d221b]">
                  Detail Pesanan {activeOrder.orderCode}
                </h2>
                <span className="rounded bg-[#f3ece4] px-2 py-0.5 text-[10px] font-semibold text-[#57443c]">
                  {activeOrder.serviceBadge}
                </span>
              </div>
              <p className="mt-1 text-xs text-[#6d5a4c]">
                {activeOrder.customerName}
                {activeOrder.customerRoleOrCampus
                  ? ` • ${activeOrder.customerRoleOrCampus}`
                  : ""}
              </p>
            </div>

            <button
              type="button"
              onClick={handleClose}
              aria-label="Tutup detail pesanan"
              className="rounded-lg p-1.5 text-[#897a70] transition-colors hover:bg-[#f6eee5] hover:text-[#2d221b]"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <div className="flex-1 space-y-4 overflow-y-auto px-6 py-5">
            <div className="grid grid-cols-2 gap-3 rounded-xl border border-[#eee3d9] bg-[#faf4ec] p-4">
              <div>
                <p className="text-[10px] font-bold tracking-wider text-[#897a70] uppercase">
                  STATUS PESANAN
                </p>
                <span className="mt-2 inline-flex items-center gap-1.5 rounded-full bg-sky-100 px-2.5 py-1 text-xs font-semibold text-sky-700">
                  <span className="h-1.5 w-1.5 rounded-full bg-sky-600" />
                  {activeOrder.status === "Sedang dikemas"
                    ? "Diproses (Packing)"
                    : activeOrder.status}
                </span>
              </div>

              <div>
                <p className="text-[10px] font-bold tracking-wider text-[#897a70] uppercase">
                  STATUS PEMBAYARAN
                </p>
                <span className="mt-2 inline-flex items-center gap-1.5 rounded-full bg-emerald-100 px-2.5 py-1 text-xs font-semibold text-emerald-700">
                  <span className="h-1.5 w-1.5 rounded-full bg-emerald-600" />
                  {activeOrder.paymentStatus === "Berhasil"
                    ? `Lunas (${activeOrder.paymentMethod})`
                    : `Menunggu (${activeOrder.paymentMethod})`}
                </span>
              </div>
            </div>

            <div className="rounded-xl border border-[#eee3d9] bg-white p-4">
              <div className="flex items-center gap-2 text-xs font-bold tracking-wider text-[#2d221b] uppercase">
                <User className="h-3.5 w-3.5 text-[#800a0a]" />
                <span>INFORMASI PEMBELI &amp; PENGIRIMAN</span>
              </div>

              <div className="mt-3 border-t border-[#f3ebe2] pt-3">
                <p className="text-sm font-bold text-[#2d221b]">
                  {activeOrder.customerName}
                </p>
                {activeOrder.customerPhone && (
                  <div className="mt-2 flex items-center gap-2 text-xs text-[#57443c]">
                    <Phone className="h-3.5 w-3.5 shrink-0 text-[#897a70]" />
                    <span>{activeOrder.customerPhone}</span>
                  </div>
                )}
                <div className="mt-2 flex items-start gap-2 text-xs leading-relaxed text-[#57443c]">
                  <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#897a70]" />
                  <span>{activeOrder.customerAddress}</span>
                </div>
              </div>
            </div>

            <div className="rounded-xl border border-[#eee3d9] bg-white p-4">
              <div className="flex items-center gap-2 text-xs font-bold tracking-wider text-[#2d221b] uppercase">
                <Truck className="h-3.5 w-3.5 text-[#800a0a]" />
                <span>KURIR &amp; EKSPEDISI</span>
              </div>

              <div className="mt-3 flex items-center justify-between rounded-lg bg-[#fdfaf7] p-3">
                <div className="flex items-center gap-3">
                  <span className="flex h-8 w-10 items-center justify-center rounded border border-[#e6dcd1] bg-white text-[11px] font-extrabold text-[#800a0a]">
                    JNE
                  </span>
                  <div>
                    <p className="text-xs font-bold text-[#2d221b]">
                      {activeOrder.courierName}
                    </p>
                    <p className="text-[11px] text-[#897a70]">
                      {activeOrder.courierEta}
                    </p>
                  </div>
                </div>

                <div className="text-right">
                  <p className="text-[10px] text-[#897a70]">Ongkir:</p>
                  <p className="text-xs font-bold text-[#2d221b]">
                    {formatRupiah(activeOrder.shippingCost)}
                  </p>
                </div>
              </div>

              <form onSubmit={handleSaveTracking} className="mt-3.5">
                <label
                  htmlFor="resiInput"
                  className="block text-[11px] font-semibold text-[#57443c]"
                >
                  Input / Perbarui Nomor Resi Kurir
                </label>
                <div className="mt-1.5 flex gap-2">
                  <input
                    id="resiInput"
                    type="text"
                    value={resiInput}
                    onChange={(e) => {
                      setResiInput(e.target.value);
                      setSavedNotice(false);
                    }}
                    placeholder="Masukkan nomor resi..."
                    className="flex-1 rounded-lg border border-[#e6dcd1] bg-[#fdfaf7] px-3 py-2 font-mono text-xs text-[#2d221b] outline-none focus:border-[#800a0a]"
                  />
                  <button
                    type="submit"
                    disabled={isSaving}
                    className="rounded-lg bg-[#800a0a] px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#640707] disabled:opacity-60"
                  >
                    {isSaving ? "Menyimpan..." : "Simpan & Update"}
                  </button>
                </div>

                {savedNotice && (
                  <p className="mt-1.5 flex items-center gap-1 text-[11px] font-medium text-emerald-700">
                    <Check className="h-3.5 w-3.5" />
                    <span>Nomor resi berhasil diperbarui.</span>
                  </p>
                )}
              </form>
            </div>

            <div className="rounded-xl border border-[#eee3d9] bg-white p-4">
              <div className="flex items-center gap-2 text-xs font-bold tracking-wider text-[#2d221b] uppercase">
                <Package className="h-3.5 w-3.5 text-[#800a0a]" />
                <span>RINCIAN PRODUK &amp; PEMBAYARAN</span>
              </div>

              <div className="mt-3 flex items-center justify-between gap-3 border-t border-[#f3ebe2] pt-3">
                <div className="flex items-center gap-3">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={activeOrder.itemImage}
                    alt={activeOrder.itemTitle}
                    className="h-11 w-11 rounded-lg border border-[#eee3d9] bg-[#f6eee5] object-cover"
                    onError={(e) => {
                      const img = e.currentTarget;
                      img.onerror = null;
                      img.src = PLACEHOLDER_IMG;
                    }}
                  />
                  <div>
                    <p className="text-xs font-bold text-[#2d221b]">
                      {activeOrder.itemTitle}
                    </p>
                    <p className="mt-0.5 text-[11px] text-[#897a70]">
                      {activeOrder.itemMeta}
                    </p>
                  </div>
                </div>

                <p className="text-xs font-bold text-[#2d221b]">
                  {formatRupiah(subtotal)}
                </p>
              </div>
            </div>
          </div>

          <div className="flex items-center justify-between gap-3 border-t border-[#eee3d9] bg-white px-6 py-3.5">
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex flex-1 items-center justify-center gap-2 rounded-lg border border-[#e6dcd1] bg-white px-4 py-2.5 text-xs font-semibold text-[#2d221b] transition-colors hover:bg-[#faf6f0]"
            >
              <Printer className="h-3.5 w-3.5" />
              <span>Cetak Invoice PDF</span>
            </button>

            <button
              type="button"
              onClick={handleClose}
              className="rounded-lg bg-[#800a0a] px-6 py-2.5 text-xs font-semibold text-white transition-colors hover:bg-[#640707]"
            >
              Tutup
            </button>
          </div>
        </aside>
      </div>
    </AdminLayout>
  );
}