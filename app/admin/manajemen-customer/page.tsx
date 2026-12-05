"use client";

import React, { useState, useEffect, useCallback } from "react";
import { useRouter } from "next/navigation";
import AdminLayout from "@/components/admin/AdminLayout";
import { useActiveAdmin, normalizeRoleValue } from "@/components/admin/Sidebar";
import { supabase } from "@/lib/supabase";
import {
  Search,
  ChevronDown,
  Copy,
  Check,
  Truck,
  RefreshCw,
  History,
  UserX,
  UserCheck,
  ShieldCheck,
  X,
} from "lucide-react";

type CustomerDbRecord = {
  id: string;
  customer_code?: string | null;
  full_name?: string | null;
  email?: string | null;
  phone?: string | null;
  city?: string | null;
  address?: string | null;
  status?: string | null;
  created_at?: string | null;
};

type OrderRecord = {
  id: string;
  order_code?: string | null;
  customer_id?: string | null;
  customer_name?: string | null;
  customer_phone?: string | null;
  city?: string | null;
  shipping_address?: string | null;
  item_title?: string | null;
  courier?: string | null;
  courier_name?: string | null;
  tracking_number?: string | null;
  tracking_code?: string | null;
  total_amount?: number | null;
  payment_status?: string | null;
  status?: string | null;
  status_subtext?: string | null;
  created_at?: string | null;
};

type CustomerOrderHistoryItem = {
  id: string;
  orderCode: string;
  itemTitle: string;
  totalAmount: number;
  status: string;
  paymentStatus: string;
  tracking: string;
  createdAt: string;
};

type CustomerSegment = "transaksi" | "registrasi";

type CustomerRow = {
  key: string;
  customerId: string | null;
  orderIds: string[];
  code: string;
  name: string;
  email: string;
  phone: string;
  city: string;
  address: string;
  segment: CustomerSegment;
  segmentLabel: string;
  hasRefundOrCancel: boolean;
  totalOrders: number;
  totalSpent: number;
  lastOrderCode: string;
  lastCourier: string;
  lastTracking: string;
  lastStatus: string;
  lastSubtext: string;
  isActive: boolean;
  history: CustomerOrderHistoryItem[];
};

type TableSectionMode = "keduanya" | "transaksi" | "registrasi";

const SESSION_STORAGE_KEY = "levana_admin_session";

function formatRupiah(amount: number) {
  const safe = amount ? Number(amount) : 0;
  return "Rp " + safe.toLocaleString("id-ID");
}

function classifyOrder(ord: OrderRecord): {
  isTransactionOrCheckout: boolean;
  isRefundOrCancel: boolean;
} {
  const payStat = String(ord.payment_status || "").toLowerCase();
  const ordStat = String(ord.status || "").toLowerCase();

  const isRefundOrCancel =
    payStat.includes("refund") ||
    ordStat.includes("refund") ||
    ordStat.includes("cancel") ||
    ordStat.includes("batal");

  const isTransactionOrCheckout =
    isRefundOrCancel ||
    payStat === "paid" ||
    payStat === "pending" ||
    payStat === "unpaid" ||
    ordStat === "paid" ||
    ordStat === "checkout" ||
    ordStat === "pending" ||
    ordStat === "processing" ||
    ordStat === "shipped" ||
    ordStat === "delivered" ||
    ordStat === "completed" ||
    ordStat === "nonaktif" ||
    ordStat === "inactive" ||
    Boolean(ord.order_code && ord.order_code.trim()) ||
    Number(ord.total_amount || 0) > 0;

  return { isTransactionOrCheckout, isRefundOrCancel };
}

export default function ManajemenCustomerPage() {
  const router = useRouter();
  const activeAdmin = useActiveAdmin();
  const [storedRole, setStoredRole] = useState<"owner" | "staff" | null>(null);
  const [sessionVerified, setSessionVerified] = useState(false);

  useEffect(() => {
    let active = true;

    async function verifyAdminSession() {
      if (typeof window === "undefined") return;

      try {
        const { data: userData } = await supabase.auth.getUser();
        const authUser = userData?.user;
        const raw = window.localStorage.getItem(SESSION_STORAGE_KEY);

        if (!authUser || !raw) {
          window.localStorage.removeItem(SESSION_STORAGE_KEY);
          if (active) {
            setStoredRole(null);
            setSessionVerified(true);
          }
          router.replace("/auth");
          return;
        }

        const parsed = JSON.parse(raw) as {
          authUserId?: string;
          email?: string;
          role?: string;
        };

        const matchesAuthUser =
          (parsed.authUserId && parsed.authUserId === authUser.id) ||
          (parsed.email &&
            authUser.email &&
            parsed.email.toLowerCase() === authUser.email.toLowerCase());

        if (!matchesAuthUser) {
          window.localStorage.removeItem(SESSION_STORAGE_KEY);
          if (active) {
            setStoredRole(null);
            setSessionVerified(true);
          }
          router.replace("/auth");
          return;
        }

        const { data: adminRecord } = await supabase
          .from("admins")
          .select("role, status")
          .eq("auth_user_id", authUser.id)
          .maybeSingle();

        if (!adminRecord) {
          window.localStorage.removeItem(SESSION_STORAGE_KEY);
          if (active) {
            setStoredRole(null);
            setSessionVerified(true);
          }
          router.replace("/customer/dashboard");
          return;
        }

        if (active) {
          setStoredRole(normalizeRoleValue(adminRecord.role || parsed.role));
          setSessionVerified(true);
        }
      } catch {
        if (active) {
          setStoredRole(null);
          setSessionVerified(true);
        }
      }
    }

    verifyAdminSession();
    return () => {
      active = false;
    };
  }, [router]);

  const effectiveRole: "owner" | "staff" =
    storedRole ?? activeAdmin.role ?? "staff";
  const isOwner = effectiveRole === "owner";

  const [customers, setCustomers] = useState<CustomerRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [tableDropdown, setTableDropdown] =
    useState<TableSectionMode>("keduanya");
  const [statusFilter, setStatusFilter] = useState<
    "semua" | "aktif" | "nonaktif"
  >("semua");
  const [sortBy, setSortBy] = useState("transaksi_terbanyak");
  const [copiedResi, setCopiedResi] = useState<string | null>(null);
  const [selectedCustomer, setSelectedCustomer] = useState<CustomerRow | null>(
    null
  );
  const [updatingKey, setUpdatingKey] = useState<string | null>(null);

  const loadCustomersData = useCallback(async () => {
    setLoading(true);
    try {
      const [customersRes, ordersRes] = await Promise.all([
        supabase
          .from("customers")
          .select("*")
          .order("created_at", { ascending: false }),
        supabase
          .from("orders")
          .select("*")
          .order("created_at", { ascending: false }),
      ]);

      const dbCustomers = (customersRes.data || []) as CustomerDbRecord[];
      const orderRows = (ordersRes.data || []) as OrderRecord[];

      const map = new Map<string, CustomerRow>();
      const idToKey = new Map<string, string>();
      const phoneToKey = new Map<string, string>();
      const nameToKey = new Map<string, string>();

      dbCustomers.forEach((cust, idx) => {
        const name =
          cust.full_name && cust.full_name.trim()
            ? cust.full_name.trim()
            : cust.email || "Customer Levana";
        const email =
          cust.email && cust.email.trim() ? cust.email.trim() : "-";
        const phone =
          cust.phone && cust.phone.trim() ? cust.phone.trim() : "-";
        const city =
          cust.city && cust.city.trim() ? cust.city.trim() : "-";
        const address =
          cust.address && cust.address.trim() ? cust.address.trim() : "-";
        const code =
          cust.customer_code && cust.customer_code.trim()
            ? cust.customer_code.trim()
            : `CUST-${String(idx + 1).padStart(3, "0")}`;

        const rowKey = cust.id ? `id:${cust.id}` : `cust:${idx}`;
        const statusLower = String(cust.status || "active").toLowerCase();
        const isActive =
          statusLower !== "nonaktif" && statusLower !== "inactive";

        const row: CustomerRow = {
          key: rowKey,
          customerId: cust.id || null,
          orderIds: [],
          code,
          name,
          email,
          phone,
          city,
          address,
          segment: "registrasi",
          segmentLabel: "Hanya Registrasi",
          hasRefundOrCancel: false,
          totalOrders: 0,
          totalSpent: 0,
          lastOrderCode: "-",
          lastCourier: "JNE REG",
          lastTracking: "",
          lastStatus: isActive ? "Terdaftar (Belum Belanja)" : "Nonaktif",
          lastSubtext: email !== "-" ? email : "",
          isActive,
          history: [],
        };

        map.set(rowKey, row);
        if (cust.id) idToKey.set(String(cust.id), rowKey);
        if (phone && phone !== "-") phoneToKey.set(phone.toLowerCase(), rowKey);
        nameToKey.set(name.toLowerCase(), rowKey);
      });

      orderRows.forEach((ord, index) => {
        const { isTransactionOrCheckout, isRefundOrCancel } =
          classifyOrder(ord);
        if (!isTransactionOrCheckout) return;

        const name =
          ord.customer_name && ord.customer_name.trim()
            ? ord.customer_name.trim()
            : "Customer Levana";
        const phone =
          ord.customer_phone && ord.customer_phone.trim()
            ? ord.customer_phone.trim()
            : "-";
        const city =
          ord.city && ord.city.trim() ? ord.city.trim() : "-";
        const address =
          ord.shipping_address && ord.shipping_address.trim()
            ? ord.shipping_address.trim()
            : "-";

        const matchedKey =
          (ord.customer_id && idToKey.get(String(ord.customer_id))) ||
          (phone !== "-" && phoneToKey.get(phone.toLowerCase())) ||
          nameToKey.get(name.toLowerCase());

        const amount = ord.total_amount ? Number(ord.total_amount) : 0;
        const tracking =
          ord.tracking_number && ord.tracking_number.trim()
            ? ord.tracking_number.trim()
            : ord.tracking_code && ord.tracking_code.trim()
            ? ord.tracking_code.trim()
            : "";
        const courier =
          ord.courier && ord.courier.trim()
            ? ord.courier.trim()
            : ord.courier_name && ord.courier_name.trim()
            ? ord.courier_name.trim()
            : "JNE REG";
        const orderCode =
          ord.order_code && ord.order_code.trim()
            ? ord.order_code.trim()
            : `ORD-${String(index + 1).padStart(2, "0")}`;

        const historyItem: CustomerOrderHistoryItem = {
          id: String(ord.id),
          orderCode,
          itemTitle: ord.item_title || "-",
          totalAmount: amount,
          status: ord.status || "checkout",
          paymentStatus: ord.payment_status || "-",
          tracking,
          createdAt: ord.created_at
            ? new Date(ord.created_at).toLocaleDateString("id-ID", {
                day: "numeric",
                month: "short",
                year: "numeric",
              })
            : "-",
        };

        const ordStat = String(ord.status || "").toLowerCase();
        const isRowInactive =
          ordStat === "nonaktif" || ordStat === "inactive";

        if (matchedKey && map.has(matchedKey)) {
          const existing = map.get(matchedKey)!;
          existing.orderIds.push(String(ord.id));
          existing.totalOrders += 1;
          existing.totalSpent += amount;
          existing.segment = "transaksi";
          existing.segmentLabel = "Pernah Transaksi / Checkout";
          if (isRefundOrCancel) existing.hasRefundOrCancel = true;

          if (phone !== "-" && existing.phone === "-") existing.phone = phone;
          if (city !== "-" && existing.city === "-") existing.city = city;
          if (address !== "-" && existing.address === "-")
            existing.address = address;
          if (tracking) existing.lastTracking = tracking;
          if (courier) existing.lastCourier = courier;
          if (ord.status) existing.lastStatus = ord.status;
          if (ord.status_subtext) existing.lastSubtext = ord.status_subtext;
          if (orderCode) existing.lastOrderCode = orderCode;
          if (isRowInactive) existing.isActive = false;
          existing.history.push(historyItem);
        } else {
          const groupKey = `ord:${name.toLowerCase()}|${phone.toLowerCase()}`;
          map.set(groupKey, {
            key: groupKey,
            customerId: ord.customer_id ? String(ord.customer_id) : null,
            orderIds: [String(ord.id)],
            code: `CUST-${String(map.size + 1).padStart(3, "0")}`,
            name,
            email: "-",
            phone,
            city,
            address,
            segment: "transaksi",
            segmentLabel: "Pernah Transaksi / Checkout",
            hasRefundOrCancel: isRefundOrCancel,
            totalOrders: 1,
            totalSpent: amount,
            lastOrderCode: orderCode,
            lastCourier: courier,
            lastTracking: tracking,
            lastStatus: ord.status || "checkout",
            lastSubtext: ord.status_subtext || "",
            isActive: !isRowInactive,
            history: [historyItem],
          });
        }
      });

      setCustomers(Array.from(map.values()));
    } catch {
      setCustomers([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!sessionVerified) return;
    loadCustomersData();
  }, [sessionVerified, loadCustomersData]);

  const handleToggleCustomerActive = async (customer: CustomerRow) => {
    if (!isOwner) return;
    setUpdatingKey(customer.key);
    const nextActive = !customer.isActive;
    const nextStatusText = nextActive ? "processing" : "nonaktif";

    setCustomers((prev) =>
      prev.map((item) =>
        item.key === customer.key
          ? {
              ...item,
              isActive: nextActive,
              lastStatus:
                item.segment === "registrasi"
                  ? nextActive
                    ? "Terdaftar (Belum Belanja)"
                    : "Nonaktif"
                  : item.lastStatus,
            }
          : item
      )
    );

    if (customer.customerId) {
      await supabase
        .from("customers")
        .update({ status: nextActive ? "active" : "inactive" })
        .eq("id", customer.customerId);
    }

    if (customer.orderIds.length > 0) {
      await supabase
        .from("orders")
        .update({ status: nextStatusText })
        .in("id", customer.orderIds);
    }

    setUpdatingKey(null);
  };

  const applyFiltersAndSort = useCallback(
    (rows: CustomerRow[]) => {
      const q = searchQuery.trim().toLowerCase();
      return rows
        .filter((c) => {
          const matchSearch =
            !q ||
            c.name.toLowerCase().includes(q) ||
            c.email.toLowerCase().includes(q) ||
            c.phone.toLowerCase().includes(q) ||
            c.city.toLowerCase().includes(q) ||
            c.address.toLowerCase().includes(q) ||
            c.lastTracking.toLowerCase().includes(q) ||
            c.lastOrderCode.toLowerCase().includes(q) ||
            c.code.toLowerCase().includes(q);

          const matchStatus =
            statusFilter === "semua" ||
            (statusFilter === "aktif" && c.isActive) ||
            (statusFilter === "nonaktif" && !c.isActive);

          return matchSearch && matchStatus;
        })
        .sort((a, b) => {
          if (sortBy === "order_terbanyak") return b.totalOrders - a.totalOrders;
          if (sortBy === "terbaru") return 0;
          return b.totalSpent - a.totalSpent;
        });
    },
    [searchQuery, statusFilter, sortBy]
  );

  const transaksiRows = applyFiltersAndSort(
    customers.filter((c) => c.segment === "transaksi")
  );
  const registrasiRows = applyFiltersAndSort(
    customers.filter((c) => c.segment === "registrasi")
  );

  const showTransaksiTable =
    tableDropdown === "keduanya" || tableDropdown === "transaksi";
  const showRegistrasiTable =
    tableDropdown === "keduanya" || tableDropdown === "registrasi";

  const handleCopy = async (resi: string) => {
    if (!resi) return;
    try {
      await navigator.clipboard.writeText(resi);
      setCopiedResi(resi);
      setTimeout(() => setCopiedResi(null), 1600);
    } catch {
      setCopiedResi(null);
    }
  };

  const renderCustomerTable = (
    title: string,
    subtitle: string,
    rows: CustomerRow[],
    mode: CustomerSegment
  ) => {
    const isTransaksi = mode === "transaksi";

    return (
      <section className="overflow-hidden rounded-xl border border-[#eee3d9] bg-white">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#eee3d9] bg-[#fdfaf7] px-5 py-3.5">
          <div>
            <div className="flex items-center gap-2">
              <h2 className="font-serif text-lg font-bold text-[#231914]">
                {title}
              </h2>
              <span
                className={`rounded-md px-2 py-0.5 text-[10px] font-bold ${
                  isTransaksi
                    ? "border border-amber-200 bg-amber-50 text-amber-800"
                    : "border border-sky-200 bg-sky-50 text-sky-800"
                }`}
              >
                {rows.length} Akun
              </span>
            </div>
            <p className="text-[11px] text-[#7c6d63]">{subtitle}</p>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[920px] text-left text-xs">
            <thead>
              <tr className="border-b border-[#eee3d9] bg-[#fdfaf7]/70 text-[10px] font-bold tracking-wider text-[#897a70] uppercase">
                <th className="px-4 py-3">CUSTOMER ID</th>
                <th className="px-4 py-3">NAMA, KONTAK &amp; ALAMAT</th>
                {isOwner && isTransaksi && (
                  <th className="px-4 py-3">TOTAL BELANJA</th>
                )}
                <th className="px-4 py-3">
                  {isTransaksi ? "NO. RESI & PENGIRIMAN" : "INFO PENDAFTARAN"}
                </th>
                {isOwner && <th className="px-4 py-3">STATUS</th>}
                <th className="px-4 py-3 text-right">AKSI</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td
                    colSpan={isOwner && isTransaksi ? 6 : 5}
                    className="py-10 text-center text-xs text-[#897a70]"
                  >
                    Memuat data customer...
                  </td>
                </tr>
              ) : rows.length === 0 ? (
                <tr>
                  <td
                    colSpan={isOwner && isTransaksi ? 6 : 5}
                    className="py-10 text-center text-xs text-[#897a70]"
                  >
                    {isTransaksi
                      ? "Belum ada customer yang melakukan transaksi / checkout / refund."
                      : "Belum ada customer yang hanya registrasi."}
                  </td>
                </tr>
              ) : (
                rows.map((c) => {
                  const isUpdating = updatingKey === c.key;

                  return (
                    <tr
                      key={c.key}
                      className="border-b border-[#f3ebe2] last:border-0 hover:bg-[#fffaf7]"
                    >
                      <td className="px-4 py-3.5 font-mono text-[11px] font-semibold text-[#57443c]">
                        <p>{c.code}</p>
                        {isTransaksi && (
                          <p className="text-[10px] text-[#897a70]">
                            Order: {c.lastOrderCode}
                          </p>
                        )}
                      </td>

                      <td className="px-4 py-3.5">
                        <p className="font-bold text-[#231914]">{c.name}</p>
                        <p className="text-[11px] font-medium text-[#57443c]">
                          {c.email !== "-" ? `${c.email} • ` : ""}
                          {c.phone}
                          {c.city !== "-" ? ` • ${c.city}` : ""}
                        </p>
                        {c.address !== "-" && (
                          <p className="mt-0.5 line-clamp-2 max-w-xs text-[11px] text-[#7c6d63]">
                            {c.address}
                          </p>
                        )}
                        {c.hasRefundOrCancel && (
                          <p className="mt-1 text-[10px] font-semibold text-rose-700">
                            Ada riwayat refund / pembatalan
                          </p>
                        )}
                      </td>

                      {isOwner && isTransaksi && (
                        <td className="px-4 py-3.5">
                          <p className="font-bold text-[#231914]">
                            {formatRupiah(c.totalSpent)}
                          </p>
                          <p className="text-[11px] text-[#7c6d63]">
                            {c.totalOrders}x Order/Checkout
                          </p>
                        </td>
                      )}

                      <td className="px-4 py-3.5">
                        {isTransaksi && c.lastTracking ? (
                          <div className="space-y-1">
                            <div className="inline-flex items-center gap-1.5">
                              <span className="rounded border border-[#e6dcd1] bg-[#fdfaf7] px-2 py-0.5 font-mono text-[11px] font-semibold text-[#231914]">
                                {c.lastTracking}
                              </span>
                              <button
                                type="button"
                                onClick={() => handleCopy(c.lastTracking)}
                                title="Salin resi"
                                className="rounded p-1 text-[#6d5a4c] hover:bg-[#f6eee5]"
                              >
                                {copiedResi === c.lastTracking ? (
                                  <Check className="h-3.5 w-3.5 text-emerald-700" />
                                ) : (
                                  <Copy className="h-3.5 w-3.5" />
                                )}
                              </button>
                            </div>
                            <p className="text-[10px] font-medium text-[#6d5a4c]">
                              {c.lastCourier} • {c.lastSubtext || c.lastStatus}
                            </p>
                          </div>
                        ) : isTransaksi ? (
                          <span className="text-[11px] text-[#897a70]">
                            Belum ada resi ({c.lastCourier}) • {c.lastStatus}
                          </span>
                        ) : (
                          <span className="text-[11px] text-[#897a70]">
                            Akun terdaftar • Belum pernah checkout / transaksi
                          </span>
                        )}
                      </td>

                      {isOwner && (
                        <td className="px-4 py-3.5 whitespace-nowrap">
                          <span
                            className={`rounded-md px-2.5 py-1 text-[10px] font-bold ${
                              c.isActive
                                ? "bg-emerald-50 text-emerald-700"
                                : "bg-stone-100 text-stone-600"
                            }`}
                          >
                            {c.isActive ? "Aktif" : "Nonaktif"}
                          </span>
                        </td>
                      )}

                      <td className="px-4 py-3.5 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1.5">
                          {isTransaksi && c.lastTracking && (
                            <a
                              href="/tracking"
                              className="inline-flex items-center gap-1 rounded-lg border border-[#e6dcd1] bg-white px-2.5 py-1.5 text-[11px] font-semibold text-[#800a0a] hover:bg-[#fff5f5]"
                            >
                              <Truck className="h-3.5 w-3.5" />
                              <span>Lacak Resi</span>
                            </a>
                          )}

                          {isOwner && (
                            <>
                              {isTransaksi && (
                                <button
                                  type="button"
                                  onClick={() => setSelectedCustomer(c)}
                                  className="inline-flex items-center gap-1 rounded-lg border border-[#e6dcd1] bg-white px-2.5 py-1.5 text-[11px] font-semibold text-[#231914] hover:bg-[#faf6f0]"
                                >
                                  <History className="h-3.5 w-3.5" />
                                  <span>Riwayat</span>
                                </button>
                              )}

                              <button
                                type="button"
                                disabled={isUpdating}
                                onClick={() => handleToggleCustomerActive(c)}
                                className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1.5 text-[11px] font-semibold disabled:opacity-50 ${
                                  c.isActive
                                    ? "border-red-200 bg-red-50 text-red-700 hover:bg-red-100"
                                    : "border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100"
                                }`}
                              >
                                {c.isActive ? (
                                  <>
                                    <UserX className="h-3.5 w-3.5" />
                                    <span>Nonaktifkan</span>
                                  </>
                                ) : (
                                  <>
                                    <UserCheck className="h-3.5 w-3.5" />
                                    <span>Aktifkan</span>
                                  </>
                                )}
                              </button>
                            </>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </section>
    );
  };

  return (
    <AdminLayout>
      <div className="min-w-0 space-y-5">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-[10px] font-bold tracking-wider text-[#897a70] uppercase">
              MANAJEMEN CUSTOMER /{" "}
              <span className="text-[#800a0a]">DAFTAR PELANGGAN</span>
            </p>
            <h1 className="mt-1 font-serif text-3xl font-bold text-[#231914]">
              Manajemen Customer
            </h1>
            <p className="mt-1 text-xs text-[#6d5a4c]">
              {isOwner
                ? "Dipisah menjadi dua tabel dalam satu halaman: Pernah Transaksi/Checkout/Refund dan Hanya Registrasi."
                : "Lihat daftar pelanggan berdasarkan riwayat transaksi/pengiriman dan pendaftaran akun."}
            </p>
          </div>

          <div className="flex items-center gap-2 self-start sm:self-auto">
            {!isOwner && (
              <span className="inline-flex items-center gap-1.5 rounded-lg border border-[#e6dcd1] bg-white px-3 py-2 text-[11px] font-semibold text-[#57423B]">
                <ShieldCheck className="h-3.5 w-3.5 text-[#800a0a]" />
                <span>Mode Layanan &amp; Pengiriman (Staf)</span>
              </span>
            )}

            <button
              type="button"
              onClick={loadCustomersData}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#e6dcd1] bg-white px-3.5 py-2 text-xs font-semibold text-[#231914] hover:bg-[#faf6f0]"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              <span>Muat Ulang</span>
            </button>
          </div>
        </div>

        {/* Filter & Dropdown Bagian Tabel */}
        <section className="rounded-xl border border-[#eee3d9] bg-white p-4">
          <div className="grid grid-cols-1 gap-3 md:grid-cols-12">
            <div
              className={`relative ${
                isOwner ? "md:col-span-5" : "md:col-span-8"
              }`}
            >
              <Search className="pointer-events-none absolute top-1/2 left-3.5 h-3.5 w-3.5 -translate-y-1/2 text-[#897a70]" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Cari nama, email, nomor HP, alamat, kota, atau no. resi..."
                className="w-full rounded-lg border border-[#e8dfd3] bg-[#fdfaf7] py-2 pr-3 pl-9 text-xs text-[#2d221b] outline-none focus:border-[#800a0a]"
              />
            </div>

            <div className="relative md:col-span-3">
              <select
                value={tableDropdown}
                onChange={(e) =>
                  setTableDropdown(e.target.value as TableSectionMode)
                }
                className="w-full appearance-none rounded-lg border border-[#e8dfd3] bg-white py-2 pr-8 pl-3 text-xs font-medium text-[#2d221b] outline-none focus:border-[#800a0a]"
              >
                <option value="keduanya">Semua Kategori</option>
                <option value="transaksi">Pernah Transaksi / Checkout</option>
                <option value="registrasi">Hanya Registrasi</option>
              </select>
              <ChevronDown className="pointer-events-none absolute top-1/2 right-2.5 h-3.5 w-3.5 -translate-y-1/2 text-[#6d5a4c]" />
            </div>

            <div className="relative md:col-span-2">
              <select
                value={statusFilter}
                onChange={(e) =>
                  setStatusFilter(
                    e.target.value as "semua" | "aktif" | "nonaktif"
                  )
                }
                className="w-full appearance-none rounded-lg border border-[#e8dfd3] bg-white py-2 pr-8 pl-3 text-xs font-medium text-[#2d221b] outline-none focus:border-[#800a0a]"
              >
                <option value="semua">Status: Semua</option>
                <option value="aktif">Aktif</option>
                <option value="nonaktif">Nonaktif</option>
              </select>
              <ChevronDown className="pointer-events-none absolute top-1/2 right-2.5 h-3.5 w-3.5 -translate-y-1/2 text-[#6d5a4c]" />
            </div>

            {isOwner && (
              <div className="relative md:col-span-2">
                <select
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value)}
                  className="w-full appearance-none rounded-lg border border-[#e8dfd3] bg-white py-2 pr-8 pl-3 text-xs font-medium text-[#2d221b] outline-none focus:border-[#800a0a]"
                >
                  <option value="transaksi_terbanyak">Belanja Tertinggi</option>
                  <option value="order_terbanyak">Order Terbanyak</option>
                  <option value="terbaru">Terbaru</option>
                </select>
                <ChevronDown className="pointer-events-none absolute top-1/2 right-2.5 h-3.5 w-3.5 -translate-y-1/2 text-[#6d5a4c]" />
              </div>
            )}
          </div>
        </section>

        {/* Tabel 1: Pernah Transaksi / Checkout / Refund */}
        {showTransaksiTable &&
          renderCustomerTable(
            "1. Customer Pernah Transaksi / Checkout",
            "Termasuk yang sudah checkout, transaksi lunas/diproses, maupun yang mengalami refund atau pembatalan.",
            transaksiRows,
            "transaksi"
          )}

        {/* Tabel 2: Hanya Registrasi */}
        {showRegistrasiTable &&
          renderCustomerTable(
            "2. Customer Hanya Registrasi",
            "Akun yang sudah terdaftar di database customer tetapi belum pernah melakukan transaksi atau checkout.",
            registrasiRows,
            "registrasi"
          )}
      </div>

      {/* Modal Riwayat Transaksi Pelanggan (Khusus Owner) */}
      {isOwner && selectedCustomer && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/35 p-4">
          <div className="w-full max-w-lg rounded-2xl border border-[#eee3d9] bg-white p-6 shadow-xl">
            <div className="flex items-center justify-between border-b border-[#f3ebe2] pb-3.5">
              <div>
                <h2 className="font-serif text-lg font-bold text-[#231914]">
                  Riwayat Transaksi — {selectedCustomer.name}
                </h2>
                <p className="text-[11px] text-[#7c6d63]">
                  Total Belanja:{" "}
                  <strong>{formatRupiah(selectedCustomer.totalSpent)}</strong> (
                  {selectedCustomer.totalOrders}x order/checkout)
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedCustomer(null)}
                className="rounded-lg p-1 text-[#897a70] hover:bg-[#f6eee5]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="mt-4 max-h-80 space-y-2.5 overflow-y-auto text-xs">
              {selectedCustomer.history.length === 0 ? (
                <p className="rounded-xl border border-[#eee3d9] bg-[#fdfaf7] p-4 text-center text-[#7c6d63]">
                  Pelanggan ini baru melakukan registrasi dan belum pernah
                  checkout atau transaksi.
                </p>
              ) : (
                selectedCustomer.history.map((item) => (
                  <div
                    key={item.id}
                    className="flex items-center justify-between rounded-xl border border-[#eee3d9] bg-[#fdfaf7] p-3"
                  >
                    <div>
                      <p className="font-mono text-[11px] font-bold text-[#800a0a]">
                        {item.orderCode} • {item.createdAt}
                      </p>
                      <p className="mt-0.5 font-semibold text-[#231914]">
                        {item.itemTitle}
                      </p>
                      <p className="text-[11px] text-[#7c6d63]">
                        Status: {item.status} (Bayar: {item.paymentStatus})
                        {item.tracking ? ` • Resi: ${item.tracking}` : ""}
                      </p>
                    </div>
                    <p className="font-bold text-[#231914]">
                      {formatRupiah(item.totalAmount)}
                    </p>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}
    </AdminLayout>
  );
}