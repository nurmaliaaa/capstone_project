"use client";

import React, { useState, useEffect, useCallback, useRef } from "react";
import AdminLayout from "@/components/admin/AdminLayout";
import { supabase } from "@/lib/supabase";
import {
  ShoppingBag,
  Clock,
  Package,
  Truck,
  Search,
  Calendar,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Send,
  CheckCircle2,
  XCircle,
  Eye,
  X,
  MapPin,
  Phone,
  User,
  FileText,
  History,
  Printer,
} from "lucide-react";

type OrderTabKey =
  | "Semua"
  | "Menunggu Bayar"
  | "Perlu Diproses"
  | "Dikirim"
  | "Selesai"
  | "Dibatalkan";

type OrderRow = {
  id: string;
  orderCode: string;
  dateLabel: string;
  timeLabel: string;
  customerName: string;
  city: string;
  address: string;
  customerPhone: string;
  itemTitle: string;
  itemMeta: string;
  itemImage?: string | null;
  courierName: string;
  trackingCode: string;
  shippingCost: number;
  serviceFee: number;
  subtotalAmount: number;
  totalAmount: number;
  paymentMethod: string;
  paymentStatus: string;
  status: string;
  statusSubtext: string;
  rawTimestamp: number;
};

const EXPIRE_AFTER_MS = 30 * 1000;
const PAGE_SIZE_OPTIONS = [10, 25, 50, 100];

function formatRupiah(amount: number) {
  return `Rp ${Number(amount || 0).toLocaleString("id-ID")}`;
}

function classifyOrderTab(order: {
  status: string;
  paymentStatus: string;
}): Exclude<OrderTabKey, "Semua"> {
  const st = order.status.toLowerCase();
  const pay = order.paymentStatus.toLowerCase();

  if (
    st.includes("batal") ||
    st.includes("cancel") ||
    st.includes("gagal") ||
    st.includes("expired") ||
    pay.includes("gagal") ||
    pay.includes("expired") ||
    pay === "failed"
  ) {
    return "Dibatalkan";
  }

  if (
    st.includes("selesai") ||
    st.includes("diterima") ||
    st.includes("completed") ||
    st.includes("delivered")
  ) {
    return "Selesai";
  }

  if (
    st.includes("kirim") ||
    st.includes("shipped") ||
    st.includes("transit")
  ) {
    return "Dikirim";
  }

  if (
    st.includes("menunggu") ||
    st.includes("belum bayar") ||
    pay === "pending" ||
    pay.includes("menunggu")
  ) {
    return "Menunggu Bayar";
  }

  return "Perlu Diproses";
}

export default function DaftarPesananPage(): React.JSX.Element {
  const [orders, setOrders] = useState<OrderRow[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [nowTick, setNowTick] = useState<number>(0);
  const [processingId, setProcessingId] = useState<string | null>(null);
  const [selectedOrder, setSelectedOrder] = useState<OrderRow | null>(null);
  const [resiInput, setResiInput] = useState<string>("");
  const [savingResi, setSavingResi] = useState<boolean>(false);

  const [searchQuery, setSearchQuery] = useState<string>("");
  const [dateRangeFilter, setDateRangeFilter] = useState<string>("Semua");
  const [activeTab, setActiveTab] = useState<OrderTabKey>("Semua");
  const [page, setPage] = useState<number>(1);
  const [pageSize, setPageSize] = useState<number>(10);

  const syncedOrderIdsRef = useRef<Set<string>>(new Set());

  const openDetailModal = (order: OrderRow) => {
    setSelectedOrder(order);
    setResiInput(order.trackingCode || "");
  };

  const syncExpiredOrder = useCallback(
    async (orderId: string, orderCode: string) => {
      if (syncedOrderIdsRef.current.has(orderId)) return;
      syncedOrderIdsRef.current.add(orderId);

      await supabase
        .from("orders")
        .update({
          status: "Dibatalkan",
          payment_status: "Gagal / Expired",
          status_subtext: "Pembayaran kedaluwarsa (30 detik)",
        })
        .eq("id", orderId);

      if (orderCode) {
        await supabase
          .from("payments")
          .update({
            payment_status: "Gagal / Expired",
            note: "Transaksi kedaluwarsa (30 detik) / gagal",
          })
          .eq("order_code", orderCode);
      }
    },
    []
  );

  useEffect(() => {
    setNowTick(Date.now());
    const interval = setInterval(() => {
      setNowTick(Date.now());
    }, 1000);
    return () => clearInterval(interval);
  }, []);

  const fetchOrders = useCallback(async () => {
    setLoading(true);
    try {
      const { data, error } = await supabase
        .from("orders")
        .select("*")
        .order("created_at", { ascending: false });

      if (!error && data) {
        const currentNow = Date.now();
        const mapped: OrderRow[] = data.map((row, idx) => {
          const created = row.created_at ? new Date(row.created_at) : null;
          const createdMs =
            created && !Number.isNaN(created.getTime()) ? created.getTime() : 0;

          const rawStatus = String(row.status || "Menunggu Pembayaran");
          const rawPayStatus = String(row.payment_status || "pending");
          const lowerSt = rawStatus.toLowerCase();
          const lowerPay = rawPayStatus.toLowerCase();

          const isWaiting =
            (lowerSt.includes("menunggu") ||
              lowerSt.includes("belum bayar") ||
              lowerPay === "pending" ||
              lowerPay.includes("menunggu")) &&
            !lowerSt.includes("batal") &&
            !lowerPay.includes("gagal") &&
            !lowerPay.includes("expired") &&
            lowerPay !== "failed";

          const isExpired =
            isWaiting &&
            createdMs > 0 &&
            currentNow - createdMs >= EXPIRE_AFTER_MS;

          const orderCode = row.order_code || `LVN-${idx + 1}`;
          const totalAmount = Number(row.total_amount ?? 0);
          const shippingCost = Number(row.shipping_cost ?? row.ongkir ?? 0);
          const serviceFee = Number(row.service_fee ?? 0);
          const subtotalAmount = Number(
            row.subtotal ?? Math.max(0, totalAmount - shippingCost - serviceFee)
          );

          if (isExpired && row.id) {
            void syncExpiredOrder(String(row.id), orderCode);
          }

          return {
            id: String(row.id),
            orderCode,
            dateLabel: createdMs
              ? new Date(createdMs).toLocaleDateString("id-ID", {
                  day: "numeric",
                  month: "short",
                  year: "numeric",
                })
              : "-",
            timeLabel: createdMs
              ? `${new Date(createdMs).toLocaleTimeString("id-ID", {
                  hour: "2-digit",
                  minute: "2-digit",
                })} WIB`
              : "-",
            customerName: row.customer_name || "Pelanggan Levana",
            city: row.city || "-",
            address: row.address || row.shipping_address || row.city || "-",
            customerPhone: row.customer_phone || "-",
            itemTitle: row.item_title || "Produk Levana Studio",
            itemMeta: row.item_meta || "-",
            itemImage: row.item_image || row.image_url || null,
            courierName: row.courier_name || row.courier || "JNE REG",
            trackingCode: row.tracking_number || row.tracking_code || "",
            shippingCost,
            serviceFee,
            subtotalAmount,
            totalAmount,
            paymentMethod: row.payment_method || "QRIS / Transfer Bank",
            paymentStatus: isExpired
              ? "Gagal / Expired"
              : rawPayStatus.toLowerCase() === "paid" ||
                rawPayStatus.toLowerCase().includes("lunas")
              ? `Lunas (${row.payment_method || "QRIS / Transfer Bank"})`
              : rawPayStatus,
            status: isExpired ? "Dibatalkan" : rawStatus,
            statusSubtext: isExpired
              ? "Pembayaran kedaluwarsa (30 detik)"
              : row.status_subtext || "",
            rawTimestamp: createdMs,
          };
        });

        setOrders(mapped);
      } else {
        setOrders([]);
      }
    } catch {
      setOrders([]);
    } finally {
      setLoading(false);
    }
  }, [syncExpiredOrder]);

  useEffect(() => {
    fetchOrders();
  }, [fetchOrders]);

  useEffect(() => {
    if (nowTick === 0) return;
    orders.forEach((order) => {
      const tab = classifyOrderTab(order);
      if (
        tab === "Menunggu Bayar" &&
        order.rawTimestamp > 0 &&
        nowTick - order.rawTimestamp >= EXPIRE_AFTER_MS
      ) {
        void syncExpiredOrder(order.id, order.orderCode);
      }
    });
  }, [nowTick, orders, syncExpiredOrder]);

  const evaluatedOrders: OrderRow[] = orders.map((order) => {
    const tab = classifyOrderTab(order);
    if (
      nowTick > 0 &&
      tab === "Menunggu Bayar" &&
      order.rawTimestamp > 0 &&
      nowTick - order.rawTimestamp >= EXPIRE_AFTER_MS
    ) {
      return {
        ...order,
        status: "Dibatalkan",
        paymentStatus: "Gagal / Expired",
        statusSubtext: "Pembayaran kedaluwarsa (30 detik)",
      };
    }
    return order;
  });

  const waitingCount = evaluatedOrders.filter(
    (o) => classifyOrderTab(o) === "Menunggu Bayar"
  ).length;
  const toProcessCount = evaluatedOrders.filter(
    (o) => classifyOrderTab(o) === "Perlu Diproses"
  ).length;
  const shippedCount = evaluatedOrders.filter(
    (o) => classifyOrderTab(o) === "Dikirim"
  ).length;
  const completedCount = evaluatedOrders.filter(
    (o) => classifyOrderTab(o) === "Selesai"
  ).length;
  const cancelledCount = evaluatedOrders.filter(
    (o) => classifyOrderTab(o) === "Dibatalkan"
  ).length;

  const filteredOrders = evaluatedOrders.filter((order) => {
    const q = searchQuery.trim().toLowerCase();
    const matchesSearch =
      !q ||
      order.orderCode.toLowerCase().includes(q) ||
      order.customerName.toLowerCase().includes(q) ||
      order.trackingCode.toLowerCase().includes(q) ||
      order.itemTitle.toLowerCase().includes(q);

    const matchesTab =
      activeTab === "Semua" || classifyOrderTab(order) === activeTab;

    const dayMs = 24 * 60 * 60 * 1000;
    const referenceNow = nowTick > 0 ? nowTick : order.rawTimestamp;
    const elapsed =
      order.rawTimestamp > 0
        ? Math.max(0, referenceNow - order.rawTimestamp)
        : 0;
    const matchesDate =
      dateRangeFilter === "Semua" ||
      order.rawTimestamp === 0 ||
      (dateRangeFilter === "7d" && elapsed <= 7 * dayMs) ||
      (dateRangeFilter === "1m" && elapsed <= 30 * dayMs) ||
      (dateRangeFilter === "2m" && elapsed <= 60 * dayMs) ||
      (dateRangeFilter === "3m" && elapsed <= 90 * dayMs) ||
      (dateRangeFilter === "6m" && elapsed <= 180 * dayMs) ||
      (dateRangeFilter === "1y" && elapsed <= 365 * dayMs);

    return matchesSearch && matchesTab && matchesDate;
  });

  const totalPages = Math.max(1, Math.ceil(filteredOrders.length / pageSize));
  const currentPage = Math.min(page, totalPages);
  const visibleOrders = filteredOrders.slice(
    (currentPage - 1) * pageSize,
    currentPage * pageSize
  );

  const handleShipOrder = async (order: OrderRow) => {
    setProcessingId(order.id);
    const resiCode =
      order.trackingCode || `JNE-${Date.now().toString().slice(-8)}`;

    const { error } = await supabase
      .from("orders")
      .update({
        status: "Dikirim",
        tracking_number: resiCode,
        tracking_code: resiCode,
        status_subtext: "Paket sedang dalam pengiriman kurir",
      })
      .eq("id", order.id);

    if (!error) {
      setOrders((prev) =>
        prev.map((item) =>
          item.id === order.id
            ? {
                ...item,
                status: "Dikirim",
                trackingCode: resiCode,
                statusSubtext: "Paket sedang dalam pengiriman kurir",
              }
            : item
        )
      );
      setSelectedOrder((prev) =>
        prev && prev.id === order.id
          ? {
              ...prev,
              status: "Dikirim",
              trackingCode: resiCode,
              statusSubtext: "Paket sedang dalam pengiriman kurir",
            }
          : prev
      );
      setResiInput(resiCode);
    }
    setProcessingId(null);
  };

  const handleSaveResi = async (order: OrderRow) => {
    const cleanResi = resiInput.trim();
    if (!cleanResi) return;
    setSavingResi(true);

    const { error } = await supabase
      .from("orders")
      .update({
        tracking_number: cleanResi,
        tracking_code: cleanResi,
      })
      .eq("id", order.id);

    if (!error) {
      setOrders((prev) =>
        prev.map((item) =>
          item.id === order.id ? { ...item, trackingCode: cleanResi } : item
        )
      );
      setSelectedOrder((prev) =>
        prev && prev.id === order.id
          ? { ...prev, trackingCode: cleanResi }
          : prev
      );
    }
    setSavingResi(false);
  };

  const tabs: {
    key: OrderTabKey;
    label: string;
    count?: number;
    showDot?: boolean;
  }[] = [
    { key: "Semua", label: `Semua Pesanan (${evaluatedOrders.length})` },
    { key: "Menunggu Bayar", label: "Menunggu Bayar", count: waitingCount },
    {
      key: "Perlu Diproses",
      label: "Perlu Diproses",
      count: toProcessCount,
      showDot: true,
    },
    { key: "Dikirim", label: `Dikirim (${shippedCount})` },
    { key: "Selesai", label: `Selesai (${completedCount})` },
    { key: "Dibatalkan", label: `Dibatalkan (${cancelledCount})` },
  ];

  return (
    <AdminLayout>
      <div className="space-y-5">
        {/* 4 Kartu Ringkasan */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <div className="rounded-xl border border-[#eee3d9] bg-white p-4">
            <div className="flex items-start justify-between">
              <span className="text-[10px] font-bold tracking-wider text-[#897a70] uppercase leading-snug">
                TOTAL SELURUH
                <br />
                PESANAN
              </span>
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#f6eee5] text-[#6d5a4c]">
                <ShoppingBag className="h-4 w-4" />
              </div>
            </div>
            <p className="mt-3 font-serif text-2xl font-bold text-[#2d221b]">
              {evaluatedOrders.length} Pesanan
            </p>
          </div>

          <div className="rounded-xl border border-[#f5e3b3] bg-white p-4">
            <div className="flex items-start justify-between">
              <span className="text-[10px] font-bold tracking-wider text-[#9c7324] uppercase leading-snug">
                MENUNGGU
                <br />
                PEMBAYARAN
              </span>
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#fef3d6] text-[#b47b14]">
                <Clock className="h-4 w-4" />
              </div>
            </div>
            <p className="mt-3 font-serif text-2xl font-bold text-[#2d221b]">
              {waitingCount} Pesanan
            </p>
          </div>

          <div className="rounded-xl border border-sky-200 bg-white p-4">
            <div className="flex items-start justify-between">
              <span className="text-[10px] font-bold tracking-wider text-sky-700 uppercase leading-snug">
                PERLU DIPROSES
              </span>
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-sky-100 text-sky-700">
                <Package className="h-4 w-4" />
              </div>
            </div>
            <p className="mt-3 font-serif text-2xl font-bold text-[#2d221b]">
              {toProcessCount} Pesanan
            </p>
          </div>

          <div className="rounded-xl border border-indigo-200 bg-white p-4">
            <div className="flex items-start justify-between">
              <span className="text-[10px] font-bold tracking-wider text-indigo-700 uppercase leading-snug">
                DALAM PENGIRIMAN
              </span>
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-indigo-100 text-indigo-700">
                <Truck className="h-4 w-4" />
              </div>
            </div>
            <p className="mt-3 font-serif text-2xl font-bold text-[#2d221b]">
              {shippedCount} Pesanan
            </p>
          </div>
        </div>

        {/* Filter & Tab Status */}
        <section className="rounded-xl border border-[#eee3d9] bg-white p-4 space-y-3.5">
          <div className="flex flex-col gap-2.5 md:flex-row md:items-center">
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#897a70]" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  setPage(1);
                }}
                placeholder="Cari nomor pesanan, resi, atau nama customer..."
                className="w-full rounded-lg border border-[#e8dfd3] bg-[#fdfaf7] py-2.5 pr-3.5 pl-10 text-xs text-[#2d221b] placeholder:text-[#9c8e83] outline-none focus:border-[#800a0a]"
              />
            </div>

            <div className="relative md:w-52">
              <Calendar className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-[#6d5a4c]" />
              <select
                value={dateRangeFilter}
                onChange={(e) => {
                  setDateRangeFilter(e.target.value);
                  setPage(1);
                }}
                className="w-full appearance-none rounded-lg border border-[#e8dfd3] bg-white py-2.5 pr-7 pl-9 text-xs font-medium text-[#2d221b] outline-none focus:border-[#800a0a]"
              >
                <option value="Semua">Semua Tanggal</option>
                <option value="7d">7 Hari Terakhir</option>
                <option value="1m">1 Bulan Terakhir</option>
                <option value="2m">2 Bulan Terakhir</option>
                <option value="3m">3 Bulan Terakhir</option>
                <option value="6m">6 Bulan Terakhir</option>
                <option value="1y">1 Tahun Terakhir</option>
              </select>
              <ChevronDown className="pointer-events-none absolute top-1/2 right-2.5 h-3.5 w-3.5 -translate-y-1/2 text-[#6d5a4c]" />
            </div>
          </div>

          <div className="flex items-center gap-2 overflow-x-auto pb-1">
            {tabs.map((tab) => {
              const isSelected = activeTab === tab.key;
              return (
                <button
                  key={tab.key}
                  type="button"
                  onClick={() => {
                    setActiveTab(tab.key);
                    setPage(1);
                  }}
                  className={`inline-flex shrink-0 items-center gap-2 rounded-lg px-3.5 py-2 text-xs font-medium transition-colors ${
                    isSelected
                      ? "bg-[#800a0a] font-semibold text-white"
                      : "bg-[#f8f3ed] text-[#4a3b32] hover:bg-[#efe6da]"
                  }`}
                >
                  {tab.showDot && (
                    <span
                      className={`h-1.5 w-1.5 rounded-full ${
                        isSelected ? "bg-white" : "bg-sky-500"
                      }`}
                    />
                  )}
                  <span>{tab.label}</span>
                  {typeof tab.count === "number" && (
                    <span
                      className={`inline-flex items-center rounded px-1.5 py-0.5 text-[10px] font-bold ${
                        isSelected
                          ? "bg-white/20 text-white"
                          : tab.key === "Menunggu Bayar"
                          ? "bg-[#f3e6cc] text-[#8a6219]"
                          : "bg-sky-100 text-sky-700"
                      }`}
                    >
                      {tab.count}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </section>

        {/* Tabel Daftar Pesanan */}
        <section className="overflow-hidden rounded-xl border border-[#eee3d9] bg-white">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[1040px] text-left text-xs">
              <thead>
                <tr className="border-b border-[#eee3d9] bg-[#fdfaf7] text-[10px] font-bold tracking-wider text-[#897a70] uppercase">
                  <th className="px-4 py-3.5">ID PESANAN</th>
                  <th className="px-4 py-3.5">TANGGAL &amp; WAKTU</th>
                  <th className="px-4 py-3.5">NAMA CUSTOMER</th>
                  <th className="px-4 py-3.5">ITEM PRODUK</th>
                  <th className="px-4 py-3.5">PENGIRIMAN &amp; RESI</th>
                  <th className="px-4 py-3.5">TOTAL PEMBAYARAN</th>
                  <th className="px-4 py-3.5">STATUS PESANAN</th>
                  <th className="px-4 py-3.5 text-right">AKSI</th>
                </tr>
              </thead>

              <tbody>
                {loading ? (
                  <tr>
                    <td
                      colSpan={8}
                      className="py-12 text-center text-xs text-[#897a70]"
                    >
                      Memuat daftar pesanan dari Supabase...
                    </td>
                  </tr>
                ) : visibleOrders.length === 0 ? (
                  <tr>
                    <td
                      colSpan={8}
                      className="py-12 text-center text-xs text-[#897a70]"
                    >
                      Tidak ada pesanan yang sesuai dengan filter.
                    </td>
                  </tr>
                ) : (
                  visibleOrders.map((order) => {
                    const tabCategory = classifyOrderTab(order);
                    const isBusy = processingId === order.id;

                    const badgeStyle =
                      tabCategory === "Dibatalkan"
                        ? "border-red-200 bg-red-50 text-red-700"
                        : tabCategory === "Selesai"
                        ? "border-emerald-200 bg-emerald-50 text-emerald-700"
                        : tabCategory === "Dikirim"
                        ? "border-indigo-200 bg-indigo-50 text-indigo-700"
                        : tabCategory === "Menunggu Bayar"
                        ? "border-amber-200 bg-amber-50 text-amber-800"
                        : "border-sky-200 bg-sky-50 text-sky-700";

                    const dotStyle =
                      tabCategory === "Dibatalkan"
                        ? "bg-red-600"
                        : tabCategory === "Selesai"
                        ? "bg-emerald-600"
                        : tabCategory === "Dikirim"
                        ? "bg-indigo-600"
                        : tabCategory === "Menunggu Bayar"
                        ? "bg-amber-600"
                        : "bg-sky-600";

                    return (
                      <tr
                        key={order.id}
                        className="border-b border-[#f3ebe2] last:border-0 bg-white hover:bg-[#fffaf7]"
                      >
                        <td className="px-4 py-4 align-top font-mono font-bold text-[#800a0a] whitespace-nowrap">
                          {order.orderCode}
                        </td>

                        <td className="px-4 py-4 align-top whitespace-nowrap">
                          <p className="font-semibold text-[#2d221b]">
                            {order.dateLabel}
                          </p>
                          <p className="text-[11px] text-[#897a70]">
                            {order.timeLabel}
                          </p>
                        </td>

                        <td className="px-4 py-4 align-top">
                          <p className="font-bold text-[#2d221b]">
                            {order.customerName}
                          </p>
                          <p className="text-[11px] text-[#7c6d63]">
                            {order.city}
                          </p>
                          <p className="text-[11px] text-[#897a70]">
                            {order.customerPhone}
                          </p>
                        </td>

                        <td className="px-4 py-4 align-top max-w-[230px]">
                          <p className="font-semibold text-[#2d221b]">
                            {order.itemTitle}
                          </p>
                          <p className="mt-0.5 text-[11px] text-[#7c6d63]">
                            {order.itemMeta}
                          </p>
                        </td>

                        <td className="px-4 py-4 align-top whitespace-nowrap">
                          <p className="font-bold text-[#2d221b]">
                            {order.courierName}
                          </p>
                          <p className="mt-0.5 text-[11px] text-[#897a70]">
                            {order.trackingCode || "Resi otomatis saat kirim"}
                          </p>
                        </td>

                        <td className="px-4 py-4 align-top whitespace-nowrap">
                          <p className="font-bold text-[#2d221b]">
                            {formatRupiah(order.totalAmount)}
                          </p>
                          <p className="mt-0.5 text-[11px] text-[#7c6d63]">
                            {order.paymentMethod}
                          </p>
                        </td>

                        <td className="px-4 py-4 align-top">
                          <span
                            className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-semibold ${badgeStyle}`}
                          >
                            <span
                              className={`h-1.5 w-1.5 rounded-full ${dotStyle}`}
                            />
                            <span>
                              {tabCategory === "Dibatalkan"
                                ? "Dibatalkan"
                                : order.status}
                            </span>
                          </span>
                          {order.statusSubtext && (
                            <p className="mt-1 max-w-[190px] text-[11px] text-[#7c6d63]">
                              {order.statusSubtext}
                            </p>
                          )}
                        </td>

                        {/* Tombol Atas-Bawah: Kirim & Detail */}
                        <td className="px-4 py-4 align-top text-right whitespace-nowrap">
                          <div className="inline-flex flex-col items-stretch gap-1.5">
                            {tabCategory === "Perlu Diproses" ? (
                              <button
                                type="button"
                                disabled={isBusy}
                                onClick={() => handleShipOrder(order)}
                                className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-[#800a0a] px-3 py-1.5 text-[11px] font-semibold text-white hover:bg-[#640707] disabled:opacity-60"
                              >
                                <Send className="h-3 w-3" />
                                <span>
                                  {isBusy ? "Memproses..." : "Kirim"}
                                </span>
                              </button>
                            ) : tabCategory === "Dibatalkan" ? (
                              <span className="inline-flex items-center justify-center gap-1 rounded-lg border border-red-200 bg-red-50 px-2.5 py-1 text-[11px] font-semibold text-red-700">
                                <XCircle className="h-3 w-3" />
                                <span>Gagal / Batal</span>
                              </span>
                            ) : tabCategory === "Selesai" ? (
                              <span className="inline-flex items-center justify-center gap-1 rounded-lg border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-[11px] font-semibold text-emerald-700">
                                <CheckCircle2 className="h-3 w-3" />
                                <span>Tuntas</span>
                              </span>
                            ) : (
                              <span className="inline-block rounded-lg border border-[#e8dfd3] bg-[#fdfaf7] px-2.5 py-1 text-center text-[11px] font-medium text-[#897a70]">
                                {tabCategory}
                              </span>
                            )}

                            <button
                              type="button"
                              onClick={() => openDetailModal(order)}
                              className="inline-flex items-center justify-center gap-1 rounded-lg border border-[#e6dcd1] bg-white px-2.5 py-1.5 text-[11px] font-semibold text-[#2d221b] hover:bg-[#faf6f0]"
                            >
                              <Eye className="h-3 w-3 text-[#6d5a4c]" />
                              <span>Detail</span>
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>

          {/* Pagination + Pilihan 10 / 25 / 50 / 100 */}
          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#eee3d9] bg-[#fdfaf7] px-5 py-3.5 text-xs">
            <div className="flex flex-wrap items-center gap-3">
              <p className="text-[#6d5a4c]">
                Menampilkan{" "}
                <strong className="font-semibold text-[#2d221b]">
                  {filteredOrders.length === 0
                    ? 0
                    : (currentPage - 1) * pageSize + 1}
                </strong>{" "}
                –{" "}
                <strong className="font-semibold text-[#2d221b]">
                  {Math.min(currentPage * pageSize, filteredOrders.length)}
                </strong>{" "}
                dari{" "}
                <strong className="font-semibold text-[#2d221b]">
                  {filteredOrders.length}
                </strong>{" "}
                pesanan
              </p>

              <label className="inline-flex items-center gap-1.5 text-[#6d5a4c]">
                <span>Tampilkan:</span>
                <select
                  value={pageSize}
                  onChange={(e) => {
                    setPageSize(Number(e.target.value));
                    setPage(1);
                  }}
                  className="rounded-lg border border-[#e6dcd1] bg-white px-2.5 py-1 text-xs font-semibold text-[#2d221b] outline-none focus:border-[#800a0a]"
                >
                  {PAGE_SIZE_OPTIONS.map((size) => (
                    <option key={size} value={size}>
                      {size}
                    </option>
                  ))}
                </select>
              </label>
            </div>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                disabled={currentPage === 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                className="inline-flex items-center gap-1 rounded-lg border border-[#e6dcd1] bg-white px-3 py-1.5 text-xs font-medium text-[#57443c] hover:bg-[#faf6f0] disabled:cursor-not-allowed disabled:opacity-40"
              >
                <ChevronLeft className="h-3.5 w-3.5" />
                <span>Sebelumnya</span>
              </button>

              {Array.from({ length: totalPages }, (_, i) => i + 1)
                .slice(0, 5)
                .map((pNum) => (
                  <button
                    key={pNum}
                    type="button"
                    onClick={() => setPage(pNum)}
                    className={`h-7 min-w-[28px] rounded-lg px-2 text-xs ${
                      currentPage === pNum
                        ? "bg-[#800a0a] font-bold text-white"
                        : "border border-[#e6dcd1] bg-white font-medium text-[#2d221b] hover:bg-[#faf6f0]"
                    }`}
                  >
                    {pNum}
                  </button>
                ))}

              <button
                type="button"
                disabled={currentPage >= totalPages}
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                className="inline-flex items-center gap-1 rounded-lg border border-[#e6dcd1] bg-white px-3 py-1.5 text-xs font-medium text-[#2d221b] hover:bg-[#faf6f0] disabled:cursor-not-allowed disabled:opacity-40"
              >
                <span>Selanjutnya</span>
                <ChevronRight className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        </section>
      </div>

      {/* Modal Detail Pesanan (Desain sesuai referensi) */}
      {selectedOrder && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div className="flex max-h-[92vh] w-full max-w-md flex-col overflow-hidden rounded-2xl border border-[#eee3d9] bg-white shadow-2xl">
            {/* Header Krem */}
            <div className="border-b border-[#efe5da] bg-[#faf4ee] px-6 py-5">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-[10px] font-bold tracking-widest text-[#8c7b70] uppercase">
                      RINCIAN TRANSAKSI
                    </span>
                    <span className="rounded bg-[#ebd8d5] px-2 py-0.5 font-mono text-[10px] font-bold text-[#800a0a]">
                      #{selectedOrder.orderCode.replace(/^#/, "")}
                    </span>
                  </div>
                  <h2 className="mt-1 font-serif text-2xl font-bold text-[#231914]">
                    Detail Pesanan
                  </h2>
                </div>

                <button
                  type="button"
                  onClick={() => setSelectedOrder(null)}
                  className="rounded-lg p-1.5 text-[#5c4638] hover:bg-[#efe4d8]"
                  aria-label="Tutup detail pesanan"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>

            {/* Isi Scrollable */}
            <div className="flex-1 space-y-5 overflow-y-auto px-6 py-5 text-xs">
              {/* Status Pesanan & Pembayaran */}
              <div className="grid grid-cols-2 gap-4 rounded-xl border border-[#f2e8de] bg-[#fcf8f5] p-4">
                <div>
                  <span className="text-[10px] font-bold tracking-wider text-[#9a8b80] uppercase">
                    STATUS PESANAN
                  </span>
                  <div className="mt-2">
                    <span className="inline-flex items-center gap-1.5 rounded-full border border-sky-200 bg-sky-50 px-2.5 py-1 text-[11px] font-semibold text-sky-700">
                      <span className="h-1.5 w-1.5 rounded-full bg-sky-500" />
                      <span>
                        {classifyOrderTab(selectedOrder) === "Dibatalkan"
                          ? "Dibatalkan"
                          : selectedOrder.status}
                      </span>
                    </span>
                  </div>
                </div>

                <div>
                  <span className="text-[10px] font-bold tracking-wider text-[#9a8b80] uppercase">
                    STATUS PEMBAYARAN
                  </span>
                  <div className="mt-2">
                    <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-[11px] font-semibold text-emerald-700">
                      <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                      <span>{selectedOrder.paymentStatus}</span>
                    </span>
                  </div>
                </div>
              </div>

              {/* Informasi Pembeli & Pengiriman */}
              <div>
                <div className="mb-2 flex items-center gap-1.5 text-[10px] font-bold tracking-wider text-[#897a70] uppercase">
                  <User className="h-3.5 w-3.5 text-[#800a0a]" />
                  <span>INFORMASI PEMBELI &amp; PENGIRIMAN</span>
                </div>
                <div className="space-y-2 rounded-xl border border-[#efe5da] bg-white p-4">
                  <p className="text-sm font-bold text-[#231914]">
                    {selectedOrder.customerName}
                  </p>
                  <p className="flex items-center gap-2 text-[11px] text-[#6d5a4c]">
                    <Phone className="h-3.5 w-3.5 shrink-0 text-[#897a70]" />
                    <span>{selectedOrder.customerPhone}</span>
                  </p>
                  <p className="flex items-start gap-2 text-[11px] text-[#6d5a4c]">
                    <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#897a70]" />
                    <span>
                      {selectedOrder.address}
                      {selectedOrder.city && selectedOrder.city !== "-"
                        ? `, ${selectedOrder.city}`
                        : ""}
                    </span>
                  </p>
                </div>
              </div>

              {/* Kurir & Ekspedisi */}
              <div>
                <div className="mb-2 flex items-center gap-1.5 text-[10px] font-bold tracking-wider text-[#897a70] uppercase">
                  <Truck className="h-3.5 w-3.5 text-[#800a0a]" />
                  <span>KURIR &amp; EKSPEDISI</span>
                </div>
                <div className="rounded-xl border border-[#efe5da] bg-white p-4">
                  <div className="flex items-center justify-between gap-2 border-b border-[#f5ede4] pb-3">
                    <div className="flex items-center gap-3">
                      <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-[#e8dfd3] bg-[#fdfaf7] text-[10px] font-extrabold text-[#2d221b]">
                        {selectedOrder.courierName.split(" ")[0] || "JNE"}
                      </div>
                      <div>
                        <p className="font-bold text-[#231914]">
                          {selectedOrder.courierName}
                        </p>
                        <p className="text-[11px] text-[#897a70]">
                          Estimasi 1–2 hari kerja
                        </p>
                      </div>
                    </div>
                    <span className="text-[11px] font-semibold text-[#6d5a4c]">
                      Ongkir: {formatRupiah(selectedOrder.shippingCost)}
                    </span>
                  </div>

                  <div className="mt-3">
                    <label
                      htmlFor="resi-kurir-input"
                      className="block text-[11px] font-semibold text-[#5c4638]"
                    >
                      Input / Perbarui Nomor Resi Kurir
                    </label>
                    <div className="mt-1.5 flex items-center gap-2">
                      <input
                        id="resi-kurir-input"
                        type="text"
                        value={resiInput}
                        onChange={(e) => setResiInput(e.target.value)}
                        placeholder="Contoh: JNE-88290192"
                        className="flex-1 rounded-lg border border-[#e6dcd1] bg-[#fdfaf7] px-3 py-2 font-mono text-xs text-[#2d221b] outline-none focus:border-[#800a0a]"
                      />
                      <button
                        type="button"
                        disabled={savingResi}
                        onClick={() => void handleSaveResi(selectedOrder)}
                        className="shrink-0 rounded-lg bg-[#800a0a] px-3.5 py-2 text-[11px] font-semibold text-white hover:bg-[#640707] disabled:opacity-60"
                      >
                        {savingResi ? "Menyimpan..." : "Simpan & Update"}
                      </button>
                    </div>
                  </div>
                </div>
              </div>

              {/* Rincian Produk & Pembayaran */}
              <div>
                <div className="mb-2 flex items-center gap-1.5 text-[10px] font-bold tracking-wider text-[#897a70] uppercase">
                  <FileText className="h-3.5 w-3.5 text-[#800a0a]" />
                  <span>RINCIAN PRODUK &amp; PEMBAYARAN</span>
                </div>
                <div className="rounded-xl border border-[#efe5da] bg-white p-4">
                  <div className="flex items-start justify-between gap-3 border-b border-[#f5ede4] pb-3.5">
                    <div className="flex items-start gap-3">
                      {selectedOrder.itemImage ? (
                        <img
                          src={selectedOrder.itemImage}
                          alt={selectedOrder.itemTitle}
                          className="h-11 w-11 shrink-0 rounded-lg border border-[#e8dfd3] object-cover"
                        />
                      ) : (
                        <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg border border-[#e8dfd3] bg-[#f7efe6] text-[#800a0a]">
                          <Package className="h-4 w-4" />
                        </div>
                      )}
                      <div>
                        <p className="font-bold text-[#231914]">
                          {selectedOrder.itemTitle}
                        </p>
                        <p className="mt-0.5 text-[11px] text-[#7c6d63]">
                          {selectedOrder.itemMeta}
                        </p>
                      </div>
                    </div>
                    <span className="font-bold text-[#231914] whitespace-nowrap">
                      {formatRupiah(selectedOrder.subtotalAmount)}
                    </span>
                  </div>

                  <div className="mt-3 space-y-1.5 text-[11px]">
                    <div className="flex items-center justify-between text-[#6d5a4c]">
                      <span>Subtotal Produk</span>
                      <span>{formatRupiah(selectedOrder.subtotalAmount)}</span>
                    </div>
                    <div className="flex items-center justify-between text-[#6d5a4c]">
                      <span>Biaya Pengiriman ({selectedOrder.courierName})</span>
                      <span>{formatRupiah(selectedOrder.shippingCost)}</span>
                    </div>
                    <div className="flex items-center justify-between text-[#6d5a4c]">
                      <span>Biaya Layanan Payment Gateway</span>
                      <span>
                        {selectedOrder.serviceFee === 0
                          ? "Rp 0 (Gratis)"
                          : formatRupiah(selectedOrder.serviceFee)}
                      </span>
                    </div>
                  </div>

                  <div className="mt-3 flex items-center justify-between border-t border-[#efe5da] pt-3">
                    <span className="text-xs font-bold text-[#231914]">
                      Total Pesanan
                    </span>
                    <span className="font-serif text-lg font-bold text-[#800a0a]">
                      {formatRupiah(selectedOrder.totalAmount)}
                    </span>
                  </div>
                </div>
              </div>

              {/* Log Aktivitas Pemesanan */}
              <div>
                <div className="mb-2 flex items-center gap-1.5 text-[10px] font-bold tracking-wider text-[#897a70] uppercase">
                  <History className="h-3.5 w-3.5 text-[#800a0a]" />
                  <span>LOG AKTIVITAS PEMESANAN</span>
                </div>
                <div className="space-y-3 rounded-xl border border-[#efe5da] bg-[#fcf8f5] p-4">
                  <div className="flex items-start gap-2.5">
                    <span className="mt-1 h-2 w-2 shrink-0 rounded-full bg-emerald-500" />
                    <div>
                      <p className="font-bold text-[#231914]">
                        Status Pembayaran: {selectedOrder.paymentStatus}
                      </p>
                      <p className="text-[11px] text-[#7c6d63]">
                        {selectedOrder.dateLabel}, {selectedOrder.timeLabel} •{" "}
                        {selectedOrder.paymentMethod}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-start gap-2.5">
                    <span className="mt-1 h-2 w-2 shrink-0 rounded-full bg-sky-500" />
                    <div>
                      <p className="font-bold text-[#231914]">
                        Status Pesanan: {selectedOrder.status}
                      </p>
                      <p className="text-[11px] text-[#7c6d63]">
                        {selectedOrder.dateLabel}, {selectedOrder.timeLabel} •
                        Sistem Levana Studio
                      </p>
                    </div>
                  </div>

                  <div className="flex items-start gap-2.5">
                    <span className="mt-1 h-2 w-2 shrink-0 rounded-full bg-[#7c6d63]" />
                    <div>
                      <p className="font-bold text-[#231914]">
                        Pesanan Dibuat oleh Pembeli
                      </p>
                      <p className="text-[11px] text-[#7c6d63]">
                        {selectedOrder.dateLabel}, {selectedOrder.timeLabel} •
                        Web Checkout Store
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Footer Modal: Cetak Invoice PDF & Tutup */}
            <div className="flex items-center justify-between gap-2.5 border-t border-[#eee3d9] bg-white px-6 py-4">
              <button
                type="button"
                onClick={() => window.print()}
                className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-lg border border-[#e6dcd1] bg-white px-3.5 py-2 text-xs font-semibold text-[#2d221b] hover:bg-[#faf6f0]"
              >
                <Printer className="h-3.5 w-3.5 text-[#5c4638]" />
                <span>Cetak Invoice PDF</span>
              </button>

              <button
                type="button"
                onClick={() => setSelectedOrder(null)}
                className="rounded-lg bg-[#800a0a] px-5 py-2 text-xs font-semibold text-white hover:bg-[#640707]"
              >
                Tutup
              </button>
            </div>
          </div>
        </div>
      )}
    </AdminLayout>
  );
}