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
  ChevronDown,
  ClipboardList,
  LogOut,
  MapPin,
  Mail,
  MessageCircle,
  Sparkles,
  ArrowUpRight,
  Clock,
  CheckCircle2,
  Eye,
  X,
  Palette,
  Layers,
} from "lucide-react";

type StyleLookItem = {
  id: string;
  productId: string;
  title: string;
  subtitle: string;
  category:
    | "KULIAH & KAMPUS"
    | "SIDANG & SEMINAR"
    | "HANGOUT & KAFE"
    | "KAPSUL HARIAN";
  shadeName: string;
  shadeHex: string;
  undertoneFit: "WARM" | "COOL" | "NETRAL";
  outfitPair: string;
  stylingTip: string;
  drapeStyle: string;
  prepTime: string;
  price: number;
  imageUrl: string;
  badgeText: string;
};

type DrapeTutorial = {
  id: string;
  title: string;
  occasion: string;
  duration: string;
  pinCount: string;
  summary: string;
  steps: string[];
};

const STYLE_LOOKS: StyleLookItem[] = [
  {
    id: "look-sidang-burgundy",
    productId: "burgundy-elegan",
    title: "Sharp Academic & Sidang Look",
    subtitle: "Siluet tegas, rapi, dan berwibawa untuk momen penting kampus",
    category: "SIDANG & SEMINAR",
    shadeName: "Burgundy Elegan",
    shadeHex: "#7a1212",
    undertoneFit: "WARM",
    outfitPair: "Kemeja putih terstruktur + tailored trousers krem + loafers",
    stylingTip:
      "Selipkan sisi panjang pashmina 160 × 65 cm ke dalam kerah blazer agar garis wajah simetris dan tidak mudah bergeser saat sesi tanya jawab.",
    drapeStyle: "Clean Academic Tuck",
    prepTime: "45 Detik",
    price: 119000,
    imageUrl: "/images/product-burgundy.png",
    badgeText: "EDITOR'S PICK",
  },
  {
    id: "look-kuliah-dusty",
    productId: "mawar-dusty",
    title: "Soft Campus Morning Routine",
    subtitle: "Ringan dan breathable untuk jadwal kelas pagi hingga sore",
    category: "KULIAH & KAMPUS",
    shadeName: "Mawar Dusty",
    shadeHex: "#b87a7a",
    undertoneFit: "WARM",
    outfitPair: "Kaos katun bersih + cardigan rajut gading + tote bag kanvas",
    stylingTip:
      "Gunakan lilitan longgar satu putaran tanpa jarum berlebih agar sirkulasi udara tetap sejuk saat berpindah gedung kuliah.",
    drapeStyle: "Effortless Loose Loop",
    prepTime: "30 Detik",
    price: 119000,
    imageUrl: "/images/product-mawar.png",
    badgeText: "PALING DIMINATI",
  },
  {
    id: "look-kafe-sage",
    productId: "sage-lembut",
    title: "Calm Afternoon Study & Café",
    subtitle: "Nuansa dedaunan sejuk yang menenangkan mata",
    category: "HANGOUT & KAFE",
    shadeName: "Sage Lembut",
    shadeHex: "#8f9e8b",
    undertoneFit: "COOL",
    outfitPair: "Kemeja poplin oatmeal + rok lurus + sling bag minimalis",
    stylingTip:
      "Padukan shade Sage Lembut dengan aksesori perak tipis atau jam tangan kulit netral untuk tampilan clean aesthetic.",
    drapeStyle: "Side-Pin Minimalist",
    prepTime: "40 Detik",
    price: 119000,
    imageUrl: "/images/product-sage.png",
    badgeText: "COOL EARTHY",
  },
  {
    id: "look-kapsul-espresso",
    productId: "espresso-klasik",
    title: "Effortless 5-Day Capsule Base",
    subtitle: "Warna fondasi lemari kapsul yang masuk ke semua busana",
    category: "KAPSUL HARIAN",
    shadeName: "Espresso Klasik",
    shadeHex: "#4b3228",
    undertoneFit: "NETRAL",
    outfitPair: "Blouse garis lembut / tunik mocca + celana bahan gelap",
    stylingTip:
      "Pilihan paling aman saat terburu-buru di pagi hari karena kontras warnanya langsung merapikan tampilan outfit polos.",
    drapeStyle: "Classic Shoulder Drape",
    prepTime: "30 Detik",
    price: 119000,
    imageUrl: "/images/product-espresso.png",
    badgeText: "ESENSIAL NETRAL",
  },
];

const DRAPE_TUTORIALS: DrapeTutorial[] = [
  {
    id: "clean-tuck",
    title: "1. Clean Academic Tuck",
    occasion: "Sidang Skripsi, Seminar & Presentasi",
    duration: "45 Detik",
    pinCount: "1 Pentul Dagu",
    summary:
      "Dimensi ringkas 160 × 65 cm membuat bagian leher tidak menumpuk tebal saat dimasukkan ke kerah kemeja atau blazer.",
    steps: [
      "Letakkan pashmina dengan satu sisi lebih panjang (perbandingan 1 : 2), sematkan 1 pentul kecil di bawah dagu.",
      "Bawa sisi yang panjang melingkar rapi melewati leher menuju bahu berlawanan.",
      "Rapikan ujung kain ke dalam kerah blazer sehingga garis bahu tampak bersih dan profesional.",
    ],
  },
  {
    id: "loose-loop",
    title: "2. Effortless Loose Loop",
    occasion: "Kelas Reguler & Mobilitas Kampus",
    duration: "30 Detik",
    pinCount: "Tanpa Pentul / 1 Magnet",
    summary:
      "Memanfaatkan karakter jatuh alami serat 100% Micro-Modal yang langsung membingkai wajah tanpa perlu disetrika ulang.",
    steps: [
      "Posisikan kedua sisi sama panjang di atas ciput katun.",
      "Sampirkan sisi kanan menyilang santai ke bahu kiri dengan sedikit ruang longgar di area leher.",
      "Biarkan sisi kiri menjuntai alami di depan bahu untuk siluet ringan.",
    ],
  },
  {
    id: "formal-drape",
    title: "3. Soft Frame Layer",
    occasion: "Hangout Kafe, Organisasi & Acara Sore",
    duration: "50 Detik",
    pinCount: "1 Pentul Dagu + 1 Samping",
    summary:
      "Memberi efek lipatan lembut di sisi pipi yang halus dan tidak kaku.",
    steps: [
      "Sematkan pashmina di bawah dagu dengan posisi sisi kanan sedikit lebih panjang.",
      "Angkat sisi panjang ke atas kepala membentuk lipatan halus, lalu kunci di sisi pelipis.",
      "Tarik perlahan bagian depan dada agar jatuh simetris dan anggun.",
    ],
  },
];

const OUTFIT_CHIPS = [
  {
    id: "white",
    label: "Putih / Gading",
    swatch: "#faf7f2",
    recommendedProductId: "burgundy-elegan",
    reason:
      "Kontras klasik yang membuat wajah tampak cerah dan berkarakter saat memakai atasan putih.",
  },
  {
    id: "oatmeal",
    label: "Krem / Oatmeal",
    swatch: "#dfd3c3",
    recommendedProductId: "espresso-klasik",
    reason:
      "Gradasi tone bumi (earth-on-earth) yang hangat, tenang, dan mudah dipadukan.",
  },
  {
    id: "denim",
    label: "Denim / Biru Pucat",
    swatch: "#8fa6b8",
    recommendedProductId: "sage-lembut",
    reason:
      "Perpaduan cool tone yang segar untuk suasana kampus maupun kerja kelompok di kafe.",
  },
  {
    id: "charcoal",
    label: "Hitam / Abu Gelap",
    swatch: "#363230",
    recommendedProductId: "mawar-dusty",
    reason:
      "Sentuhan Mawar Dusty melembutkan busana gelap sehingga tampilan tetap manis dan tidak kaku.",
  },
];

function formatRupiah(amount: number) {
  return `Rp ${Number(amount || 0).toLocaleString("id-ID")}`;
}

function StylePageInner(): React.JSX.Element {
  const router = useRouter();
  const searchParams = useSearchParams();
  const initialQuery = searchParams?.get("q") || "";

  const [query, setQuery] = useState<string>(initialQuery);
  const [selectedCategory, setSelectedCategory] = useState<string>("SEMUA GAYA");
  const [activeTutorialId, setActiveTutorialId] = useState<string>(
    DRAPE_TUTORIALS[0].id
  );
  const [selectedOutfitId, setSelectedOutfitId] = useState<string>(
    OUTFIT_CHIPS[0].id
  );
  const [activeLookModal, setActiveLookModal] = useState<StyleLookItem | null>(
    null
  );

  const [isLoggedIn, setIsLoggedIn] = useState<boolean>(false);
  const [userId, setUserId] = useState<string | null>(null);
  const [fullName, setFullName] = useState<string>("Member Levana");
  const [email, setEmail] = useState<string>("");
  const [avatarUrl, setAvatarUrl] = useState<string>("");
  const [menuOpen, setMenuOpen] = useState<boolean>(false);
  const profileRef = useRef<HTMLDivElement | null>(null);

  const [cartCount, setCartCount] = useState<number>(0);
  const [savedProductIds, setSavedProductIds] = useState<string[]>([]);
  const [notice, setNotice] = useState<string | null>(null);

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
    if (initialQuery) {
      setQuery(initialQuery);
    }
  }, [initialQuery]);

  useEffect(() => {
    let active = true;

    async function loadUserState() {
      const { data: sessionData } = await supabase.auth.getSession();
      const authUser = sessionData?.session?.user;

      if (!authUser) {
        if (active) {
          setIsLoggedIn(false);
          setUserId(null);
          if (typeof window !== "undefined") {
            const rawFallback = window.localStorage.getItem(
              "levana_fallback_cart"
            );
            if (rawFallback) {
              try {
                const parsed = JSON.parse(rawFallback);
                if (Array.isArray(parsed)) {
                  setCartCount(
                    parsed.reduce(
                      (acc, r) => acc + Number(r.quantity || 1),
                      0
                    )
                  );
                }
              } catch {
                setCartCount(0);
              }
            }
          }
        }
        return;
      }

      if (!active) return;
      setIsLoggedIn(true);
      setUserId(authUser.id);

      const { data: profileRow } = await supabase
        .from("profiles")
        .select("name, email, avatar_url")
        .eq("id", authUser.id)
        .maybeSingle();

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

      const { data: cartRow } = await supabase
        .from("carts")
        .select("id")
        .eq("user_id", authUser.id)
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

      const { data: wishRows } = await supabase
        .from("wishlists")
        .select("product_id")
        .eq("user_id", authUser.id);

      if (Array.isArray(wishRows) && active) {
        setSavedProductIds(wishRows.map((w) => String(w.product_id)));
      }
    }

    loadUserState();
    return () => {
      active = false;
    };
  }, []);

  const handleToggleWishlist = async (productId: string, title: string) => {
    if (!isLoggedIn || !userId) {
      router.push("/auth");
      return;
    }

    const exists = savedProductIds.includes(productId);
    setSavedProductIds((prev) =>
      exists ? prev.filter((id) => id !== productId) : [...prev, productId]
    );

    if (exists) {
      await supabase
        .from("wishlists")
        .delete()
        .eq("user_id", userId)
        .eq("product_id", productId);
      setNotice(`"${title}" dihapus dari Wishlist.`);
    } else {
      await supabase
        .from("wishlists")
        .upsert(
          { user_id: userId, product_id: productId },
          { onConflict: "user_id,product_id" }
        );
      setNotice(`"${title}" disimpan ke Wishlist kamu.`);
    }
  };

  const handleQuickAddCart = async (look: StyleLookItem) => {
    if (!isLoggedIn || !userId) {
      router.push("/auth");
      return;
    }

    if (typeof window !== "undefined") {
      const raw = window.localStorage.getItem("levana_fallback_cart");
      const list = raw ? JSON.parse(raw) : [];
      list.push({
        id: look.productId,
        name: `Mini Pashmina — ${look.shadeName}`,
        price: look.price,
        quantity: 1,
        imageUrl: look.imageUrl,
        variant: look.shadeName.toUpperCase(),
      });
      window.localStorage.setItem("levana_fallback_cart", JSON.stringify(list));
    }

    const { data: existingCart } = await supabase
      .from("carts")
      .select("id")
      .eq("user_id", userId)
      .maybeSingle();

    let cartId = existingCart?.id;
    if (!cartId) {
      const { data: newCart } = await supabase
        .from("carts")
        .insert({ user_id: userId })
        .select("id")
        .single();
      cartId = newCart?.id;
    }

    if (cartId) {
      await supabase.from("cart_items").insert({
        cart_id: cartId,
        product_id: look.productId,
        quantity: 1,
      });
    }

    setCartCount((c) => c + 1);
    setNotice(
      `Mini Pashmina — ${look.shadeName} berhasil ditambahkan ke keranjang.`
    );
  };

  const handleLogout = async () => {
    setMenuOpen(false);
    await supabase.auth.signOut();
    setIsLoggedIn(false);
    setUserId(null);
    router.refresh();
  };

  const categories = [
    "SEMUA GAYA",
    "KULIAH & KAMPUS",
    "SIDANG & SEMINAR",
    "HANGOUT & KAFE",
    "KAPSUL HARIAN",
  ];

  const filteredLooks = STYLE_LOOKS.filter((look) => {
    const q = query.trim().toLowerCase();
    const matchQuery =
      !q ||
      look.title.toLowerCase().includes(q) ||
      look.shadeName.toLowerCase().includes(q) ||
      look.outfitPair.toLowerCase().includes(q) ||
      look.stylingTip.toLowerCase().includes(q);

    const matchCategory =
      selectedCategory === "SEMUA GAYA" || look.category === selectedCategory;

    return matchQuery && matchCategory;
  });

  const activeTutorial =
    DRAPE_TUTORIALS.find((t) => t.id === activeTutorialId) ||
    DRAPE_TUTORIALS[0];

  const selectedOutfit =
    OUTFIT_CHIPS.find((o) => o.id === selectedOutfitId) || OUTFIT_CHIPS[0];

  const matchedLook =
    STYLE_LOOKS.find(
      (l) => l.productId === selectedOutfit.recommendedProductId
    ) || STYLE_LOOKS[0];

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
      {/* Top Announcement Bar */}
      <div className="bg-[#7a1212] px-4 py-1.5 text-center text-[10px] font-semibold tracking-wider text-[#fdf7f2] uppercase">
        PENGIRIMAN CEPAT SE-INDONESIA • DISKON 10% ORDER PERTAMA: KODE
        &lsquo;HELLOMINI&rsquo;
      </div>

      {/* Navbar */}
      <header className="sticky top-0 z-30 border-b border-[#e8ddd0] bg-[#fbf7f2]/95 backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3 sm:px-6">
          <Link href={homeHref} className="leading-none">
            <span className="font-serif text-lg font-bold tracking-wide text-[#7a1212]">
              LEVANA
            </span>
            <span className="ml-1 text-[10px] font-semibold tracking-widest text-[#8c776b] uppercase">
              • STUDIO
            </span>
          </Link>

          <nav className="hidden items-center gap-6 text-[11px] font-semibold tracking-wider text-[#523f36] uppercase md:flex">
            <Link href={homeHref} className="hover:text-[#7a1212]">
              BERANDA
            </Link>
            <Link href="/shop" className="hover:text-[#7a1212]">
              BELANJA
            </Link>

            <div className="group relative">
              <Link
                href="/style"
                className="inline-flex items-center gap-1 py-1 text-[#7a1212]"
              >
                <span>INSPIRASI GAYA</span>
                <ChevronDown className="h-3 w-3" />
              </Link>

              <div className="invisible absolute top-full left-0 z-40 mt-1 w-60 rounded-2xl border border-[#e7dcd0] bg-white p-1.5 opacity-0 shadow-lg transition-all group-hover:visible group-hover:opacity-100">
                <Link
                  href="/style"
                  className="block rounded-xl bg-[#fbf7f2] px-3.5 py-2.5 transition"
                >
                  <span className="block text-[11px] font-bold tracking-normal text-[#241712] normal-case">
                    Lookbook &amp; Inspirasi Gaya
                  </span>
                  <span className="block text-[10px] font-normal tracking-normal text-[#8c776b] normal-case">
                    Galeri outfit kampus, sidang &amp; kafe
                  </span>
                </Link>

                <Link
                  href="/style-ai"
                  className="mt-0.5 block rounded-xl px-3.5 py-2.5 transition hover:bg-[#fff8f8]"
                >
                  <span className="block text-[11px] font-bold tracking-normal text-[#7a1212] normal-case">
                    Style AI • Padu-Padan Personal
                  </span>
                  <span className="block text-[10px] font-normal tracking-normal text-[#8c776b] normal-case">
                    Cocokkan undertone &amp; warna baju
                  </span>
                </Link>
              </div>
            </div>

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
            <button
              type="button"
              onClick={() => {
                const el = document.getElementById("style-search-input");
                el?.focus();
              }}
              aria-label="Cari inspirasi gaya"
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

      <main className="mx-auto max-w-6xl space-y-8 px-4 py-6 pb-16 sm:px-6">
        {/* Breadcrumb */}
        <div className="text-[9px] font-bold tracking-wider text-[#8c776b] uppercase">
          <Link href={homeHref} className="hover:text-[#7a1212]">
            BERANDA
          </Link>
          <span className="mx-1.5">/</span>
          <span className="text-[#7a1212]">INSPIRASI GAYA</span>
        </div>

        {/* Section 1: Editorial Hero Split Lookbook */}
        <section className="overflow-hidden rounded-3xl border border-[#e7dcd0] bg-white">
          <div className="grid grid-cols-1 lg:grid-cols-12">
            <div className="flex flex-col justify-between p-6 sm:p-8 lg:col-span-7">
              <div>
                <span className="inline-flex items-center gap-1.5 rounded-full bg-[#f9e7e7] px-3 py-1 text-[9px] font-bold tracking-widest text-[#7a1212] uppercase">
                  <Sparkles className="h-3 w-3" />
                  <span>EDITORIAL LOOKBOOK • MINI PASHMINA 160 × 65 CM</span>
                </span>

                <h1 className="mt-3 font-serif text-3xl leading-tight font-bold text-[#241712] sm:text-4xl">
                  Satu Siluet Ringkas untuk Setiap Agenda Kampus.
                </h1>

                <p className="mt-2.5 max-w-xl text-xs leading-relaxed text-[#6b584e]">
                  Jelajahi kurasi gaya harian mahasiswi dengan bahan 100%
                  Micro-Modal yang adem, jatuh lembut tanpa menumpuk di leher,
                  dan siap pakai dalam hitungan detik.
                </p>

                <div className="mt-5 grid grid-cols-3 gap-2.5 sm:max-w-md">
                  <div className="rounded-xl border border-[#f0e6da] bg-[#fbf7f2] p-3">
                    <p className="font-serif text-lg font-bold text-[#7a1212]">
                      30 dtk
                    </p>
                    <p className="text-[10px] text-[#6b584e]">
                      Praktis Tanpa Ribet
                    </p>
                  </div>
                  <div className="rounded-xl border border-[#f0e6da] bg-[#fbf7f2] p-3">
                    <p className="font-serif text-lg font-bold text-[#241712]">
                      160×65
                    </p>
                    <p className="text-[10px] text-[#6b584e]">
                      Proporsi Mini Presisi
                    </p>
                  </div>
                  <div className="rounded-xl border border-[#f0e6da] bg-[#fbf7f2] p-3">
                    <p className="font-serif text-lg font-bold text-[#7a1212]">
                      4+ Tone
                    </p>
                    <p className="text-[10px] text-[#6b584e]">
                      Rotasi Lemari Kapsul
                    </p>
                  </div>
                </div>
              </div>

              <div className="mt-6 flex flex-wrap items-center gap-2.5 pt-2">
                <Link
                  href="/style-ai"
                  className="inline-flex items-center gap-1.5 rounded-xl bg-[#7a1212] px-4 py-2.5 text-[10px] font-bold tracking-wider text-white uppercase transition hover:bg-[#5e0d0d]"
                >
                  <span>COBA STYLE AI • PADU-PADAN</span>
                  <ArrowUpRight className="h-3.5 w-3.5" />
                </Link>
                <Link
                  href="/shop"
                  className="inline-flex items-center gap-1.5 rounded-xl border border-[#dfd2c3] bg-[#fbf7f2] px-4 py-2.5 text-[10px] font-bold tracking-wider text-[#241712] uppercase transition hover:border-[#7a1212]"
                >
                  <span>LIHAT SEMUA SHADE</span>
                </Link>
              </div>
            </div>

            <div className="relative min-h-[280px] bg-[#efe6db] lg:col-span-5">
              <img
                src="/images/product-burgundy.png"
                alt="Featured Look Levana Studio"
                className="h-full w-full object-cover"
              />
              <div className="absolute inset-x-4 bottom-4 rounded-2xl border border-[#e7dcd0] bg-[#fbf7f2]/95 p-3.5 backdrop-blur">
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <p className="text-[8px] font-bold tracking-wider text-[#7a1212] uppercase">
                      FEATURED LOOK OF THE WEEK
                    </p>
                    <p className="font-serif text-sm font-bold text-[#241712]">
                      Burgundy Elegan • Clean Academic Tuck
                    </p>
                  </div>
                  <Link
                    href="/product/burgundy-elegan"
                    className="rounded-lg bg-[#7a1212] px-3 py-1.5 text-[9px] font-bold tracking-wider text-white uppercase hover:bg-[#5e0d0d]"
                  >
                    SHOP LOOK
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </section>

        {notice && (
          <div className="rounded-xl border border-[#dceae0] bg-[#f2f9f4] px-4 py-2.5 text-xs font-medium text-emerald-800">
            {notice}
          </div>
        )}

        {/* Section 2: Interactive Outfit & Shade Matcher */}
        <section className="rounded-2xl border border-[#e7dcd0] bg-white p-5 sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#f0e6da] pb-4">
            <div className="flex items-center gap-2.5">
              <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#f9e7e7] text-[#7a1212]">
                <Palette className="h-4 w-4" />
              </span>
              <div>
                <h2 className="font-serif text-lg font-bold text-[#241712]">
                  Mix &amp; Match Warna Baju Harian
                </h2>
                <p className="text-[11px] text-[#6b584e]">
                  Pilih warna atasan yang sedang kamu pakai hari ini untuk
                  melihat rekomendasi shade pashmina terbaik.
                </p>
              </div>
            </div>
            <Link
              href="/style-ai"
              className="rounded bg-[#fbf7f2] px-2.5 py-1 text-[9px] font-bold tracking-wider text-[#7a1212] uppercase hover:underline"
            >
              ANALISIS LENGKAP DI STYLE AI →
            </Link>
          </div>

          <div className="mt-4 grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-center">
            <div className="space-y-3 lg:col-span-6">
              <p className="text-[9px] font-bold tracking-wider text-[#6b584e] uppercase">
                1. PILIH WARNA ATASAN / OUTFIT KAMU:
              </p>
              <div className="grid grid-cols-2 gap-2.5">
                {OUTFIT_CHIPS.map((chip) => {
                  const active = chip.id === selectedOutfit.id;
                  return (
                    <button
                      key={chip.id}
                      type="button"
                      onClick={() => setSelectedOutfitId(chip.id)}
                      className={`flex items-center gap-2.5 rounded-xl border px-3.5 py-2.5 text-left text-xs transition ${
                        active
                          ? "border-[#7a1212] bg-[#fff8f8] font-bold text-[#241712]"
                          : "border-[#e7dcd0] bg-[#fbf7f2] text-[#523f36] hover:border-[#cbb9a7]"
                      }`}
                    >
                      <span
                        className="h-5 w-5 shrink-0 rounded-full border border-[#cbb9a7]"
                        style={{ backgroundColor: chip.swatch }}
                      />
                      <span>{chip.label}</span>
                    </button>
                  );
                })}
              </div>
              <div className="rounded-xl border border-[#f2e8dc] bg-[#fbf7f2] p-3.5 text-[11px] leading-relaxed text-[#523f36]">
                <strong className="text-[#7a1212]">Catatan Stylist: </strong>
                {selectedOutfit.reason}
              </div>
            </div>

            <div className="lg:col-span-6">
              <div className="flex flex-col gap-4 rounded-2xl border border-[#e7dcd0] bg-[#fbf7f2] p-4 sm:flex-row sm:items-center">
                <img
                  src={matchedLook.imageUrl}
                  alt={matchedLook.shadeName}
                  className="h-32 w-24 shrink-0 rounded-xl border border-[#e7dcd0] object-cover"
                />
                <div className="flex-1">
                  <span className="text-[8px] font-bold tracking-wider text-[#7a1212] uppercase">
                    REKOMENDASI SHADE TERBAIK
                  </span>
                  <h3 className="mt-0.5 font-serif text-lg font-bold text-[#241712]">
                    Mini Pashmina — {matchedLook.shadeName}
                  </h3>
                  <p className="mt-1 text-[11px] text-[#6b584e]">
                    {matchedLook.subtitle}
                  </p>
                  <div className="mt-3 flex flex-wrap items-center gap-2">
                    <Link
                      href={`/product/${encodeURIComponent(
                        matchedLook.productId
                      )}`}
                      className="rounded-lg bg-[#7a1212] px-3.5 py-1.5 text-[9px] font-bold tracking-wider text-white uppercase hover:bg-[#5e0d0d]"
                    >
                      LIHAT DETAIL
                    </Link>
                    <button
                      type="button"
                      onClick={() => handleQuickAddCart(matchedLook)}
                      className="rounded-lg border border-[#dfd2c3] bg-white px-3 py-1.5 text-[9px] font-bold tracking-wider text-[#241712] uppercase hover:border-[#7a1212]"
                    >
                      + KERANJANG
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Section 3: Filter & Gallery Lookbook */}
        <section className="space-y-4">
          <div className="flex flex-col gap-3 rounded-2xl border border-[#e7dcd0] bg-white p-4 md:flex-row md:items-center md:justify-between">
            <div className="relative w-full md:max-w-sm">
              <Search className="pointer-events-none absolute top-1/2 left-3.5 h-3.5 w-3.5 -translate-y-1/2 text-[#8c776b]" />
              <input
                id="style-search-input"
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Cari look, shade warna, atau outfit..."
                className="w-full rounded-xl border border-[#dfd2c3] bg-[#fbf7f2] py-2 pr-3 pl-9 text-xs text-[#241712] placeholder:text-[#9c8a7e] outline-none focus:border-[#7a1212]"
              />
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              {categories.map((cat) => {
                const active = selectedCategory === cat;
                return (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setSelectedCategory(cat)}
                    className={`rounded-lg px-3 py-1.5 text-[9px] font-bold tracking-wider uppercase transition ${
                      active
                        ? "bg-[#7a1212] text-white"
                        : "border border-[#dfd2c3] bg-[#fbf7f2] text-[#523f36] hover:border-[#7a1212]"
                    }`}
                  >
                    {cat}
                  </button>
                );
              })}
            </div>
          </div>

          {filteredLooks.length === 0 ? (
            <div className="rounded-2xl border border-[#e7dcd0] bg-white p-10 text-center text-xs text-[#6b584e]">
              Inspirasi gaya tidak ditemukan.{" "}
              <button
                type="button"
                onClick={() => {
                  setQuery("");
                  setSelectedCategory("SEMUA GAYA");
                }}
                className="font-bold text-[#7a1212] underline"
              >
                Reset Filter
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
              {filteredLooks.map((look) => {
                const wished = savedProductIds.includes(look.productId);
                return (
                  <article
                    key={look.id}
                    className="group flex flex-col justify-between overflow-hidden rounded-2xl border border-[#e7dcd0] bg-white transition hover:border-[#cbb9a7]"
                  >
                    <div>
                      <div className="relative aspect-[4/5] w-full overflow-hidden bg-[#efe6db]">
                        <img
                          src={look.imageUrl}
                          alt={look.title}
                          className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
                        />

                        <span className="absolute top-3 left-3 rounded bg-[#7a1212] px-2 py-0.5 text-[8px] font-bold tracking-wider text-white uppercase">
                          {look.badgeText}
                        </span>

                        <button
                          type="button"
                          onClick={() =>
                            handleToggleWishlist(look.productId, look.title)
                          }
                          aria-label={`Simpan ${look.title} ke wishlist`}
                          className="absolute top-3 right-3 rounded-full bg-white/95 p-1.5 text-[#7a1212] shadow-2xs transition hover:scale-105"
                        >
                          <Heart
                            className={`h-3.5 w-3.5 ${
                              wished ? "fill-[#7a1212]" : ""
                            }`}
                          />
                        </button>

                        <button
                          type="button"
                          onClick={() => setActiveLookModal(look)}
                          className="absolute right-3 bottom-3 inline-flex items-center gap-1 rounded-full border border-[#e7dcd0] bg-[#fbf7f2]/95 px-2.5 py-1 text-[9px] font-bold text-[#241712] transition hover:border-[#7a1212] hover:text-[#7a1212]"
                        >
                          <Eye className="h-3 w-3 text-[#7a1212]" />
                          <span>DETAIL GAYA</span>
                        </button>
                      </div>

                      <div className="p-4">
                        <div className="flex items-center justify-between gap-2 text-[8px] font-bold tracking-wider uppercase">
                          <span className="text-[#7a1212]">{look.category}</span>
                          <span className="inline-flex items-center gap-1 text-[#8c776b]">
                            <Clock className="h-2.5 w-2.5" />
                            <span>{look.prepTime}</span>
                          </span>
                        </div>

                        <h3 className="mt-1 font-serif text-base font-bold text-[#241712]">
                          {look.title}
                        </h3>

                        <div className="mt-1.5 flex items-center gap-1.5 text-[10px] font-semibold text-[#523f36]">
                          <span
                            className="h-2.5 w-2.5 rounded-full"
                            style={{ backgroundColor: look.shadeHex }}
                          />
                          <span>{look.shadeName}</span>
                        </div>

                        <p className="mt-2 line-clamp-2 text-[11px] leading-relaxed text-[#6b584e]">
                          {look.stylingTip}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center justify-between border-t border-[#f0e6da] bg-[#fbf7f2] px-4 py-3">
                      <span className="font-serif text-xs font-bold text-[#241712]">
                        {formatRupiah(look.price)}
                      </span>
                      <Link
                        href={`/product/${encodeURIComponent(look.productId)}`}
                        className="rounded-lg bg-[#7a1212] px-3 py-1.5 text-[9px] font-bold tracking-wider text-white uppercase hover:bg-[#5e0d0d]"
                      >
                        LIHAT PRODUK
                      </Link>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </section>

        {/* Section 4: Panduan Lilitan 30 Detik */}
        <section className="rounded-2xl border border-[#e7dcd0] bg-white p-5 sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#f0e6da] pb-4">
            <div className="flex items-center gap-2.5">
              <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#f9e7e7] text-[#7a1212]">
                <Layers className="h-4 w-4" />
              </span>
              <div>
                <h2 className="font-serif text-lg font-bold text-[#241712]">
                  Panduan Lilitan Mini Pashmina 160 × 65 cm
                </h2>
                <p className="text-[11px] text-[#6b584e]">
                  Pilih gaya lilitan sesuai agenda kuliah atau acara harianmu.
                </p>
              </div>
            </div>
          </div>

          <div className="mt-4 flex flex-wrap gap-2">
            {DRAPE_TUTORIALS.map((tut) => {
              const active = tut.id === activeTutorial.id;
              return (
                <button
                  key={tut.id}
                  type="button"
                  onClick={() => setActiveTutorialId(tut.id)}
                  className={`rounded-xl px-4 py-2 text-xs font-bold transition ${
                    active
                      ? "bg-[#7a1212] text-white"
                      : "border border-[#dfd2c3] bg-[#fbf7f2] text-[#523f36] hover:border-[#7a1212]"
                  }`}
                >
                  {tut.title}
                </button>
              );
            })}
          </div>

          <div className="mt-4 rounded-2xl border border-[#f0e6da] bg-[#fbf7f2] p-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <p className="text-[9px] font-bold tracking-wider text-[#7a1212] uppercase">
                  COCOK UNTUK: {activeTutorial.occasion}
                </p>
                <h3 className="mt-0.5 font-serif text-lg font-bold text-[#241712]">
                  {activeTutorial.title}
                </h3>
              </div>
              <div className="flex items-center gap-2 text-[10px] font-bold">
                <span className="rounded-full border border-[#dfd2c3] bg-white px-3 py-1 text-[#241712]">
                  Durasi: {activeTutorial.duration}
                </span>
                <span className="rounded-full border border-[#dfd2c3] bg-white px-3 py-1 text-[#7a1212]">
                  {activeTutorial.pinCount}
                </span>
              </div>
            </div>

            <p className="mt-2 text-xs leading-relaxed text-[#523f36]">
              {activeTutorial.summary}
            </p>

            <div className="mt-4 grid grid-cols-1 gap-3 md:grid-cols-3">
              {activeTutorial.steps.map((step, index) => (
                <div
                  key={`${activeTutorial.id}-step-${index}`}
                  className="rounded-xl border border-[#e7dcd0] bg-white p-3.5"
                >
                  <span className="inline-flex items-center gap-1 text-[9px] font-bold tracking-wider text-[#7a1212] uppercase">
                    <CheckCircle2 className="h-3 w-3" />
                    <span>LANGKAH {index + 1}</span>
                  </span>
                  <p className="mt-1.5 text-[11px] leading-relaxed text-[#3b2a22]">
                    {step}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </section>
      </main>

      {/* Modal Detail Gaya */}
      {activeLookModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4 backdrop-blur-xs">
          <div className="relative w-full max-w-2xl overflow-hidden rounded-3xl border border-[#e7dcd0] bg-white shadow-xl">
            <button
              type="button"
              onClick={() => setActiveLookModal(null)}
              aria-label="Tutup modal"
              className="absolute top-3.5 right-3.5 z-10 rounded-full bg-white/95 p-2 text-[#241712] shadow-sm hover:text-[#7a1212]"
            >
              <X className="h-4 w-4" />
            </button>

            <div className="grid grid-cols-1 sm:grid-cols-12">
              <div className="aspect-[4/5] bg-[#efe6db] sm:col-span-5 sm:aspect-auto">
                <img
                  src={activeLookModal.imageUrl}
                  alt={activeLookModal.title}
                  className="h-full w-full object-cover"
                />
              </div>

              <div className="flex flex-col justify-between p-6 sm:col-span-7">
                <div>
                  <span className="text-[9px] font-bold tracking-wider text-[#7a1212] uppercase">
                    {activeLookModal.category} • {activeLookModal.drapeStyle}
                  </span>
                  <h3 className="mt-1 font-serif text-2xl font-bold text-[#241712]">
                    {activeLookModal.title}
                  </h3>

                  <div className="mt-2 inline-flex items-center gap-2 rounded-full border border-[#e7dcd0] bg-[#fbf7f2] px-3 py-1 text-[11px] font-semibold">
                    <span
                      className="h-3 w-3 rounded-full"
                      style={{ backgroundColor: activeLookModal.shadeHex }}
                    />
                    <span>Shade: {activeLookModal.shadeName}</span>
                  </div>

                  <div className="mt-4 space-y-2.5 text-xs text-[#523f36]">
                    <div className="rounded-xl border border-[#f0e6da] bg-[#fbf7f2] p-3">
                      <p className="text-[9px] font-bold tracking-wider text-[#8c776b] uppercase">
                        RESEP PADU PADAN OUTFIT
                      </p>
                      <p className="mt-1 font-medium text-[#241712]">
                        {activeLookModal.outfitPair}
                      </p>
                    </div>

                    <div>
                      <p className="text-[9px] font-bold tracking-wider text-[#8c776b] uppercase">
                        TIPS STYLING STUDIO
                      </p>
                      <p className="mt-1 leading-relaxed">
                        {activeLookModal.stylingTip}
                      </p>
                    </div>
                  </div>
                </div>

                <div className="mt-6 flex flex-wrap items-center gap-2 border-t border-[#f0e6da] pt-4">
                  <button
                    type="button"
                    onClick={() => {
                      void handleQuickAddCart(activeLookModal);
                      setActiveLookModal(null);
                    }}
                    className="flex-1 rounded-xl bg-[#7a1212] px-4 py-2.5 text-[10px] font-bold tracking-wider text-white uppercase hover:bg-[#5e0d0d]"
                  >
                    + TAMBAH KE KERANJANG
                  </button>
                  <Link
                    href={`/product/${encodeURIComponent(
                      activeLookModal.productId
                    )}`}
                    className="rounded-xl border border-[#dfd2c3] bg-[#fbf7f2] px-4 py-2.5 text-[10px] font-bold tracking-wider text-[#241712] uppercase hover:border-[#7a1212]"
                  >
                    DETAIL PRODUK
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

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

export default function StylePage(): React.JSX.Element {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-[#f7f1ea] text-xs text-[#6b584e]">
          Memuat inspirasi gaya...
        </div>
      }
    >
      <StylePageInner />
    </Suspense>
  );
}