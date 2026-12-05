"use client";

import React, { useState, useEffect, useCallback } from "react";
import { useRouter } from "next/navigation";
import AdminLayout from "@/components/admin/AdminLayout";
import { useActiveAdmin, normalizeRoleValue } from "@/components/admin/Sidebar";
import { supabase } from "@/lib/supabase";
import {
  Plus,
  Search,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Eye,
  Pencil,
  Trash2,
  ShoppingBag,
  Warehouse,
  BellRing,
  EyeOff,
  CheckCircle2,
  AlertTriangle,
  ShieldCheck,
  PackagePlus,
  Truck,
  Sparkles,
  Copy,
  Check,
  X,
} from "lucide-react";

type ProductItem = {
  id: string;
  rowNo: string;
  name: string;
  specText: string;
  shadeLabel: string;
  shadeColor: string;
  imageUrl: string;
  sku: string;
  price: number;
  compareAtPrice: number | null;
  stock: number;
  weightGram: number;
  boxDimensions: string;
  careGuide: string;
  isActive: boolean;
  createdAt: string;
};

const SESSION_STORAGE_KEY = "levana_admin_session";

const COURIER_PREFIX_MAP: Record<string, string> = {
  "JNE REG": "JNE",
  "J&T EXPRESS": "JT",
  SICEPAT: "SCP",
  ANTERAJA: "ANT",
  POS: "POS",
};

function generateTrackingCode(courier: string, sku?: string): string {
  const prefix = COURIER_PREFIX_MAP[courier.toUpperCase()] || "LVN";
  const cleanSku = (sku || "PRD")
    .replace(/[^A-Za-z0-9]/g, "")
    .slice(-4)
    .toUpperCase();
  const randomDigits = String(Math.floor(10000000 + Math.random() * 90000000));
  return `${prefix}-${cleanSku || "LVN"}-${randomDigits}`;
}

function formatRupiah(amount: number) {
  return `Rp ${Number(amount || 0).toLocaleString("id-ID")}`;
}

function getJakartaNowIso(): string {
  const now = new Date();
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Jakarta",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hour12: false,
  }).formatToParts(now);

  const map = Object.fromEntries(parts.map((p) => [p.type, p.value]));
  const ms = String(now.getMilliseconds()).padStart(3, "0");
  return `${map.year}-${map.month}-${map.day}T${map.hour}:${map.minute}:${map.second}.${ms}+07:00`;
}

function formatIndonesiaDateTime(isoValue?: string | null): string {
  const source = isoValue ? new Date(isoValue) : new Date();
  if (Number.isNaN(source.getTime())) return "-";

  const formatted = new Intl.DateTimeFormat("id-ID", {
    timeZone: "Asia/Jakarta",
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).format(source);

  return `${formatted.replace(".", ":")} WIB`;
}

export default function KelolaProdukPage(): React.JSX.Element {
  const router = useRouter();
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

  const [products, setProducts] = useState<ProductItem[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [sortBy, setSortBy] = useState<string>("stok_terendah");
  const [activeTab, setActiveTab] = useState<
    "Semua" | "Aktif" | "Nonaktif" | "Stok Menipis"
  >("Semua");
  const [page, setPage] = useState<number>(1);
  const [pageSize, setPageSize] = useState<number>(10);

  const [previewItem, setPreviewItem] = useState<ProductItem | null>(null);

  const [stockModalItem, setStockModalItem] = useState<ProductItem | null>(
    null
  );
  const [stockInput, setStockInput] = useState<string>("0");
  const [savingStock, setSavingStock] = useState<boolean>(false);

  const [resiModalItem, setResiModalItem] = useState<ProductItem | null>(null);
  const [resiCourier, setResiCourier] = useState<string>("JNE REG");
  const [resiOrderCode, setResiOrderCode] = useState<string>("");
  const [generatedResi, setGeneratedResi] = useState<string>("");
  const [resiFeedback, setResiFeedback] = useState<string | null>(null);
  const [savingResi, setSavingResi] = useState<boolean>(false);
  const [copiedResi, setCopiedResi] = useState<boolean>(false);

  const loadProducts = useCallback(async () => {
    setLoading(true);
    try {
      const { data, error } = await supabase
        .from("menus")
        .select("*")
        .order("created_at", { ascending: false });

      if (!error && data) {
        const mapped: ProductItem[] = data.map((row, idx) => {
          const images = Array.isArray(row.images) ? row.images : [];
          const firstImg =
            row.image_url ||
            (images.length > 0 ? String(images[0]) : "") ||
            "";
          const stockNum = Number(row.stock ?? row.stok ?? 0);
          const priceNum = Number(row.price ?? 0);
          const comparePrice =
            row.compare_at_price !== null &&
            row.compare_at_price !== undefined &&
            Number(row.compare_at_price) > 0
              ? Number(row.compare_at_price)
              : null;

          return {
            id: String(row.id),
            rowNo: String(idx + 1).padStart(2, "0"),
            name: row.name || "Produk Levana",
            specText:
              row.material_spec || row.spec_text || row.description || "-",
            shadeLabel: row.shade_label || row.variant || "",
            shadeColor: row.shade_color || "#800a0a",
            imageUrl: firstImg,
            sku: row.sku ? String(row.sku).trim() : "",
            price: priceNum,
            compareAtPrice: comparePrice,
            stock: stockNum,
            weightGram: Number(row.weight_gram ?? 120),
            boxDimensions: row.box_dimensions
              ? String(row.box_dimensions)
              : "20x15x2",
            careGuide: row.care_guide ? String(row.care_guide) : "-",
            isActive: row.is_active !== false,
            createdAt: row.created_at
              ? String(row.created_at)
              : getJakartaNowIso(),
          };
        });

        setProducts(mapped);
      } else {
        setProducts([]);
      }
    } catch {
      setProducts([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadProducts();
  }, [loadProducts]);

  const totalCount = products.length;
  const activeCount = products.filter((p) => p.isActive).length;
  const inactiveCount = products.filter((p) => !p.isActive).length;
  const lowStockItems = products.filter((p) => p.stock > 0 && p.stock < 25);
  const lowStockCount = lowStockItems.length;
  const totalPhysicalStock = products.reduce(
    (sum, p) => sum + Number(p.stock || 0),
    0
  );

  const filteredProducts = products
    .filter((item) => {
      const q = searchQuery.trim().toLowerCase();
      const matchesSearch =
        !q ||
        item.name.toLowerCase().includes(q) ||
        item.sku.toLowerCase().includes(q) ||
        item.shadeLabel.toLowerCase().includes(q);

      const matchesTab =
        activeTab === "Semua" ||
        (activeTab === "Aktif" && item.isActive) ||
        (activeTab === "Nonaktif" && !item.isActive) ||
        (activeTab === "Stok Menipis" && item.stock > 0 && item.stock < 25);

      return matchesSearch && matchesTab;
    })
    .sort((a, b) => {
      if (sortBy === "stok_terbanyak") return b.stock - a.stock;
      if (sortBy === "harga_tertinggi") return b.price - a.price;
      if (sortBy === "harga_terendah") return a.price - b.price;
      return a.stock - b.stock;
    });

  const totalPages = Math.max(1, Math.ceil(filteredProducts.length / pageSize));
  const currentPage = Math.min(page, totalPages);
  const visibleProducts = filteredProducts.slice(
    (currentPage - 1) * pageSize,
    currentPage * pageSize
  );

  const handleToggleActive = async (item: ProductItem) => {
    const nextActive = !item.isActive;
    const { error } = await supabase
      .from("menus")
      .update({ is_active: nextActive })
      .eq("id", item.id);

    if (!error) {
      setProducts((prev) =>
        prev.map((p) => (p.id === item.id ? { ...p, isActive: nextActive } : p))
      );
    }
  };

  const openStockModal = (item: ProductItem) => {
    setStockModalItem(item);
    setStockInput(String(item.stock));
  };

  const handleSaveStock = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!stockModalItem) return;
    const nextStock = Math.max(0, Number(stockInput || 0));
    if (Number.isNaN(nextStock)) return;

    setSavingStock(true);
    const { error } = await supabase
      .from("menus")
      .update({ stock: nextStock })
      .eq("id", stockModalItem.id);

    if (!error) {
      setProducts((prev) =>
        prev.map((p) =>
          p.id === stockModalItem.id ? { ...p, stock: nextStock } : p
        )
      );
      setStockModalItem(null);
    }
    setSavingStock(false);
  };

  const openResiModal = (item: ProductItem) => {
    setResiModalItem(item);
    setResiCourier("JNE REG");
    setResiOrderCode("");
    setGeneratedResi(generateTrackingCode("JNE REG", item.sku));
    setResiFeedback(null);
    setCopiedResi(false);
  };

  const handleRegenerateResi = (courierValue: string) => {
    setResiCourier(courierValue);
    setGeneratedResi(generateTrackingCode(courierValue, resiModalItem?.sku));
    setCopiedResi(false);
  };

  const handleCopyResi = async () => {
    if (!generatedResi) return;
    try {
      await navigator.clipboard.writeText(generatedResi);
      setCopiedResi(true);
      setTimeout(() => setCopiedResi(false), 1600);
    } catch {
      setCopiedResi(false);
    }
  };

  const handleApplyResiToOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!resiModalItem || !generatedResi.trim()) return;

    setSavingResi(true);
    setResiFeedback(null);

    try {
      const cleanOrder = resiOrderCode.trim();
      if (cleanOrder) {
        const { data: matchedOrders } = await supabase
          .from("orders")
          .select("id, order_code")
          .ilike("order_code", cleanOrder)
          .limit(1);

        if (matchedOrders && matchedOrders.length > 0) {
          const { error: updateOrderError } = await supabase
            .from("orders")
            .update({
              courier: resiCourier,
              courier_name: resiCourier,
              tracking_number: generatedResi.trim(),
              tracking_code: generatedResi.trim(),
              status: "shipped",
              status_subtext: `Resi otomatis ${resiCourier} diterbitkan`,
            })
            .eq("id", matchedOrders[0].id);

          if (updateOrderError) {
            setResiFeedback(
              `Resi ${generatedResi} dibuat, namun gagal update pesanan: ${updateOrderError.message}`
            );
          } else {
            setResiFeedback(
              `Resi ${generatedResi} berhasil diterapkan ke pesanan ${matchedOrders[0].order_code}.`
            );
          }
        } else {
          setResiFeedback(
            `Kode pesanan "${cleanOrder}" tidak ditemukan. Resi otomatis ${generatedResi} siap disalin atau buka halaman /tracking.`
          );
        }
      } else {
        setResiFeedback(
          `Resi otomatis ${generatedResi} (${resiCourier}) berhasil digenerate.`
        );
      }
    } catch {
      setResiFeedback(`Resi otomatis ${generatedResi} berhasil digenerate.`);
    } finally {
      setSavingResi(false);
    }
  };

  const handleDeleteProduct = async (id: string) => {
    if (!isOwner) return;
    const { error } = await supabase.from("menus").delete().eq("id", id);
    if (!error) {
      setProducts((prev) =>
        prev
          .filter((p) => p.id !== id)
          .map((p, idx) => ({
            ...p,
            rowNo: String(idx + 1).padStart(2, "0"),
          }))
      );
    }
  };

  return (
    <AdminLayout>
      <div className="min-w-0 space-y-5">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <div className="flex items-center gap-2 text-xs">
              <span className="rounded-md bg-[#f5ebe0] px-2.5 py-1 text-[10px] font-bold tracking-wider text-[#800a0a] uppercase">
                KATALOG E-COMMERCE
              </span>
              <span className="text-[#897a70]">/ Koleksi Produk Levana</span>
            </div>
            <h1 className="mt-2 font-serif text-3xl font-bold text-[#231914]">
              Kelola Produk
            </h1>
            <p className="mt-1 text-xs text-[#6d5a4c]">
              {isOwner
                ? "Tambah, edit detail & harga produk, ubah stok, aktif/nonaktifkan, lihat detail, generate resi otomatis, serta hapus produk secara permanen."
                : "Tambah produk baru, update stok fisik, ubah status aktif/nonaktif, lihat detail produk, dan generate resi otomatis."}
            </p>
          </div>

          <div className="flex items-center gap-2 self-start sm:self-auto">
            {!isOwner && (
              <span className="inline-flex items-center gap-1.5 rounded-lg border border-[#e6dcd1] bg-white px-3 py-2 text-[11px] font-semibold text-[#57423B]">
                <ShieldCheck className="h-3.5 w-3.5 text-[#800a0a]" />
                <span>Staf: Stok, Status &amp; Resi</span>
              </span>
            )}

            <button
              type="button"
              onClick={() => router.push("/admin/kelola-produk/tambah")}
              className="inline-flex items-center gap-2 rounded-lg bg-[#800a0a] px-4 py-2.5 text-xs font-semibold text-white transition-colors hover:bg-[#640707]"
            >
              <Plus className="h-4 w-4" />
              <span>Tambah Produk Baru</span>
            </button>
          </div>
        </div>

        {/* 4 Kartu Ringkasan */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <div className="rounded-xl border border-[#eee3d9] bg-white p-4">
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-bold tracking-wider text-[#897a70] uppercase">
                TOTAL PRODUK
              </span>
              <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-[#f6eee5] text-[#800a0a]">
                <ShoppingBag className="h-3.5 w-3.5" />
              </div>
            </div>
            <p className="mt-2.5 font-serif text-2xl font-bold text-[#231914]">
              {loading ? "..." : activeCount}{" "}
              <span className="font-sans text-xs font-semibold text-[#800a0a]">
                Varian SKU Aktif
              </span>
            </p>
          </div>

          <div className="rounded-xl border border-[#eee3d9] bg-white p-4">
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-bold tracking-wider text-[#897a70] uppercase">
                TOTAL STOK FISIK
              </span>
              <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-[#f6eee5] text-[#6d5a4c]">
                <Warehouse className="h-3.5 w-3.5" />
              </div>
            </div>
            <p className="mt-2.5 font-serif text-2xl font-bold text-[#231914]">
              {loading ? "..." : totalPhysicalStock}{" "}
              <span className="font-sans text-xs font-medium text-[#7c6d63]">
                Pcs Siap Jual
              </span>
            </p>
            <p className="mt-1.5 text-[11px] text-[#7c6d63]">
              Gudang Utama Levana Studio
            </p>
          </div>

          <div className="rounded-xl border border-[#eee3d9] bg-white p-4">
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-bold tracking-wider text-[#897a70] uppercase">
                STOK MENIPIS
              </span>
              <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-[#fef6e4] text-[#b47b14]">
                <BellRing className="h-3.5 w-3.5" />
              </div>
            </div>
            <p className="mt-2.5 font-serif text-2xl font-bold text-[#231914]">
              {loading ? "..." : lowStockCount}{" "}
              <span className="font-sans text-xs font-semibold text-[#b47b14]">
                Varian SKU
              </span>
            </p>
            <p className="mt-1.5 truncate text-[11px] text-[#b47b14]">
              {lowStockItems.length > 0
                ? `${lowStockItems[0].name} (< 25 pcs)`
                : "Stok aman di atas 25 pcs"}
            </p>
          </div>

          <div className="rounded-xl border border-[#eee3d9] bg-white p-4">
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-bold tracking-wider text-[#897a70] uppercase">
                PRODUK NONAKTIF
              </span>
              <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-[#f6eee5] text-[#6d5a4c]">
                <EyeOff className="h-3.5 w-3.5" />
              </div>
            </div>
            <p className="mt-2.5 font-serif text-2xl font-bold text-[#231914]">
              {loading ? "..." : inactiveCount}{" "}
              <span className="font-sans text-xs font-medium text-[#7c6d63]">
                Varian Arsip
              </span>
            </p>
            <p className="mt-1.5 text-[11px] font-medium text-emerald-700">
              {totalCount > 0
                ? `${Math.round((activeCount / totalCount) * 100)}% Katalog Ditayangkan`
                : "Belum ada produk"}
            </p>
          </div>
        </div>

        {/* Tabs + Search & Sort */}
        <section className="space-y-4 rounded-xl border border-[#eee3d9] bg-white p-4">
          <div className="flex items-center gap-5 overflow-x-auto border-b border-[#f3ebe2] pb-2.5 text-xs">
            {(
              [
                { key: "Semua", label: "Semua Produk", count: totalCount },
                { key: "Aktif", label: "Aktif", count: activeCount },
                { key: "Nonaktif", label: "Nonaktif", count: inactiveCount },
                {
                  key: "Stok Menipis",
                  label: "Stok Menipis",
                  count: lowStockCount,
                },
              ] as const
            ).map((t) => {
              const active = activeTab === t.key;
              return (
                <button
                  key={t.key}
                  type="button"
                  onClick={() => {
                    setActiveTab(t.key);
                    setPage(1);
                  }}
                  className={`inline-flex shrink-0 items-center gap-1.5 pb-1 transition-colors ${
                    active
                      ? "border-b-2 border-[#800a0a] font-bold text-[#800a0a]"
                      : "font-medium text-[#7c6d63] hover:text-[#231914]"
                  }`}
                >
                  <span>{t.label}</span>
                  <span
                    className={`rounded-full px-1.5 py-0.5 text-[10px] font-bold ${
                      t.key === "Stok Menipis"
                        ? "bg-[#fef3d6] text-[#b47b14]"
                        : active
                        ? "bg-[#f8ecec] text-[#800a0a]"
                        : "bg-[#f3ece4] text-[#6d5a4c]"
                    }`}
                  >
                    {t.count}
                  </span>
                </button>
              );
            })}
          </div>

          <div className="grid grid-cols-1 gap-2.5 md:grid-cols-12">
            <div className="relative md:col-span-9">
              <Search className="pointer-events-none absolute top-1/2 left-3.5 h-3.5 w-3.5 -translate-y-1/2 text-[#897a70]" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  setPage(1);
                }}
                placeholder="Cari berdasarkan nama produk atau kode SKU..."
                className="w-full rounded-lg border border-[#e8dfd3] bg-[#fdfaf7] py-2 pr-3 pl-9 text-xs text-[#2d221b] placeholder:text-[#9c8e83] outline-none focus:border-[#800a0a]"
              />
            </div>

            <div className="relative md:col-span-3">
              <select
                value={sortBy}
                onChange={(e) => {
                  setSortBy(e.target.value);
                  setPage(1);
                }}
                className="w-full appearance-none rounded-lg border border-[#e8dfd3] bg-white py-2 pr-8 pl-3 text-xs font-medium text-[#2d221b] outline-none focus:border-[#800a0a]"
              >
                <option value="stok_terendah">Stok Terendah</option>
                <option value="stok_terbanyak">Stok Terbanyak</option>
                {isOwner && (
                  <>
                    <option value="harga_tertinggi">Harga Tertinggi</option>
                    <option value="harga_terendah">Harga Terendah</option>
                  </>
                )}
              </select>
              <ChevronDown className="pointer-events-none absolute top-1/2 right-2.5 h-3.5 w-3.5 -translate-y-1/2 text-[#6d5a4c]" />
            </div>
          </div>
        </section>

        {/* Tabel Kelola Produk */}
        <section className="overflow-hidden rounded-xl border border-[#eee3d9] bg-white">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[860px] text-left text-xs">
              <thead>
                <tr className="border-b border-[#eee3d9] bg-[#fdfaf7] text-[10px] font-bold tracking-wider text-[#897a70] uppercase">
                  <th className="px-4 py-3.5">NO.</th>
                  <th className="px-4 py-3.5">PRODUK &amp; FOTO</th>
                  <th className="px-4 py-3.5">KODE SKU</th>
                  {isOwner && <th className="px-4 py-3.5">HARGA</th>}
                  <th className="px-4 py-3.5">STOK &amp; INVENTARIS</th>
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
                      Memuat katalog produk dari Supabase...
                    </td>
                  </tr>
                ) : visibleProducts.length === 0 ? (
                  <tr>
                    <td
                      colSpan={isOwner ? 7 : 6}
                      className="py-12 text-center text-xs text-[#897a70]"
                    >
                      Belum ada produk tersimpan. Klik{" "}
                      <strong>+ Tambah Produk Baru</strong> untuk menambahkan
                      produk ke database.
                    </td>
                  </tr>
                ) : (
                  visibleProducts.map((item) => {
                    const isLow = item.stock > 0 && item.stock < 25;
                    const stockPercent = Math.min(
                      100,
                      Math.max(8, Math.round((item.stock / 160) * 100))
                    );

                    return (
                      <tr
                        key={item.id}
                        className="border-b border-[#f3ebe2] last:border-0 hover:bg-[#fffaf7]"
                      >
                        <td className="px-4 py-4 align-middle text-[11px] text-[#897a70]">
                          {item.rowNo}
                        </td>

                        <td className="px-4 py-4 align-middle">
                          <div className="flex items-center gap-3">
                            <div className="h-12 w-10 shrink-0 overflow-hidden rounded-lg border border-[#eee3d9] bg-[#f8f3ed]">
                              {item.imageUrl ? (
                                <img
                                  src={item.imageUrl}
                                  alt={item.name}
                                  className="h-full w-full object-cover"
                                />
                              ) : (
                                <div className="flex h-full w-full items-center justify-center text-[10px] font-bold text-[#897a70]">
                                  IMG
                                </div>
                              )}
                            </div>

                            <div>
                              <p className="font-bold text-[#231914]">
                                {item.name}
                              </p>
                              <p className="mt-0.5 text-[11px] text-[#7c6d63]">
                                {item.specText}
                              </p>
                              {item.shadeLabel && (
                                <div className="mt-1 flex flex-wrap items-center gap-2 text-[10px] font-bold tracking-wide uppercase">
                                  <span className="inline-flex items-center gap-1 text-[#800a0a]">
                                    <span
                                      className="h-1.5 w-1.5 rounded-full"
                                      style={{
                                        backgroundColor: item.shadeColor,
                                      }}
                                    />
                                    <span>{item.shadeLabel}</span>
                                  </span>
                                </div>
                              )}
                            </div>
                          </div>
                        </td>

                        <td className="px-4 py-4 align-middle whitespace-nowrap">
                          {item.sku ? (
                            <span className="inline-block rounded border border-[#e8dfd3] bg-[#fdfaf7] px-2 py-1 font-mono text-[11px] font-semibold text-[#57443c]">
                              {item.sku}
                            </span>
                          ) : (
                            <span className="font-mono text-[11px] text-[#b5a89e]">
                              -
                            </span>
                          )}
                        </td>

                        {isOwner && (
                          <td className="px-4 py-4 align-middle whitespace-nowrap">
                            <p className="font-bold text-[#231914]">
                              {formatRupiah(item.price)}
                            </p>
                            {item.compareAtPrice && (
                              <p className="text-[11px] text-[#9c8e83] line-through">
                                {formatRupiah(item.compareAtPrice)}
                              </p>
                            )}
                          </td>
                        )}

                        <td className="px-4 py-4 align-middle whitespace-nowrap">
                          <div className="flex items-center gap-2">
                            <span
                              className={`font-bold ${
                                isLow ? "text-[#b47b14]" : "text-[#231914]"
                              }`}
                            >
                              {item.stock} pcs
                            </span>
                            {isLow ? (
                              <span className="inline-flex items-center gap-1 rounded-md border border-amber-200 bg-amber-50 px-2 py-0.5 text-[10px] font-semibold text-amber-800">
                                <AlertTriangle className="h-3 w-3" />
                                <span>Menipis</span>
                              </span>
                            ) : (
                              <span className="inline-flex items-center gap-1 rounded-md border border-emerald-200 bg-emerald-50 px-2 py-0.5 text-[10px] font-semibold text-emerald-700">
                                <CheckCircle2 className="h-3 w-3" />
                                <span>Aman</span>
                              </span>
                            )}
                          </div>
                          <div className="mt-1.5 h-1.5 w-28 overflow-hidden rounded-full bg-[#f0e8de]">
                            <div
                              className={`h-full rounded-full ${
                                isLow ? "bg-amber-500" : "bg-emerald-600"
                              }`}
                              style={{ width: `${stockPercent}%` }}
                            />
                          </div>
                        </td>

                        <td className="px-4 py-4 align-middle whitespace-nowrap">
                          <div className="inline-flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => handleToggleActive(item)}
                              aria-label="Toggle status produk"
                              className={`relative h-5 w-9 rounded-full transition-colors ${
                                item.isActive ? "bg-[#800a0a]" : "bg-stone-300"
                              }`}
                            >
                              <span
                                className={`absolute top-0.5 h-4 w-4 rounded-full bg-white transition-transform ${
                                  item.isActive ? "left-4" : "left-0.5"
                                }`}
                              />
                            </button>
                            <span className="text-[11px] font-semibold text-[#231914]">
                              {item.isActive ? "Aktif" : "Nonaktif"}
                            </span>
                          </div>
                        </td>

                        <td className="px-4 py-4 align-middle text-right whitespace-nowrap">
                          <div className="inline-flex items-center gap-1.5 text-[#6d5a4c]">
                            <button
                              type="button"
                              onClick={() => openStockModal(item)}
                              title="Update stok fisik"
                              className="inline-flex items-center gap-1 rounded-lg border border-[#e6dcd1] bg-white px-2 py-1 text-[10px] font-semibold text-[#231914] hover:bg-[#faf6f0]"
                            >
                              <PackagePlus className="h-3.5 w-3.5 text-[#800a0a]" />
                              <span>Stok</span>
                            </button>

                            <button
                              type="button"
                              onClick={() => openResiModal(item)}
                              title="Automate resi pengiriman"
                              className="inline-flex items-center gap-1 rounded-lg border border-[#e6dcd1] bg-white px-2 py-1 text-[10px] font-semibold text-[#800a0a] hover:bg-[#fff5f5]"
                            >
                              <Truck className="h-3.5 w-3.5" />
                              <span>Resi</span>
                            </button>

                            <button
                              type="button"
                              onClick={() => setPreviewItem(item)}
                              title="Lihat detail produk"
                              className="inline-flex items-center gap-1 rounded-lg border border-[#e6dcd1] bg-white px-2 py-1 text-[10px] font-semibold text-[#231914] hover:bg-[#faf6f0]"
                            >
                              <Eye className="h-3.5 w-3.5" />
                              <span>Detail</span>
                            </button>

                            {isOwner && (
                              <>
                                <button
                                  type="button"
                                  onClick={() =>
                                    router.push(
                                      `/admin/kelola-produk/tambah?id=${encodeURIComponent(
                                        item.id
                                      )}`
                                    )
                                  }
                                  title="Edit detail & harga produk"
                                  className="rounded-lg p-1.5 hover:bg-[#f6eee5] hover:text-[#231914]"
                                >
                                  <Pencil className="h-4 w-4" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleDeleteProduct(item.id)}
                                  title="Hapus produk secara permanen"
                                  className="rounded-lg p-1.5 hover:bg-red-50 hover:text-red-700"
                                >
                                  <Trash2 className="h-4 w-4" />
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

          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#eee3d9] bg-[#fdfaf7] px-5 py-3.5 text-xs">
            <div className="flex flex-wrap items-center gap-3 text-[#6d5a4c]">
              <p>
                Menampilkan{" "}
                <strong className="font-semibold text-[#231914]">
                  {filteredProducts.length === 0
                    ? 0
                    : (currentPage - 1) * pageSize + 1}
                </strong>{" "}
                –{" "}
                <strong className="font-semibold text-[#231914]">
                  {Math.min(currentPage * pageSize, filteredProducts.length)}
                </strong>{" "}
                dari{" "}
                <strong className="font-semibold text-[#231914]">
                  {filteredProducts.length}
                </strong>{" "}
                produk ({activeTab})
              </p>

              <label className="inline-flex items-center gap-1.5">
                <span className="text-[11px] text-[#7c6d63]">Tampilkan:</span>
                <select
                  value={pageSize}
                  onChange={(e) => {
                    setPageSize(Number(e.target.value));
                    setPage(1);
                  }}
                  className="rounded-lg border border-[#e6dcd1] bg-white px-2.5 py-1 text-xs font-semibold text-[#231914] outline-none focus:border-[#800a0a]"
                >
                  <option value={10}>10 produk</option>
                  <option value={50}>50 produk</option>
                  <option value={100}>100 produk</option>
                </select>
              </label>
            </div>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                disabled={currentPage === 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                className="inline-flex items-center gap-1 rounded-lg border border-[#e6dcd1] bg-white px-3 py-1.5 text-xs font-medium text-[#6d5a4c] hover:bg-[#faf6f0] disabled:cursor-not-allowed disabled:opacity-40"
              >
                <ChevronLeft className="h-3.5 w-3.5" />
                <span>Sebelumnya</span>
              </button>

              {Array.from({ length: totalPages }, (_, i) => i + 1).map((pNum) => (
                <button
                  key={pNum}
                  type="button"
                  onClick={() => setPage(pNum)}
                  className={`h-7 min-w-[28px] rounded-lg px-2 text-xs ${
                    currentPage === pNum
                      ? "bg-[#800a0a] font-bold text-white"
                      : "border border-[#e6dcd1] bg-white font-medium text-[#231914] hover:bg-[#faf6f0]"
                  }`}
                >
                  {pNum}
                </button>
              ))}

              <button
                type="button"
                disabled={currentPage >= totalPages}
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                className="inline-flex items-center gap-1 rounded-lg border border-[#e6dcd1] bg-white px-3 py-1.5 text-xs font-medium text-[#6d5a4c] hover:bg-[#faf6f0] disabled:cursor-not-allowed disabled:opacity-40"
              >
                <span>Berikutnya</span>
                <ChevronRight className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        </section>
      </div>

      {stockModalItem && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/35 p-4">
          <div className="w-full max-w-sm rounded-2xl border border-[#eee3d9] bg-white p-6 shadow-xl">
            <div className="flex items-center justify-between border-b border-[#f3ebe2] pb-3">
              <h2 className="font-serif text-base font-bold text-[#231914]">
                Update Stok Fisik
              </h2>
              <button
                type="button"
                onClick={() => setStockModalItem(null)}
                className="rounded-lg p-1 text-[#897a70] hover:bg-[#f6eee5]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleSaveStock} className="mt-4 space-y-3 text-xs">
              <p className="font-semibold text-[#231914]">
                {stockModalItem.name}
              </p>
              <div>
                <label className="block font-semibold text-[#57443c]">
                  Jumlah Stok Fisik (Pcs)
                </label>
                <input
                  type="number"
                  min={0}
                  required
                  value={stockInput}
                  onChange={(e) => setStockInput(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-[#e6dcd1] bg-[#fdfaf7] px-3 py-2 text-xs text-[#231914] outline-none focus:border-[#800a0a]"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setStockModalItem(null)}
                  className="rounded-lg border border-[#e6dcd1] bg-white px-3.5 py-2 font-semibold text-[#231914]"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={savingStock}
                  className="rounded-lg bg-[#800a0a] px-4 py-2 font-semibold text-white hover:bg-[#640707] disabled:opacity-60"
                >
                  {savingStock ? "Menyimpan..." : "Simpan Stok"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {resiModalItem && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/35 p-4">
          <div className="w-full max-w-md rounded-2xl border border-[#eee3d9] bg-white p-6 shadow-xl">
            <div className="flex items-center justify-between border-b border-[#f3ebe2] pb-3">
              <div>
                <h2 className="font-serif text-lg font-bold text-[#231914]">
                  Automate Resi Pengiriman
                </h2>
                <p className="text-[11px] text-[#7c6d63]">
                  {resiModalItem.name} • SKU: {resiModalItem.sku || "-"}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setResiModalItem(null)}
                className="rounded-lg p-1 text-[#897a70] hover:bg-[#f6eee5]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form
              onSubmit={handleApplyResiToOrder}
              className="mt-4 space-y-3.5 text-xs"
            >
              <div>
                <label className="block font-semibold text-[#57443c]">
                  Pilih Ekspedisi
                </label>
                <select
                  value={resiCourier}
                  onChange={(e) => handleRegenerateResi(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-[#e6dcd1] bg-[#fdfaf7] px-3 py-2 text-xs text-[#231914] outline-none focus:border-[#800a0a]"
                >
                  <option value="JNE REG">JNE REG</option>
                  <option value="J&T EXPRESS">J&amp;T EXPRESS</option>
                  <option value="SICEPAT">SiCepat</option>
                  <option value="ANTERAJA">AnterAja</option>
                  <option value="POS">POS Indonesia</option>
                </select>
              </div>

              <div>
                <div className="flex items-center justify-between">
                  <label className="font-semibold text-[#57443c]">
                    Nomor Resi Otomatis
                  </label>
                  <button
                    type="button"
                    onClick={() => handleRegenerateResi(resiCourier)}
                    className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#800a0a] hover:underline"
                  >
                    <Sparkles className="h-3 w-3" />
                    <span>Generate Ulang</span>
                  </button>
                </div>

                <div className="mt-1 flex items-center gap-2">
                  <input
                    type="text"
                    value={generatedResi}
                    onChange={(e) => setGeneratedResi(e.target.value)}
                    className="w-full rounded-lg border border-[#e6dcd1] bg-[#fdfaf7] px-3 py-2 font-mono text-xs font-bold text-[#231914] outline-none focus:border-[#800a0a]"
                  />
                  <button
                    type="button"
                    onClick={handleCopyResi}
                    className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-[#e6dcd1] bg-white px-3 py-2 text-xs font-semibold text-[#231914] hover:bg-[#faf6f0]"
                  >
                    {copiedResi ? (
                      <>
                        <Check className="h-3.5 w-3.5 text-emerald-700" />
                        <span>Tersalin</span>
                      </>
                    ) : (
                      <>
                        <Copy className="h-3.5 w-3.5" />
                        <span>Salin</span>
                      </>
                    )}
                  </button>
                </div>
              </div>

              <div>
                <label className="block font-semibold text-[#57443c]">
                  Terapkan ke Kode Pesanan (Opsional)
                </label>
                <input
                  type="text"
                  value={resiOrderCode}
                  onChange={(e) => setResiOrderCode(e.target.value)}
                  placeholder="Contoh: #LVN-102 atau ORD-01"
                  className="mt-1 w-full rounded-lg border border-[#e6dcd1] bg-[#fdfaf7] px-3 py-2 text-xs text-[#231914] outline-none focus:border-[#800a0a]"
                />
              </div>

              {resiFeedback && (
                <p className="rounded-lg border border-[#e6dcd1] bg-[#fdfaf7] px-3 py-2 text-[11px] font-medium text-[#231914]">
                  {resiFeedback}
                </p>
              )}

              <div className="flex items-center justify-between pt-2">
                <a
                  href="/tracking"
                  className="text-[11px] font-semibold text-[#800a0a] underline"
                >
                  Buka Halaman Pelacakan
                </a>

                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => setResiModalItem(null)}
                    className="rounded-lg border border-[#e6dcd1] bg-white px-3.5 py-2 font-semibold text-[#231914]"
                  >
                    Tutup
                  </button>
                  <button
                    type="submit"
                    disabled={savingResi}
                    className="rounded-lg bg-[#800a0a] px-4 py-2 font-semibold text-white hover:bg-[#640707] disabled:opacity-60"
                  >
                    {savingResi ? "Memproses..." : "Terapkan Resi"}
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}

      {previewItem && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/35 p-4">
          <div className="w-full max-w-lg rounded-2xl border border-[#eee3d9] bg-white p-6 shadow-xl">
            <div className="flex items-start justify-between gap-3 border-b border-[#f3ebe2] pb-3.5">
              <div>
                <p className="font-mono text-[11px] font-bold text-[#800a0a]">
                  {previewItem.sku || "TANPA SKU"}
                </p>
                <h2 className="mt-0.5 font-serif text-xl font-bold text-[#231914]">
                  {previewItem.name}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setPreviewItem(null)}
                className="rounded-lg p-1 text-[#897a70] hover:bg-[#f6eee5]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="mt-4 space-y-3 text-xs">
              {previewItem.imageUrl && (
                <div className="h-44 w-full overflow-hidden rounded-xl border border-[#eee3d9] bg-[#f8f3ed]">
                  <img
                    src={previewItem.imageUrl}
                    alt={previewItem.name}
                    className="h-full w-full object-cover"
                  />
                </div>
              )}

              <div className="grid grid-cols-2 gap-2.5 rounded-xl border border-[#eee3d9] bg-[#fdfaf7] p-3.5">
                <div>
                  <span className="text-[10px] font-bold text-[#897a70] uppercase">
                    SPESIFIKASI / BAHAN
                  </span>
                  <p className="mt-0.5 font-semibold text-[#231914]">
                    {previewItem.specText}
                  </p>
                </div>
                <div>
                  <span className="text-[10px] font-bold text-[#897a70] uppercase">
                    STOK &amp; STATUS
                  </span>
                  <p className="mt-0.5 font-semibold text-[#231914]">
                    {previewItem.stock} pcs •{" "}
                    {previewItem.isActive ? "Aktif" : "Nonaktif"}
                  </p>
                </div>
                <div>
                  <span className="text-[10px] font-bold text-[#897a70] uppercase">
                    BERAT &amp; DIMENSI
                  </span>
                  <p className="mt-0.5 text-[#57443c]">
                    {previewItem.weightGram} gr ({previewItem.boxDimensions} cm)
                  </p>
                </div>
                <div>
                  <span className="text-[10px] font-bold text-[#897a70] uppercase">
                    DIBUAT PADA
                  </span>
                  <p className="mt-0.5 text-[#57443c]">
                    {formatIndonesiaDateTime(previewItem.createdAt)}
                  </p>
                </div>
              </div>

              <div>
                <span className="text-[10px] font-bold text-[#897a70] uppercase">
                  PANDUAN PERAWATAN
                </span>
                <p className="mt-0.5 text-[#57443c]">{previewItem.careGuide}</p>
              </div>

              {isOwner && (
                <div className="flex items-center justify-between border-t border-[#f3ebe2] pt-3">
                  <span className="text-[11px] font-semibold text-[#7c6d63]">
                    Harga Jual (Owner)
                  </span>
                  <span className="font-serif text-base font-bold text-[#231914]">
                    {formatRupiah(previewItem.price)}
                  </span>
                </div>
              )}
            </div>

            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => {
                  const target = previewItem;
                  setPreviewItem(null);
                  openResiModal(target);
                }}
                className="inline-flex items-center gap-1.5 rounded-lg border border-[#e6dcd1] bg-white px-3.5 py-2 text-xs font-semibold text-[#800a0a] hover:bg-[#fff5f5]"
              >
                <Truck className="h-3.5 w-3.5" />
                <span>Automate Resi</span>
              </button>
              <button
                type="button"
                onClick={() => setPreviewItem(null)}
                className="rounded-lg bg-[#800a0a] px-4 py-2 text-xs font-semibold text-white"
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