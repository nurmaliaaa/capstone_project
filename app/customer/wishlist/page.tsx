"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";
import {
  Search,
  ShoppingBag,
  ChevronDown,
  ChevronRight,
  User,
  ClipboardList,
  LogOut,
  Heart,
  MapPin,
  Mail,
  MessageCircle,
  Package,
  ArrowRight,
  X,
} from "lucide-react";

type WishlistItem = {
  id: string;
  productId: string;
  name: string;
  categoryTag: string;
  materialTone: string;
  sizeLabel: string;
  description: string;
  price: number;
  stockAvailable: boolean;
  imageUrl: string;
  createdAt: string;
};

type SortOption = "newest" | "price_asc" | "price_desc" | "name_asc";

const ADMIN_SESSION_KEY = "levana_admin_session";

function clearStaleAdminSession() {
  if (typeof window === "undefined") return;
  window.localStorage.removeItem(ADMIN_SESSION_KEY);
}

function formatRupiah(amount: number) {
  return `Rp ${Number(amount || 0).toLocaleString("id-ID")}`;
}

function normalizeWishlistRecord(
  raw: Record<string, unknown>,
  fallbackIndex = 0
): WishlistItem {
  const id = String(
    raw.id || raw.product_id || raw.productId || `wish-${fallbackIndex}`
  );
  const productId = String(
    raw.product_id || raw.productId || raw.id || `wish-${fallbackIndex}`
  );
  const name = String(
    raw.product_name || raw.name || "Espresso Klasik"
  );
  const rawVariant = String(raw.variant || raw.variantLabel || "").trim();
  const materialTone = String(
    raw.materialTone ||
      raw.material_tone ||
      (rawVariant ? `100% MICRO-MODAL • ${rawVariant.toUpperCase()}` : "100% MICRO-MODAL • DEEP EARTH TONE")
  );
  const sizeLabel = String(raw.sizeLabel || raw.size_label || "160 × 65 cm");
  const description = String(
    raw.description ||
      "Warna kopi pekat serbaguna yang menjadi fondasi lemari kapsul harian dengan jatuh kain lembut."
  );

  return {
    id,
    productId,
    name,
    categoryTag: String(raw.categoryTag || raw.category_tag || "ESENSIAL NETRAL"),
    materialTone,
    sizeLabel,
    description,
    price: Number(raw.price || 119000),
    stockAvailable:
      raw.stockAvailable === false || raw.stock_available === false
        ? false
        : true,
    imageUrl: String(
      raw.image_url ||
        raw.imageUrl ||
        raw.image ||
        "/images/product-burgundy.png"
    ),
    createdAt: String(
      raw.created_at ||
        raw.createdAt ||
        new Date(Date.now() - fallbackIndex * 60000).toISOString()
    ),
  };
}

export default function CustomerWishlistPage(): React.JSX.Element {
  const router = useRouter();
  const profileRef = useRef<HTMLDivElement | null>(null);

  const [userId, setUserId] = useState<string | null>(null);
  const [fullName, setFullName] = useState<string>("Member Levana");
  const [email, setEmail] = useState<string>("");
  const [avatarUrl, setAvatarUrl] = useState<string>("");
  const [menuOpen, setMenuOpen] = useState<boolean>(false);

  const [items, setItems] = useState<WishlistItem[]>([]);
  const [sortBy, setSortBy] = useState<SortOption>("newest");
  const [loadingWishlist, setLoadingWishlist] = useState<boolean>(true);
  const [cartCount, setCartCount] = useState<number>(0);
  const [activeOrdersCount, setActiveOrdersCount] = useState<number>(0);
  const [actionNotice, setActionNotice] = useState<string | null>(null);

  useEffect(() => {
    function handleOutsideClick(e: MouseEvent) {
      if (profileRef.current && !profileRef.current.contains(e.target as Node)) {
        setMenuOpen(false);
      }
    }
    document.addEventListener("mousedown", handleOutsideClick);
    return () => document.removeEventListener("mousedown", handleOutsideClick);
  }, []);

  const persistWishlistLocal = (
    uid: string | null,
    nextList: WishlistItem[]
  ) => {
    if (typeof window === "undefined") return;
    try {
      const payload = JSON.stringify(nextList);
      if (uid) {
        window.localStorage.setItem(`levana_wishlist_${uid}`, payload);
      }
      window.localStorage.setItem("levana_wishlist", payload);
    } catch {
      // abaikan jika storage penuh
    }
  };

  useEffect(() => {
    let active = true;

    async function loadWishlistPage() {
      const { data: sessionData } = await supabase.auth.getSession();
      const authUser = sessionData?.session?.user;

      if (!authUser) {
        router.replace("/auth");
        return;
      }

      clearStaleAdminSession();

      if (!active) return;
      setUserId(authUser.id);

      const { data: profileRow } = await supabase
        .from("profiles")
        .select("name, email, avatar_url, role")
        .eq("id", authUser.id)
        .maybeSingle();

      const roleVal = String(profileRow?.role || "customer")
        .trim()
        .toLowerCase();
      if (roleVal === "owner" || roleVal === "staff" || roleVal === "admin") {
        router.replace("/admin");
        return;
      }

      const meta = authUser.user_metadata || {};
      if (active) {
        setFullName(
          String(
            profileRow?.name ||
              meta.name ||
              authUser.email?.split("@")[0] ||
              "Member Levana"
          )
        );
        setEmail(String(profileRow?.email || authUser.email || ""));
        if (profileRow?.avatar_url || meta.avatar_url) {
          setAvatarUrl(String(profileRow?.avatar_url || meta.avatar_url));
        }
      }

      const collected: WishlistItem[] = [];
      const seenKeys = new Set<string>();

      const pushUnique = (raw: Record<string, unknown>, idx: number) => {
        const mapped = normalizeWishlistRecord(raw, idx);
        const key = `${mapped.productId}::${mapped.name}::${mapped.materialTone}`;
        if (!seenKeys.has(key)) {
          seenKeys.add(key);
          collected.push(mapped);
        }
      };

      const { data: wishRows } = await supabase
        .from("wishlists")
        .select("*")
        .eq("user_id", authUser.id)
        .order("created_at", { ascending: false });

      if (Array.isArray(wishRows)) {
        wishRows.forEach((row, idx) =>
          pushUnique(row as Record<string, unknown>, idx)
        );
      }

      if (typeof window !== "undefined") {
        const keys = [`levana_wishlist_${authUser.id}`, "levana_wishlist"];
        for (const k of keys) {
          const rawLocal = window.localStorage.getItem(k);
          if (!rawLocal) continue;
          try {
            const parsed = JSON.parse(rawLocal);
            if (Array.isArray(parsed)) {
              parsed.forEach((entry, idx) => {
                if (entry && typeof entry === "object") {
                  pushUnique(entry as Record<string, unknown>, idx);
                }
              });
            }
          } catch {
            // abaikan JSON tidak valid
          }
        }
      }

      if (active) {
        setItems(collected);
        persistWishlistLocal(authUser.id, collected);
      }

      let resolvedCartQty = 0;
      const { data: cartRow } = await supabase
        .from("carts")
        .select("id")
        .eq("user_id", authUser.id)
        .maybeSingle();

      if (cartRow?.id) {
        const { data: cartItems } = await supabase
          .from("cart_items")
          .select("quantity")
          .eq("cart_id", cartRow.id);

        if (Array.isArray(cartItems)) {
          resolvedCartQty = cartItems.reduce(
            (sum, r) => sum + Math.max(1, Number(r.quantity || 1)),
            0
          );
        }
      }

      if (resolvedCartQty === 0 && typeof window !== "undefined") {
        const rawFallbackCart = window.localStorage.getItem(
          "levana_fallback_cart"
        );
        if (rawFallbackCart) {
          try {
            const arr = JSON.parse(rawFallbackCart);
            if (Array.isArray(arr)) {
              resolvedCartQty = arr.reduce(
                (sum, r) =>
                  sum +
                  Math.max(
                    1,
                    Number((r as Record<string, unknown>).quantity || 1)
                  ),
                0
              );
            }
          } catch {
            // abaikan
          }
        }
      }

      if (active) {
        setCartCount(resolvedCartQty);
      }

      const { data: orderRows } = await supabase
        .from("orders")
        .select("id, status")
        .eq("user_id", authUser.id);

      if (Array.isArray(orderRows) && active) {
        const activeCount = orderRows.filter(
          (o) =>
            ![
              "completed",
              "delivered",
              "cancelled",
              "canceled",
              "selesai",
              "batal",
            ].includes(String(o.status || "").trim().toLowerCase())
        ).length;
        setActiveOrdersCount(activeCount);
      }

      if (active) {
        setLoadingWishlist(false);
      }
    }

    loadWishlistPage();
    return () => {
      active = false;
    };
  }, [router]);

  const sortedItems = useMemo(() => {
    const copy = [...items];
    if (sortBy === "price_asc") {
      return copy.sort((a, b) => a.price - b.price);
    }
    if (sortBy === "price_desc") {
      return copy.sort((a, b) => b.price - a.price);
    }
    if (sortBy === "name_asc") {
      return copy.sort((a, b) => a.name.localeCompare(b.name, "id"));
    }
    return copy.sort(
      (a, b) =>
        new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    );
  }, [items, sortBy]);

  const handleToggleRemoveWishlist = async (id: string) => {
    const updated = items.filter((item) => item.id !== id);
    setItems(updated);
    persistWishlistLocal(userId, updated);
    setActionNotice("Item dihapus dari Wishlist Saya.");

    if (userId) {
      await supabase
        .from("wishlists")
        .delete()
        .eq("id", id)
        .eq("user_id", userId);
    }
  };

  const handleAddToCart = async (item: WishlistItem) => {
    const cartEntry = {
      id: item.productId,
      name: item.name,
      variant: item.name,
      spec: `${item.name} • ${item.sizeLabel} • Jahit Tepi Halus`,
      price: item.price,
      imageUrl: item.imageUrl || "/images/product-burgundy.png",
      quantity: 1,
    };

    if (typeof window !== "undefined") {
      try {
        const raw = window.localStorage.getItem("levana_fallback_cart");
        const parsed = raw ? JSON.parse(raw) : [];
        const existing = Array.isArray(parsed) ? parsed : [];
        existing.push(cartEntry);
        window.localStorage.setItem(
          "levana_fallback_cart",
          JSON.stringify(existing)
        );
      } catch {
        // abaikan jika storage penuh
      }
    }

    if (userId) {
      let activeCartId: string | null = null;
      const { data: existingCart } = await supabase
        .from("carts")
        .select("id")
        .eq("user_id", userId)
        .maybeSingle();

      if (existingCart?.id) {
        activeCartId = String(existingCart.id);
      } else {
        const { data: createdCart } = await supabase
          .from("carts")
          .insert({ user_id: userId })
          .select("id")
          .maybeSingle();
        if (createdCart?.id) activeCartId = String(createdCart.id);
      }

      if (activeCartId) {
        const uuidPattern =
          /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
        if (uuidPattern.test(item.productId)) {
          const { data: existingItem } = await supabase
            .from("cart_items")
            .select("id, quantity")
            .eq("cart_id", activeCartId)
            .eq("menu_id", item.productId)
            .maybeSingle();

          if (existingItem?.id) {
            await supabase
              .from("cart_items")
              .update({ quantity: Number(existingItem.quantity || 1) + 1 })
              .eq("id", existingItem.id);
          } else {
            await supabase.from("cart_items").insert({
              cart_id: activeCartId,
              menu_id: item.productId,
              quantity: 1,
            });
          }
        }
      }
    }

    setCartCount((prev) => prev + 1);
    setActionNotice(`"${item.name}" berhasil dimasukkan ke keranjang.`);
  };

  const handleLogout = async () => {
    setMenuOpen(false);
    clearStaleAdminSession();
    await supabase.auth.signOut();
    router.push("/auth");
    router.refresh();
  };

  const firstName =
    fullName.trim().split(/\s+/)[0] ||
    (email ? email.split("@")[0] : "Member");

  const initials =
    fullName
      .trim()
      .split(/\s+/)
      .slice(0, 2)
      .map((part) => part.charAt(0).toUpperCase())
      .join("") || "AS";

  return (
    <div className="min-h-screen bg-[#f7f1ea] text-[#241712]">
      {/* Top Announcement Bar */}
      <div className="bg-[#7a1212] px-4 py-1.5 text-center text-[10px] font-semibold tracking-wider text-[#fdf7f2] uppercase">
        PENGIRIMAN CEPAT SE-INDONESIA • DISKON 10% ORDER PERTAMA: KODE
        &lsquo;HELLOMINI&rsquo;
      </div>

      {/* Navbar */}
      <header className="sticky top-0 z-30 border-b border-[#e8ddd0] bg-[#fbf7f2]/95 backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3 sm:px-6">
          <Link href="/customer/dashboard" className="leading-none">
            <span className="font-serif text-lg font-bold tracking-wide text-[#7a1212]">
              LEVANA
            </span>
            <span className="ml-1 text-[10px] font-semibold tracking-widest text-[#8c776b] uppercase">
              - STUDIO
            </span>
          </Link>

          <nav className="hidden items-center gap-6 text-[11px] font-semibold tracking-wider text-[#523f36] uppercase md:flex">
            <Link href="/customer/dashboard" className="hover:text-[#7a1212]">
              BERANDA
            </Link>
            <Link href="/shop" className="hover:text-[#7a1212]">
              BELANJA
            </Link>
            <Link href="/style" className="hover:text-[#7a1212]">
              INSPIRASI GAYA
            </Link>
            <Link href="/guide" className="hover:text-[#7a1212]">
              PANDUAN
            </Link>
            <Link href="/about" className="hover:text-[#7a1212]">
              TENTANG KAMI
            </Link>
          </nav>

          <div
            ref={profileRef}
            className="relative flex items-center gap-2.5 text-[#46342c]"
          >
            <Link
              href="/shop"
              aria-label="Cari produk"
              className="rounded-full p-1.5 hover:bg-[#efe5d8]"
            >
              <Search className="h-4 w-4" />
            </Link>

            <Link
              href="/customer/cart"
              aria-label="Keranjang belanja"
              className="relative rounded-full p-1.5 hover:bg-[#efe5d8]"
            >
              <ShoppingBag className="h-4 w-4" />
              <span className="absolute -top-0.5 -right-0.5 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-[#7a1212] px-1 text-[9px] font-bold text-white">
                {cartCount}
              </span>
            </Link>

            <button
              type="button"
              onClick={() => setMenuOpen((prev) => !prev)}
              aria-expanded={menuOpen}
              className="inline-flex items-center gap-2 rounded-full border border-[#dfd2c3] bg-white py-1 pr-2.5 pl-1.5 text-left hover:border-[#7a1212]"
            >
              {avatarUrl ? (
                <img
                  src={avatarUrl}
                  alt={fullName}
                  className="h-6 w-6 rounded-full object-cover"
                />
              ) : (
                <span className="flex h-6 w-6 items-center justify-center rounded-full bg-[#7a1212] text-[10px] font-bold text-white">
                  {initials}
                </span>
              )}
              <span className="hidden leading-tight sm:block">
                <span className="block text-[10px] font-bold text-[#241712]">
                  Hi, {firstName}
                </span>
                <span className="block text-[9px] text-[#8c776b]">
                  Member Levana
                </span>
              </span>
              <ChevronDown
                className={`h-3 w-3 text-[#7c6a60] transition-transform ${
                  menuOpen ? "rotate-180" : ""
                }`}
              />
            </button>

            {menuOpen && (
              <div className="absolute top-full right-0 z-40 mt-2 w-60 overflow-hidden rounded-2xl border border-[#e7dcd0] bg-white shadow-lg">
                <div className="border-b border-[#f0e6da] px-4 py-3">
                  <p className="truncate text-xs font-bold text-[#241712]">
                    {fullName}
                  </p>
                  <p className="mt-0.5 truncate text-[11px] text-[#8c776b]">
                    {email || "member@levanastudio.id"}
                  </p>
                </div>

                <div className="divide-y divide-[#f5ede3] text-xs">
                  <Link
                    href="/customer/profile"
                    onClick={() => setMenuOpen(false)}
                    className="flex items-center gap-3 px-4 py-2.5 text-[#3b2a22] transition hover:bg-[#fbf7f2]"
                  >
                    <User className="h-4 w-4 text-[#7a1212]" />
                    <span>Profil Saya</span>
                  </Link>

                  <Link
                    href="/customer/orders"
                    onClick={() => setMenuOpen(false)}
                    className="flex items-center gap-3 px-4 py-2.5 text-[#3b2a22] transition hover:bg-[#fbf7f2]"
                  >
                    <ClipboardList className="h-4 w-4 text-[#7a1212]" />
                    <span>Pesanan Saya</span>
                  </Link>

                  <button
                    type="button"
                    onClick={handleLogout}
                    className="flex w-full items-center gap-3 px-4 py-2.5 text-left font-semibold text-[#7a1212] transition hover:bg-[#fff8f8]"
                  >
                    <LogOut className="h-4 w-4 text-[#7a1212]" />
                    <span>Log Out</span>
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="mx-auto max-w-6xl px-4 py-6 pb-14 sm:px-6">
        <div className="flex items-center gap-1.5 text-[9px] font-bold tracking-wider text-[#8c776b] uppercase">
          <Link href="/customer/dashboard" className="hover:text-[#7a1212]">
            BERANDA
          </Link>
          <span>/</span>
          <Link href="/customer/profile" className="hover:text-[#7a1212]">
            AKUN SAYA
          </Link>
          <span>/</span>
          <span className="text-[#7a1212]">PROFIL &amp; ALAMAT</span>
        </div>

        {actionNotice && (
          <div className="mt-4 flex items-center justify-between rounded-xl border border-emerald-200 bg-[#e8f3ec] px-4 py-2.5 text-xs text-emerald-900">
            <span>{actionNotice}</span>
            <div className="flex items-center gap-3">
              <Link
                href="/customer/cart"
                className="font-bold underline hover:text-emerald-950"
              >
                Lihat Keranjang
              </Link>
              <button
                type="button"
                onClick={() => setActionNotice(null)}
                className="text-emerald-800 hover:text-emerald-950"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        )}

        <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* Sidebar Kiri */}
          <aside className="space-y-4 lg:col-span-3">
            <div className="rounded-xl border border-[#e7dcd0] bg-white p-4">
              <div className="flex items-center gap-3">
                {avatarUrl ? (
                  <img
                    src={avatarUrl}
                    alt={fullName}
                    className="h-11 w-11 shrink-0 rounded-lg object-cover"
                  />
                ) : (
                  <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-[#f3e6e6] font-serif text-sm font-bold text-[#7a1212]">
                    {initials}
                  </div>
                )}
                <div className="min-w-0">
                  <p className="truncate font-serif text-sm font-bold text-[#241712]">
                    {fullName}
                  </p>
                  <p className="truncate text-[10px] text-[#8c776b]">
                    {email}
                  </p>
                  <span className="mt-1 inline-block rounded bg-[#f4ede4] px-2 py-0.5 text-[8px] font-bold tracking-wider text-[#6b584e] uppercase">
                    SILVER TIER MEMBER
                  </span>
                </div>
              </div>
            </div>

            <div className="rounded-xl border border-[#e7dcd0] bg-white p-2 text-xs">
              <Link
                href="/customer/profile"
                className="flex items-center justify-between rounded-lg px-3.5 py-2.5 text-[11px] font-medium text-[#523f36] hover:bg-[#f7f1ea]"
              >
                <span className="flex items-center gap-2.5">
                  <User className="h-3.5 w-3.5 text-[#7c6a60]" />
                  <span>Akun Saya</span>
                </span>
                <ChevronRight className="h-3.5 w-3.5 text-[#9c8a7e]" />
              </Link>

              <Link
                href="/customer/orders"
                className="mt-1 flex items-center justify-between rounded-lg px-3.5 py-2.5 text-[11px] font-medium text-[#523f36] hover:bg-[#f7f1ea]"
              >
                <span className="flex items-center gap-2.5">
                  <ClipboardList className="h-3.5 w-3.5 text-[#7c6a60]" />
                  <span>Pesanan Saya</span>
                </span>
                <span className="rounded bg-[#f3ebe1] px-2 py-0.5 text-[9px] font-bold text-[#6b584e]">
                  {activeOrdersCount} AKTIF
                </span>
              </Link>

              <Link
                href="/customer/wishlist"
                className="mt-1 flex items-center justify-between rounded-lg bg-[#7a1212] px-3.5 py-2.5 text-[11px] font-bold text-white"
              >
                <span className="flex items-center gap-2.5">
                  <Heart className="h-3.5 w-3.5 fill-white text-white" />
                  <span>Wishlist</span>
                </span>
                <span className="rounded bg-white/20 px-2 py-0.5 text-[9px] font-bold text-white">
                  {items.length}
                </span>
              </Link>
            </div>
          </aside>

          {/* Kolom Kanan: Wishlist Saya */}
          <div className="lg:col-span-9">
            <section className="rounded-xl border border-[#e7dcd0] bg-white p-6">
              {/* Top Heading & Sort Dropdown */}
              <div className="flex flex-wrap items-center justify-between gap-3 pb-5">
                <div className="flex items-center gap-2.5">
                  <Heart className="h-5 w-5 fill-[#7a1212] text-[#7a1212]" />
                  <h1 className="font-serif text-2xl font-bold text-[#241712]">
                    Wishlist Saya
                  </h1>
                  <span className="font-serif text-sm font-semibold text-[#7c6a60]">
                    ({items.length})
                  </span>
                </div>

                <div className="flex items-center gap-2 rounded-lg border border-[#e7dcd0] bg-[#fbf7f2] px-3 py-1.5 text-[10px]">
                  <span className="font-bold tracking-wider text-[#8c776b] uppercase">
                    URUTKAN:
                  </span>
                  <select
                    value={sortBy}
                    onChange={(e) => setSortBy(e.target.value as SortOption)}
                    aria-label="Urutkan wishlist"
                    className="bg-transparent font-bold text-[#241712] outline-none"
                  >
                    <option value="newest">Terbaru Ditambahkan</option>
                    <option value="price_asc">Harga Terendah</option>
                    <option value="price_desc">Harga Tertinggi</option>
                    <option value="name_asc">Nama A–Z</option>
                  </select>
                </div>
              </div>

              {loadingWishlist ? (
                <div className="py-12 text-center text-xs text-[#7c6a60]">
                  Memuat daftar wishlist...
                </div>
              ) : sortedItems.length === 0 ? (
                <div className="py-12 text-center">
                  <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-[#f7f1ea] text-[#7a1212]">
                    <Heart className="h-5 w-5" />
                  </div>
                  <h2 className="mt-3 font-serif text-lg font-bold text-[#241712]">
                    Wishlist Masih Kosong
                  </h2>
                  <p className="mx-auto mt-1 max-w-sm text-xs text-[#7c6a60]">
                    Kamu belum menyimpan produk favorit apa pun. Mulai
                    jelajahi koleksi Mini Pashmina Micro-Modal kami.
                  </p>
                  <div className="mt-5">
                    <Link
                      href="/shop"
                      className="inline-flex items-center gap-2 rounded-full bg-[#7a1212] px-5 py-2.5 text-[10px] font-bold tracking-wider text-white uppercase hover:bg-[#5e0d0d]"
                    >
                      <span>JELAJAHI PRODUK</span>
                      <ArrowRight className="h-3.5 w-3.5" />
                    </Link>
                  </div>
                </div>
              ) : (
                <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
                  {sortedItems.map((item) => (
                    <article
                      key={item.id}
                      className="flex flex-col justify-between rounded-xl border border-[#ebe2d6] bg-white p-3 transition hover:border-[#d6c5b3]"
                    >
                      <div>
                        {/* Photo Container */}
                        <div className="relative aspect-[3/4] w-full overflow-hidden rounded-lg bg-[#efe6db]">
                          <Link
                            href={`/product/${encodeURIComponent(
                              item.productId
                            )}`}
                            className="block h-full w-full"
                          >
                            {item.imageUrl ? (
                              <img
                                src={item.imageUrl}
                                alt={item.name}
                                className="h-full w-full object-cover transition duration-300 hover:scale-[1.02]"
                              />
                            ) : (
                              <div className="flex h-full w-full items-center justify-center text-[#9c8a7e]">
                                <Package className="h-8 w-8" />
                              </div>
                            )}
                          </Link>

                          <span className="pointer-events-none absolute top-2.5 left-2.5 rounded bg-white/95 px-2 py-0.5 text-[8px] font-bold tracking-wider text-[#241712] uppercase shadow-xs">
                            {item.categoryTag}
                          </span>

                          <button
                            type="button"
                            onClick={() => handleToggleRemoveWishlist(item.id)}
                            aria-label={`Hapus ${item.name} dari wishlist`}
                            title="Hapus dari wishlist"
                            className="absolute top-2.5 right-2.5 flex h-7 w-7 items-center justify-center rounded-full bg-white/95 text-[#7a1212] shadow-xs transition hover:bg-white"
                          >
                            <Heart className="h-3.5 w-3.5 fill-[#7a1212] text-[#7a1212]" />
                          </button>

                          <span className="pointer-events-none absolute right-2.5 bottom-2.5 rounded bg-[#241712]/80 px-2 py-0.5 text-[9px] font-semibold text-white">
                            {item.sizeLabel}
                          </span>
                        </div>

                        {/* Metadata & Title */}
                        <div className="mt-3">
                          <p className="truncate text-[8px] font-bold tracking-wider text-[#8c776b] uppercase">
                            {item.materialTone}
                          </p>
                          <Link
                            href={`/product/${encodeURIComponent(
                              item.productId
                            )}`}
                            className="mt-0.5 block font-serif text-base font-bold text-[#241712] hover:text-[#7a1212]"
                          >
                            {item.name}
                          </Link>
                          <p className="mt-1 line-clamp-2 text-[11px] leading-relaxed text-[#7c6a60]">
                            {item.description}
                          </p>
                        </div>
                      </div>

                      {/* Price, Stock & CTA */}
                      <div className="mt-3 pt-1">
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-serif text-sm font-bold text-[#7a1212]">
                            {formatRupiah(item.price)}
                          </span>
                          <span
                            className={`rounded px-2 py-0.5 text-[9px] font-semibold ${
                              item.stockAvailable
                                ? "bg-[#e8f3ec] text-emerald-800"
                                : "bg-[#f3ebe1] text-[#7c6a60]"
                            }`}
                          >
                            {item.stockAvailable ? "Stok Tersedia" : "Habis"}
                          </span>
                        </div>

                        <button
                          type="button"
                          disabled={!item.stockAvailable}
                          onClick={() => handleAddToCart(item)}
                          className="mt-3 flex h-9 w-full items-center justify-center gap-1.5 rounded-lg bg-[#7a1212] px-3 text-[10px] font-bold tracking-wider text-white uppercase transition hover:bg-[#5e0d0d] disabled:opacity-50"
                        >
                          <ShoppingBag className="h-3 w-3" />
                          <span>+ MASUKKAN KERANJANG</span>
                        </button>
                      </div>
                    </article>
                  ))}
                </div>
              )}
            </section>
          </div>
        </div>
      </main>

      {/* Footer */}
      <footer className="border-t border-[#e7dcd0] bg-white pt-10 pb-6 text-xs text-[#6b584e]">
        <div className="mx-auto grid max-w-6xl grid-cols-1 gap-8 px-4 sm:px-6 md:grid-cols-12">
          <div className="space-y-2.5 md:col-span-4">
            <p className="font-serif text-lg font-bold text-[#241712]">
              Levana Studio
            </p>
            <p className="text-[9px] font-semibold tracking-wider text-[#8c776b] uppercase">
              COMPLETE YOUR LOOK • LEVANA STUDIO
            </p>
            <p className="text-[11px] leading-relaxed">
              Koleksi esensial hijab micro-modal ultra-ringan dengan kurasi
              siluet presisi untuk keanggunan praktis dan kenyamanan aktif
              harian mahasiswi.
            </p>
            <div className="space-y-1 pt-1 text-[11px]">
              <p className="flex items-center gap-1.5">
                <MapPin className="h-3.5 w-3.5 text-[#7a1212]" />
                <span>Studio Jakarta Selatan, DKI Jakarta, Indonesia</span>
              </p>
              <p className="flex items-center gap-1.5">
                <Mail className="h-3.5 w-3.5 text-[#7a1212]" />
                <span>hello@levanastudio.id</span>
              </p>
              <p className="flex items-center gap-1.5">
                <MessageCircle className="h-3.5 w-3.5 text-[#7a1212]" />
                <span>WhatsApp Concierge: +62 812-8900-1190</span>
              </p>
            </div>
          </div>

          <div className="space-y-2 text-[11px] md:col-span-2">
            <p className="text-[10px] font-bold tracking-wider text-[#241712] uppercase">
              BELANJA
            </p>
            <ul className="space-y-1.5">
              <li>
                <Link href="/shop" className="hover:text-[#7a1212]">
                  Mini Pashmina (160×65 cm)
                </Link>
              </li>
              <li>
                <Link href="/shop" className="hover:text-[#7a1212]">
                  Katalog Lengkap
                </Link>
              </li>
              <li>
                <Link href="/guide" className="hover:text-[#7a1212]">
                  Panduan Bahan Micro-Modal
                </Link>
              </li>
              <li>
                <Link href="/shop" className="hover:text-[#7a1212]">
                  Cek Ketersediaan Varian
                </Link>
              </li>
            </ul>
          </div>

          <div className="space-y-2 text-[11px] md:col-span-2">
            <p className="text-[10px] font-bold tracking-wider text-[#241712] uppercase">
              GAYA &amp; KOMUNITAS
            </p>
            <ul className="space-y-1.5">
              <li>
                <Link href="/style" className="hover:text-[#7a1212]">
                  Inspirasi Gaya Kuliah
                </Link>
              </li>
              <li>
                <Link href="/style-ai" className="hover:text-[#7a1212]">
                  Panduan Padu-Padan
                </Link>
              </li>
              <li>
                <Link href="/style" className="hover:text-[#7a1212]">
                  Lookbook Kampus &amp; Kafe
                </Link>
              </li>
              <li>
                <Link href="/style-ai" className="hover:text-[#7a1212]">
                  Komunitas #LevanaInStyle
                </Link>
              </li>
            </ul>
          </div>

          <div className="space-y-2 text-[11px] md:col-span-2">
            <p className="text-[10px] font-bold tracking-wider text-[#241712] uppercase">
              PANDUAN &amp; BANTUAN
            </p>
            <ul className="space-y-1.5">
              <li>
                <Link href="/guide" className="hover:text-[#7a1212]">
                  Panduan Perawatan Kain
                </Link>
              </li>
              <li>
                <Link href="/guide" className="hover:text-[#7a1212]">
                  Kebijakan Ongkos Kirim
                </Link>
              </li>
              <li>
                <Link href="/guide" className="hover:text-[#7a1212]">
                  FAQ &amp; Pertanyaan Umum
                </Link>
              </li>
              <li>
                <Link href="/about" className="hover:text-[#7a1212]">
                  Garansi 7 Hari Tukar Warna
                </Link>
              </li>
            </ul>
          </div>

          <div className="space-y-2 text-[11px] md:col-span-2">
            <p className="text-[10px] font-bold tracking-wider text-[#241712] uppercase">
              AKUN &amp; TENTANG
            </p>
            <ul className="space-y-1.5">
              <li>
                <Link href="/about" className="hover:text-[#7a1212]">
                  Cerita Brand
                </Link>
              </li>
              <li>
                <Link href="/about" className="hover:text-[#7a1212]">
                  Nilai &amp; Komitmen Studio
                </Link>
              </li>
              <li>
                <Link href="/auth" className="hover:text-[#7a1212]">
                  Masuk / Daftar Akun
                </Link>
              </li>
              <li>
                <Link href="/customer/orders" className="hover:text-[#7a1212]">
                  Status Pesanan
                </Link>
              </li>
            </ul>
          </div>
        </div>

        <div className="mx-auto mt-8 flex max-w-6xl flex-col items-center justify-between gap-3 border-t border-[#f0e6da] px-4 pt-4 text-[10px] text-[#8c776b] sm:flex-row sm:px-6">
          <p>
            © 2025 Levana Studio. Hak Cipta Dilindungi. Dibuat dengan bangga di
            Jakarta.
          </p>
          <div className="flex flex-wrap items-center gap-1.5">
            {["BCA", "MANDIRI", "QRIS", "GOPAY", "JNE", "SICEPAT"].map(
              (badge) => (
                <span
                  key={badge}
                  className="rounded border border-[#e7dcd0] bg-[#fbf7f2] px-2 py-0.5 text-[9px] font-bold text-[#523f36]"
                >
                  {badge}
                </span>
              )
            )}
          </div>
          <div className="flex items-center gap-3 uppercase">
            <Link href="/guide" className="hover:text-[#7a1212]">
              KEBIJAKAN PRIVASI
            </Link>
            <span>•</span>
            <Link href="/guide" className="hover:text-[#7a1212]">
              SYARAT &amp; KETENTUAN
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}