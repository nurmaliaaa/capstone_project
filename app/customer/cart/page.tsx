"use client";

import React, { Suspense, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";
import {
  ChevronDown,
  User,
  ClipboardList,
  LogOut,
  ShoppingBag,
  Search,
  Minus,
  Plus,
  Trash2,
  ArrowRight,
  ArrowLeft,
  MapPin,
  Mail,
  MessageCircle,
  ShieldCheck,
  Heart,
  Tag,
  X,
} from "lucide-react";

type CartItemRow = {
  id: string;
  cartItemId?: string;
  menuId?: string | null;
  name: string;
  variant: string;
  specText: string;
  price: number;
  compareAtPrice?: number;
  badgeLabel?: string;
  quantity: number;
  imageUrl: string;
  selected: boolean;
};

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

function isValidUuid(val: unknown): val is string {
  return typeof val === "string" && UUID_REGEX.test(val.trim());
}

function formatRupiah(amount: number) {
  return `Rp ${Number(amount || 0).toLocaleString("id-ID")}`;
}

function mergeCartItems(rawItems: Record<string, unknown>[]): CartItemRow[] {
  const merged = new Map<string, CartItemRow>();

  rawItems.forEach((raw, idx) => {
    const rawMenuId = isValidUuid(raw.menu_id)
      ? String(raw.menu_id)
      : isValidUuid(raw.product_id)
      ? String(raw.product_id)
      : isValidUuid(raw.id)
      ? String(raw.id)
      : null;

    const id = String(
      raw.id || raw.product_id || raw.menu_id || `cart-item-${idx}`
    );
    const variant = String(raw.variant || raw.shade_name || "Burgundy Elegan");
    const mergeKey = `${rawMenuId || id}::${variant}`;
    const qty = Math.max(1, Number(raw.quantity || 1));
    const price = Number(raw.price ?? 119000);
    const compareAtPrice =
      raw.compareAtPrice !== undefined
        ? Number(raw.compareAtPrice)
        : raw.compare_at_price !== undefined
        ? Number(raw.compare_at_price)
        : 145000;
    const name = String(raw.name || "Mini Pashmina 100% Micro-Modal");
    const specText = String(
      raw.spec || `${variant} • 160 × 65 cm`
    );
    const imageUrl = String(
      raw.imageUrl || raw.image_url || "/images/product-burgundy.png"
    );
    const badgeLabel = raw.badgeLabel
      ? String(raw.badgeLabel)
      : idx === 0
      ? "Signature"
      : "Best Pick";
    const cartItemId = isValidUuid(raw.cartItemId)
      ? String(raw.cartItemId)
      : isValidUuid(raw.cart_item_id)
      ? String(raw.cart_item_id)
      : undefined;

    const existing = merged.get(mergeKey);
    if (existing) {
      existing.quantity += qty;
      if (!existing.cartItemId && cartItemId) {
        existing.cartItemId = cartItemId;
      }
      if (!existing.menuId && rawMenuId) {
        existing.menuId = rawMenuId;
      }
    } else {
      merged.set(mergeKey, {
        id,
        cartItemId,
        menuId: rawMenuId,
        name,
        variant,
        specText,
        price,
        compareAtPrice,
        badgeLabel,
        quantity: qty,
        imageUrl,
        selected: raw.selected === false ? false : true,
      });
    }
  });

  return Array.from(merged.values());
}

function CustomerCartInner(): React.JSX.Element {
  const router = useRouter();

  const [loading, setLoading] = useState<boolean>(true);
  const [userId, setUserId] = useState<string>("");
  const [cartId, setCartId] = useState<string | null>(null);
  const [fullName, setFullName] = useState<string>("Member Levana");
  const [email, setEmail] = useState<string>("");
  const [avatarUrl, setAvatarUrl] = useState<string>("");
  const [menuOpen, setMenuOpen] = useState<boolean>(false);
  const profileRef = useRef<HTMLDivElement | null>(null);

  const [items, setItems] = useState<CartItemRow[]>([]);
  const [voucherInput, setVoucherInput] = useState<string>("HELLOMINI");
  const [appliedVoucher, setAppliedVoucher] = useState<string>("HELLOMINI");
  const [voucherNotice, setVoucherNotice] = useState<string | null>(null);
  const [wishlistNotice, setWishlistNotice] = useState<string | null>(null);

  useEffect(() => {
    function handleOutsideClick(e: MouseEvent) {
      if (profileRef.current && !profileRef.current.contains(e.target as Node)) {
        setMenuOpen(false);
      }
    }
    document.addEventListener("mousedown", handleOutsideClick);
    return () => document.removeEventListener("mousedown", handleOutsideClick);
  }, []);

  const persistLocalCart = (nextList: CartItemRow[]) => {
    if (typeof window !== "undefined") {
      window.localStorage.setItem(
        "levana_fallback_cart",
        JSON.stringify(nextList)
      );
    }
  };

  const ensureCartRow = async (uid: string): Promise<string | null> => {
    if (cartId) return cartId;

    const { data: existingCart } = await supabase
      .from("carts")
      .select("id")
      .eq("user_id", uid)
      .maybeSingle();

    if (existingCart?.id) {
      setCartId(String(existingCart.id));
      return String(existingCart.id);
    }

    const { data: createdCart } = await supabase
      .from("carts")
      .insert({ user_id: uid })
      .select("id")
      .maybeSingle();

    if (createdCart?.id) {
      setCartId(String(createdCart.id));
      return String(createdCart.id);
    }

    return null;
  };

  const syncCartItemQuantityToDb = async (
    uid: string,
    item: CartItemRow,
    newQty: number
  ) => {
    const activeCartId = await ensureCartRow(uid);
    if (!activeCartId) return;

    if (item.cartItemId) {
      await supabase
        .from("cart_items")
        .update({ quantity: newQty })
        .eq("id", item.cartItemId)
        .eq("cart_id", activeCartId);
      return;
    }

    if (item.menuId) {
      const { data: existingItem } = await supabase
        .from("cart_items")
        .select("id")
        .eq("cart_id", activeCartId)
        .eq("menu_id", item.menuId)
        .maybeSingle();

      if (existingItem?.id) {
        await supabase
          .from("cart_items")
          .update({ quantity: newQty })
          .eq("id", existingItem.id);
      } else {
        const { data: inserted } = await supabase
          .from("cart_items")
          .insert({
            cart_id: activeCartId,
            menu_id: item.menuId,
            quantity: newQty,
          })
          .select("id")
          .maybeSingle();

        if (inserted?.id) {
          setItems((prev) =>
            prev.map((row) =>
              row.id === item.id && row.variant === item.variant
                ? { ...row, cartItemId: String(inserted.id) }
                : row
            )
          );
        }
      }
    }
  };

  useEffect(() => {
    let active = true;

    async function loadCart() {
      const { data: sessionData } = await supabase.auth.getSession();
      const authUser = sessionData?.session?.user;

      if (!authUser) {
        router.replace("/auth");
        return;
      }

      if (!active) return;
      setUserId(authUser.id);

      const { data: profileRow } = await supabase
        .from("profiles")
        .select("name, email, avatar_url, role")
        .eq("id", authUser.id)
        .maybeSingle();

      if (profileRow?.role === "owner" || profileRow?.role === "staff") {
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

      const collected: Record<string, unknown>[] = [];

      if (typeof window !== "undefined") {
        const rawFallback = window.localStorage.getItem("levana_fallback_cart");
        if (rawFallback) {
          try {
            const parsed = JSON.parse(rawFallback);
            if (Array.isArray(parsed)) {
              for (const row of parsed) {
                collected.push(row as Record<string, unknown>);
              }
            }
          } catch {
            // abaikan jika format JSON tidak valid
          }
        }
      }

      const { data: cartRow } = await supabase
        .from("carts")
        .select("id")
        .eq("user_id", authUser.id)
        .maybeSingle();

      if (cartRow?.id) {
        if (active) setCartId(String(cartRow.id));

        const { data: dbItems } = await supabase
          .from("cart_items")
          .select("id, cart_id, menu_id, quantity, created_at")
          .eq("cart_id", cartRow.id)
          .order("created_at", { ascending: true });

        if (Array.isArray(dbItems) && dbItems.length > 0) {
          for (const dbRow of dbItems) {
            collected.push({
              id: String(dbRow.menu_id || dbRow.id),
              cartItemId: String(dbRow.id),
              menu_id: dbRow.menu_id ? String(dbRow.menu_id) : null,
              quantity: Number(dbRow.quantity || 1),
            });
          }
        }
      }

      const mergedList = mergeCartItems(collected);
      if (active) {
        setItems(mergedList);
        persistLocalCart(mergedList);
        setLoading(false);
      }
    }

    loadCart();
    return () => {
      active = false;
    };
  }, [router]);

  const allSelected = items.length > 0 && items.every((it) => it.selected);

  const handleToggleSelectAll = () => {
    const nextVal = !allSelected;
    const updated = items.map((it) => ({ ...it, selected: nextVal }));
    setItems(updated);
    persistLocalCart(updated);
  };

  const handleToggleItemSelect = (index: number) => {
    const updated = items.map((it, i) =>
      i === index ? { ...it, selected: !it.selected } : it
    );
    setItems(updated);
    persistLocalCart(updated);
  };

  const handleUpdateQty = async (index: number, delta: number) => {
    const current = items[index];
    if (!current) return;

    const nextQty = Math.max(1, current.quantity + delta);
    if (nextQty === current.quantity) return;

    const updated = items.map((row, i) =>
      i === index ? { ...row, quantity: nextQty } : row
    );
    setItems(updated);
    persistLocalCart(updated);

    if (userId) {
      await syncCartItemQuantityToDb(
        userId,
        { ...current, quantity: nextQty },
        nextQty
      );
    }
  };

  const handleRemoveItem = async (index: number) => {
    const target = items[index];
    const updated = items.filter((_, i) => i !== index);
    setItems(updated);
    persistLocalCart(updated);

    if (!target || !userId) return;

    const activeCartId = cartId || (await ensureCartRow(userId));
    if (!activeCartId) return;

    if (target.cartItemId) {
      await supabase
        .from("cart_items")
        .delete()
        .eq("id", target.cartItemId)
        .eq("cart_id", activeCartId);
    } else if (target.menuId) {
      await supabase
        .from("cart_items")
        .delete()
        .eq("cart_id", activeCartId)
        .eq("menu_id", target.menuId);
    }
  };

  const handleApplyVoucher = () => {
    const clean = voucherInput.trim().toUpperCase();
    if (!clean) {
      setAppliedVoucher("");
      setVoucherNotice("Kode voucher dikosongkan.");
      return;
    }
    if (clean === "HELLOMINI" || clean === "LEVANA10") {
      setVoucherInput(clean);
      setAppliedVoucher(clean);
      setVoucherNotice(null);
    } else {
      setAppliedVoucher("");
      setVoucherNotice(
        "Kode voucher tidak dikenali. Coba gunakan 'HELLOMINI' untuk potongan 10%."
      );
    }
  };

  const handleSaveAllToWishlist = () => {
    const targetItems = items.filter((it) => it.selected);
    const listToSave = targetItems.length > 0 ? targetItems : items;
    if (listToSave.length === 0) return;

    if (typeof window !== "undefined") {
      try {
        const key = userId ? `levana_wishlist_${userId}` : "levana_wishlist";
        const existingRaw = window.localStorage.getItem(key);
        const existing = existingRaw ? JSON.parse(existingRaw) : [];
        const base = Array.isArray(existing) ? existing : [];
        const merged = [...listToSave, ...base];
        window.localStorage.setItem(key, JSON.stringify(merged));
      } catch {
        // abaikan jika storage penuh
      }
    }
    setWishlistNotice(
      `${listToSave.length} item berhasil disimpan ke Wishlist.`
    );
  };

  const handleProceedCheckout = () => {
    const selectedItems = items.filter((it) => it.selected);
    const listToCheckout = selectedItems.length > 0 ? selectedItems : items;
    if (typeof window !== "undefined") {
      window.localStorage.setItem(
        "levana_fallback_cart",
        JSON.stringify(listToCheckout)
      );
      if (appliedVoucher) {
        window.localStorage.setItem("levana_active_voucher", appliedVoucher);
      }
    }
    router.push("/customer/checkout");
  };

  const handleLogout = async () => {
    setMenuOpen(false);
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
      .join("") || "NI";

  const selectedItems = items.filter((it) => it.selected);
  const activeSummaryItems = selectedItems.length > 0 ? selectedItems : items;

  const headerCartQty = items.reduce((sum, item) => sum + item.quantity, 0);
  const selectedQty = activeSummaryItems.reduce(
    (sum, item) => sum + item.quantity,
    0
  );
  const subtotal = activeSummaryItems.reduce(
    (sum, item) => sum + item.price * item.quantity,
    0
  );
  const discountAmount = appliedVoucher ? Math.round(subtotal * 0.1) : 0;
  const totalPayment = Math.max(0, subtotal - discountAmount);

  return (
    <div className="min-h-screen bg-[#f7f1ea] text-[#241712]">
      {/* Top Announcement Bar */}
      <div className="bg-[#7a1212] px-4 py-1.5 text-center text-[10px] font-semibold tracking-wider text-[#fdf7f2] uppercase">
        PENGIRIMAN CEPAT SE-INDONESIA • DISKON 10% ORDER PERTAMA: KODE
        &lsquo;HELLOMINI&rsquo;
      </div>

      {/* Header */}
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
              <Search className="h-4 w-4 text-[#241712]" />
            </Link>

            <Link
              href="/customer/cart"
              aria-label="Keranjang belanja"
              className="relative rounded-full p-1.5 hover:bg-[#efe5d8]"
            >
              <ShoppingBag className="h-4 w-4 text-[#241712]" />
              <span className="absolute -top-0.5 -right-0.5 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-[#7a1212] px-1 text-[9px] font-bold text-white">
                {headerCartQty}
              </span>
            </Link>

            <button
              type="button"
              onClick={() => setMenuOpen((prev) => !prev)}
              aria-expanded={menuOpen}
              className="inline-flex items-center gap-2.5 rounded-full border border-[#dfd2c3] bg-white py-1 pr-3 pl-1.5 text-left transition hover:border-[#7a1212]"
            >
              {avatarUrl ? (
                <img
                  src={avatarUrl}
                  alt={fullName}
                  className="h-7 w-7 rounded-full object-cover"
                />
              ) : (
                <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#7a1212] text-[10px] font-bold tracking-wide text-white">
                  {initials}
                </span>
              )}
              <span className="hidden leading-tight sm:block">
                <span className="block text-[11px] font-bold text-[#241712]">
                  Hi, {firstName}
                </span>
                <span className="block text-[10px] text-[#8c776b]">
                  Member Levana
                </span>
              </span>
              <ChevronDown
                className={`h-3.5 w-3.5 text-[#523f36] transition-transform ${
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

      <main className="mx-auto max-w-6xl px-4 py-6 pb-14 sm:px-6">
        {/* Breadcrumb */}
        <div className="flex items-center gap-1.5 text-[10px] font-semibold tracking-wider text-[#8c776b] uppercase">
          <Link href="/customer/dashboard" className="hover:text-[#7a1212]">
            BERANDA
          </Link>
          <span>/</span>
          <Link href="/shop" className="hover:text-[#7a1212]">
            BELANJA
          </Link>
          <span>/</span>
          <span className="font-bold text-[#7a1212]">KERANJANG BELANJA</span>
        </div>

        {/* Title & Security Badge */}
        <div className="mt-3 flex flex-col justify-between gap-2 sm:flex-row sm:items-end">
          <div>
            <div className="flex items-center gap-2.5">
              <h1 className="font-serif text-3xl font-bold text-[#241712]">
                Keranjang Belanja
              </h1>
              <span className="rounded bg-[#f3e6dc] px-2 py-0.5 text-[10px] font-bold text-[#7a1212]">
                {items.length} Item
              </span>
            </div>
            <p className="mt-1 text-xs text-[#6b584e]">
              Periksa kembali pilihan warna dan jumlah pesananmu sebelum
              melanjutkan ke tahap pembayaran.
            </p>
          </div>

          <p className="inline-flex items-center gap-1.5 text-[10px] font-medium text-[#7c6a60]">
            <ShieldCheck className="h-3.5 w-3.5 text-[#7a1212]" />
            <span>Transaksi Terenkripsi &amp; Aman</span>
          </p>
        </div>

        {wishlistNotice && (
          <div className="mt-4 flex items-center justify-between rounded-xl border border-emerald-200 bg-[#e8f3ec] px-4 py-2.5 text-xs text-emerald-900">
            <span>{wishlistNotice}</span>
            <button
              type="button"
              onClick={() => setWishlistNotice(null)}
              className="text-emerald-800 hover:text-emerald-950"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        )}

        {loading ? (
          <div className="mt-6 rounded-2xl border border-[#e7dcd0] bg-white p-10 text-center text-xs text-[#7c6a60]">
            Memuat isi keranjang...
          </div>
        ) : items.length === 0 ? (
          <div className="mt-6 rounded-2xl border border-[#e7dcd0] bg-white p-10 text-center">
            <p className="font-serif text-lg font-bold text-[#241712]">
              Keranjang belanja kamu masih kosong
            </p>
            <p className="mt-1 text-xs text-[#6b584e]">
              Yuk pilih koleksi Mini Pashmina Micro-Modal favoritmu terlebih
              dahulu.
            </p>
            <Link
              href="/shop"
              className="mt-4 inline-flex items-center gap-2 rounded-xl bg-[#7a1212] px-5 py-2.5 text-[10px] font-bold tracking-wider text-white uppercase hover:bg-[#5e0d0d]"
            >
              <span>MULAI BELANJA</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        ) : (
          <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-12">
            {/* Left Items Column */}
            <div className="space-y-3 lg:col-span-8">
              {/* Select All & Column Headers */}
              <div className="flex items-center justify-between rounded-2xl border border-[#e7dcd0] bg-white px-4 py-3 text-[10px] font-bold tracking-wider text-[#8c776b] uppercase">
                <label className="flex cursor-pointer items-center gap-2.5 text-[#241712]">
                  <input
                    type="checkbox"
                    checked={allSelected}
                    onChange={handleToggleSelectAll}
                    className="h-3.5 w-3.5 rounded border-[#cbb9a7] accent-[#7a1212]"
                  />
                  <span>PILIH SEMUA</span>
                </label>

                <div className="flex items-center gap-6 sm:gap-10">
                  <span className="hidden sm:inline">HARGA SATUAN</span>
                  <span>JUMLAH</span>
                  <span className="min-w-[68px] text-right">SUBTOTAL</span>
                </div>
              </div>

              {/* Cart Item Cards */}
              {items.map((item, idx) => (
                <div
                  key={`${item.id}-${item.variant}-${idx}`}
                  className="rounded-2xl border border-[#e7dcd0] bg-white p-4"
                >
                  <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                    <div className="flex items-start gap-3">
                      <input
                        type="checkbox"
                        checked={item.selected}
                        onChange={() => handleToggleItemSelect(idx)}
                        aria-label={`Pilih ${item.name}`}
                        className="mt-7 h-3.5 w-3.5 shrink-0 rounded border-[#cbb9a7] accent-[#7a1212]"
                      />

                      <Link
                        href={`/product/${encodeURIComponent(item.id)}`}
                        className="relative h-24 w-20 shrink-0 overflow-hidden rounded-xl border border-[#e7dcd0] bg-[#efe6db]"
                      >
                        <img
                          src={item.imageUrl}
                          alt={item.name}
                          className="h-full w-full object-cover"
                        />
                        {item.badgeLabel && (
                          <span className="absolute top-1.5 left-1.5 rounded bg-[#241712]/80 px-1.5 py-0.5 text-[8px] font-semibold text-white">
                            {item.badgeLabel}
                          </span>
                        )}
                      </Link>

                      <div className="min-w-0">
                        <p className="text-[8px] font-bold tracking-wider text-[#8c776b] uppercase">
                          MINI PASHMINA SERIES
                        </p>
                        <Link
                          href={`/product/${encodeURIComponent(item.id)}`}
                          className="mt-0.5 block font-serif text-sm font-bold text-[#241712] hover:text-[#7a1212]"
                        >
                          {item.name}
                        </Link>
                        <div className="mt-1 flex flex-wrap items-center gap-1.5 text-[10px] text-[#6b584e]">
                          <span className="inline-flex items-center gap-1 font-medium text-[#3b2a22]">
                            <span className="h-2 w-2 rounded-full bg-[#7a1212]" />
                            <span>{item.variant}</span>
                          </span>
                          <span>•</span>
                          <span>160 × 65 cm</span>
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center justify-between gap-4 pl-6 sm:justify-end sm:gap-6 sm:pl-0">
                      <div className="text-left sm:text-right">
                        <p className="text-xs font-bold text-[#241712]">
                          {formatRupiah(item.price)}
                        </p>
                        {item.compareAtPrice &&
                          item.compareAtPrice > item.price && (
                            <p className="text-[10px] text-[#9c8a7e] line-through">
                              {formatRupiah(item.compareAtPrice)}
                            </p>
                          )}
                      </div>

                      <div className="flex h-8 items-center rounded-lg border border-[#dfd2c3] bg-[#fbf7f2] px-1.5">
                        <button
                          type="button"
                          onClick={() => handleUpdateQty(idx, -1)}
                          aria-label="Kurangi jumlah"
                          className="p-0.5 text-[#523f36] hover:text-[#7a1212]"
                        >
                          <Minus className="h-3 w-3" />
                        </button>
                        <span className="min-w-[22px] text-center text-xs font-bold text-[#241712]">
                          {item.quantity}
                        </span>
                        <button
                          type="button"
                          onClick={() => handleUpdateQty(idx, 1)}
                          aria-label="Tambah jumlah"
                          className="p-0.5 text-[#523f36] hover:text-[#7a1212]"
                        >
                          <Plus className="h-3 w-3" />
                        </button>
                      </div>

                      <span className="min-w-[68px] text-right font-serif text-xs font-bold text-[#241712]">
                        {formatRupiah(item.price * item.quantity)}
                      </span>

                      <button
                        type="button"
                        onClick={() => handleRemoveItem(idx)}
                        aria-label="Hapus item"
                        className="rounded-lg p-1 text-[#9c8a7e] transition hover:bg-[#fff4f4] hover:text-[#7a1212]"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                </div>
              ))}

              {/* Bottom Links Bar */}
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-[#e7dcd0] bg-white px-4 py-3 text-[11px]">
                <Link
                  href="/shop"
                  className="inline-flex items-center gap-1.5 font-medium text-[#523f36] hover:text-[#7a1212]"
                >
                  <ArrowLeft className="h-3.5 w-3.5" />
                  <span>Lanjut Belanja Koleksi Lain</span>
                </Link>

                <button
                  type="button"
                  onClick={handleSaveAllToWishlist}
                  className="inline-flex items-center gap-1.5 font-medium text-[#523f36] hover:text-[#7a1212]"
                >
                  <Heart className="h-3.5 w-3.5 text-[#7a1212]" />
                  <span>Simpan Seluruh Item ke Wishlist</span>
                </button>
              </div>
            </div>

            {/* Right Summary Column */}
            <div className="lg:col-span-4">
              <section className="rounded-2xl border border-[#e7dcd0] bg-white p-5">
                <div className="flex items-center justify-between border-b border-[#f0e6da] pb-3">
                  <h2 className="font-serif text-base font-bold text-[#241712]">
                    Ringkasan Belanja
                  </h2>
                  <ShoppingBag className="h-4 w-4 text-[#7a1212]" />
                </div>

                <div className="mt-3.5 space-y-2.5 border-b border-[#f0e6da] pb-4 text-xs">
                  <div className="flex justify-between text-[#523f36]">
                    <span>Subtotal ({selectedQty} Barang)</span>
                    <span className="font-semibold text-[#241712]">
                      {formatRupiah(subtotal)}
                    </span>
                  </div>

                  <div className="flex justify-between text-[#7a1212]">
                    <span className="inline-flex items-center gap-1">
                      <Tag className="h-3 w-3" />
                      <span>
                        Diskon Promo ({appliedVoucher || "HELLOMINI"})
                      </span>
                    </span>
                    <span className="font-semibold">
                      -{formatRupiah(discountAmount)}
                    </span>
                  </div>

                  <div className="flex items-start justify-between gap-2 text-[#523f36]">
                    <div>
                      <span className="block font-medium text-[#241712]">
                        Estimasi Ongkos Kirim
                      </span>
                      <span className="block text-[10px] text-[#8c776b]">
                        Jakarta Selatan via JNE/SiCepat
                      </span>
                      <span className="block text-[9px] text-[#9c8a7e]">
                        (Mulai Rp 10.000)
                      </span>
                    </div>
                    <span className="shrink-0 italic text-[#7c6a60]">
                      Dihitung saat checkout
                    </span>
                  </div>
                </div>

                <div className="mt-4">
                  <div className="flex items-baseline justify-between">
                    <span className="font-serif text-sm font-bold text-[#241712]">
                      Total Pembayaran
                    </span>
                    <span className="font-serif text-xl font-bold text-[#7a1212]">
                      {formatRupiah(totalPayment)}
                    </span>
                  </div>
                  <p className="mt-0.5 text-right text-[9px] text-[#8c776b]">
                    Termasuk pajak &amp; penanganan studio
                  </p>
                </div>

                {/* Voucher Box */}
                <div className="mt-4">
                  <label className="block text-[9px] font-bold tracking-wider text-[#6b584e] uppercase">
                    KODE VOUCHER PROMO
                  </label>
                  <div className="mt-1.5 flex gap-2">
                    <div className="relative flex-1">
                      <Tag className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-[#8c776b]" />
                      <input
                        type="text"
                        value={voucherInput}
                        onChange={(e) => setVoucherInput(e.target.value)}
                        placeholder="HELLOMINI"
                        className="w-full rounded-lg border border-[#dfd2c3] bg-[#fbf7f2] py-2 pr-3 pl-8 text-xs font-semibold tracking-wider text-[#241712] uppercase outline-none focus:border-[#7a1212]"
                      />
                    </div>
                    <button
                      type="button"
                      onClick={handleApplyVoucher}
                      className="rounded-lg bg-[#e6dfd7] px-3.5 py-2 text-[10px] font-bold tracking-wider text-[#523f36] uppercase transition hover:bg-[#7a1212] hover:text-white"
                    >
                      TERAPKAN
                    </button>
                  </div>

                  {appliedVoucher && (
                    <div className="mt-2 flex items-center justify-between rounded-lg border border-[#f2d4d4] bg-[#fff8f8] px-3 py-1.5 text-[10px] font-semibold text-[#7a1212]">
                      <span>
                        ✓ {appliedVoucher} Aktif (Potongan 10% First Order)
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          setAppliedVoucher("");
                          setVoucherInput("");
                        }}
                        aria-label="Hapus voucher"
                        className="text-[#7a1212] hover:opacity-75"
                      >
                        <X className="h-3 w-3" />
                      </button>
                    </div>
                  )}

                  {voucherNotice && (
                    <p className="mt-1.5 text-[10px] text-[#7a1212]">
                      {voucherNotice}
                    </p>
                  )}
                </div>

                <button
                  type="button"
                  onClick={handleProceedCheckout}
                  className="mt-4 flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-[#7a1212] px-4 text-[10px] font-bold tracking-wider text-white uppercase transition hover:bg-[#5e0d0d]"
                >
                  <span>LANJUT KE CHECKOUT</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </button>
              </section>
            </div>
          </div>
        )}
      </main>

      {/* Footer */}
      <footer className="border-t border-[#e7dcd0] bg-[#fbf7f2] pt-10 pb-6 text-xs text-[#6b584e]">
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
                <Link href="/customer/profile" className="hover:text-[#7a1212]">
                  Profil Saya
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

        <div className="mx-auto mt-8 flex max-w-6xl flex-col items-center justify-between gap-3 border-t border-[#e7dcd0] px-4 pt-4 text-[10px] text-[#8c776b] sm:flex-row sm:px-6">
          <p>
            © 2025 Levana Studio. Hak Cipta Dilindungi. Dibuat dengan bangga di
            Jakarta.
          </p>
          <div className="flex flex-wrap items-center gap-1.5">
            {["BCA", "MANDIRI", "QRIS", "GOPAY", "JNE", "SICEPAT"].map(
              (badge) => (
                <span
                  key={badge}
                  className="rounded border border-[#e7dcd0] bg-white px-2 py-0.5 text-[9px] font-bold text-[#523f36]"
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

export default function CustomerCartPage(): React.JSX.Element {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-[#f7f1ea] text-xs text-[#6b584e]">
          Memuat keranjang belanja...
        </div>
      }
    >
      <CustomerCartInner />
    </Suspense>
  );
}