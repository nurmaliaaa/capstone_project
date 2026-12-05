"use client";

import React, { useState, useEffect, useCallback } from "react";
import AdminLayout from "@/components/admin/AdminLayout";
import { useActiveAdmin, normalizeRoleValue } from "@/components/admin/Sidebar";
import { supabase } from "@/lib/supabase";
import {
  Wallet,
  CheckCircle2,
  Clock,
  XCircle,
  Search,
  Calendar,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Check,
  Ban,
  ShieldCheck,
} from "lucide-react";

type PaymentStatusKey = "Lunas" | "Menunggu" | "Gagal / Expired";

type PaymentRow = {
  id: string;
  rowNo: string;
  trxCode: string;
  orderCode: string;
  dateLabel: string;
  timeLabel: string;
  customerName: string;
  customerMeta: string;
  paymentMethod: string;
  channelDetail: string;
  amount: number;
  adminFee: number;
  netAmount: number;
  status: PaymentStatusKey;
  noteText: string;
  rawTimestamp: number;
};

const EXPIRE_AFTER_MS = 30 * 1000;
const SESSION_STORAGE_KEY = "levana_admin_session";

const PAYMENT_STATUS_STYLE: Record<
  PaymentStatusKey,
  { pill: string; dot: string; textColor: string }
> = {
  Lunas: {
    pill: "bg-emerald-50 text-emerald-700 border border-emerald-200",
    dot: "bg-emerald-600",
    textColor: "text-emerald-700",
  },
  Menunggu: {
    pill: "bg-amber-50 text-amber-800 border border-amber-200",
    dot: "bg-amber-500",
    textColor: "text-amber-800",
  },
  "Gagal / Expired": {
    pill: "bg-red-50 text-red-700 border border-red-200",
    dot: "bg-red-600",
    textColor: "text-red-700",
  },
};

function cleanDisplayText(raw?: string | null): string {
  if (!raw) return "";
  return raw
    .replace(/\bsimulasi\b/gi, "")
    .replace(/\s{2,}/g, " ")
    .trim();
}

function normalizePaymentStatus(
  raw?: string | null,
  createdAtMs?: number,
  nowMs?: number
): PaymentStatusKey {
  const lower = (raw || "").toLowerCase();
  if (
    lower.includes("lunas") ||
    lower.includes("paid") ||
    lower.includes("settlement") ||
    lower.includes("sukses") ||
    lower.includes("berhasil")
  ) {
    return "Lunas";
  }
  if (
    lower.includes("gagal") ||
    lower.includes("expired") ||
    lower.includes("batal") ||
    lower.includes("failed")
  ) {
    return "Gagal / Expired";
  }
  if (
    nowMs &&
    nowMs > 0 &&
    createdAtMs &&
    createdAtMs > 0 &&
    nowMs - createdAtMs >= EXPIRE_AFTER_MS
  ) {
    return "Gagal / Expired";
  }
  return "Menunggu";
}

function getStaffPayBadge(status: PaymentStatusKey): {
  codeLabel: "PAID" | "UNPAID" | "EXPIRED";
  pill: string;
  dot: string;
  helper: string;
} {
  if (status === "Lunas") {
    return {
      codeLabel: "PAID",
      pill: "bg-emerald-50 text-emerald-700 border border-emerald-200",
      dot: "bg-emerald-600",
      helper: "Sudah dibayar • Siap diproses kirim",
    };
  }
  if (status === "Gagal / Expired") {
    return {
      codeLabel: "EXPIRED",
      pill: "bg-red-50 text-red-700 border border-red-200",
      dot: "bg-red-600",
      helper: "Kedaluwarsa • Belum boleh dikirim",
    };
  }
  return {
    codeLabel: "UNPAID",
    pill: "bg-amber-50 text-amber-800 border border-amber-200",
    dot: "bg-amber-500",
    helper: "Belum dibayar • Tunggu konfirmasi bayar",
  };
}

function formatRupiah(amount: number) {
  return `Rp ${Number(amount || 0).toLocaleString("id-ID")}`;
}

export default function RiwayatPembayaranPage(): React.JSX.Element {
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

  const [payments, setPayments] = useState<PaymentRow[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [actionId, setActionId] = useState<string | null>(null);
  const [nowTick, setNowTick] = useState<number>(0);

  const [searchQuery, setSearchQuery] = useState<string>("");
  const [methodFilter, setMethodFilter] = useState<string>("Semua");
  const [activeTab, setActiveTab] = useState<string>("Semua");
  const [dateRangeFilter, setDateRangeFilter] = useState<string>("Semua");
  const [page, setPage] = useState<number>(1);
  const [pageSize, setPageSize] = useState<number>(10);

  useEffect(() => {
    setNowTick(Date.now());
    const interval = setInterval(() => {
      setNowTick(Date.now());
    }, 1000);
    return () => clearInterval(interval);
  }, []);

  const fetchPayments = useCallback(async () => {
    setLoading(true);
    try {
      const { data, error } = await supabase
        .from("payments")
        .select("*")
        .order("created_at", { ascending: false });

      if (!error && data) {
        const currentNow = Date.now();
        const mapped: PaymentRow[] = data.map((row, idx) => {
          const created = row.created_at ? new Date(row.created_at) : null;
          const createdMs =
            created && !Number.isNaN(created.getTime()) ? created.getTime() : 0;
          const amount = Number(row.amount ?? row.total_amount ?? 0);
          const adminFee = Number(row.admin_fee ?? 0);
          const netAmount = Number(
            row.net_amount ?? Math.max(0, amount - adminFee)
          );
          const status = normalizePaymentStatus(
            row.payment_status || row.status,
            createdMs,
            currentNow
          );
          const cleanedNote = cleanDisplayText(row.note);

          return {
            id: String(row.id),
            rowNo: String(idx + 1).padStart(2, "0"),
            trxCode: row.trx_code || `PAY-${idx + 1}`,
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
            customerMeta: cleanDisplayText(row.customer_meta),
            paymentMethod: row.payment_method || "BCA Virtual Account",
            channelDetail: cleanDisplayText(row.channel_detail) || "-",
            amount,
            adminFee,
            netAmount,
            status,
            noteText:
              cleanedNote ||
              (status === "Lunas"
                ? "Pembayaran terverifikasi"
                : status === "Menunggu"
                ? "Menunggu konfirmasi (batas 30 detik)"
                : "Transaksi kedaluwarsa (30 detik) / gagal"),
            rawTimestamp: createdMs,
          };
        });

        setPayments(mapped);
      } else {
        setPayments([]);
      }
    } catch {
      setPayments([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchPayments();
  }, [fetchPayments]);

  const evaluatedPayments: PaymentRow[] = payments.map((row) => {
    if (
      nowTick > 0 &&
      row.status === "Menunggu" &&
      row.rawTimestamp > 0 &&
      nowTick - row.rawTimestamp >= EXPIRE_AFTER_MS
    ) {
      return {
        ...row,
        status: "Gagal / Expired",
        noteText: "Transaksi kedaluwarsa (30 detik) / gagal",
      };
    }
    return row;
  });

  const activePayments = evaluatedPayments.filter((p) =>
    ["Lunas", "Menunggu", "Gagal / Expired"].includes(p.status)
  );

  const totalPaymentsCount = activePayments.length;
  const paidPayments = activePayments.filter((p) => p.status === "Lunas");
  const waitingPayments = activePayments.filter((p) => p.status === "Menunggu");
  const failedPayments = activePayments.filter(
    (p) => p.status === "Gagal / Expired"
  );

  const totalReceivedAmount = paidPayments.reduce(
    (acc, item) => acc + item.netAmount,
    0
  );

  const filteredPayments = activePayments.filter((row) => {
    const q = searchQuery.trim().toLowerCase();
    const matchesSearch =
      !q ||
      row.trxCode.toLowerCase().includes(q) ||
      row.orderCode.toLowerCase().includes(q) ||
      row.customerName.toLowerCase().includes(q) ||
      row.paymentMethod.toLowerCase().includes(q);

    const matchesMethod =
      methodFilter === "Semua" ||
      row.paymentMethod.toLowerCase().includes(methodFilter.toLowerCase());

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

    return matchesSearch && matchesMethod && matchesTab && matchesDate;
  });

  const totalPages = Math.max(1, Math.ceil(filteredPayments.length / pageSize));
  const currentPage = Math.min(page, totalPages);
  const visiblePayments = filteredPayments.slice(
    (currentPage - 1) * pageSize,
    currentPage * pageSize
  );

  const handleConfirmPayment = async (row: PaymentRow) => {
    if (!isOwner) return;
    setActionId(row.id);

    const { error } = await supabase
      .from("payments")
      .update({
        payment_status: "Lunas",
        note: "Dikonfirmasi oleh owner",
      })
      .eq("id", row.id);

    if (!error) {
      await supabase
        .from("orders")
        .update({
          payment_status: "Lunas",
          status: "Diproses",
        })
        .eq("order_code", row.orderCode);

      setPayments((prev) =>
        prev.map((item) =>
          item.id === row.id
            ? {
                ...item,
                status: "Lunas",
                noteText: "Dikonfirmasi oleh owner",
              }
            : item
        )
      );
    }

    setActionId(null);
  };

  const handleMarkExpiredOrFailed = async (row: PaymentRow) => {
    if (!isOwner) return;
    setActionId(row.id);

    const { error } = await supabase
      .from("payments")
      .update({
        payment_status: "Gagal / Expired",
        note: "Transaksi kedaluwarsa / gagal",
      })
      .eq("id", row.id);

    if (!error) {
      setPayments((prev) =>
        prev.map((item) =>
          item.id === row.id
            ? {
                ...item,
                status: "Gagal / Expired",
                noteText: "Transaksi kedaluwarsa / gagal",
              }
            : item
        )
      );
    }

    setActionId(null);
  };

  const statusTabs: {
    key: string;
    label: string;
    count: number;
    pillClass: string;
  }[] = [
    {
      key: "Semua",
      label: `Semua Transaksi (${totalPaymentsCount})`,
      count: totalPaymentsCount,
      pillClass: "bg-white/20 text-white",
    },
    {
      key: "Lunas",
      label: isOwner ? "Lunas" : "Paid (Lunas)",
      count: paidPayments.length,
      pillClass: "bg-emerald-100 text-emerald-700",
    },
    {
      key: "Menunggu",
      label: isOwner ? "Menunggu" : "Unpaid (Menunggu)",
      count: waitingPayments.length,
      pillClass: "bg-[#f3e6cc] text-[#8a6219]",
    },
    {
      key: "Gagal / Expired",
      label: "Gagal / Expired",
      count: failedPayments.length,
      pillClass: "bg-red-100 text-red-700",
    },
  ];

  return (
    <AdminLayout>
      <div className="space-y-5">
        {/* Header */}
        <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-[10px] font-bold tracking-wider text-[#897a70] uppercase">
              PESANAN /{" "}
              <span className="text-[#800a0a]">RIWAYAT PEMBAYARAN</span>
            </p>
            <h1 className="mt-1 font-serif text-3xl font-bold text-[#2d221b]">
              Riwayat Pembayaran
            </h1>
            <p className="mt-1 text-xs text-[#6d5a4c]">
              {isOwner
                ? "Pantau log transaksi masuk, biaya admin, pendapatan bersih (net_amount), dan validasi pembayaran."
                : "Cek status bayar (paid / unpaid) untuk memastikan pesanan boleh diproses dan dikirim."}
            </p>
          </div>

          {!isOwner && (
            <span className="inline-flex items-center gap-1.5 self-start rounded-lg border border-[#e6dcd1] bg-white px-3 py-1.5 text-[11px] font-semibold text-[#57423B] sm:self-auto">
              <ShieldCheck className="h-3.5 w-3.5 text-[#800a0a]" />
              <span>Mode Lihat Status Bayar (Staf)</span>
            </span>
          )}
        </div>

        {/* Kartu Ringkasan: Owner mendapat 4 kartu (termasuk Dana Bersih), Staf mendapat 3 kartu status bayar */}
        <div
          className={`grid grid-cols-1 gap-4 sm:grid-cols-2 ${
            isOwner ? "xl:grid-cols-4" : "xl:grid-cols-3"
          }`}
        >
          {isOwner && (
            <div className="rounded-xl border border-[#eee3d9] bg-white p-4">
              <div className="flex items-start justify-between">
                <span className="text-[10px] font-bold tracking-wider text-[#897a70] uppercase leading-snug">
                  DANA DITERIMA
                  <br />
                  (NET_AMOUNT)
                </span>
                <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#f6eee5] text-[#800a0a]">
                  <Wallet className="h-4 w-4" />
                </div>
              </div>
              <p className="mt-3 font-serif text-xl font-bold text-[#2d221b]">
                {formatRupiah(totalReceivedAmount)}
              </p>
              <p className="mt-1.5 text-[11px] text-[#6d5a4c]">
                Dari {paidPayments.length} transaksi lunas
              </p>
            </div>
          )}

          <div className="rounded-xl border border-emerald-200/80 bg-[#f9fdfb] p-4">
            <div className="flex items-start justify-between">
              <span className="text-[10px] font-bold tracking-wider text-emerald-800 uppercase leading-snug">
                {isOwner ? "PEMBAYARAN LUNAS" : "STATUS PAID (SUDAH BAYAR)"}
              </span>
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-100 text-emerald-700">
                <CheckCircle2 className="h-4 w-4" />
              </div>
            </div>
            <p className="mt-3 font-serif text-xl font-bold text-[#2d221b]">
              {paidPayments.length} Transaksi
            </p>
            <p className="mt-1.5 text-[11px] text-emerald-700">
              {isOwner
                ? "Dana terverifikasi masuk"
                : "Pesanan boleh diproses & dikirim"}
            </p>
          </div>

          <div className="rounded-xl border border-[#f5e3b3] bg-[#fffdf7] p-4">
            <div className="flex items-start justify-between">
              <span className="text-[10px] font-bold tracking-wider text-[#9c7324] uppercase leading-snug">
                {isOwner ? "MENUNGGU KONFIRMASI" : "STATUS UNPAID (BELUM BAYAR)"}
              </span>
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#fef3d6] text-[#b47b14]">
                <Clock className="h-4 w-4" />
              </div>
            </div>
            <p className="mt-3 font-serif text-xl font-bold text-[#2d221b]">
              {waitingPayments.length} Transaksi
            </p>
            <p className="mt-1.5 text-[11px] text-[#9c7324]">
              {isOwner
                ? "Batas waktu 30 detik"
                : "Menunggu pembayaran customer"}
            </p>
          </div>

          <div className="rounded-xl border border-red-200/80 bg-[#fffafa] p-4">
            <div className="flex items-start justify-between">
              <span className="text-[10px] font-bold tracking-wider text-red-800 uppercase leading-snug">
                GAGAL / EXPIRED
              </span>
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-red-100 text-red-700">
                <XCircle className="h-4 w-4" />
              </div>
            </div>
            <p className="mt-3 font-serif text-xl font-bold text-[#2d221b]">
              {failedPayments.length} Transaksi
            </p>
            <p className="mt-1.5 text-[11px] text-red-700">
              Kedaluwarsa / tidak dilanjutkan
            </p>
          </div>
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
                placeholder="Cari kode transaksi, no. pesanan (#LVN-...), nama customer, atau metode bayar..."
                className="w-full rounded-lg border border-[#e8dfd3] bg-[#fdfaf7] py-2.5 pr-3.5 pl-10 text-xs text-[#2d221b] placeholder:text-[#9c8e83] outline-none focus:border-[#800a0a]"
              />
            </div>

            <div className="relative md:w-52">
              <select
                value={methodFilter}
                onChange={(e) => {
                  setMethodFilter(e.target.value);
                  setPage(1);
                }}
                className="w-full appearance-none rounded-lg border border-[#e8dfd3] bg-white py-2.5 pr-8 pl-3.5 text-xs font-medium text-[#2d221b] outline-none focus:border-[#800a0a]"
              >
                <option value="Semua">Metode: Semua</option>
                <option value="Virtual Account">Virtual Account</option>
                <option value="QRIS">QRIS</option>
                <option value="GoPay">GoPay</option>
                <option value="ShopeePay">ShopeePay</option>
                <option value="Transfer">Transfer Bank</option>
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

        {/* Tabel Riwayat Pembayaran */}
        <section className="overflow-hidden rounded-xl border border-[#eee3d9] bg-white">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[980px] text-left text-xs">
              <thead>
                <tr className="border-b border-[#eee3d9] bg-[#fdfaf7] text-[10px] font-bold tracking-wider text-[#897a70] uppercase">
                  <th className="px-4 py-3.5">NO. &amp; ID TRANSAKSI</th>
                  <th className="px-4 py-3.5">ID PESANAN &amp; WAKTU</th>
                  <th className="px-4 py-3.5">CUSTOMER</th>
                  <th className="px-4 py-3.5">METODE &amp; CHANNEL</th>
                  {isOwner && (
                    <th className="px-4 py-3.5">NOMINAL, ADMIN &amp; BERSIH</th>
                  )}
                  <th className="px-4 py-3.5">
                    {isOwner ? "STATUS" : "STATUS BAYAR"}
                  </th>
                  <th className="px-4 py-3.5 text-right">
                    {isOwner ? "AKSI" : "KETERANGAN"}
                  </th>
                </tr>
              </thead>

              <tbody>
                {loading ? (
                  <tr>
                    <td
                      colSpan={isOwner ? 7 : 6}
                      className="py-12 text-center text-xs text-[#897a70]"
                    >
                      Memuat riwayat pembayaran dari Supabase...
                    </td>
                  </tr>
                ) : visiblePayments.length === 0 ? (
                  <tr>
                    <td
                      colSpan={isOwner ? 7 : 6}
                      className="py-12 text-center text-xs text-[#897a70]"
                    >
                      Belum ada data pembayaran aktif di Supabase.
                    </td>
                  </tr>
                ) : (
                  visiblePayments.map((row) => {
                    const style = PAYMENT_STATUS_STYLE[row.status];
                    const staffPay = getStaffPayBadge(row.status);
                    const isProcessing = actionId === row.id;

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
                              {row.trxCode}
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
                          {row.customerMeta && (
                            <p className="text-[11px] text-[#897a70]">
                              {row.customerMeta}
                            </p>
                          )}
                        </td>

                        <td className="px-4 py-4 align-top">
                          <p className="font-semibold text-[#2d221b]">
                            {row.paymentMethod}
                          </p>
                          <p className="mt-0.5 text-[11px] text-[#897a70]">
                            {row.channelDetail}
                          </p>
                        </td>

                        {isOwner && (
                          <td className="px-4 py-4 align-top whitespace-nowrap">
                            <p className="font-bold text-[#2d221b]">
                              {formatRupiah(row.amount)}
                            </p>
                            <p className="mt-0.5 text-[11px] text-[#897a70]">
                              Admin: {formatRupiah(row.adminFee)}
                            </p>
                            <p className="mt-0.5 text-[11px] font-semibold text-emerald-700">
                              Bersih: {formatRupiah(row.netAmount)}
                            </p>
                          </td>
                        )}

                        <td className="px-4 py-4 align-top whitespace-nowrap">
                          {isOwner ? (
                            <>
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
                            </>
                          ) : (
                            <>
                              <span
                                className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-bold ${staffPay.pill}`}
                              >
                                <span
                                  className={`h-1.5 w-1.5 rounded-full ${staffPay.dot}`}
                                />
                                <span>{staffPay.codeLabel}</span>
                              </span>
                              <p className="mt-1.5 text-[11px] text-[#6d5a4c]">
                                {staffPay.helper}
                              </p>
                            </>
                          )}
                        </td>

                        <td className="px-4 py-4 align-top text-right whitespace-nowrap">
                          {isOwner ? (
                            row.status === "Menunggu" ? (
                              <div className="inline-flex items-center gap-1.5">
                                <button
                                  type="button"
                                  disabled={isProcessing}
                                  onClick={() => handleConfirmPayment(row)}
                                  className="inline-flex items-center gap-1 rounded-lg bg-emerald-700 px-3 py-1.5 text-[11px] font-semibold text-white transition-colors hover:bg-emerald-800 disabled:opacity-60"
                                >
                                  <Check className="h-3 w-3" />
                                  <span>
                                    {isProcessing
                                      ? "Memproses..."
                                      : "Konfirmasi Bayar"}
                                  </span>
                                </button>

                                <button
                                  type="button"
                                  disabled={isProcessing}
                                  onClick={() => handleMarkExpiredOrFailed(row)}
                                  className="inline-flex items-center gap-1 rounded-lg bg-amber-600 px-2.5 py-1.5 text-[11px] font-semibold text-white transition-colors hover:bg-amber-700 disabled:opacity-60"
                                >
                                  <Ban className="h-3 w-3" />
                                  <span>Expired</span>
                                </button>
                              </div>
                            ) : row.status === "Gagal / Expired" ? (
                              <span className="inline-block rounded-lg border border-red-200 bg-red-50 px-3 py-1.5 text-[11px] font-semibold text-red-700">
                                Kedaluwarsa
                              </span>
                            ) : (
                              <span className="inline-block rounded-lg border border-sky-200 bg-sky-50 px-3 py-1.5 text-[11px] font-semibold text-sky-700">
                                Tercatat
                              </span>
                            )
                          ) : (
                            <span className="text-[11px] font-medium text-[#7c6d63]">
                              {row.status === "Lunas"
                                ? "Boleh dikirim"
                                : "Belum boleh dikirim"}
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

          {/* Footer Pagination & Jumlah Data Aktif */}
          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#eee3d9] bg-[#fdfaf7] px-5 py-3.5 text-xs">
            <div className="flex flex-wrap items-center gap-3 text-[#6d5a4c]">
              <p>
                Menampilkan{" "}
                <strong className="font-semibold text-[#2d221b]">
                  {filteredPayments.length === 0
                    ? 0
                    : (currentPage - 1) * pageSize + 1}
                </strong>{" "}
                –{" "}
                <strong className="font-semibold text-[#2d221b]">
                  {Math.min(currentPage * pageSize, filteredPayments.length)}
                </strong>{" "}
                dari{" "}
                <strong className="font-semibold text-[#2d221b]">
                  {filteredPayments.length}
                </strong>{" "}
                pembayaran aktif
              </p>

              <label className="inline-flex items-center gap-1.5">
                <span className="text-[11px] text-[#7c6d63]">Tampilkan:</span>
                <select
                  value={pageSize}
                  onChange={(e) => {
                    setPageSize(Number(e.target.value));
                    setPage(1);
                  }}
                  aria-label="Jumlah pembayaran aktif per halaman"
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
                className="inline-flex items-center gap-1 rounded-lg border border-[#e6dcd1] bg-white px-3 py-1.5 text-xs font-medium text-[#57443c] hover:bg-[#faf6f0] disabled:cursor-not-allowed disabled:opacity-40"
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