"use client";

import React, { useState, useEffect, useCallback } from "react";
import AdminLayout from "@/components/admin/AdminLayout";
import { useActiveAdmin, normalizeRoleValue } from "@/components/admin/Sidebar";
import { supabase } from "@/lib/supabase";
import {
  XCircle,
  Clock,
  CheckCircle2,
  RotateCcw,
  Search,
  Calendar,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Check,
  AlertTriangle,
  ShieldCheck,
} from "lucide-react";

type CancellationStatusKey =
  | "Menunggu Refund"
  | "Selesai Refund"
  | "Dibatalkan Otomatis";

type CancellationRow = {
  id: string;
  rowNo: string;
  cancelCode: string;
  orderCode: string;
  dateLabel: string;
  timeLabel: string;
  customerName: string;
  customerCampus: string;
  itemSummary: string;
  reason: string;
  refundAmount: number;
  paymentMethod: string;
  paymentStatusRaw: string;
  isPaidTransaction: boolean;
  status: CancellationStatusKey;
  noteText: string;
  rawTimestamp: number;
};

const SESSION_STORAGE_KEY = "levana_admin_session";

const CANCEL_STATUS_STYLE: Record<
  CancellationStatusKey,
  { pill: string; dot: string; textColor: string }
> = {
  "Menunggu Refund": {
    pill: "bg-amber-50 text-amber-800 border border-amber-200",
    dot: "bg-amber-500",
    textColor: "text-amber-800",
  },
  "Selesai Refund": {
    pill: "bg-emerald-50 text-emerald-700 border border-emerald-200",
    dot: "bg-emerald-600",
    textColor: "text-emerald-700",
  },
  "Dibatalkan Otomatis": {
    pill: "bg-[#f3ece4] text-[#6d5a4c] border border-[#e6dcd0]",
    dot: "bg-[#6d5a4c]",
    textColor: "text-[#897a70]",
  },
};

function isPaidStatus(raw?: string | null): boolean {
  const lower = (raw || "").toLowerCase();
  return (
    lower.includes("lunas") ||
    lower.includes("paid") ||
    lower.includes("settlement") ||
    lower.includes("sukses") ||
    lower.includes("berhasil")
  );
}

function normalizeCancellationStatus(raw?: string): CancellationStatusKey {
  if (!raw) return "Dibatalkan Otomatis";
  const lower = raw.toLowerCase();
  if (
    lower.includes("selesai") ||
    lower.includes("refunded") ||
    lower.includes("dikembalikan")
  ) {
    return "Selesai Refund";
  }
  if (
    lower.includes("menunggu") ||
    lower.includes("refund") ||
    lower.includes("proses")
  ) {
    return "Menunggu Refund";
  }
  return "Dibatalkan Otomatis";
}

function formatRupiah(amount: number) {
  return `Rp ${Number(amount || 0).toLocaleString("id-ID")}`;
}

export default function PembatalanPesananPage(): React.JSX.Element {
  const activeAdmin = useActiveAdmin();
  const [storedRole, setStoredRole] = useState<"owner" | "staff" | null>(null);

  useEffect(() => {
    if (typeof window === "undefined") return;
    try {
      const raw = window.localStorage.getItem(SESSION_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as { role?: string };
        setStoredRole(normalizeRoleValue(parsed.role));
      }
    } catch {
      setStoredRole(null);
    }
  }, []);

  const effectiveRole: "owner" | "staff" =
    storedRole ?? activeAdmin.role ?? "staff";
  const isOwner = effectiveRole === "owner";

  const [cancellations, setCancellations] = useState<CancellationRow[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [processingId, setProcessingId] = useState<string | null>(null);
  const [nowTick, setNowTick] = useState<number>(0);
  const [feedbackMsg, setFeedbackMsg] = useState<string | null>(null);

  const [searchQuery, setSearchQuery] = useState<string>("");
  const [reasonFilter, setReasonFilter] = useState<string>("Semua");
  const [activeTab, setActiveTab] = useState<string>("Semua");
  const [dateRangeFilter, setDateRangeFilter] = useState<string>("Semua");
  const [page, setPage] = useState<number>(1);
  const [pageSize, setPageSize] = useState<number>(50);

  useEffect(() => {
    setNowTick(Date.now());
  }, []);

  const fetchCancellations = useCallback(async () => {
    setLoading(true);
    try {
      const { data, error } = await supabase
        .from("orders")
        .select("*")
        .ilike("status", "%batal%")
        .order("created_at", { ascending: false });

      if (!error && data) {
        const mapped: CancellationRow[] = data.map((row, idx) => {
          const created = row.created_at ? new Date(row.created_at) : null;
          const createdMs =
            created && !Number.isNaN(created.getTime()) ? created.getTime() : 0;
          const rawPayStatus = String(
            row.payment_status || row.status || ""
          ).trim();
          const paid = isPaidStatus(rawPayStatus);
          const status = normalizeCancellationStatus(
            row.refund_status || row.status
          );

          return {
            id: String(row.id),
            rowNo: String(idx + 1).padStart(2, "0"),
            cancelCode: row.cancel_code || `CNL-${idx + 1}`,
            orderCode: row.order_code || `#LVN-${idx + 1}`,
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
            customerCampus: row.customer_note || "",
            itemSummary: row.item_title || "-",
            reason:
              row.cancel_reason || "Batas waktu pembayaran 24 jam berakhir",
            refundAmount: Number(row.total_amount ?? 0),
            paymentMethod: row.payment_method || "BCA Virtual Account",
            paymentStatusRaw: rawPayStatus || "Unpaid",
            isPaidTransaction: paid,
            status,
            noteText:
              row.status_subtext ||
              (status === "Selesai Refund"
                ? "Dana sudah dikembalikan"
                : status === "Menunggu Refund"
                ? "Perlu proses refund"
                : "Dibatalkan sistem"),
            rawTimestamp: createdMs,
          };
        });

        setCancellations(mapped);
      } else {
        setCancellations([]);
      }
    } catch {
      setCancellations([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchCancellations();
  }, [fetchCancellations]);

  const activeCancellations = cancellations.filter((c) =>
    ["Menunggu Refund", "Selesai Refund", "Dibatalkan Otomatis"].includes(
      c.status
    )
  );

  const totalCancelled = activeCancellations.length;
  const waitingRefundCount = activeCancellations.filter(
    (c) => c.status === "Menunggu Refund"
  ).length;
  const completedRefundCount = activeCancellations.filter(
    (c) => c.status === "Selesai Refund"
  ).length;
  const autoCancelledCount = activeCancellations.filter(
    (c) => c.status === "Dibatalkan Otomatis"
  ).length;

  const totalRefundValue = activeCancellations
    .filter((c) => c.status !== "Dibatalkan Otomatis")
    .reduce((acc, c) => acc + c.refundAmount, 0);

  const filteredCancellations = activeCancellations.filter((row) => {
    const q = searchQuery.trim().toLowerCase();
    const matchesSearch =
      !q ||
      row.cancelCode.toLowerCase().includes(q) ||
      row.orderCode.toLowerCase().includes(q) ||
      row.customerName.toLowerCase().includes(q) ||
      row.reason.toLowerCase().includes(q);

    const matchesReason =
      reasonFilter === "Semua" || row.reason.includes(reasonFilter);

    const matchesTab = activeTab === "Semua" || row.status === activeTab;

    const dayMs = 24 * 60 * 60 * 1000;
    const referenceNow = nowTick > 0 ? nowTick : row.rawTimestamp;
    const elapsed =
      row.rawTimestamp > 0 ? Math.max(0, referenceNow - row.rawTimestamp) : 0;
    const matchesDate =
      dateRangeFilter === "Semua" ||
      row.rawTimestamp === 0 ||
      (dateRangeFilter === "7d" && elapsed <= 7 * dayMs) ||
      (dateRangeFilter === "1m" && elapsed <= 30 * dayMs) ||
      (dateRangeFilter === "2m" && elapsed <= 60 * dayMs) ||
      (dateRangeFilter === "3m" && elapsed <= 90 * dayMs) ||
      (dateRangeFilter === "6m" && elapsed <= 180 * dayMs) ||
      (dateRangeFilter === "1y" && elapsed <= 365 * dayMs);

    return matchesSearch && matchesReason && matchesTab && matchesDate;
  });

  const totalPages = Math.max(
    1,
    Math.ceil(filteredCancellations.length / pageSize)
  );
  const currentPage = Math.min(page, totalPages);
  const visibleCancellations = filteredCancellations.slice(
    (currentPage - 1) * pageSize,
    currentPage * pageSize
  );

  const handleMarkRefundDone = async (rowId: string) => {
    if (!isOwner) return;
    setProcessingId(rowId);
    setFeedbackMsg(null);

    const { error } = await supabase
      .from("orders")
      .update({
        status: "Dibatalkan",
        refund_status: "Selesai Refund",
        status_subtext: "Disetujui & direfund oleh Owner",
      })
      .eq("id", rowId);

    if (!error) {
      setCancellations((prev) =>
        prev.map((item) =>
          item.id === rowId
            ? {
                ...item,
                status: "Selesai Refund",
                noteText: "Disetujui & direfund oleh Owner",
              }
            : item
        )
      );
      setFeedbackMsg("Refund dana berhasil disetujui dan diselesaikan.");
    }
    setProcessingId(null);
  };

  const handleApprovePaidCancellation = async (row: CancellationRow) => {
    if (!isOwner) return;
    setProcessingId(row.id);
    setFeedbackMsg(null);

    const { error } = await supabase
      .from("orders")
      .update({
        status: "Dibatalkan",
        refund_status: "Menunggu Refund",
        status_subtext: "Pembatalan lunas disetujui Owner • Menunggu refund",
      })
      .eq("id", row.id);

    if (!error) {
      setCancellations((prev) =>
        prev.map((item) =>
          item.id === row.id
            ? {
                ...item,
                status: "Menunggu Refund",
                noteText: "Pembatalan lunas disetujui Owner • Menunggu refund",
              }
            : item
        )
      );
      setFeedbackMsg(
        `Pembatalan pesanan ${row.orderCode} (lunas) disetujui.`
      );
    }
    setProcessingId(null);
  };

  const statusTabs: {
    key: string;
    label: string;
    count: number;
    pillClass: string;
  }[] = [
    {
      key: "Semua",
      label: `Semua Pembatalan (${totalCancelled})`,
      count: totalCancelled,
      pillClass: "bg-white/20 text-white",
    },
    {
      key: "Menunggu Refund",
      label: "Menunggu Refund",
      count: waitingRefundCount,
      pillClass: "bg-[#f3e6cc] text-[#8a6219]",
    },
    {
      key: "Selesai Refund",
      label: "Selesai Refund",
      count: completedRefundCount,
      pillClass: "bg-emerald-100 text-emerald-700",
    },
    {
      key: "Dibatalkan Otomatis",
      label: "Dibatalkan / Unpaid",
      count: autoCancelledCount,
      pillClass: "bg-[#eee8e1] text-[#57443c]",
    },
  ];

  return (
    <AdminLayout>
      <div className="space-y-5">
        {/* Header */}
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-[10px] font-bold tracking-wider text-[#897a70] uppercase">
              PESANAN /{" "}
              <span className="text-[#800a0a]">PEMBATALAN PESANAN</span>
            </p>
            <h1 className="mt-1 font-serif text-3xl font-bold text-[#2d221b]">
              Pembatalan Pesanan
            </h1>
            <p className="mt-1 text-xs text-[#6d5a4c]">
              {isOwner
                ? "Setujui pembatalan pesanan, proses refund dana, dan kelola pembatalan transaksi yang sudah lunas."
                : "Pantau riwayat pembatalan pesanan. Persetujuan refund dana hanya dilakukan oleh Owner."}
            </p>
          </div>

          {!isOwner && (
            <span className="inline-flex items-center gap-1.5 self-start rounded-lg border border-[#e6dcd1] bg-white px-3 py-2 text-[11px] font-semibold text-[#57423B] sm:self-auto">
              <ShieldCheck className="h-3.5 w-3.5 text-[#800a0a]" />
              <span>Staf: Pantau Pembatalan</span>
            </span>
          )}
        </div>

        {feedbackMsg && (
          <div className="rounded-xl border border-[#e6dcd1] bg-white px-4 py-2.5 text-xs font-medium text-[#2d221b]">
            {feedbackMsg}
          </div>
        )}

        {/* Kartu Ringkasan Pembatalan */}
        <div
          className={`grid grid-cols-1 gap-4 sm:grid-cols-2 ${
            isOwner ? "xl:grid-cols-4" : "xl:grid-cols-3"
          }`}
        >
          <div className="rounded-xl border border-[#eee3d9] bg-white p-4">
            <div className="flex items-start justify-between">
              <span className="text-[10px] font-bold tracking-wider text-[#897a70] uppercase leading-snug">
                TOTAL PESANAN
                <br />
                DIBATALKAN
              </span>
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-red-50 text-red-700">
                <XCircle className="h-4 w-4" />
              </div>
            </div>
            <p className="mt-3 font-serif text-xl font-bold text-[#2d221b]">
              {totalCancelled} Pesanan
            </p>
            <p className="mt-1.5 text-[11px] text-[#6d5a4c]">
              Terhubung ke tabel orders
            </p>
          </div>

          <div className="rounded-xl border border-[#f5e3b3] bg-[#fffdf7] p-4">
            <div className="flex items-start justify-between">
              <span className="text-[10px] font-bold tracking-wider text-[#9c7324] uppercase leading-snug">
                MENUNGGU
                <br />
                PROSES REFUND
              </span>
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#fef3d6] text-[#b47b14]">
                <Clock className="h-4 w-4" />
              </div>
            </div>
            <p className="mt-3 font-serif text-xl font-bold text-[#2d221b]">
              {waitingRefundCount} Pesanan
            </p>
            <p className="mt-1.5 text-[11px] text-[#9c7324]">
              {isOwner
                ? "Perlu persetujuan & refund dana"
                : "Diproses khusus oleh Owner"}
            </p>
          </div>

          <div className="rounded-xl border border-emerald-200/80 bg-[#f9fdfb] p-4">
            <div className="flex items-start justify-between">
              <span className="text-[10px] font-bold tracking-wider text-emerald-800 uppercase leading-snug">
                REFUND
                <br />
                SELESAI
              </span>
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-100 text-emerald-700">
                <CheckCircle2 className="h-4 w-4" />
              </div>
            </div>
            <p className="mt-3 font-serif text-xl font-bold text-[#2d221b]">
              {completedRefundCount} Pesanan
            </p>
            <p className="mt-1.5 text-[11px] text-emerald-700">
              Dana kembali ke customer
            </p>
          </div>

          {isOwner && (
            <div className="rounded-xl border border-[#eee3d9] bg-white p-4">
              <div className="flex items-start justify-between">
                <span className="text-[10px] font-bold tracking-wider text-[#897a70] uppercase leading-snug">
                  TOTAL NOMINAL
                  <br />
                  TERKAIT REFUND
                </span>
                <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#f6eee5] text-[#800a0a]">
                  <RotateCcw className="h-4 w-4" />
                </div>
              </div>
              <p className="mt-3 font-serif text-xl font-bold text-[#2d221b]">
                {formatRupiah(totalRefundValue)}
              </p>
              <p className="mt-1.5 text-[11px] text-[#6d5a4c]">
                Akumulasi pengajuan refund
              </p>
            </div>
          )}
        </div>

        {/* Filter Bar + Tab Status */}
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
                placeholder="Cari kode pembatalan, no. pesanan (#LVN-...), atau nama customer..."
                className="w-full rounded-lg border border-[#e8dfd3] bg-[#fdfaf7] py-2.5 pr-3.5 pl-10 text-xs text-[#2d221b] placeholder:text-[#9c8e83] outline-none focus:border-[#800a0a]"
              />
            </div>

            <div className="relative md:w-52">
              <select
                value={reasonFilter}
                onChange={(e) => {
                  setReasonFilter(e.target.value);
                  setPage(1);
                }}
                className="w-full appearance-none rounded-lg border border-[#e8dfd3] bg-white py-2.5 pr-8 pl-3.5 text-xs font-medium text-[#2d221b] outline-none focus:border-[#800a0a]"
              >
                <option value="Semua">Alasan: Semua</option>
                <option value="pembayaran 24 jam">Expired 24 Jam</option>
                <option value="Stok varian habis">Stok Habis</option>
                <option value="Permintaan pembatalan">Permintaan Customer</option>
              </select>
              <ChevronDown className="pointer-events-none absolute top-1/2 right-2.5 h-3.5 w-3.5 -translate-y-1/2 text-[#6d5a4c]" />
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
            {statusTabs.map((tab) => {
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
                  <span>{tab.label}</span>
                  {tab.key !== "Semua" && (
                    <span
                      className={`inline-flex items-center rounded-full px-2 py-0.5 text-[10px] font-bold ${
                        isSelected ? "bg-white/20 text-white" : tab.pillClass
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

        {/* Tabel Pembatalan */}
        <section className="overflow-hidden rounded-xl border border-[#eee3d9] bg-white">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[1040px] text-left text-xs">
              <thead>
                <tr className="border-b border-[#eee3d9] bg-[#fdfaf7] text-[10px] font-bold tracking-wider text-[#897a70] uppercase">
                  <th className="px-4 py-3.5">NO. &amp; ID BATAL</th>
                  <th className="px-4 py-3.5">ID PESANAN &amp; WAKTU</th>
                  <th className="px-4 py-3.5">CUSTOMER &amp; ITEM</th>
                  <th className="px-4 py-3.5">ALASAN PEMBATALAN</th>
                  {isOwner && <th className="px-4 py-3.5">NOMINAL REFUND</th>}
                  <th className="px-4 py-3.5">STATUS</th>
                  <th className="px-4 py-3.5 text-right">AKSI</th>
                </tr>
              </thead>

              <tbody>
                {loading ? (
                  <tr>
                    <td
                      colSpan={isOwner ? 7 : 6}
                      className="py-12 text-center text-xs text-[#897a70]"
                    >
                      Memuat data pembatalan dari Supabase...
                    </td>
                  </tr>
                ) : visibleCancellations.length === 0 ? (
                  <tr>
                    <td
                      colSpan={isOwner ? 7 : 6}
                      className="py-12 text-center text-xs text-[#897a70]"
                    >
                      Belum ada riwayat pembatalan pesanan di Supabase.
                    </td>
                  </tr>
                ) : (
                  visibleCancellations.map((row) => {
                    const style = CANCEL_STATUS_STYLE[row.status];
                    const isProcessing = processingId === row.id;

                    return (
                      <tr
                        key={row.id}
                        className="border-b border-[#f3ebe2] last:border-0 bg-white transition-colors hover:bg-[#fffaf7]"
                      >
                        <td className="px-4 py-4 align-top whitespace-nowrap">
                          <div className="flex items-start gap-2">
                            <span className="text-[11px] font-medium text-[#897a70]">
                              {row.rowNo}
                            </span>
                            <span className="font-mono text-xs font-bold text-[#2d221b]">
                              {row.cancelCode}
                            </span>
                          </div>
                        </td>

                        <td className="px-4 py-4 align-top whitespace-nowrap">
                          <p className="font-bold text-[#800a0a]">
                            {row.orderCode}
                          </p>
                          <p className="mt-1 text-[11px] text-[#2d221b]">
                            {row.dateLabel}
                          </p>
                          <p className="text-[11px] text-[#897a70]">
                            {row.timeLabel}
                          </p>
                        </td>

                        <td className="px-4 py-4 align-top">
                          <p className="font-bold text-[#2d221b]">
                            {row.customerName}
                          </p>
                          {row.customerCampus && (
                            <p className="text-[11px] text-[#897a70]">
                              {row.customerCampus}
                            </p>
                          )}
                          <p className="mt-1 text-[11px] text-[#57443c]">
                            {row.itemSummary}
                          </p>
                        </td>

                        <td className="px-4 py-4 align-top">
                          <div className="flex items-start gap-1.5">
                            <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-600" />
                            <span className="text-xs font-medium text-[#2d221b]">
                              {row.reason}
                            </span>
                          </div>
                        </td>

                        {isOwner && (
                          <td className="px-4 py-4 align-top whitespace-nowrap">
                            <p className="font-bold text-[#2d221b]">
                              {formatRupiah(row.refundAmount)}
                            </p>
                            <p className="mt-1 text-[11px] text-[#897a70]">
                              {row.paymentMethod}
                            </p>
                          </td>
                        )}

                        <td className="px-4 py-4 align-top whitespace-nowrap">
                          <span
                            className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-semibold ${style.pill}`}
                          >
                            <span
                              className={`h-1.5 w-1.5 rounded-full ${style.dot}`}
                            />
                            <span>{row.status}</span>
                          </span>
                          <p
                            className={`mt-1.5 text-[11px] font-medium ${style.textColor}`}
                          >
                            {row.noteText}
                          </p>
                        </td>

                        <td className="px-4 py-4 align-top text-right whitespace-nowrap">
                          {isOwner ? (
                            row.status === "Menunggu Refund" ? (
                              <button
                                type="button"
                                disabled={isProcessing}
                                onClick={() => handleMarkRefundDone(row.id)}
                                className="inline-flex items-center gap-1.5 rounded-lg bg-[#800a0a] px-3 py-1.5 text-[11px] font-semibold text-white transition-colors hover:bg-[#640707] disabled:opacity-60"
                              >
                                <Check className="h-3 w-3" />
                                <span>
                                  {isProcessing
                                    ? "Memproses..."
                                    : "Setujui & Refund"}
                                </span>
                              </button>
                            ) : row.isPaidTransaction &&
                              row.status !== "Selesai Refund" ? (
                              <button
                                type="button"
                                disabled={isProcessing}
                                onClick={() =>
                                  handleApprovePaidCancellation(row)
                                }
                                className="inline-flex items-center gap-1.5 rounded-lg bg-amber-700 px-3 py-1.5 text-[11px] font-semibold text-white transition-colors hover:bg-amber-800 disabled:opacity-60"
                              >
                                <span>Setujui Batal Lunas</span>
                              </button>
                            ) : (
                              <span className="inline-block rounded-lg border border-[#e8dfd3] bg-[#fdfaf7] px-3 py-1.5 text-[11px] font-medium text-[#897a70]">
                                Tercatat
                              </span>
                            )
                          ) : (
                            <span className="inline-block rounded-lg border border-[#e8dfd3] bg-[#fdfaf7] px-3 py-1.5 text-[11px] font-medium text-[#7c6d63]">
                              {row.status === "Menunggu Refund"
                                ? "Menunggu Owner"
                                : "Tercatat"}
                            </span>
                          )}
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>

          {/* Footer Pagination & Jumlah Pembatalan Aktif */}
          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#eee3d9] bg-[#fdfaf7] px-5 py-3.5 text-xs">
            <div className="flex flex-wrap items-center gap-3 text-[#6d5a4c]">
              <p>
                Menampilkan{" "}
                <strong className="font-semibold text-[#2d221b]">
                  {filteredCancellations.length === 0
                    ? 0
                    : (currentPage - 1) * pageSize + 1}
                </strong>{" "}
                –{" "}
                <strong className="font-semibold text-[#2d221b]">
                  {Math.min(
                    currentPage * pageSize,
                    filteredCancellations.length
                  )}
                </strong>{" "}
                dari{" "}
                <strong className="font-semibold text-[#2d221b]">
                  {filteredCancellations.length}
                </strong>{" "}
                pembatalan aktif
              </p>

              <label className="inline-flex items-center gap-1.5">
                <span className="text-[11px] text-[#7c6d63]">Tampilkan:</span>
                <select
                  value={pageSize}
                  onChange={(e) => {
                    setPageSize(Number(e.target.value));
                    setPage(1);
                  }}
                  aria-label="Jumlah pembatalan aktif per halaman"
                  className="rounded-lg border border-[#e6dcd1] bg-white px-2.5 py-1 text-xs font-semibold text-[#2d221b] outline-none focus:border-[#800a0a]"
                >
                  <option value={10}>10 data</option>
                  <option value={50}>50 data</option>
                  <option value={100}>100 data</option>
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
    </AdminLayout>
  );
}