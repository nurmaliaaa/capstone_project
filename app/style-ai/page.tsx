"use client";

import React, { Suspense, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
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
  Wand2,
  CheckCircle2,
  RotateCcw,
  ArrowRight,
  Palette,
  Calendar,
  Shirt,
  Smile,
} from "lucide-react";

type UndertoneId = "neutral" | "warm" | "cool";
type OccasionId = "campus" | "thesis" | "cafe" | "formal";
type OutfitColorId = "white" | "oatmeal" | "dark" | "denim";
type FaceShapeId = "round" | "oval" | "square" | "heart";

type ShadeCatalogItem = {
  productId: string;
  shadeName: string;
  shadeHex: string;
  price: number;
  imageUrl: string;
  undertoneBest: UndertoneId[];
  occasionsBest: OccasionId[];
  outfitBest: OutfitColorId[];
  tagline: string;
  drapeTitle: string;
  drapeInstruction: string;
};

const SHADE_CATALOG: ShadeCatalogItem[] = [
  {
    productId: "burgundy-elegan",
    shadeName: "Burgundy Elegan",
    shadeHex: "#7a1212",
    price: 119000,
    imageUrl: "/images/product-burgundy.png",
    undertoneBest: ["neutral", "warm"],
    occasionsBest: ["thesis", "formal", "campus"],
    outfitBest: ["white", "oatmeal"],
    tagline:
      "Merah marun dalam yang memancarkan ketegasan & keanggunan klasik.",
    drapeTitle: "Clean Academic Tuck (160 × 65 cm)",
    drapeInstruction:
      "Sematkan 1 pentul di bawah dagu, bawa sisi panjang melingkar rapi, lalu selipkan ke dalam kerah kemeja atau blazer.",
  },
  {
    productId: "mawar-dusty",
    shadeName: "Mawar Dusty",
    shadeHex: "#b87a7a",
    price: 119000,
    imageUrl: "/images/product-mawar.png",
    undertoneBest: ["neutral", "warm", "cool"],
    occasionsBest: ["campus", "cafe", "formal"],
    outfitBest: ["white", "dark", "oatmeal"],
    tagline: "Sentuhan rose lembut yang langsung mencerahkan rona wajah.",
    drapeTitle: "Effortless Loose Loop",
    drapeInstruction:
      "Sampirkan satu sisi menyilang santai ke bahu berlawanan dengan lipatan lembut di area pipi agar wajah tampak proporsional.",
  },
  {
    productId: "sage-lembut",
    shadeName: "Sage Lembut",
    shadeHex: "#8f9e8b",
    price: 119000,
    imageUrl: "/images/product-sage.png",
    undertoneBest: ["neutral", "cool"],
    occasionsBest: ["campus", "cafe"],
    outfitBest: ["white", "denim", "oatmeal"],
    tagline: "Hijau pastel sejuk yang memberi kesan segar, bersih, dan modern.",
    drapeTitle: "Side-Pin Minimalist",
    drapeInstruction:
      "Bentuk lipatan bingkai tipis di pelipis dan kunci dengan 1 jarum kecil untuk siluet ringan tanpa menumpuk di leher.",
  },
  {
    productId: "espresso-klasik",
    shadeName: "Espresso Klasik",
    shadeHex: "#4b3228",
    price: 119000,
    imageUrl: "/images/product-espresso.png",
    undertoneBest: ["neutral", "warm", "cool"],
    occasionsBest: ["campus", "thesis", "cafe", "formal"],
    outfitBest: ["oatmeal", "white", "denim", "dark"],
    tagline: "Cokelat pekat serbaguna untuk rotasi lemari kapsul harian.",
    drapeTitle: "Classic Shoulder Drape",
    drapeInstruction:
      "Biarkan kedua sisi jatuh simetris di depan bahu untuk kesan rapi seketika dalam 30 detik.",
  },
];

const UNDERTONE_OPTIONS: {
  id: UndertoneId;
  label: string;
  desc: string;
  dot: string;
}[] = [
  {
    id: "neutral",
    label: "Neutral",
    desc: "Cocok dengan warna hangat maupun sejuk",
    dot: "#d2a88c",
  },
  {
    id: "warm",
    label: "Warm",
    desc: "Nadi kehijauan, cocok dengan tone bumi & marun",
    dot: "#c9936b",
  },
  {
    id: "cool",
    label: "Cool",
    desc: "Nadi kebiruan, segar dengan dusty & sage",
    dot: "#dfb6b2",
  },
];

const OCCASION_OPTIONS: { id: OccasionId; label: string; sub: string }[] = [
  { id: "campus", label: "Kuliah Harian", sub: "Adem & anti-ribet seharian" },
  {
    id: "thesis",
    label: "Sidang & Seminar",
    sub: "Rapi, tegas & profesional",
  },
  { id: "cafe", label: "Hangout & Kafe", sub: "Estetik & santai" },
  { id: "formal", label: "Acara Formal / Wisuda", sub: "Anggun & berkelas" },
];

const OUTFIT_OPTIONS: {
  id: OutfitColorId;
  label: string;
  swatch: string;
}[] = [
  { id: "white", label: "Putih / Gading", swatch: "#faf7f2" },
  { id: "oatmeal", label: "Krem / Oatmeal", swatch: "#dfd3c3" },
  { id: "dark", label: "Hitam / Abu Gelap", swatch: "#363230" },
  { id: "denim", label: "Denim / Biru", swatch: "#8fa6b8" },
];

const FACE_SHAPE_OPTIONS: {
  id: FaceShapeId;
  label: string;
  framingTip: string;
}[] = [
  {
    id: "round",
    label: "Bulat",
    framingTip:
      "Tarik bagian puncak hijab sedikit maju membentuk lengkungan oval lembut di dahi agar wajah tampak lebih jenjang.",
  },
  {
    id: "oval",
    label: "Oval",
    framingTip:
      "Proporsi wajah seimbang—bebas menggunakan lipatan natural maupun lilitan longgar tanpa banyak peniti.",
  },
  {
    id: "square",
    label: "Persegi / Rahang Tegas",
    framingTip:
      "Biarkan kain jatuh rileks di sisi tulang pipi dan hindari menarik kain terlalu ketat di bawah dagu.",
  },
  {
    id: "heart",
    label: "Hati / Dagu Runcing",
    framingTip:
      "Buat lipatan bertingkat ringan di sisi pelipis untuk menyeimbangkan area dahi dan dagu.",
  },
];

function formatRupiah(amount: number) {
  return `Rp ${Number(amount || 0).toLocaleString("id-ID")}`;
}

function StyleAiPageInner(): React.JSX.Element {
  const router = useRouter();

  const [undertone, setUndertone] = useState<UndertoneId>("neutral");
  const [occasion, setOccasion] = useState<OccasionId>("campus");
  const [outfitColor, setOutfitColor] = useState<OutfitColorId>("white");
  const [faceShape, setFaceShape] = useState<FaceShapeId>("round");
  const [customNote, setCustomNote] = useState<string>("");
  const [generatedCount, setGeneratedCount] = useState<number>(1);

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
    let active = true;

    async function loadSession() {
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
                    parsed.reduce((sum, r) => sum + Number(r.quantity || 1), 0)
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

    loadSession();
    return () => {
      active = false;
    };
  }, []);

  const rankedShades = [...SHADE_CATALOG]
    .map((item) => {
      let score = 70;
      if (item.undertoneBest.includes(undertone)) score += 12;
      if (item.occasionsBest.includes(occasion)) score += 10;
      if (item.outfitBest.includes(outfitColor)) score += 7;

      const noteLower = customNote.toLowerCase();
      if (
        (noteLower.includes("cerah") || noteLower.includes("manis")) &&
        item.productId === "mawar-dusty"
      ) {
        score += 8;
      }
      if (
        (noteLower.includes("sidang") ||
          noteLower.includes("tegas") ||
          noteLower.includes("wisuda")) &&
        item.productId === "burgundy-elegan"
      ) {
        score += 8;
      }
      if (
        (noteLower.includes("adem") ||
          noteLower.includes("pastel") ||
          noteLower.includes("segar")) &&
        item.productId === "sage-lembut"
      ) {
        score += 8;
      }
      if (
        (noteLower.includes("netral") ||
          noteLower.includes("gelap") ||
          noteLower.includes("aman")) &&
        item.productId === "espresso-klasik"
      ) {
        score += 8;
      }

      return { ...item, matchScore: Math.min(99, score) };
    })
    .sort((a, b) => b.matchScore - a.matchScore);

  const topRecommendation = rankedShades[0];
  const alternativeShades = rankedShades.slice(1, 3);
  const selectedFaceObj =
    FACE_SHAPE_OPTIONS.find((f) => f.id === faceShape) || FACE_SHAPE_OPTIONS[0];
  const selectedUndertoneObj =
    UNDERTONE_OPTIONS.find((u) => u.id === undertone) || UNDERTONE_OPTIONS[0];
  const selectedOccasionObj =
    OCCASION_OPTIONS.find((o) => o.id === occasion) || OCCASION_OPTIONS[0];
  const selectedOutfitObj =
    OUTFIT_OPTIONS.find((c) => c.id === outfitColor) || OUTFIT_OPTIONS[0];

  const handleToggleWishlist = async (productId: string, shadeName: string) => {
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
      setNotice(`Mini Pashmina — ${shadeName} dihapus dari Wishlist.`);
    } else {
      await supabase
        .from("wishlists")
        .upsert(
          { user_id: userId, product_id: productId },
          { onConflict: "user_id,product_id" }
        );
      setNotice(`Mini Pashmina — ${shadeName} disimpan ke Wishlist kamu.`);
    }
  };

  const handleAddToCart = async (item: ShadeCatalogItem) => {
    if (!isLoggedIn || !userId) {
      router.push("/auth");
      return;
    }

    if (typeof window !== "undefined") {
      const raw = window.localStorage.getItem("levana_fallback_cart");
      const list = raw ? JSON.parse(raw) : [];
      list.push({
        id: item.productId,
        name: `Mini Pashmina — ${item.shadeName}`,
        price: item.price,
        quantity: 1,
        imageUrl: item.imageUrl,
        variant: item.shadeName.toUpperCase(),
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
        product_id: item.productId,
        quantity: 1,
      });
    }

    setCartCount((c) => c + 1);
    setNotice(
      `Mini Pashmina — ${item.shadeName} ditambahkan ke keranjang belanja.`
    );
  };

  const handleReset = () => {
    setUndertone("neutral");
    setOccasion("campus");
    setOutfitColor("white");
    setFaceShape("round");
    setCustomNote("");
    setGeneratedCount((c) => c + 1);
    setNotice(null);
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
                  className="block rounded-xl px-3.5 py-2.5 transition hover:bg-[#fbf7f2]"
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
                  className="mt-0.5 block rounded-xl bg-[#fff8f8] px-3.5 py-2.5 transition"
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

      <main className="mx-auto max-w-6xl space-y-6 px-4 py-6 pb-16 sm:px-6">
        {/* Breadcrumb */}
        <div className="text-[9px] font-bold tracking-wider text-[#8c776b] uppercase">
          <Link href={homeHref} className="hover:text-[#7a1212]">
            BERANDA
          </Link>
          <span className="mx-1.5">/</span>
          <Link href="/style" className="hover:text-[#7a1212]">
            INSPIRASI GAYA
          </Link>
          <span className="mx-1.5">/</span>
          <span className="text-[#7a1212]">STYLE AI • PADU-PADAN</span>
        </div>

        {/* Hero Header */}
        <section className="rounded-3xl border border-[#e7dcd0] bg-white p-6 sm:p-8">
          <div className="flex flex-col justify-between gap-4 md:flex-row md:items-end">
            <div className="max-w-2xl">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-[#f9e7e7] px-3 py-1 text-[9px] font-bold tracking-widest text-[#7a1212] uppercase">
                <Wand2 className="h-3 w-3" />
                <span>LEVANA SMART STYLIST • #LEVANAINSTYLE</span>
              </span>
              <h1 className="mt-2.5 font-serif text-3xl font-bold text-[#241712]">
                Panduan Padu-Padan Personal
              </h1>
              <p className="mt-1.5 text-xs leading-relaxed text-[#6b584e]">
                Sesuaikan undertone kulit, agenda harian, warna busana, dan
                bentuk wajah untuk menemukan shade Mini Pashmina 160 × 65 cm
                serta teknik lilitan yang paling pas untukmu.
              </p>
            </div>

            <Link
              href="/style"
              className="inline-flex w-fit items-center gap-1.5 rounded-xl border border-[#dfd2c3] bg-[#fbf7f2] px-4 py-2.5 text-[10px] font-bold tracking-wider text-[#241712] uppercase hover:border-[#7a1212]"
            >
              <span>KEMBALI KE LOOKBOOK</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        </section>

        {notice && (
          <div className="rounded-xl border border-[#dceae0] bg-[#f2f9f4] px-4 py-2.5 text-xs font-medium text-emerald-800">
            {notice}
          </div>
        )}

        {/* Workspace 2 Kolom */}
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* Kolom Kiri: Panel Preferensi */}
          <div className="space-y-4 lg:col-span-5">
            <section className="rounded-2xl border border-[#e7dcd0] bg-white p-5">
              <div className="flex items-center justify-between border-b border-[#f0e6da] pb-3.5">
                <h2 className="font-serif text-base font-bold text-[#241712]">
                  Preferensi Gaya Kamu
                </h2>
                <button
                  type="button"
                  onClick={handleReset}
                  className="inline-flex items-center gap-1 text-[9px] font-bold tracking-wider text-[#7a1212] uppercase hover:underline"
                >
                  <RotateCcw className="h-3 w-3" />
                  <span>RESET</span>
                </button>
              </div>

              {/* 1. Undertone Kulit */}
              <div className="mt-4">
                <p className="flex items-center gap-1.5 text-[9px] font-bold tracking-wider text-[#6b584e] uppercase">
                  <Palette className="h-3.5 w-3.5 text-[#7a1212]" />
                  <span>1. UNDERTONE KULIT</span>
                </p>
                <div className="mt-2 grid grid-cols-3 gap-2">
                  {UNDERTONE_OPTIONS.map((opt) => {
                    const active = undertone === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => setUndertone(opt.id)}
                        className={`rounded-xl border p-2.5 text-left transition ${
                          active
                            ? "border-[#7a1212] bg-[#fff8f8]"
                            : "border-[#e7dcd0] bg-[#fbf7f2] hover:border-[#cbb9a7]"
                        }`}
                      >
                        <span
                          className="block h-4 w-4 rounded-full border border-[#cbb9a7]"
                          style={{ backgroundColor: opt.dot }}
                        />
                        <span className="mt-1.5 block text-xs font-bold text-[#241712]">
                          {opt.label}
                        </span>
                      </button>
                    );
                  })}
                </div>
                <p className="mt-1 text-[10px] text-[#8c776b]">
                  {selectedUndertoneObj.desc}
                </p>
              </div>

              {/* 2. Agenda & Aktivitas */}
              <div className="mt-4">
                <p className="flex items-center gap-1.5 text-[9px] font-bold tracking-wider text-[#6b584e] uppercase">
                  <Calendar className="h-3.5 w-3.5 text-[#7a1212]" />
                  <span>2. AGENDA / KEGIATAN</span>
                </p>
                <div className="mt-2 grid grid-cols-2 gap-2">
                  {OCCASION_OPTIONS.map((opt) => {
                    const active = occasion === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => setOccasion(opt.id)}
                        className={`rounded-xl border p-2.5 text-left transition ${
                          active
                            ? "border-[#7a1212] bg-[#fff8f8]"
                            : "border-[#e7dcd0] bg-[#fbf7f2] hover:border-[#cbb9a7]"
                        }`}
                      >
                        <p className="text-xs font-bold text-[#241712]">
                          {opt.label}
                        </p>
                        <p className="mt-0.5 text-[10px] text-[#7c6a60]">
                          {opt.sub}
                        </p>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* 3. Warna Baju */}
              <div className="mt-4">
                <p className="flex items-center gap-1.5 text-[9px] font-bold tracking-wider text-[#6b584e] uppercase">
                  <Shirt className="h-3.5 w-3.5 text-[#7a1212]" />
                  <span>3. WARNA ATASAN / OUTFIT</span>
                </p>
                <div className="mt-2 grid grid-cols-2 gap-2">
                  {OUTFIT_OPTIONS.map((opt) => {
                    const active = outfitColor === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => setOutfitColor(opt.id)}
                        className={`flex items-center gap-2 rounded-xl border px-3 py-2 text-left text-xs transition ${
                          active
                            ? "border-[#7a1212] bg-[#fff8f8] font-bold text-[#241712]"
                            : "border-[#e7dcd0] bg-[#fbf7f2] text-[#523f36] hover:border-[#cbb9a7]"
                        }`}
                      >
                        <span
                          className="h-4 w-4 shrink-0 rounded-full border border-[#cbb9a7]"
                          style={{ backgroundColor: opt.swatch }}
                        />
                        <span>{opt.label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* 4. Bentuk Wajah */}
              <div className="mt-4">
                <p className="flex items-center gap-1.5 text-[9px] font-bold tracking-wider text-[#6b584e] uppercase">
                  <Smile className="h-3.5 w-3.5 text-[#7a1212]" />
                  <span>4. BENTUK WAJAH</span>
                </p>
                <div className="mt-2 grid grid-cols-2 gap-2">
                  {FACE_SHAPE_OPTIONS.map((opt) => {
                    const active = faceShape === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => setFaceShape(opt.id)}
                        className={`rounded-xl border px-3 py-2 text-left text-xs transition ${
                          active
                            ? "border-[#7a1212] bg-[#fff8f8] font-bold text-[#241712]"
                            : "border-[#e7dcd0] bg-[#fbf7f2] text-[#523f36] hover:border-[#cbb9a7]"
                        }`}
                      >
                        {opt.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Catatan Tambahan */}
              <div className="mt-4">
                <label className="block text-[9px] font-bold tracking-wider text-[#6b584e] uppercase">
                  CATATAN KEBUTUHAN KHUSUS (OPSIONAL)
                </label>
                <input
                  type="text"
                  value={customNote}
                  onChange={(e) => setCustomNote(e.target.value)}
                  placeholder="Contoh: ingin tampilan cerah untuk foto wisuda..."
                  className="mt-1.5 w-full rounded-xl border border-[#dfd2c3] bg-[#fbf7f2] px-3.5 py-2.5 text-xs text-[#241712] placeholder:text-[#9c8a7e] outline-none focus:border-[#7a1212]"
                />
              </div>

              <button
                type="button"
                onClick={() => setGeneratedCount((c) => c + 1)}
                className="mt-4 flex h-10 w-full items-center justify-center gap-2 rounded-xl bg-[#7a1212] px-4 text-[10px] font-bold tracking-wider text-white uppercase transition hover:bg-[#5e0d0d]"
              >
                <Sparkles className="h-3.5 w-3.5" />
                <span>PERBARUI REKOMENDASI GAYA</span>
              </button>
            </section>
          </div>

          {/* Kolom Kanan: Hasil Rekomendasi */}
          <div className="space-y-5 lg:col-span-7">
            <section
              key={`rec-${generatedCount}-${topRecommendation.productId}`}
              className="overflow-hidden rounded-2xl border border-[#e7dcd0] bg-white"
            >
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#f0e6da] bg-[#fbf7f2] px-5 py-3.5">
                <span className="inline-flex items-center gap-1.5 text-[9px] font-bold tracking-wider text-[#7a1212] uppercase">
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  <span>REKOMENDASI UTAMA STUDIO</span>
                </span>
                <span className="rounded-full bg-[#e8f3ec] px-2.5 py-0.5 text-[9px] font-bold tracking-wider text-emerald-700 uppercase">
                  {topRecommendation.matchScore}% KECOCOKAN GAYA
                </span>
              </div>

              <div className="grid grid-cols-1 gap-5 p-5 sm:grid-cols-12">
                <div className="relative aspect-[4/5] overflow-hidden rounded-2xl border border-[#e7dcd0] bg-[#efe6db] sm:col-span-5">
                  <img
                    src={topRecommendation.imageUrl}
                    alt={topRecommendation.shadeName}
                    className="h-full w-full object-cover"
                  />
                  <button
                    type="button"
                    onClick={() =>
                      handleToggleWishlist(
                        topRecommendation.productId,
                        topRecommendation.shadeName
                      )
                    }
                    aria-label="Simpan ke wishlist"
                    className="absolute top-3 right-3 rounded-full bg-white/95 p-2 text-[#7a1212] shadow-2xs transition hover:scale-105"
                  >
                    <Heart
                      className={`h-4 w-4 ${
                        savedProductIds.includes(topRecommendation.productId)
                          ? "fill-[#7a1212]"
                          : ""
                      }`}
                    />
                  </button>
                </div>

                <div className="flex flex-col justify-between sm:col-span-7">
                  <div>
                    <div className="flex flex-wrap items-center gap-1.5 text-[9px] font-bold tracking-wider text-[#8c776b] uppercase">
                      <span>{selectedUndertoneObj.label} UNDERTONE</span>
                      <span>•</span>
                      <span>{selectedOccasionObj.label}</span>
                      <span>•</span>
                      <span>OUTFIT {selectedOutfitObj.label}</span>
                    </div>

                    <h2 className="mt-1.5 font-serif text-2xl font-bold text-[#241712]">
                      Mini Pashmina — {topRecommendation.shadeName}
                    </h2>
                    <p className="mt-1 text-xs leading-relaxed text-[#6b584e]">
                      {topRecommendation.tagline}
                    </p>
                    <p className="mt-2 font-serif text-lg font-bold text-[#7a1212]">
                      {formatRupiah(topRecommendation.price)}
                    </p>

                    <div className="mt-4 space-y-2.5">
                      <div className="rounded-xl border border-[#f0e6da] bg-[#fbf7f2] p-3">
                        <p className="text-[9px] font-bold tracking-wider text-[#7a1212] uppercase">
                          TEKNIK LILITAN: {topRecommendation.drapeTitle}
                        </p>
                        <p className="mt-1 text-[11px] leading-relaxed text-[#3b2a22]">
                          {topRecommendation.drapeInstruction}
                        </p>
                      </div>

                      <div className="rounded-xl border border-[#edd9d9] bg-[#fffaf9] p-3">
                        <p className="text-[9px] font-bold tracking-wider text-[#7a1212] uppercase">
                          FRAMING WAJAH ({selectedFaceObj.label})
                        </p>
                        <p className="mt-1 text-[11px] leading-relaxed text-[#3b2a22]">
                          {selectedFaceObj.framingTip}
                        </p>
                      </div>
                    </div>
                  </div>

                  <div className="mt-5 flex flex-wrap items-center gap-2.5 border-t border-[#f0e6da] pt-4">
                    <button
                      type="button"
                      onClick={() => handleAddToCart(topRecommendation)}
                      className="flex-1 rounded-xl bg-[#7a1212] px-4 py-2.5 text-[10px] font-bold tracking-wider text-white uppercase transition hover:bg-[#5e0d0d]"
                    >
                      + TAMBAH KE KERANJANG
                    </button>
                    <Link
                      href={`/product/${encodeURIComponent(
                        topRecommendation.productId
                      )}`}
                      className="rounded-xl border border-[#dfd2c3] bg-[#fbf7f2] px-4 py-2.5 text-[10px] font-bold tracking-wider text-[#241712] uppercase hover:border-[#7a1212]"
                    >
                      LIHAT PRODUK
                    </Link>
                  </div>
                </div>
              </div>
            </section>

            {/* Alternatif Shade */}
            <section className="rounded-2xl border border-[#e7dcd0] bg-white p-5">
              <h3 className="font-serif text-base font-bold text-[#241712]">
                Alternatif Shade yang Juga Harmonis
              </h3>
              <div className="mt-3 grid grid-cols-1 gap-3.5 sm:grid-cols-2">
                {alternativeShades.map((alt) => (
                  <div
                    key={alt.productId}
                    className="flex items-center gap-3.5 rounded-xl border border-[#f0e6da] bg-[#fbf7f2] p-3"
                  >
                    <img
                      src={alt.imageUrl}
                      alt={alt.shadeName}
                      className="h-20 w-16 shrink-0 rounded-lg border border-[#e7dcd0] object-cover"
                    />
                    <div className="min-w-0 flex-1">
                      <span className="text-[8px] font-bold tracking-wider text-emerald-700 uppercase">
                        {alt.matchScore}% MATCH
                      </span>
                      <p className="truncate font-serif text-sm font-bold text-[#241712]">
                        {alt.shadeName}
                      </p>
                      <p className="text-[11px] font-semibold text-[#7a1212]">
                        {formatRupiah(alt.price)}
                      </p>
                      <div className="mt-2 flex items-center gap-2">
                        <Link
                          href={`/product/${encodeURIComponent(alt.productId)}`}
                          className="text-[9px] font-bold tracking-wider text-[#241712] uppercase underline hover:text-[#7a1212]"
                        >
                          DETAIL
                        </Link>
                        <span>•</span>
                        <button
                          type="button"
                          onClick={() => handleAddToCart(alt)}
                          className="text-[9px] font-bold tracking-wider text-[#7a1212] uppercase hover:underline"
                        >
                          + KERANJANG
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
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

export default function StyleAiPage(): React.JSX.Element {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-[#f7f1ea] text-xs text-[#6b584e]">
          Memuat asisten padu-padan...
        </div>
      }
    >
      <StyleAiPageInner />
    </Suspense>
  );
}