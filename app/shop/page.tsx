"use client";

import React, { Suspense, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { supabase } from "@/lib/supabase";
import {
  Search,
  ShoppingBag,
  User,
  Heart,
  MapPin,
  Mail,
  MessageCircle,
  ChevronDown,
  ClipboardList,
  LogOut,
} from "lucide-react";

type ShopProduct = {
  id: string;
  name: string;
  category: string;
  material: string;
  toneLabel: string;
  sizeText: string;
  description: string;
  price: number;
  stock: number;
  imageUrl: string;
  gallery: string[];
};

function parseGalleryImages(
  row: Record<string, unknown>,
  fallbackUrl: string
): string[] {
  const collected: string[] = [];

  if (typeof row.image_url === "string" && row.image_url.trim()) {
    collected.push(row.image_url.trim());
  }

  if (Array.isArray(row.images)) {
    for (const img of row.images) {
      if (
        typeof img === "string" &&
        img.trim() &&
        !collected.includes(img.trim())
      ) {
        collected.push(img.trim());
      }
    }
  } else if (typeof row.images === "string" && row.images.trim()) {
    try {
      const parsed = JSON.parse(row.images);
      if (Array.isArray(parsed)) {
        for (const img of parsed) {
          if (
            typeof img === "string" &&
            img.trim() &&
            !collected.includes(img.trim())
          ) {
            collected.push(img.trim());
          }
        }
      }
    } catch {
      // Abaikan jika format string bukan JSON array
    }
  }

  if (collected.length === 0) {
    return [fallbackUrl];
  }

  return collected;
}

function mapAdminRowToProduct(row: Record<string, unknown>): ShopProduct {
  const productName = String(row.name || row.title || "Produk Levana");
  const shadeLabelRaw = String(
    row.shade_label ||
      row.tone_label ||
      row.color_name ||
      row.variant_name ||
      row.category ||
      "MINI PASHMINA"
  );

  const gallery = parseGalleryImages(row, "/images/product-burgundy.png");
  const primaryImg = gallery[0] || "/images/product-burgundy.png";

  return {
    id: String(row.id),
    name: productName,
    category: String(row.category || "Mini Pashmina"),
    material: String(
      row.material_spec || row.material || "100% MICRO-MODAL"
    ).toUpperCase(),
    toneLabel: shadeLabelRaw.toUpperCase(),
    sizeText: row.box_dimensions ? String(row.box_dimensions) : "160 × 65 cm",
    description: String(row.description || ""),
    price: Number(row.price ?? 0),
    stock: Number(row.stock ?? 0),
    imageUrl: primaryImg,
    gallery,
  };
}

function formatRupiah(amount: number) {
  return `Rp ${Number(amount || 0).toLocaleString("id-ID")}`;
}

function ShopPageInner(): React.JSX.Element {
  const router = useRouter();
  const searchParams = useSearchParams();
  const initialQuery = searchParams?.get("q") || "";

  const [products, setProducts] = useState<ShopProduct[]>([]);
  const [loadingProducts, setLoadingProducts] = useState<boolean>(true);
  const [searchQuery, setSearchQuery] = useState<string>(initialQuery);
  const [activeThumbByCard, setActiveThumbByCard] = useState<
    Record<string, number>
  >({});

  const [isLoggedIn, setIsLoggedIn] = useState<boolean>(false);
  const [userId, setUserId] = useState<string | null>(null);
  const [fullName, setFullName] = useState<string>("Member Levana");
  const [email, setEmail] = useState<string>("");
  const [avatarUrl, setAvatarUrl] = useState<string>("");
  const [menuOpen, setMenuOpen] = useState<boolean>(false);
  const profileBoxRef = useRef<HTMLDivElement | null>(null);

  const [wishlistIds, setWishlistIds] = useState<string[]>([]);
  const [cartCount, setCartCount] = useState<number>(0);

  useEffect(() => {
    function handleOutsideClick(e: MouseEvent) {
      if (
        profileBoxRef.current &&
        !profileBoxRef.current.contains(e.target as Node)
      ) {
        setMenuOpen(false);
      }
    }
    document.addEventListener("mousedown", handleOutsideClick);
    return () => document.removeEventListener("mousedown", handleOutsideClick);
  }, []);

  useEffect(() => {
    if (initialQuery) {
      setSearchQuery(initialQuery);
    }
  }, [initialQuery]);

  // Sinkronisasi produk dari Kelola Produk Admin (`menus` / `products`)
  useEffect(() => {
    let active = true;

    async function fetchProductsFromAdmin() {
      let rows: Record<string, unknown>[] = [];

      const menusRes = await supabase.from("menus").select("*");
      if (
        !menusRes.error &&
        Array.isArray(menusRes.data) &&
        menusRes.data.length > 0
      ) {
        rows = menusRes.data as Record<string, unknown>[];
      } else {
        const productsRes = await supabase.from("products").select("*");
        if (
          !productsRes.error &&
          Array.isArray(productsRes.data) &&
          productsRes.data.length > 0
        ) {
          rows = productsRes.data as Record<string, unknown>[];
        }
      }

      if (!active) return;

      const activeRows = rows.filter((row) => {
        if (typeof row.is_active === "boolean") return row.is_active;
        const st = String(row.status || "active").toLowerCase();
        return st !== "nonaktif" && st !== "inactive" && st !== "draft";
      });

      const sourceRows = activeRows.length > 0 ? activeRows : rows;
      setProducts(sourceRows.map((row) => mapAdminRowToProduct(row)));
      setLoadingProducts(false);
    }

    fetchProductsFromAdmin();

    const channel = supabase
      .channel("admin-products-shop-sync")
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "menus" },
        () => fetchProductsFromAdmin()
      )
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "products" },
        () => fetchProductsFromAdmin()
      )
      .subscribe();

    return () => {
      active = false;
      supabase.removeChannel(channel);
    };
  }, []);

  // Sinkronisasi sesi customer agar tetap login saat pindah dari Beranda maupun saat reload
  useEffect(() => {
    let active = true;

    async function hydrateCustomerSession(
      authUserId: string | null,
      fallbackEmail = "",
      meta: Record<string, unknown> = {}
    ) {
      if (!active) return;

      if (!authUserId) {
        setIsLoggedIn(false);
        setUserId(null);
        setWishlistIds([]);
        if (typeof window !== "undefined") {
          const rawFallback = window.localStorage.getItem(
            "levana_fallback_cart"
          );
          if (rawFallback) {
            try {
              const parsed = JSON.parse(rawFallback);
              if (Array.isArray(parsed)) {
                setCartCount(
                  parsed.reduce((acc, r) => acc + Number(r.quantity || 1), 0)
                );
              }
            } catch {
              setCartCount(0);
            }
          } else {
            setCartCount(0);
          }
        }
        return;
      }

      setIsLoggedIn(true);
      setUserId(authUserId);

      const { data: profileRow } = await supabase
        .from("profiles")
        .select("name, email, avatar_url")
        .eq("id", authUserId)
        .maybeSingle();

      if (!active) return;

      const resolvedEmail = String(profileRow?.email || fallbackEmail || "");
      setEmail(resolvedEmail);
      setFullName(
        String(
          profileRow?.name ||
            meta.name ||
            (resolvedEmail ? resolvedEmail.split("@")[0] : "") ||
            "Member Levana"
        )
      );
      if (profileRow?.avatar_url || meta.avatar_url) {
        setAvatarUrl(String(profileRow?.avatar_url || meta.avatar_url));
      }

      const { data: cartRow } = await supabase
        .from("carts")
        .select("id")
        .eq("user_id", authUserId)
        .maybeSingle();

      if (cartRow?.id && active) {
        const { data: items } = await supabase
          .from("cart_items")
          .select("quantity")
          .eq("cart_id", cartRow.id);
        if (items && active) {
          const totalQty = items.reduce(
            (acc, r) => acc + Number(r.quantity || 0),
            0
          );
          setCartCount(totalQty);
        }
      }

      const { data: wishRows } = await supabase
        .from("wishlists")
        .select("product_id")
        .eq("user_id", authUserId);

      if (Array.isArray(wishRows) && active) {
        setWishlistIds(wishRows.map((w) => String(w.product_id)));
      }
    }

    async function initAuth() {
      const { data: sessionData } = await supabase.auth.getSession();
      const user = sessionData?.session?.user ?? null;
      await hydrateCustomerSession(
        user?.id ?? null,
        user?.email ?? "",
        (user?.user_metadata as Record<string, unknown>) || {}
      );
    }

    initAuth();

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event, session) => {
      if (!active) return;
      if (session?.user) {
        hydrateCustomerSession(
          session.user.id,
          session.user.email ?? "",
          (session.user.user_metadata as Record<string, unknown>) || {}
        );
      } else if (event === "SIGNED_OUT") {
        hydrateCustomerSession(null);
      }
    });

    return () => {
      active = false;
      subscription.unsubscribe();
    };
  }, []);

  const handleOpenProduct = (productId: string) => {
    router.push(`/product/${encodeURIComponent(productId)}`);
  };

  const toggleWishlist = async (id: string) => {
    if (!isLoggedIn || !userId) {
      router.push("/auth");
      return;
    }

    const exists = wishlistIds.includes(id);
    setWishlistIds((prev) =>
      exists ? prev.filter((item) => item !== id) : [...prev, id]
    );

    if (exists) {
      await supabase
        .from("wishlists")
        .delete()
        .eq("user_id", userId)
        .eq("product_id", id);
    } else {
      await supabase
        .from("wishlists")
        .upsert(
          { user_id: userId, product_id: id },
          { onConflict: "user_id,product_id" }
        );
    }
  };

  const handleLogout = async () => {
    setMenuOpen(false);
    await supabase.auth.signOut();
    setIsLoggedIn(false);
    setUserId(null);
    router.push("/auth");
    router.refresh();
  };

  const filteredProducts = products.filter((item) => {
    const q = searchQuery.trim().toLowerCase();
    return (
      !q ||
      item.name.toLowerCase().includes(q) ||
      item.toneLabel.toLowerCase().includes(q) ||
      item.description.toLowerCase().includes(q)
    );
  });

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

  const homeHref = isLoggedIn ? "/customer/dashboard" : "/";
  const cartHref = isLoggedIn ? "/customer/cart" : "/auth";

  return (
    <div className="min-h-screen bg-[#f5f5f5] text-[#241712]">
      {/* Top Announcement Bar */}
      <div className="bg-[#7a1212] px-4 py-1.5 text-center text-[10px] font-semibold tracking-wider text-[#fdf7f2] uppercase">
        PENGIRIMAN CEPAT SE-INDONESIA • DISKON 10% ORDER PERTAMA: KODE
        &lsquo;HELLOMINI&rsquo;
      </div>

      {/* Header / Navbar */}
      <header className="sticky top-0 z-30 border-b border-[#e8ddd0] bg-[#fbf7f2]/95 backdrop-blur">
        <div className="mx-auto flex max-w-[1380px] items-center justify-between px-4 py-3 sm:px-6">
          <Link href={homeHref} className="leading-none">
            <span className="font-serif text-lg font-bold tracking-wide text-[#7a1212]">
              LEVANA
            </span>
            <span className="ml-1 text-[10px] font-semibold tracking-widest text-[#8c776b] uppercase">
              - STUDIO
            </span>
          </Link>

          <nav className="hidden items-center gap-6 text-[11px] font-semibold tracking-wider text-[#523f36] uppercase md:flex">
            <Link href={homeHref} className="hover:text-[#7a1212]">
              BERANDA
            </Link>
            <Link href="/shop" className="text-[#7a1212]">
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
            ref={profileBoxRef}
            className="relative flex items-center gap-2.5 text-[#46342c]"
          >
            <button
              type="button"
              onClick={() => {
                const input = document.getElementById("shop-search-input");
                input?.focus();
              }}
              aria-label="Cari varian"
              className="rounded-full p-1.5 hover:bg-[#efe5d8]"
            >
              <Search className="h-4 w-4 text-[#241712]" />
            </button>

            <Link
              href={cartHref}
              aria-label="Keranjang belanja"
              className="relative rounded-full p-1.5 hover:bg-[#efe5d8]"
            >
              <ShoppingBag className="h-4 w-4 text-[#241712]" />
              <span className="absolute -top-0.5 -right-0.5 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-[#7a1212] px-1 text-[9px] font-bold text-white">
                {cartCount}
              </span>
            </Link>

            {isLoggedIn ? (
              <>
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
                      className="h-7 w-7 rounded-full object-cover object-top"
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
              </>
            ) : (
              <Link
                href="/auth"
                className="inline-flex items-center gap-1.5 rounded-full border border-[#dfd2c3] bg-white px-3.5 py-1.5 text-[10px] font-bold tracking-wider text-[#241712] uppercase hover:border-[#7a1212]"
              >
                <User className="h-3.5 w-3.5 text-[#7a1212]" />
                <span>MASUK / DAFTAR</span>
              </Link>
            )}
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="mx-auto max-w-[1380px] px-4 py-5 sm:px-6">
        <div className="flex flex-col gap-3 rounded-lg border border-[#e5e5e5] bg-white p-3 md:flex-row md:items-center md:justify-between">
          <div className="relative w-full md:max-w-md">
            <Search className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-[#8c776b]" />
            <input
              id="shop-search-input"
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Cari produk atau varian warna..."
              className="w-full rounded border border-[#e2e2e2] bg-[#fafafa] py-1.5 pr-3 pl-8 text-xs text-[#241712] placeholder:text-[#9c8a7e] outline-none focus:border-[#7a1212]"
            />
          </div>
        </div>

        <section className="mt-4 rounded-lg border border-[#e5e5e5] bg-white p-4">
          {loadingProducts ? (
            <div className="py-10 text-center text-xs text-[#6b584e]">
              Memuat katalog produk...
            </div>
          ) : filteredProducts.length === 0 ? (
            <div className="py-10 text-center text-xs text-[#6b584e]">
              Belum ada produk yang tersedia.
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-2 md:grid-cols-4 lg:grid-cols-4">
              {filteredProducts.map((item, idx) => {
                const cardKey = `${item.id}-${idx}`;
                const activeThumbIdx = activeThumbByCard[cardKey] || 0;
                const activePhoto =
                  item.gallery[activeThumbIdx] || item.imageUrl;
                const wished = wishlistIds.includes(item.id);
                const productUrl = `/product/${encodeURIComponent(item.id)}`;

                return (
                  <article
                    key={cardKey}
                    className="group flex flex-col justify-between overflow-hidden rounded border border-[#ececec] bg-white transition hover:border-[#7a1212]"
                  >
                    <div>
                      <div className="relative aspect-[3/4] w-full overflow-hidden bg-[#f7f3ee]">
                        <Link href={productUrl}>
                          <img
                            src={activePhoto}
                            alt={item.name}
                            className="h-full w-full object-cover object-top transition duration-300 group-hover:scale-105"
                          />
                        </Link>

                        <button
                          type="button"
                          onClick={() => toggleWishlist(item.id)}
                          aria-label={`Wishlist ${item.name}`}
                          className="absolute top-2 right-2 rounded-full bg-white/90 p-1.5 text-[#7a1212]"
                        >
                          <Heart
                            className={`h-3.5 w-3.5 ${
                              wished ? "fill-[#7a1212]" : ""
                            }`}
                          />
                        </button>
                      </div>

                      {item.gallery.length > 1 && (
                        <div className="flex items-center gap-1.5 border-b border-[#f3f3f3] px-2.5 py-1.5">
                          {item.gallery.slice(0, 4).map((thumb, tIdx) => (
                            <button
                              key={`${cardKey}-t-${tIdx}`}
                              type="button"
                              onClick={() =>
                                setActiveThumbByCard((prev) => ({
                                  ...prev,
                                  [cardKey]: tIdx,
                                }))
                              }
                              className={`h-8 w-7 overflow-hidden rounded-xs border ${
                                activeThumbIdx === tIdx
                                  ? "border-[#7a1212]"
                                  : "border-transparent opacity-70"
                              }`}
                            >
                              <img
                                src={thumb}
                                alt={`${item.name} ${tIdx + 1}`}
                                className="h-full w-full object-cover object-top"
                              />
                            </button>
                          ))}
                        </div>
                      )}

                      <div className="p-2.5">
                        <Link href={productUrl}>
                          <h2 className="line-clamp-2 text-xs leading-snug font-medium text-[#241712] group-hover:text-[#7a1212]">
                            {item.name}
                          </h2>
                        </Link>

                        <p className="mt-1.5 text-xs font-bold text-[#7a1212]">
                          {formatRupiah(item.price)}
                        </p>
                      </div>
                    </div>

                    <div
                      onClick={() => handleOpenProduct(item.id)}
                      className="flex cursor-pointer items-center justify-between px-2.5 pb-2.5 text-[10px] text-[#6b584e]"
                    >
                      <span>{item.toneLabel}</span>
                      <span>Stok {item.stock}</span>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </section>
      </main>

      {/* Footer */}
      <footer className="mt-10 border-t border-[#e7dcd0] bg-white pt-10 pb-6 text-xs text-[#6b584e]">
        <div className="mx-auto grid max-w-[1380px] grid-cols-1 gap-8 px-4 sm:px-6 md:grid-cols-12">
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

        <div className="mx-auto mt-8 flex max-w-[1380px] flex-col items-center justify-between gap-3 border-t border-[#f0e6da] px-4 pt-4 text-[10px] text-[#8c776b] sm:flex-row sm:px-6">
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

export default function ShopPage(): React.JSX.Element {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-[#f5f5f5] text-xs text-[#6b584e]">
          Memuat halaman belanja...
        </div>
      }
    >
      <ShopPageInner />
    </Suspense>
  );
}