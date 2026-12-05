"use client";

import React, { Suspense, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";
import {
  Search,
  ShoppingBag,
  User,
  ChevronDown,
  ClipboardList,
  LogOut,
  MapPin,
  Mail,
  MessageCircle,
  Sparkles,
  Droplets,
  Truck,
  RefreshCw,
  ShieldCheck,
  HelpCircle,
  Check,
  X,
  ArrowRight,
  ThermometerSnowflake,
  Wind,
  Shirt,
} from "lucide-react";

type GuideTabId = "all" | "material" | "care" | "shipping" | "faq";

type FaqItem = {
  id: string;
  category: "BAHAN & UKURAN" | "PERAWATAN" | "PENGIRIMAN & TUKAR WARNA";
  question: string;
  answer: string;
};

const FAQ_LIST: FaqItem[] = [
  {
    id: "faq-1",
    category: "BAHAN & UKURAN",
    question: "Apa bedanya Mini Pashmina 160 × 65 cm dengan pashmina standar?",
    answer:
      "Pashmina standar umumnya berukuran 180–200 × 75 cm sehingga sering menyisakan kain menumpuk di area leher. Dimensi 160 × 65 cm dirancang khusus agar proporsional di tubuh mahasiswi, ringan dipakai seharian, dan tetap menutup dada dengan rapi.",
  },
  {
    id: "faq-2",
    category: "BAHAN & UKURAN",
    question: "Apakah kain 100% Micro-Modal menerawang atau licin?",
    answer:
      "Serat Micro-Modal memiliki anyaman rapat yang tidak menerawang untuk warna-warna signature Levana Studio, serta tekstur matte lembut yang menempel nyaman di ciput tanpa terasa licin.",
  },
  {
    id: "faq-3",
    category: "PERAWATAN",
    question: "Bolehkah dicuci menggunakan mesin cuci?",
    answer:
      "Sangat disarankan mencuci secara manual (hand wash) dengan air dingin dan deterjen lembut tanpa pemutih. Jika terpaksa memakai mesin cuci, masukkan pashmina ke dalam laundry net dengan mode delicate.",
  },
  {
    id: "faq-4",
    category: "PENGIRIMAN & TUKAR WARNA",
    question: "Bagaimana ketentuan Garansi 7 Hari Tukar Warna?",
    answer:
      "Jika shade warna yang diterima kurang cocok dengan skintone kamu, kamu dapat mengajukan penukaran warna dalam 7 hari setelah paket diterima selama hangtag masih terpasang, belum dicuci, dan bebas noda parfum/makeup.",
  },
  {
    id: "faq-5",
    category: "PENGIRIMAN & TUKAR WARNA",
    question: "Kapan pesanan saya dikirim dari Studio Jakarta Selatan?",
    answer:
      "Pesanan yang terverifikasi lunas sebelum pukul 15.00 WIB akan diproses dan diserahkan ke kurir pada hari yang sama (Senin–Sabtu).",
  },
];

const REGION_ESTIMATES = [
  {
    id: "jabodetabek",
    label: "Jabodetabek",
    regCost: 12000,
    regEta: "1–2 Hari Kerja",
    bestCost: 18000,
    bestEta: "Esok Hari Tiba",
  },
  {
    id: "jawa",
    label: "Pulau Jawa (Bandung, Yogyakarta, Surabaya, Semarang)",
    regCost: 16000,
    regEta: "2–3 Hari Kerja",
    bestCost: 24000,
    bestEta: "1–2 Hari Kerja",
  },
  {
    id: "sumatera-bali",
    label: "Sumatera & Bali",
    regCost: 24000,
    regEta: "3–4 Hari Kerja",
    bestCost: 34000,
    bestEta: "2 Hari Kerja",
  },
  {
    id: "kalimantan-sulawesi",
    label: "Kalimantan, Sulawesi & Indonesia Timur",
    regCost: 32000,
    regEta: "3–5 Hari Kerja",
    bestCost: 45000,
    bestEta: "2–3 Hari Kerja",
  },
];

function formatRupiah(amount: number) {
  return `Rp ${Number(amount || 0).toLocaleString("id-ID")}`;
}

function GuidePageInner(): React.JSX.Element {
  const router = useRouter();

  const [activeTab, setActiveTab] = useState<GuideTabId>("all");
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [openFaqId, setOpenFaqId] = useState<string>(FAQ_LIST[0].id);
  const [selectedRegionId, setSelectedRegionId] =
    useState<string>("jabodetabek");

  const [isLoggedIn, setIsLoggedIn] = useState<boolean>(false);
  const [fullName, setFullName] = useState<string>("Member Levana");
  const [email, setEmail] = useState<string>("");
  const [avatarUrl, setAvatarUrl] = useState<string>("");
  const [menuOpen, setMenuOpen] = useState<boolean>(false);
  const profileRef = useRef<HTMLDivElement | null>(null);
  const [cartCount, setCartCount] = useState<number>(0);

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
    }

    loadSession();
    return () => {
      active = false;
    };
  }, []);

  const handleLogout = async () => {
    setMenuOpen(false);
    await supabase.auth.signOut();
    setIsLoggedIn(false);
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

  const selectedRegion =
    REGION_ESTIMATES.find((r) => r.id === selectedRegionId) ||
    REGION_ESTIMATES[0];

  const normalizedQuery = searchQuery.trim().toLowerCase();
  const filteredFaqs = FAQ_LIST.filter(
    (item) =>
      !normalizedQuery ||
      item.question.toLowerCase().includes(normalizedQuery) ||
      item.answer.toLowerCase().includes(normalizedQuery) ||
      item.category.toLowerCase().includes(normalizedQuery)
  );

  const tabs: { id: GuideTabId; label: string }[] = [
    { id: "all", label: "SEMUA PANDUAN" },
    { id: "material", label: "BAHAN & DIMENSI" },
    { id: "care", label: "PERAWATAN KAIN" },
    { id: "shipping", label: "ONGKIR & GARANSI" },
    { id: "faq", label: "FAQ" },
  ];

  const showMaterial = activeTab === "all" || activeTab === "material";
  const showCare = activeTab === "all" || activeTab === "care";
  const showShipping = activeTab === "all" || activeTab === "shipping";
  const showFaq = activeTab === "all" || activeTab === "faq";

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
            <Link href="/style" className="hover:text-[#7a1212]">
              INSPIRASI GAYA
            </Link>
            <Link href="/guide" className="text-[#7a1212]">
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
                const el = document.getElementById("guide-search-input");
                el?.focus();
              }}
              aria-label="Cari panduan"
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
          <span className="text-[#7a1212]">PANDUAN &amp; BANTUAN</span>
        </div>

        {/* Hero Section */}
        <section className="rounded-3xl border border-[#e7dcd0] bg-white p-6 sm:p-8">
          <div className="flex flex-col justify-between gap-5 lg:flex-row lg:items-end">
            <div className="max-w-2xl">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-[#f9e7e7] px-3 py-1 text-[9px] font-bold tracking-widest text-[#7a1212] uppercase">
                <Sparkles className="h-3 w-3" />
                <span>STUDIO CARE &amp; CUSTOMER HANDBOOK</span>
              </span>
              <h1 className="mt-3 font-serif text-3xl font-bold text-[#241712] sm:text-4xl">
                Panduan Bahan, Perawatan &amp; Pengiriman
              </h1>
              <p className="mt-2 text-xs leading-relaxed text-[#6b584e]">
                Pelajari karakteristik serat 100% Micro-Modal alami, langkah
                perawatan agar tetap lembut bertahun-tahun, simulasi ongkos
                kirim, hingga garansi 7 hari tukar warna.
              </p>
            </div>

            <div className="relative w-full lg:max-w-xs">
              <Search className="pointer-events-none absolute top-1/2 left-3.5 h-3.5 w-3.5 -translate-y-1/2 text-[#8c776b]" />
              <input
                id="guide-search-input"
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Cari topik panduan atau FAQ..."
                className="w-full rounded-xl border border-[#dfd2c3] bg-[#fbf7f2] py-2.5 pr-3 pl-9 text-xs text-[#241712] placeholder:text-[#9c8a7e] outline-none focus:border-[#7a1212]"
              />
            </div>
          </div>

          {/* Topic Filter Tabs */}
          <div className="mt-6 flex flex-wrap items-center gap-2 border-t border-[#f0e6da] pt-5">
            {tabs.map((tab) => {
              const active = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={`rounded-xl px-3.5 py-2 text-[10px] font-bold tracking-wider uppercase transition ${
                    active
                      ? "bg-[#7a1212] text-white"
                      : "border border-[#dfd2c3] bg-[#fbf7f2] text-[#523f36] hover:border-[#7a1212]"
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>
        </section>

        {/* Section 1: Bahan Micro-Modal & Perbandingan Dimensi */}
        {showMaterial && (
          <section className="rounded-2xl border border-[#e7dcd0] bg-white p-6">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#f0e6da] pb-4">
              <div>
                <p className="text-[9px] font-bold tracking-wider text-[#7a1212] uppercase">
                  01 • STANDAR TEKSTIL LEVANA STUDIO
                </p>
                <h2 className="mt-0.5 font-serif text-xl font-bold text-[#241712]">
                  Mengapa 100% Micro-Modal &amp; Ukuran 160 × 65 cm?
                </h2>
              </div>
              <span className="rounded bg-[#fbf7f2] px-2.5 py-1 text-[9px] font-bold tracking-wider text-[#8c776b] uppercase">
                SERAT KAYU BEECHWOOD ALAMI
              </span>
            </div>

            <div className="mt-5 grid grid-cols-1 gap-4 md:grid-cols-3">
              <div className="rounded-2xl border border-[#f0e6da] bg-[#fbf7f2] p-4">
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#f9e7e7] text-[#7a1212]">
                  <ThermometerSnowflake className="h-4 w-4" />
                </div>
                <h3 className="mt-3 font-serif text-base font-bold text-[#241712]">
                  Sejuk &amp; Menyerap Keringat
                </h3>
                <p className="mt-1.5 text-xs leading-relaxed text-[#6b584e]">
                  Daya serap 50% lebih baik dibanding katun biasa, menjaga area
                  kepala dan leher tetap adem saat jadwal kuliah padat dari pagi
                  hingga sore.
                </p>
              </div>

              <div className="rounded-2xl border border-[#f0e6da] bg-[#fbf7f2] p-4">
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#f9e7e7] text-[#7a1212]">
                  <Wind className="h-4 w-4" />
                </div>
                <h3 className="mt-3 font-serif text-base font-bold text-[#241712]">
                  Ultra-Ringan Tanpa Menumpuk
                </h3>
                <p className="mt-1.5 text-xs leading-relaxed text-[#6b584e]">
                  Potongan presisi 160 × 65 cm memangkas sisa kain berlebih di
                  leher sehingga tetap rapi saat dimasukkan ke kerah kemeja
                  atau blazer.
                </p>
              </div>

              <div className="rounded-2xl border border-[#f0e6da] bg-[#fbf7f2] p-4">
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#f9e7e7] text-[#7a1212]">
                  <Shirt className="h-4 w-4" />
                </div>
                <h3 className="mt-3 font-serif text-base font-bold text-[#241712]">
                  Minim Kusut &amp; Mudah Dibentuk
                </h3>
                <p className="mt-1.5 text-xs leading-relaxed text-[#6b584e]">
                  Kelenturan serat alami membuat lipatan di bingkai wajah
                  langsung jatuh lembut tanpa garis patah yang kaku.
                </p>
              </div>
            </div>

            {/* Tabel Komparasi */}
            <div className="mt-5 overflow-x-auto rounded-2xl border border-[#e7dcd0]">
              <table className="w-full min-w-[540px] border-collapse text-left text-xs">
                <thead>
                  <tr className="border-b border-[#e7dcd0] bg-[#fbf7f2] text-[10px] font-bold tracking-wider text-[#6b584e] uppercase">
                    <th className="px-4 py-3">KARAKTERISTIK</th>
                    <th className="px-4 py-3 text-[#7a1212]">
                      LEVANA MINI PASHMINA (160×65 CM)
                    </th>
                    <th className="px-4 py-3">PASHMINA CHIFFON / VOAL BIASA</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#f2e8dc]">
                  <tr>
                    <td className="px-4 py-3 font-semibold text-[#241712]">
                      Sirkulasi Udara &amp; Adem
                    </td>
                    <td className="px-4 py-3 font-semibold text-emerald-700">
                      <span className="inline-flex items-center gap-1">
                        <Check className="h-3.5 w-3.5" /> Sangat Tinggi (100%
                        Micro-Modal)
                      </span>
                    </td>
                    <td className="px-4 py-3 text-[#7c6a60]">
                      Cenderung gerah di cuaca lembap
                    </td>
                  </tr>
                  <tr>
                    <td className="px-4 py-3 font-semibold text-[#241712]">
                      Volume Lilitan di Leher
                    </td>
                    <td className="px-4 py-3 font-semibold text-emerald-700">
                      <span className="inline-flex items-center gap-1">
                        <Check className="h-3.5 w-3.5" /> Ringkas &amp; Rapi
                        Masuk Kerah
                      </span>
                    </td>
                    <td className="px-4 py-3 text-[#7c6a60]">
                      Sering menumpuk tebal (180–200 cm)
                    </td>
                  </tr>
                  <tr>
                    <td className="px-4 py-3 font-semibold text-[#241712]">
                      Kebutuhan Jarum Pentul
                    </td>
                    <td className="px-4 py-3 font-semibold text-emerald-700">
                      <span className="inline-flex items-center gap-1">
                        <Check className="h-3.5 w-3.5" /> Cukup 0–1 Pentul
                        (Tidak Licin)
                      </span>
                    </td>
                    <td className="px-4 py-3 text-[#7c6a60]">
                      Butuh banyak pentul agar tidak melorot
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          </section>
        )}

        {/* Section 2: Panduan Perawatan Kain */}
        {showCare && (
          <section className="rounded-2xl border border-[#e7dcd0] bg-white p-6">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#f0e6da] pb-4">
              <div>
                <p className="text-[9px] font-bold tracking-wider text-[#7a1212] uppercase">
                  02 • STUDIO CARE RITUALS
                </p>
                <h2 className="mt-0.5 font-serif text-xl font-bold text-[#241712]">
                  4 Langkah Merawat Pashmina Micro-Modal
                </h2>
              </div>
              <span className="inline-flex items-center gap-1 rounded bg-[#f9e7e7] px-2.5 py-1 text-[9px] font-bold tracking-wider text-[#7a1212] uppercase">
                <Droplets className="h-3 w-3" />
                <span>GENTLE HAND WASH</span>
              </span>
            </div>

            <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {[
                {
                  step: "LANGKAH 01",
                  title: "Cuci Tangan Air Dingin",
                  desc: "Rendam maksimal 5–10 menit menggunakan deterjen cair lembut atau sampo bayi. Hindari merendam terlalu lama.",
                },
                {
                  step: "LANGKAH 02",
                  title: "Peras Lembut Tanpa Dipelintir",
                  desc: "Tekan perlahan untuk mengeluarkan air. Jangan memelintir kain terlalu kuat agar serat halus tidak meregang.",
                },
                {
                  step: "LANGKAH 03",
                  title: "Jemur di Tempat Teduh",
                  desc: "Gantung di area berangin yang teduh. Hindari sinar matahari terik langsung agar pigmen warna tetap pekat.",
                },
                {
                  step: "LANGKAH 04",
                  title: "Setrika Uap Suhu Rendah",
                  desc: "Gunakan steamer atau setrika suhu rendah–sedang pada bagian dalam kain untuk hasil jatuh sempurna.",
                },
              ].map((item) => (
                <div
                  key={item.step}
                  className="rounded-2xl border border-[#f0e6da] bg-[#fbf7f2] p-4"
                >
                  <span className="text-[9px] font-bold tracking-wider text-[#7a1212] uppercase">
                    {item.step}
                  </span>
                  <h3 className="mt-1 font-serif text-sm font-bold text-[#241712]">
                    {item.title}
                  </h3>
                  <p className="mt-1.5 text-[11px] leading-relaxed text-[#6b584e]">
                    {item.desc}
                  </p>
                </div>
              ))}
            </div>

            <div className="mt-4 flex flex-wrap items-center gap-4 rounded-xl border border-[#edd9d9] bg-[#fffaf9] px-4 py-3 text-[11px] text-[#523f36]">
              <span className="inline-flex items-center gap-1 font-bold text-[#7a1212]">
                <X className="h-3.5 w-3.5" /> HINDARI:
              </span>
              <span>Pemutih pakaian</span>
              <span>•</span>
              <span>Mesin pengering panas (Tumble Dry)</span>
              <span>•</span>
              <span>Sikat kasar &amp; peniti berkarat</span>
            </div>
          </section>
        )}

        {/* Section 3: Simulasi Ongkir & Garansi 7 Hari */}
        {showShipping && (
          <section className="grid grid-cols-1 gap-6 lg:grid-cols-12">
            <div className="rounded-2xl border border-[#e7dcd0] bg-white p-6 lg:col-span-7">
              <div className="flex items-center gap-2.5 border-b border-[#f0e6da] pb-4">
                <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#f9e7e7] text-[#7a1212]">
                  <Truck className="h-4 w-4" />
                </span>
                <div>
                  <h2 className="font-serif text-lg font-bold text-[#241712]">
                    Cek Estimasi Ongkos Kirim
                  </h2>
                  <p className="text-[11px] text-[#6b584e]">
                    Pengiriman langsung dari Studio Jakarta Selatan dengan
                    kemasan reusable pouch.
                  </p>
                </div>
              </div>

              <div className="mt-4">
                <label className="block text-[9px] font-bold tracking-wider text-[#6b584e] uppercase">
                  PILIH WILAYAH TUJUAN PENGIRIMAN:
                </label>
                <select
                  value={selectedRegionId}
                  onChange={(e) => setSelectedRegionId(e.target.value)}
                  className="mt-1.5 w-full rounded-xl border border-[#dfd2c3] bg-[#fbf7f2] px-3.5 py-2.5 text-xs font-medium text-[#241712] outline-none focus:border-[#7a1212]"
                >
                  {REGION_ESTIMATES.map((reg) => (
                    <option key={reg.id} value={reg.id}>
                      {reg.label}
                    </option>
                  ))}
                </select>
              </div>

              <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div className="rounded-xl border border-[#e7dcd0] bg-[#fbf7f2] p-4">
                  <span className="rounded bg-[#7a1212] px-2 py-0.5 text-[8px] font-bold tracking-wider text-white uppercase">
                    REGULER
                  </span>
                  <p className="mt-2 font-serif text-lg font-bold text-[#241712]">
                    {formatRupiah(selectedRegion.regCost)}
                  </p>
                  <p className="text-[11px] text-[#6b584e]">
                    JNE Reguler • {selectedRegion.regEta}
                  </p>
                </div>

                <div className="rounded-xl border border-[#e7dcd0] bg-[#fbf7f2] p-4">
                  <span className="rounded bg-[#241712] px-2 py-0.5 text-[8px] font-bold tracking-wider text-white uppercase">
                    EXPRESS / PRIORITAS
                  </span>
                  <p className="mt-2 font-serif text-lg font-bold text-[#7a1212]">
                    {formatRupiah(selectedRegion.bestCost)}
                  </p>
                  <p className="text-[11px] text-[#6b584e]">
                    SiCepat BEST • {selectedRegion.bestEta}
                  </p>
                </div>
              </div>
            </div>

            <div className="flex flex-col justify-between rounded-2xl border border-[#e7dcd0] bg-white p-6 lg:col-span-5">
              <div>
                <div className="flex items-center gap-2.5 border-b border-[#f0e6da] pb-4">
                  <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#f9e7e7] text-[#7a1212]">
                    <RefreshCw className="h-4 w-4" />
                  </span>
                  <div>
                    <h2 className="font-serif text-lg font-bold text-[#241712]">
                      Garansi 7 Hari Tukar Warna
                    </h2>
                    <p className="text-[11px] text-[#6b584e]">
                      Belanja tanpa ragu memilih shade
                    </p>
                  </div>
                </div>

                <ul className="mt-4 space-y-2.5 text-xs text-[#523f36]">
                  <li className="flex items-start gap-2">
                    <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-[#7a1212]" />
                    <span>
                      Berlaku hingga 7 hari kalender sejak status paket
                      diterima.
                    </span>
                  </li>
                  <li className="flex items-start gap-2">
                    <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-[#7a1212]" />
                    <span>
                      Produk belum dicuci, hangtag terpasang rapi, dan bebas
                      noda.
                    </span>
                  </li>
                  <li className="flex items-start gap-2">
                    <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-[#7a1212]" />
                    <span>
                      Hubungi WhatsApp Concierge dengan menyertakan nomor
                      pesanan.
                    </span>
                  </li>
                </ul>
              </div>

              <Link
                href="/shop"
                className="mt-5 inline-flex items-center justify-center gap-2 rounded-xl bg-[#7a1212] px-4 py-2.5 text-[10px] font-bold tracking-wider text-white uppercase transition hover:bg-[#5e0d0d]"
              >
                <span>PILIH WARNA SEKARANG</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          </section>
        )}

        {/* Section 4: FAQ Accordion */}
        {showFaq && (
          <section className="rounded-2xl border border-[#e7dcd0] bg-white p-6">
            <div className="flex items-center gap-2.5 border-b border-[#f0e6da] pb-4">
              <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#f9e7e7] text-[#7a1212]">
                <HelpCircle className="h-4 w-4" />
              </span>
              <div>
                <h2 className="font-serif text-lg font-bold text-[#241712]">
                  FAQ &amp; Pertanyaan Umum
                </h2>
                <p className="text-[11px] text-[#6b584e]">
                  Jawaban cepat untuk pertanyaan yang paling sering diajukan
                  pelanggan Levana Studio.
                </p>
              </div>
            </div>

            {filteredFaqs.length === 0 ? (
              <p className="mt-4 text-xs text-[#6b584e]">
                Tidak ada pertanyaan yang cocok dengan kata kunci &ldquo;
                {searchQuery}&rdquo;.
              </p>
            ) : (
              <div className="mt-4 divide-y divide-[#f0e6da]">
                {filteredFaqs.map((faq) => {
                  const isOpen = openFaqId === faq.id;
                  return (
                    <div key={faq.id} className="py-3.5 first:pt-1 last:pb-1">
                      <button
                        type="button"
                        onClick={() =>
                          setOpenFaqId((prev) =>
                            prev === faq.id ? "" : faq.id
                          )
                        }
                        aria-expanded={isOpen}
                        className="flex w-full items-center justify-between gap-4 text-left"
                      >
                        <div>
                          <span className="text-[8px] font-bold tracking-wider text-[#7a1212] uppercase">
                            {faq.category}
                          </span>
                          <p className="mt-0.5 font-serif text-sm font-bold text-[#241712]">
                            {faq.question}
                          </p>
                        </div>
                        <ChevronDown
                          className={`h-4 w-4 shrink-0 text-[#523f36] transition-transform ${
                            isOpen ? "rotate-180 text-[#7a1212]" : ""
                          }`}
                        />
                      </button>

                      {isOpen && (
                        <p className="mt-2 rounded-xl border border-[#f2e8dc] bg-[#fbf7f2] p-3.5 text-xs leading-relaxed text-[#523f36]">
                          {faq.answer}
                        </p>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </section>
        )}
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

export default function GuidePage(): React.JSX.Element {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-[#f7f1ea] text-xs text-[#6b584e]">
          Memuat halaman panduan...
        </div>
      }
    >
      <GuidePageInner />
    </Suspense>
  );
}