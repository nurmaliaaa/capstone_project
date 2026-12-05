"use client";

import React, { Suspense, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";
import {
  Search,
  ShoppingBag,
  User,
  Heart,
  Minus,
  Plus,
  ShieldCheck,
  Truck,
  Tag,
  ChevronDown,
  ClipboardList,
  LogOut,
  MapPin,
  Mail,
  MessageCircle,
} from "lucide-react";

type ShadeOption = {
  id: string;
  name: string;
  hex: string;
  description: string;
};

type ProductDetailState = {
  id: string;
  name: string;
  categoryLabel: string;
  badgeText: string;
  materialBadge: string;
  price: number;
  compareAtPrice?: number;
  stock: number;
  sizeText: string;
  compositionText: string;
  drapingText: string;
  images: string[];
  shades: ShadeOption[];
};

const SHADE_PALETTE: ShadeOption[] = [
  {
    id: "burgundy-elegan",
    name: "BURGUNDY ELEGAN",
    hex: "#7a1212",
    description:
      "Burgundy Elegan: Nuansa anggun berkarakter tegas. Pilihan tepat untuk presentasi sidang, kuliah umum, atau momen formal kampus.",
  },
  {
    id: "crimson-wine",
    name: "CRIMSON WINE",
    hex: "#6e141c",
    description:
      "Crimson Wine: Merah anggur hangat yang memberi kesan dewasa dan rapi di foto maupun tatap muka.",
  },
  {
    id: "mahoni-tua",
    name: "MAHONI TUA",
    hex: "#5c1b18",
    description:
      "Mahoni Tua: Warna kayu mahoni pekat yang mudah dipadukan dengan kemeja krem, putih, atau hitam.",
  },
  {
    id: "berry-gelap",
    name: "BERRY GELAP",
    hex: "#591627",
    description:
      "Berry Gelap: Sentuhan buah beri matang yang memberi kontras elegan untuk acara sore hingga malam.",
  },
  {
    id: "terakota-bata",
    name: "TERAKOTA BATA",
    hex: "#7c251d",
    description:
      "Terakota Bata: Nuansa tanah liat hangat yang bersahabat untuk aktivitas harian di kampus.",
  },
  {
    id: "mawar-dusty",
    name: "MAWAR DUSTY",
    hex: "#8e2d34",
    description:
      "Mawar Dusty: Sentuhan floral hangat yang bersahaja. Ideal untuk kuliah reguler dan hangout santai.",
  },
  {
    id: "velvet-rose",
    name: "VELVET ROSE",
    hex: "#7a202b",
    description:
      "Velvet Rose: Warna mawar lembut dengan kedalaman shade yang tetap manis dan tidak mencolok.",
  },
  {
    id: "kayu-manis",
    name: "KAYU MANIS",
    hex: "#6d291e",
    description:
      "Kayu Manis: Hangat dan natural, cocok untuk padu padan outer rajut atau blazer netral.",
  },
  {
    id: "cherry-pekat",
    name: "CHERRY PEKAT",
    hex: "#65131c",
    description:
      "Cherry Pekat: Memberi aksen segar pada busana polos sehari-hari tanpa ribet styling.",
  },
  {
    id: "plum-lembut",
    name: "PLUM LEMBUT",
    hex: "#581d2c",
    description:
      "Plum Lembut: Karakter tenang dan terstruktur untuk seminar, diskusi, maupun sesi kelas.",
  },
  {
    id: "rust-hangat",
    name: "RUST HANGAT",
    hex: "#742419",
    description:
      "Rust Hangat: Warna earthy berenergi yang membuat tampilan tampak cerah dan hidup.",
  },
  {
    id: "maroon-klasik",
    name: "MAROON KLASIK",
    hex: "#631215",
    description:
      "Maroon Klasik: Warna andalan Levana Studio yang tak lekang waktu untuk berbagai kesempatan.",
  },
  {
    id: "cocoa-berry",
    name: "COCOA BERRY",
    hex: "#5a2022",
    description:
      "Cocoa Berry: Perpaduan cokelat kakao dan berry yang lembut serta mudah distyling.",
  },
];

const DEFAULT_IMAGES = [
  "/images/product-burgundy.png",
  "/images/product-mawar.png",
  "/images/product-sage.png",
  "/images/product-espresso.png",
];

function parseImagesFromRow(row: Record<string, unknown>): string[] {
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
      // Abaikan jika bukan JSON array
    }
  }

  if (collected.length === 0) {
    return DEFAULT_IMAGES;
  }

  for (const fallback of DEFAULT_IMAGES) {
    if (!collected.includes(fallback)) {
      collected.push(fallback);
    }
  }

  return collected;
}

function formatRupiah(amount: number) {
  return `Rp ${Number(amount || 0).toLocaleString("id-ID")}`;
}

function ProductDetailInner(): React.JSX.Element {
  const router = useRouter();
  const params = useParams<{ id: string }>();
  const productIdParam = decodeURIComponent(
    String(params?.id || "burgundy-elegan")
  );

  const [product, setProduct] = useState<ProductDetailState>({
    id: productIdParam,
    name: "Mini Pashmina — Burgundy Elegan",
    categoryLabel: "KOLEKSI ESENSIAL MAHASISWI • RILIS PERDANA 2025",
    badgeText: "PILIHAN FAVORIT",
    materialBadge: "100% MICRO-MODAL ALAMI",
    price: 119000,
    compareAtPrice: 149000,
    stock: 25,
    sizeText: "160 x 65 cm",
    compositionText: "100% Micro-Modal",
    drapingText: "Ultra Ringan",
    images: DEFAULT_IMAGES,
    shades: SHADE_PALETTE,
  });

  const [activeImageIdx, setActiveImageIdx] = useState<number>(0);
  const [selectedShadeId, setSelectedShadeId] = useState<string>(
    SHADE_PALETTE[0].id
  );
  const [quantity, setQuantity] = useState<number>(1);

  const [isLoggedIn, setIsLoggedIn] = useState<boolean>(false);
  const [userId, setUserId] = useState<string | null>(null);
  const [fullName, setFullName] = useState<string>("Member Levana");
  const [email, setEmail] = useState<string>("");
  const [avatarUrl, setAvatarUrl] = useState<string>("");
  const [menuOpen, setMenuOpen] = useState<boolean>(false);
  const profileRef = useRef<HTMLDivElement | null>(null);

  const [cartCount, setCartCount] = useState<number>(0);
  const [ordersCount, setOrdersCount] = useState<number>(0);
  const [isWishlisted, setIsWishlisted] = useState<boolean>(false);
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

  useEffect(() => {
    let active = true;

    async function loadProductFromAdmin() {
      let row: Record<string, unknown> | null = null;

      const byIdMenus = await supabase
        .from("menus")
        .select("*")
        .eq("id", productIdParam)
        .maybeSingle();

      if (!byIdMenus.error && byIdMenus.data) {
        row = byIdMenus.data as Record<string, unknown>;
      } else {
        const byIdProducts = await supabase
          .from("products")
          .select("*")
          .eq("id", productIdParam)
          .maybeSingle();
        if (!byIdProducts.error && byIdProducts.data) {
          row = byIdProducts.data as Record<string, unknown>;
        }
      }

      if (!row || !active) return;

      const resolvedId = String(row.id || productIdParam);
      const resolvedName = String(
        row.name || row.title || "Mini Pashmina — Burgundy Elegan"
      );
      const shadeLabelRaw = String(
        row.shade_label || row.tone_label || row.color_name || ""
      ).trim();

      const updatedShades = shadeLabelRaw
        ? [
            {
              id: "admin-shade",
              name: shadeLabelRaw.toUpperCase(),
              hex: String(row.shade_color || row.color_hex || "#7a1212"),
              description: `${shadeLabelRaw.toUpperCase()}: ${String(
                row.description ||
                  "Varian pilihan dari katalog Kelola Produk Levana Studio."
              )}`,
            },
            ...SHADE_PALETTE.filter(
              (s) => s.name.toLowerCase() !== shadeLabelRaw.toLowerCase()
            ),
          ]
        : SHADE_PALETTE;

      const imgs = parseImagesFromRow(row);
      const stockNum = Number(row.stock ?? 0);
      const priceNum = Number(row.price ?? 119000);
      const compareNum =
        row.compare_at_price != null && Number(row.compare_at_price) > priceNum
          ? Number(row.compare_at_price)
          : priceNum > 0
          ? Math.round(priceNum * 1.25)
          : undefined;

      setProduct((prev) => ({
        ...prev,
        id: resolvedId,
        name: resolvedName,
        categoryLabel: String(
          row.category
            ? `${String(row.category).toUpperCase()} • KATALOG LEVANA STUDIO`
            : prev.categoryLabel
        ),
        price: priceNum,
        compareAtPrice: compareNum,
        stock: stockNum,
        sizeText: row.box_dimensions
          ? String(row.box_dimensions)
          : prev.sizeText,
        compositionText: String(
          row.material_spec || row.material || prev.compositionText
        ),
        images: imgs,
        shades: updatedShades,
      }));
      setSelectedShadeId(updatedShades[0].id);
      setActiveImageIdx(0);
    }

    loadProductFromAdmin();
    return () => {
      active = false;
    };
  }, [productIdParam]);

  useEffect(() => {
    let active = true;

    async function hydrateSession(
      authUserId: string | null,
      fallbackEmail = "",
      meta: Record<string, unknown> = {}
    ) {
      if (!active) return;

      if (!authUserId) {
        setIsLoggedIn(false);
        setUserId(null);
        setIsWishlisted(false);
        setOrdersCount(0);
        if (typeof window !== "undefined") {
          const raw = window.localStorage.getItem("levana_fallback_cart");
          if (raw) {
            try {
              const parsed = JSON.parse(raw);
              if (Array.isArray(parsed)) {
                setCartCount(
                  parsed.reduce((s, r) => s + Number(r.quantity || 1), 0)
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
        const { data: cartItems } = await supabase
          .from("cart_items")
          .select("quantity")
          .eq("cart_id", cartRow.id);
        if (cartItems && active) {
          setCartCount(
            cartItems.reduce((sum, r) => sum + Number(r.quantity || 0), 0)
          );
        }
      }

      const { data: wishRow } = await supabase
        .from("wishlists")
        .select("id")
        .eq("user_id", authUserId)
        .eq("product_id", productIdParam)
        .maybeSingle();

      if (active) {
        setIsWishlisted(Boolean(wishRow?.id));
      }

      // Sinkronkan jumlah pesanan customer dari tabel `orders`
      const { data: userOrders } = await supabase
        .from("orders")
        .select("id")
        .eq("user_id", authUserId);

      if (Array.isArray(userOrders) && active) {
        setOrdersCount(userOrders.length);
      }
    }

    async function initAuth() {
      const { data: sessionData } = await supabase.auth.getSession();
      const authUser = sessionData?.session?.user ?? null;
      await hydrateSession(
        authUser?.id ?? null,
        authUser?.email ?? "",
        (authUser?.user_metadata as Record<string, unknown>) || {}
      );
    }

    initAuth();

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event, session) => {
      if (!active) return;
      if (session?.user) {
        hydrateSession(
          session.user.id,
          session.user.email ?? "",
          (session.user.user_metadata as Record<string, unknown>) || {}
        );
      } else if (event === "SIGNED_OUT") {
        hydrateSession(null);
      }
    });

    return () => {
      active = false;
      subscription.unsubscribe();
    };
  }, [productIdParam]);

  const activeShade =
    product.shades.find((s) => s.id === selectedShadeId) || product.shades[0];

  const discountPercent =
    product.compareAtPrice && product.compareAtPrice > product.price
      ? Math.round(
          ((product.compareAtPrice - product.price) / product.compareAtPrice) *
            100
        )
      : null;

  const checkoutTargetUrl = `/customer/checkout?product=${encodeURIComponent(
    product.id
  )}&shade=${encodeURIComponent(activeShade.name)}&qty=${quantity}`;

  const requireAuthOrRun = (
    pendingAction: "cart" | "wishlist" | "checkout",
    runWhenAuthed: () => Promise<void> | void
  ) => {
    if (!isLoggedIn || !userId) {
      if (typeof window !== "undefined") {
        window.sessionStorage.setItem(
          "levana_pending_product_action",
          JSON.stringify({
            action: pendingAction,
            productId: product.id,
            shadeName: activeShade.name,
            quantity,
            redirectTo: checkoutTargetUrl,
          })
        );
      }
      router.push(
        `/auth?redirect=${encodeURIComponent(
          pendingAction === "checkout" ? checkoutTargetUrl : `/product/${encodeURIComponent(product.id)}`
        )}`
      );
      return;
    }
    void runWhenAuthed();
  };

  const persistItemToCart = async () => {
    const qtyToAdd = Math.max(1, quantity);
    const currentImage = product.images[activeImageIdx] || "";

    if (typeof window !== "undefined") {
      const raw = window.localStorage.getItem("levana_fallback_cart");
      const list = raw ? JSON.parse(raw) : [];
      list.push({
        id: product.id,
        name: product.name,
        price: product.price,
        quantity: qtyToAdd,
        imageUrl: currentImage,
        variant: activeShade.name,
      });
      window.localStorage.setItem("levana_fallback_cart", JSON.stringify(list));
    }

    if (userId) {
      const { data: existingCart } = await supabase
        .from("carts")
        .select("id")
        .eq("user_id", userId)
        .maybeSingle();

      let activeCartId = existingCart?.id;
      if (!activeCartId) {
        const { data: createdCart } = await supabase
          .from("carts")
          .insert({ user_id: userId })
          .select("id")
          .single();
        activeCartId = createdCart?.id;
      }

      if (activeCartId) {
        await supabase.from("cart_items").insert({
          cart_id: activeCartId,
          product_id: product.id,
          quantity: qtyToAdd,
        });
      }
    }

    setCartCount((prev) => prev + qtyToAdd);
    setActionNotice(
      `${qtyToAdd} item (${product.name} - ${activeShade.name}) ditambahkan ke keranjang.`
    );
  };

  const handleToggleWishlist = async () => {
    if (!userId) return;
    const nextWish = !isWishlisted;
    setIsWishlisted(nextWish);

    if (nextWish) {
      await supabase
        .from("wishlists")
        .upsert(
          { user_id: userId, product_id: product.id },
          { onConflict: "user_id,product_id" }
        );
      setActionNotice("Produk disimpan ke Wishlist kamu.");
    } else {
      await supabase
        .from("wishlists")
        .delete()
        .eq("user_id", userId)
        .eq("product_id", product.id);
      setActionNotice("Produk dihapus dari Wishlist.");
    }
  };

  const handleBuyNowCheckout = async () => {
    await persistItemToCart();
    router.push(checkoutTargetUrl);
  };

  const handleLogout = async () => {
    setMenuOpen(false);
    await supabase.auth.signOut();
    setIsLoggedIn(false);
    setUserId(null);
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

  const homeHref = isLoggedIn ? "/customer/dashboard" : "/";
  const cartHref = isLoggedIn ? "/customer/cart" : "/auth";

  return (
    <div className="min-h-screen bg-[#f7f1ea] text-[#241712]">
      <div className="bg-[#7a1212] px-4 py-1.5 text-center text-[10px] font-semibold tracking-wider text-[#fdf7f2] uppercase">
        PENGIRIMAN CEPAT SE-INDONESIA • DISKON 10% ORDER PERTAMA: KODE
        &lsquo;HELLOMINI&rsquo;
      </div>

      <header className="sticky top-0 z-30 border-b border-[#e8ddd0] bg-[#fbf7f2]/95 backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3 sm:px-6">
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
                        className="flex items-center justify-between px-4 py-2.5 text-[#3b2a22] transition hover:bg-[#fbf7f2]"
                      >
                        <span className="flex items-center gap-3">
                          <ClipboardList className="h-4 w-4 text-[#7a1212]" />
                          <span>Pesanan Saya</span>
                        </span>
                        {ordersCount > 0 && (
                          <span className="rounded-full bg-[#f5e6e6] px-2 py-0.5 text-[10px] font-bold text-[#7a1212]">
                            {ordersCount}
                          </span>
                        )}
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

      <main className="mx-auto max-w-6xl px-4 py-6 pb-14 sm:px-6">
        <div className="flex flex-wrap items-center justify-between gap-2 text-[9px] font-bold tracking-wider uppercase">
          <div className="flex items-center gap-1.5 text-[#8c776b]">
            <Link href={homeHref} className="hover:text-[#7a1212]">
              BERANDA
            </Link>
            <span>/</span>
            <Link href="/shop" className="hover:text-[#7a1212]">
              BELANJA
            </Link>
            <span>/</span>
            <span className="text-[#241712]">
              {product.name} — {activeShade.name}
            </span>
          </div>

          <span className="inline-flex items-center gap-1.5 text-[#7a1212]">
            <span className="h-1.5 w-1.5 rounded-full bg-[#7a1212]" />
            <span>
              STOK TERBATAS: {product.stock} PCS TERSISA UNTUK KLOTER HARI INI
            </span>
          </span>
        </div>

        <div className="mt-5 grid grid-cols-1 gap-8 lg:grid-cols-12">
          <div className="lg:col-span-6">
            <div className="relative aspect-[4/5] w-full overflow-hidden rounded-2xl border border-[#e7dcd0] bg-[#efe6db]">
              <img
                src={product.images[activeImageIdx] || product.images[0]}
                alt={product.name}
                className="h-full w-full object-cover"
              />

              <div className="absolute top-3.5 left-3.5 flex flex-col gap-1.5">
                <span className="w-fit rounded bg-[#7a1212] px-2.5 py-1 text-[9px] font-bold tracking-wider text-white uppercase">
                  {product.badgeText}
                </span>
                <span className="w-fit rounded border border-[#e7dcd0] bg-[#fbf7f2]/95 px-2.5 py-0.5 text-[9px] font-bold tracking-wider text-[#3b2a22] uppercase">
                  {product.materialBadge}
                </span>
              </div>

              <span className="absolute right-3.5 bottom-3.5 rounded-full border border-[#e7dcd0] bg-[#fbf7f2]/95 px-3 py-1 text-[10px] font-medium text-[#3b2a22]">
                Tinggi Model 164 cm • Drape Ringkas
              </span>
            </div>

            <div className="mt-3">
              <div className="flex items-center justify-between text-[9px] font-bold tracking-wider text-[#8c776b] uppercase">
                <span>PRATINJAU SUDUT &amp; VARIAN WARNA</span>
                <span>{product.images.length} TAMPILAN</span>
              </div>

              <div className="mt-2 flex items-center gap-2 overflow-x-auto pb-1">
                {product.images.map((imgSrc, idx) => {
                  const selected = idx === activeImageIdx;
                  return (
                    <button
                      key={`${imgSrc}-${idx}`}
                      type="button"
                      onClick={() => setActiveImageIdx(idx)}
                      className={`h-14 w-14 shrink-0 overflow-hidden rounded-lg border transition ${
                        selected
                          ? "border-2 border-[#7a1212]"
                          : "border-[#dfd2c3] opacity-75 hover:opacity-100"
                      }`}
                    >
                      <img
                        src={imgSrc}
                        alt={`${product.name} tampilan ${idx + 1}`}
                        className="h-full w-full object-cover"
                      />
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          <div className="space-y-4 lg:col-span-6">
            <div className="flex flex-wrap items-center justify-between gap-2 text-[9px] font-bold tracking-wider text-[#8c776b] uppercase">
              <span>{product.categoryLabel}</span>
              <span className="text-[#3b2a22]">
                ★ 4.9{" "}
                <span className="font-normal text-[#8c776b]">
                  (128 ULASAN)
                </span>
              </span>
            </div>

            <h1 className="font-serif text-3xl font-bold text-[#241712]">
              {product.name}
            </h1>

            <div className="flex flex-wrap items-center gap-2.5">
              <span className="font-serif text-2xl font-bold text-[#241712]">
                {formatRupiah(product.price)}
              </span>
              {product.compareAtPrice && (
                <span className="text-xs text-[#9c8a7e] line-through">
                  {formatRupiah(product.compareAtPrice)}
                </span>
              )}
              {discountPercent && (
                <span className="rounded bg-[#f9e7e7] px-2 py-0.5 text-[10px] font-bold text-[#7a1212]">
                  Hemat {discountPercent}%
                </span>
              )}
            </div>

            <p className="flex items-center gap-1.5 text-[11px] font-semibold text-emerald-700">
              <span className="h-2 w-2 rounded-full bg-emerald-600" />
              <span>
                {product.stock > 0
                  ? "Tersedia — Siap kirim dari Studio Jakarta Selatan"
                  : "Stok habis — Menunggu restok kloter berikutnya"}
              </span>
            </p>

            <div className="rounded-xl border border-[#e7dcd0] bg-white p-4">
              <div className="flex items-center justify-between text-[9px] font-bold tracking-wider uppercase">
                <span className="text-[#6b584e]">
                  WARNA TERPILIH:{" "}
                  <strong className="text-[#7a1212]">{activeShade.name}</strong>
                </span>
                <span className="text-[#8c776b]">
                  {product.shades.length} PILIHAN WARNA
                </span>
              </div>

              <div className="mt-3 flex flex-wrap items-center gap-2">
                {product.shades.map((sh) => {
                  const isCurrent = sh.id === activeShade.id;
                  return (
                    <button
                      key={sh.id}
                      type="button"
                      onClick={() => setSelectedShadeId(sh.id)}
                      title={sh.name}
                      aria-label={sh.name}
                      className={`flex h-7 w-7 items-center justify-center rounded-full transition ${
                        isCurrent
                          ? "ring-2 ring-[#7a1212] ring-offset-2 ring-offset-white"
                          : "opacity-85 hover:opacity-100"
                      }`}
                    >
                      <span
                        className="h-5 w-5 rounded-full"
                        style={{ backgroundColor: sh.hex }}
                      />
                    </button>
                  );
                })}
              </div>

              <div className="mt-3.5 rounded-lg border border-[#f0e6da] bg-[#fbf7f2] px-3.5 py-2.5 text-[11px] leading-relaxed text-[#523f36]">
                {activeShade.description}
              </div>
            </div>

            <div className="grid grid-cols-3 gap-2.5 text-center">
              <div className="rounded-xl border border-[#e7dcd0] bg-white px-3 py-2.5">
                <p className="text-[8px] font-bold tracking-wider text-[#9c8a7e] uppercase">
                  UKURAN
                </p>
                <p className="mt-1 text-xs font-bold text-[#7a1212]">
                  {product.sizeText}
                </p>
              </div>
              <div className="rounded-xl border border-[#e7dcd0] bg-white px-3 py-2.5">
                <p className="text-[8px] font-bold tracking-wider text-[#9c8a7e] uppercase">
                  KOMPOSISI
                </p>
                <p className="mt-1 text-xs font-bold text-[#241712]">
                  {product.compositionText}
                </p>
              </div>
              <div className="rounded-xl border border-[#e7dcd0] bg-white px-3 py-2.5">
                <p className="text-[8px] font-bold tracking-wider text-[#9c8a7e] uppercase">
                  DRAPING
                </p>
                <p className="mt-1 text-xs font-bold text-[#7a1212]">
                  {product.drapingText}
                </p>
              </div>
            </div>

            <div className="flex items-start gap-3 rounded-xl border border-[#e7dcd0] bg-[#fbf7f2] p-3.5">
              <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#f5e6e6] text-[#7a1212]">
                <Tag className="h-4 w-4" />
              </div>
              <div className="text-[11px] leading-relaxed text-[#523f36]">
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="text-[9px] font-bold tracking-wider text-[#7a1212] uppercase">
                    PENAWARAN BUNDEL MAHASISWI
                  </span>
                  <span className="rounded bg-[#f9e7e7] px-1.5 py-0.5 text-[8px] font-bold text-[#7a1212] uppercase">
                    HEMAT RP 77K
                  </span>
                </div>
                <p className="mt-0.5">
                  Beli Paket Rotasi 4 Warna hanya{" "}
                  <strong className="font-bold text-[#241712]">
                    Rp 399.000
                  </strong>{" "}
                  untuk rotasi outfit kuliah dari Senin sampai Jumat.
                </p>
              </div>
            </div>

            {actionNotice && (
              <div className="rounded-lg border border-[#dceae0] bg-[#f2f9f4] px-3.5 py-2 text-[11px] font-medium text-emerald-800">
                {actionNotice}
              </div>
            )}

            <div className="flex items-center gap-2.5 pt-1">
              <div className="flex h-11 items-center rounded-xl border border-[#dfd2c3] bg-white px-2">
                <button
                  type="button"
                  onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                  aria-label="Kurangi jumlah"
                  className="p-1.5 text-[#523f36] hover:text-[#7a1212]"
                >
                  <Minus className="h-3.5 w-3.5" />
                </button>
                <span className="min-w-[28px] text-center text-xs font-bold text-[#241712]">
                  {quantity}
                </span>
                <button
                  type="button"
                  onClick={() => setQuantity((q) => q + 1)}
                  aria-label="Tambah jumlah"
                  className="p-1.5 text-[#523f36] hover:text-[#7a1212]"
                >
                  <Plus className="h-3.5 w-3.5" />
                </button>
              </div>

              <button
                type="button"
                onClick={() => requireAuthOrRun("cart", persistItemToCart)}
                className="flex h-11 flex-1 items-center justify-center gap-2 rounded-xl bg-[#7a1212] px-4 text-[10px] font-bold tracking-wider text-white uppercase transition hover:bg-[#5e0d0d]"
              >
                <ShoppingBag className="h-3.5 w-3.5" />
                <span>+ TAMBAHKAN KE KERANJANG</span>
              </button>

              <button
                type="button"
                onClick={() => requireAuthOrRun("wishlist", handleToggleWishlist)}
                aria-label="Simpan ke wishlist"
                className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-[#dfd2c3] bg-white text-[#7a1212] transition hover:border-[#7a1212]"
              >
                <Heart
                  className={`h-4 w-4 ${isWishlisted ? "fill-[#7a1212]" : ""}`}
                />
              </button>
            </div>

            <button
              type="button"
              onClick={() => requireAuthOrRun("checkout", handleBuyNowCheckout)}
              className="flex h-11 w-full items-center justify-center rounded-xl border border-[#dfd2c3] bg-white text-[10px] font-bold tracking-wider text-[#241712] uppercase transition hover:border-[#7a1212] hover:text-[#7a1212]"
            >
              {isLoggedIn
                ? "BELI SEKARANG — CHECKOUT KILAT"
                : "LOGIN DULU UNTUK CHECKOUT"}
            </button>

            <div className="grid grid-cols-2 gap-3 pt-1">
              <div className="flex items-center justify-center gap-2 rounded-xl border border-[#e7dcd0] bg-white px-3 py-2.5 text-[10px] font-semibold text-[#3b2a22]">
                <ShieldCheck className="h-4 w-4 text-[#7a1212]" />
                <span>100% Micro-Modal Alami</span>
              </div>
              <div className="flex items-center justify-center gap-2 rounded-xl border border-[#e7dcd0] bg-white px-3 py-2.5 text-[10px] font-semibold text-[#3b2a22]">
                <Truck className="h-4 w-4 text-[#7a1212]" />
                <span>Pengiriman Cepat Se-Indonesia</span>
              </div>
            </div>
          </div>
        </div>
      </main>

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

export default function ProductDetailPage(): React.JSX.Element {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-[#f7f1ea] text-xs text-[#6b584e]">
          Memuat detail produk...
        </div>
      }
    >
      <ProductDetailInner />
    </Suspense>
  );
}