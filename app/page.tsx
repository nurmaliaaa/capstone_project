"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { supabase } from "@/lib/supabase";
import {
  Search,
  ShoppingBag,
  User,
  Heart,
  ChevronDown,
  ChevronUp,
  ArrowRight,
  Sparkles,
  Feather,
  Layers,
  ShieldCheck,
  MapPin,
  Mail,
  MessageCircle,
} from "lucide-react";

type ProductRow = {
  id: string;
  name: string;
  category: string;
  sku: string | null;
  shade_label: string | null;
  shade_color: string | null;
  material_spec: string | null;
  image_url: string | null;
  images: string[] | null;
  price: number;
  stock: number;
};

const HERO_STRIP = [
  { src: "/images/hero-campus-walk.png", alt: "Campus Walk" },
  { src: "/images/hero-burgundy-portrait.png", alt: "Burgundy Look" },
  { src: "/images/hero-lookbook-center.png", alt: "Mini Pashmina Lookbook" },
  { src: "/images/hero-cafe-laptop.png", alt: "Cafe & Study Look" },
  { src: "/images/hero-gallery-duo.png", alt: "Daily Styling" },
];

const VALUE_ITEMS = [
  {
    title: "Mudah Dibentuk & Rapi",
    desc: "Potongan pas yang mudah diatur di kepala dengan jatuh kain natural tanpa banyak jarum pentul.",
  },
  {
    title: "100% Micro Modal Sateen",
    desc: "Halus, adem, dan bernapas; tetap nyaman dipakai dari kelas pagi hingga aktivitas sore hari.",
  },
  {
    title: "Ringkas & Siap Pakai",
    desc: "Ukuran 165 x 45 cm yang pas di totebag kuliah, praktis tanpa perlu setrika berulang.",
  },
];

const PILLARS = [
  {
    key: "praktis",
    title: "Praktis",
    detail: "Cepat dipakai sebelum berangkat kuliah tanpa ribet layering berlebih.",
  },
  {
    key: "simpel",
    title: "Simpel",
    detail: "Desain clean dan minimalis yang mudah dipadukan dengan berbagai outfit harian.",
  },
  {
    key: "nyaman",
    title: "Nyaman",
    detail: "Material lembut dan tidak gerah untuk penggunaan seharian di dalam maupun luar ruang.",
  },
  {
    key: "slim",
    title: "Slim",
    detail: "Siluet ramping yang tidak menumpuk di leher atau dada saat dipakai dengan outer.",
  },
];

const STYLING_LOOKS = [
  {
    badge: "LOOK 01",
    tag: "KULIAH SANTAI",
    title: "Drape Bahu Santai",
    desc: "Satu sisi disampirkan natural ke bahu untuk kesan effortless dan rapi seharian.",
    cta: "PAKAI GAYA INI",
    image: "/images/look-drape-bahu.png",
  },
  {
    badge: "LOOK 02",
    tag: "CAMPUS STYLE",
    title: "Lilitan Asimetris Rapi",
    desc: "Lilitan asimetris yang tetap aman dan tegak saat berpindah antar ruang kelas.",
    cta: "COBA GAYA INI",
    image: "/images/look-asimetris.png",
  },
  {
    badge: "LOOK 03",
    tag: "DAILY STUDY",
    title: "Clean Neat Loop",
    desc: "Simpul rapi dengan sisa kain ringkas di depan untuk aktivitas nugas dan diskusi.",
    cta: "PAKAI GAYA INI",
    image: "/images/look-neat-loop.png",
  },
];

const TESTIMONIALS = [
  {
    quote:
      "Ukurannya pas banget buat ngampus! Nggak kepanjangan semasa ke lapangan ataupun pas duduk lama, dan nggak gampang kusut walau jalan cepat antar kelas.",
    author: "Nadia Khairani",
    role: "Mahasiswi Semester 5 • Pemakai Mini Pashmina Reguler",
  },
  {
    quote:
      "Bahannya jatuh cantik, kuat, tapi tetap terasa ringan di kulit. Dari pagi sampai sore tetap rapi dan nggak gampang geser sama sekali.",
    author: "Salma Amalia",
    role: "Mahasiswi Semester 3 • Pemakai Mini Pashmina Reguler",
  },
  {
    quote:
      "Simpel, simpan nya gampang banget di tas kuliah yang udah penuh laptop. Warnanya juga kalem dan cocok buat dipakai bareng kemeja atau outer.",
    author: "Talita Azzahra",
    role: "Mahasiswi Semester 7 • Pemakai Mini Pashmina Reguler",
  },
];

const FAQS = [
  {
    q: "Berapa ukuran Mini Pashmina Levana Studio dan apakah cukup untuk menutupi fitur dengan rapi?",
    a: "Mini Pashmina memiliki ukuran praktis 165 x 45 cm, ukuran ini dirancang khusus agar pas proporsional di pundak tanpa tumpukan kain yang tebal dan gerah di leher, serta tetap menutupi leher dan dada atas dengan rapi menggunakan peniti atau jarum pentul favoritmu.",
  },
  {
    q: "Bahan apa yang digunakan dan apakah mudah kusut saat disimpan di tas kuliah?",
    a: "Menggunakan bahan pilihan yang lembut, adem, dan tidak mudah kusut sehingga tetap rapi saat dibawa beraktivitas seharian di dalam tas.",
  },
  {
    q: "Apakah butuh jarum atau peniti khusus saat memakainya?",
    a: "Cukup gunakan jarum pentul atau peniti kecil sesuai gaya lilitan atau drape yang kamu pilih.",
  },
  {
    q: "Berapa lama estimasi dan ketentuan ongkos kirim?",
    a: "Estimasi pengiriman mengikuti layanan ekspedisi yang dipilih saat checkout dan dapat dipantau melalui halaman riwayat pesanan maupun cek resi.",
  },
  {
    q: "Bagaimana jika warna yang diterima tidak sesuai dengan ekspektasi?",
    a: "Pastikan mengecek katalog warna dan hubungi admin/customer service Levana Studio dengan menyertakan nomor pesanan serta foto/video unboxing.",
  },
];

function formatRupiah(amount: number) {
  return `Rp ${Number(amount || 0).toLocaleString("id-ID")}`;
}

export default function HomePage(): React.JSX.Element {
  const [products, setProducts] = useState<ProductRow[]>([]);
  const [loadingProducts, setLoadingProducts] = useState<boolean>(true);
  const [openPillar, setOpenPillar] = useState<string | null>("praktis");
  const [openFaqIdx, setOpenFaqIdx] = useState<number | null>(0);
  const [wishlistIds, setWishlistIds] = useState<string[]>([]);
  const [searchOpen, setSearchOpen] = useState<boolean>(false);
  const [quickSearch, setQuickSearch] = useState<string>("");

  useEffect(() => {
    let active = true;

    async function loadProducts() {
      setLoadingProducts(true);
      const { data, error } = await supabase
        .from("menus")
        .select("*")
        .eq("is_active", true)
        .order("created_at", { ascending: false })
        .limit(4);

      if (!active) return;

      if (!error && Array.isArray(data)) {
        setProducts(
          data.map((row) => ({
            id: String(row.id),
            name: String(row.name || "Mini Pashmina"),
            category: String(row.category || "Mini Pashmina"),
            sku: row.sku ? String(row.sku) : null,
            shade_label: row.shade_label ? String(row.shade_label) : null,
            shade_color: row.shade_color ? String(row.shade_color) : "#7a1212",
            material_spec: row.material_spec ? String(row.material_spec) : null,
            image_url: row.image_url ? String(row.image_url) : null,
            images: Array.isArray(row.images) ? row.images.map(String) : null,
            price: Number(row.price || 0),
            stock: Number(row.stock ?? 0),
          }))
        );
      } else {
        setProducts([]);
      }
      setLoadingProducts(false);
    }

    loadProducts();
    return () => {
      active = false;
    };
  }, []);

  const toggleWishlist = (id: string) => {
    setWishlistIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  return (
    <div className="min-h-screen bg-[#f7f1ea] text-[#241712]">
      {/* Top Announcement Bar */}
      <div className="bg-[#7a1212] px-4 py-1.5 text-center text-[10px] font-semibold tracking-wider text-[#fdf7f2] uppercase">
        PENGIRIMAN CEPAT KE INDONESIA • GRATIS ONGKIR PESANAN PERTAMA • KODE: WELLCOME10
      </div>

      {/* Header / Navbar */}
      <header className="sticky top-0 z-30 border-b border-[#e8ddd0] bg-[#fbf7f2]/95 backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3 sm:px-6">
          <Link href="/" className="leading-none">
            <span className="block font-serif text-lg font-bold tracking-wide text-[#7a1212]">
              LEVANA
            </span>
            <span className="block text-[9px] font-semibold tracking-widest text-[#8c776b] uppercase">
              WEAR YOUR STORY
            </span>
          </Link>

          <nav className="hidden items-center gap-6 text-[11px] font-semibold tracking-wider text-[#523f36] uppercase md:flex">
            <Link href="/" className="text-[#7a1212]">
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
              PERTANYAAN
            </Link>
          </nav>

          <div className="flex items-center gap-3 text-[#46342c]">
            <button
              type="button"
              onClick={() => setSearchOpen((prev) => !prev)}
              aria-label="Cari produk"
              className="rounded-full p-1.5 hover:bg-[#efe5d8]"
            >
              <Search className="h-4 w-4" />
            </button>
            <Link
              href="/customer/cart"
              aria-label="Keranjang"
              className="rounded-full p-1.5 hover:bg-[#efe5d8]"
            >
              <ShoppingBag className="h-4 w-4" />
            </Link>
            <Link
              href="/auth"
              className="inline-flex items-center gap-1.5 rounded-full border border-[#dfd2c3] bg-white px-3 py-1.5 text-[10px] font-bold tracking-wider text-[#241712] uppercase hover:border-[#7a1212]"
            >
              <User className="h-3.5 w-3.5 text-[#7a1212]" />
              <span>MASUK / DAFTAR</span>
            </Link>
          </div>
        </div>

        {searchOpen && (
          <div className="border-t border-[#e8ddd0] bg-white px-4 py-2.5">
            <div className="mx-auto flex max-w-2xl items-center gap-2">
              <input
                type="text"
                value={quickSearch}
                onChange={(e) => setQuickSearch(e.target.value)}
                placeholder="Cari Mini Pashmina, warna, atau gaya..."
                className="w-full rounded-lg border border-[#dfd2c3] bg-[#fbf7f2] px-3 py-1.5 text-xs outline-none focus:border-[#7a1212]"
              />
              <Link
                href={
                  quickSearch.trim()
                    ? `/shop?q=${encodeURIComponent(quickSearch.trim())}`
                    : "/shop"
                }
                className="rounded-lg bg-[#7a1212] px-3.5 py-1.5 text-xs font-semibold text-white"
              >
                Cari
              </Link>
            </div>
          </div>
        )}
      </header>

      {/* 1. Hero Section */}
      <section className="mx-auto max-w-6xl px-4 pt-10 pb-8 text-center sm:px-6">
        <p className="text-[10px] font-bold tracking-[0.18em] text-[#8c776b] uppercase">
          LE LEVANA STUDIO • DAILY HIJAB LOOK
        </p>
        <h1 className="mx-auto mt-2.5 max-w-2xl font-serif text-3xl font-bold leading-tight text-[#241712] sm:text-5xl">
          Praktis Tanpa Ribet,{" "}
          <span className="italic text-[#7a1212]">Nyaman Seharian di Kampus</span>
        </h1>
        <p className="mx-auto mt-3 max-w-lg text-xs leading-relaxed text-[#6b584e]">
          Mini pashmina berdesain simpel, praktis, dan compact untuk
          menyempurnakan gaya kuliah harianmu. Ringan, adem, dan mudah diatur
          dimana saja.
        </p>

        <div className="mt-5 flex flex-wrap items-center justify-center gap-2.5">
          <Link
            href="/shop"
            className="inline-flex items-center gap-1.5 rounded-full bg-[#7a1212] px-5 py-2.5 text-[11px] font-bold tracking-wider text-white uppercase hover:bg-[#5e0d0d]"
          >
            <span>BELANJA MINI PASHMINA</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
          <Link
            href="/style-ai"
            className="inline-flex items-center gap-1.5 rounded-full border border-[#dfd2c3] bg-white px-5 py-2.5 text-[11px] font-bold tracking-wider text-[#241712] uppercase hover:bg-[#fbf7f2]"
          >
            <Sparkles className="h-3.5 w-3.5 text-[#7a1212]" />
            <span>LIHAT PANDUAN GAYA</span>
          </Link>
        </div>

        {/* Strip Foto Lookbook */}
        <div className="mt-8 grid grid-cols-2 gap-3 sm:grid-cols-5">
          {HERO_STRIP.map((item, idx) => (
            <div
              key={idx}
              className="overflow-hidden rounded-xl border border-[#e7dcd0] bg-white shadow-2xs"
            >
              <img
                src={item.src}
                alt={item.alt}
                className="aspect-[3/4] w-full object-cover"
              />
            </div>
          ))}
        </div>

        {/* 3 Keunggulan Utama */}
        <div className="mt-8 grid grid-cols-1 gap-4 border-t border-[#e8ddd0] pt-6 text-left sm:grid-cols-3">
          {VALUE_ITEMS.map((v, idx) => (
            <div key={idx} className="rounded-xl bg-[#fbf7f2] p-4 border border-[#ede3d7]">
              <h2 className="text-xs font-bold text-[#241712]">{v.title}</h2>
              <p className="mt-1 text-[11px] leading-relaxed text-[#6b584e]">
                {v.desc}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* 2. Produk Unggulan / Mini Pashmina dalam 4 Nuansa Warna */}
      <section className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
        <div className="flex flex-wrap items-end justify-between gap-2">
          <div>
            <p className="text-[10px] font-bold tracking-widest text-[#8c776b] uppercase">
              KOLEKSI PILIHAN • READY STOCK
            </p>
            <h2 className="mt-1 font-serif text-2xl font-bold text-[#241712]">
              Mini Pashmina dalam 4 Nuansa Warna
            </h2>
            <p className="mt-0.5 text-[11px] text-[#6b584e]">
              Satu ukuran esensial (165 x 45 cm) yang jatuh anggun, halus, hadir
              dalam pilihan warna untuk kelas pagi hingga hangout santai.
            </p>
          </div>
          <Link
            href="/shop"
            className="text-[11px] font-bold tracking-wider text-[#7a1212] uppercase hover:underline"
          >
            KOLEKSI SEMUA WARNA →
          </Link>
        </div>

        {loadingProducts ? (
          <p className="mt-6 text-xs text-[#6b584e]">Memuat produk...</p>
        ) : products.length === 0 ? (
          <div className="mt-6 rounded-xl border border-[#e7dcd0] bg-white p-6 text-xs text-[#6b584e]">
            Belum ada produk aktif di katalog. Tambahkan produk melalui halaman
            Admin atau cek koneksi Supabase.
          </div>
        ) : (
          <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {products.map((item) => {
              const imgSrc =
                item.image_url ||
                (item.images && item.images[0]) ||
                "/images/product-burgundy.png";
              const wished = wishlistIds.includes(item.id);

              return (
                <div
                  key={item.id}
                  className="group overflow-hidden rounded-xl border border-[#e7dcd0] bg-white"
                >
                  <div className="relative aspect-[3/4] w-full overflow-hidden bg-[#f3ece3]">
                    <Link href={`/product/${item.id}`}>
                      <img
                        src={imgSrc}
                        alt={item.name}
                        className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
                      />
                    </Link>
                    <span className="absolute top-2.5 left-2.5 rounded bg-[#7a1212] px-2 py-0.5 text-[9px] font-bold tracking-wider text-white uppercase">
                      TERLARIS
                    </span>
                    <button
                      type="button"
                      onClick={() => toggleWishlist(item.id)}
                      aria-label="Simpan ke wishlist"
                      className="absolute top-2.5 right-2.5 rounded-full bg-white/90 p-1.5 text-[#7a1212] shadow-2xs"
                    >
                      <Heart
                        className={`h-3.5 w-3.5 ${wished ? "fill-[#7a1212]" : ""}`}
                      />
                    </button>
                  </div>

                  <div className="p-3.5">
                    <Link href={`/product/${item.id}`}>
                      <h3 className="text-xs font-bold text-[#241712] hover:text-[#7a1212]">
                        {item.name}
                      </h3>
                    </Link>
                    <p className="mt-1 inline-flex items-center gap-1.5 text-[10px] font-semibold text-[#7a1212]">
                      <span
                        className="h-2.5 w-2.5 rounded-full border border-black/10"
                        style={{ backgroundColor: item.shade_color || "#7a1212" }}
                      />
                      <span>{item.shade_label || item.category}</span>
                    </p>
                    <div className="mt-2.5 flex items-center justify-between border-t border-[#f2eae0] pt-2.5 text-xs">
                      <span className="font-bold text-[#241712]">
                        {formatRupiah(item.price)}
                      </span>
                      <span className="text-[10px] text-[#7c6a60]">
                        {item.stock > 0 ? "READY STOK" : "HABIS"}
                      </span>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* 3. Diciptakan Khusus untuk Dinamika Mahasiswi + Card Merah Mengenal Levana Studio */}
      <section className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
        <div className="text-center">
          <p className="text-[10px] font-bold tracking-widest text-[#8c776b] uppercase">
            DESAIN KHUSUS • CAMPUS LIFE
          </p>
          <h2 className="mt-1 font-serif text-2xl font-bold text-[#241712]">
            Diciptakan Khusus untuk Dinamika Mahasiswi
          </h2>
          <p className="mx-auto mt-1 max-w-lg text-[11px] text-[#6b584e]">
            Kami memahami padatnya jadwal kuliah dan mobilitas harianmu. Levana
            Studio hadir menyederhanakan rutinitas hijabmu tanpa mengurangi keanggunan.
          </p>
        </div>

        <div className="mt-6 grid grid-cols-1 gap-4 lg:grid-cols-12">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:col-span-7">
            {PILLARS.map((p) => {
              const isOpen = openPillar === p.key;
              return (
                <div
                  key={p.key}
                  className="rounded-xl border border-[#e7dcd0] bg-white p-4"
                >
                  <button
                    type="button"
                    onClick={() => setOpenPillar(isOpen ? null : p.key)}
                    className="flex w-full items-center justify-between text-left"
                  >
                    <span className="inline-flex items-center gap-2 text-xs font-bold text-[#241712]">
                      <Feather className="h-3.5 w-3.5 text-[#7a1212]" />
                      <span>{p.title}</span>
                    </span>
                    {isOpen ? (
                      <ChevronUp className="h-3.5 w-3.5 text-[#7a1212]" />
                    ) : (
                      <ChevronDown className="h-3.5 w-3.5 text-[#7c6a60]" />
                    )}
                  </button>
                  {isOpen && (
                    <p className="mt-2 text-[11px] leading-relaxed text-[#6b584e]">
                      {p.detail}
                    </p>
                  )}
                </div>
              );
            })}
          </div>

          <div className="flex flex-col justify-between rounded-2xl bg-[#7a1212] p-6 text-white lg:col-span-5">
            <div>
              <p className="text-[10px] font-bold tracking-widest text-[#f3d8d8] uppercase">
                TENTANG LEVANA STUDIO
              </p>
              <h3 className="mt-1.5 font-serif text-2xl font-bold">
                Mengenal Levana Studio
              </h3>
              <p className="mt-2.5 text-xs leading-relaxed text-[#f9ecec]">
                Levana Studio merupakan brand fashion hijab yang menghadirkan
                mini pashmina untuk melengkapi gaya sehari-hari. Dengan desain
                simpel, praktis, dan compact, Levana menawarkan pashmina yang
                nyaman dan mudah dibentuk dengan berbagai gaya anti ribet.
              </p>
            </div>
            <div className="mt-6 flex items-center justify-between border-t border-white/15 pt-4">
              <span className="text-[10px] tracking-wider text-[#f3d8d8] uppercase">
                MADE FOR CAMPUS
              </span>
              <Link
                href="/about"
                className="inline-flex items-center gap-1.5 rounded-full bg-white px-3.5 py-2 text-[10px] font-bold tracking-wider text-[#7a1212] uppercase hover:bg-[#fdf2f2]"
              >
                <span>JELAJAHI CERITA KAMI</span>
                <ArrowRight className="h-3 w-3" />
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* 4. Inspirasi Padu-Padan Kampus */}
      <section className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
        <div className="flex flex-wrap items-end justify-between gap-2">
          <div>
            <p className="text-[10px] font-bold tracking-widest text-[#8c776b] uppercase">
              INSPIRASI GAYA • LOOKBOOK KAMPUS
            </p>
            <h2 className="mt-1 font-serif text-2xl font-bold text-[#241712]">
              Inspirasi Padu-Padan Kampus
            </h2>
            <p className="mt-0.5 text-[11px] text-[#6b584e]">
              Gaya drape simpel dan rapi yang effortless untuk perkuliahan hingga
              hangout santai.
            </p>
          </div>
          <Link
            href="/style"
            className="text-[11px] font-bold tracking-wider text-[#7a1212] uppercase hover:underline"
          >
            JELAJAHI KOLEKSI →
          </Link>
        </div>

        <div className="mt-6 grid grid-cols-1 gap-4 md:grid-cols-3">
          {STYLING_LOOKS.map((look, i) => (
            <div
              key={i}
              className="overflow-hidden rounded-xl border border-[#e7dcd0] bg-white"
            >
              <div className="relative aspect-[4/4] w-full overflow-hidden bg-[#f3ece3]">
                <img
                  src={look.image}
                  alt={look.title}
                  className="h-full w-full object-cover"
                />
                <span className="absolute bottom-3 left-3 rounded bg-[#7a1212] px-2 py-0.5 text-[9px] font-bold tracking-wider text-white uppercase">
                  {look.badge}
                </span>
              </div>
              <div className="p-4">
                <p className="text-[9px] font-bold tracking-wider text-[#8c776b] uppercase">
                  {look.tag}
                </p>
                <h3 className="mt-1 font-serif text-base font-bold text-[#241712]">
                  {look.title}
                </h3>
                <p className="mt-1 text-[11px] leading-relaxed text-[#6b584e]">
                  {look.desc}
                </p>
                <Link
                  href="/style-ai"
                  className="mt-3 inline-flex items-center gap-1 text-[10px] font-bold tracking-wider text-[#7a1212] uppercase hover:underline"
                >
                  <span>{look.cta}</span>
                  <ArrowRight className="h-3 w-3" />
                </Link>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* 5. Cerita Mahasiswi yang Memakainya Tiap Hari */}
      <section className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
        <div className="text-center">
          <p className="text-[10px] font-bold tracking-widest text-[#8c776b] uppercase">
            ULASAN KOMUNITAS • REAL STORY
          </p>
          <h2 className="mt-1 font-serif text-2xl font-bold text-[#241712]">
            Cerita Mahasiswi yang Memakainya Tiap Hari
          </h2>
          <p className="mt-0.5 text-[11px] text-[#6b584e]">
            Kesan jujur dari komunitas pemakai hijab rutin di kelas, ruang tugas,
            hingga perjalanan harian.
          </p>
        </div>

        <div className="mt-6 grid grid-cols-1 gap-4 md:grid-cols-3">
          {TESTIMONIALS.map((t, idx) => (
            <div
              key={idx}
              className="flex flex-col justify-between rounded-xl border border-[#e7dcd0] bg-[#fbf7f2] p-5"
            >
              <div>
                <p className="text-xs text-[#7a1212]">★★★★★</p>
                <p className="mt-2.5 text-xs leading-relaxed text-[#3b2a22]">
                  &ldquo;{t.quote}&rdquo;
                </p>
              </div>
              <div className="mt-4 border-t border-[#eadfd2] pt-3">
                <p className="text-xs font-bold text-[#241712]">{t.author}</p>
                <p className="text-[10px] text-[#7c6a60]">{t.role}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* 6. Pertanyaan yang Sering Ditanyakan (FAQ) */}
      <section className="mx-auto max-w-4xl px-4 py-10 sm:px-6">
        <div className="text-center">
          <p className="text-[10px] font-bold tracking-widest text-[#8c776b] uppercase">
            INFORMASI LANJUTAN
          </p>
          <h2 className="mt-1 font-serif text-2xl font-bold text-[#241712]">
            Pertanyaan yang Sering Ditanyakan
          </h2>
          <p className="mt-0.5 text-[11px] text-[#6b584e]">
            Segala hal yang ingin kamu ketahui tentang produk Mini Pashmina Levana
            Studio, bahan, perawatan, hingga pengiriman pesananmu.
          </p>
        </div>

        <div className="mt-6 space-y-2.5">
          {FAQS.map((item, idx) => {
            const open = openFaqIdx === idx;
            return (
              <div
                key={idx}
                className="overflow-hidden rounded-xl border border-[#e7dcd0] bg-white"
              >
                <button
                  type="button"
                  onClick={() => setOpenFaqIdx(open ? null : idx)}
                  className="flex w-full items-center justify-between gap-3 px-4 py-3.5 text-left text-xs font-semibold text-[#241712]"
                >
                  <span>{item.q}</span>
                  <span className="shrink-0 text-[#7a1212]">
                    {open ? "−" : "+"}
                  </span>
                </button>
                {open && (
                  <div className="border-t border-[#f2eae0] bg-[#fbf7f2] px-4 py-3 text-[11px] leading-relaxed text-[#5c493f]">
                    {item.a}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </section>

      {/* 7. Bottom CTA Banner */}
      <section className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
        <div className="rounded-2xl border border-[#e7dcd0] bg-[#fbf7f2] px-6 py-10 text-center">
          <p className="text-[10px] font-bold tracking-widest text-[#8c776b] uppercase">
            SIAP TAMPIL PERCAYA DIRI
          </p>
          <h2 className="mt-1.5 font-serif text-3xl font-bold text-[#241712]">
            Kuliah Nyaman dengan{" "}
            <span className="italic text-[#7a1212]">Mini Pashmina</span>
          </h2>
          <p className="mx-auto mt-2 max-w-md text-xs text-[#6b584e]">
            Bahan 100% micro modal 165 x 45 cm yang adem, praktis, dan rapi
            seharian di kampus.
          </p>
          <div className="mt-5">
            <Link
              href="/shop"
              className="inline-flex items-center gap-1.5 rounded-full bg-[#7a1212] px-6 py-2.5 text-[11px] font-bold tracking-wider text-white uppercase hover:bg-[#5e0d0d]"
            >
              <span>BELANJA MINI PASHMINA</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
          <div className="mt-5 flex flex-wrap items-center justify-center gap-6 text-[10px] font-semibold tracking-wider text-[#6b584e] uppercase">
            <span className="inline-flex items-center gap-1">
              <ShieldCheck className="h-3.5 w-3.5 text-[#7a1212]" />
              PRODUK ORIGINAL ASLI
            </span>
            <span className="inline-flex items-center gap-1">
              <Layers className="h-3.5 w-3.5 text-[#7a1212]" />
              PENGIRIMAN CEPAT SE-INDONESIA
            </span>
            <span className="inline-flex items-center gap-1">
              <MessageCircle className="h-3.5 w-3.5 text-[#7a1212]" />
              DUKUNGAN KAKAK CANTIK
            </span>
          </div>
        </div>
      </section>

      {/* 8. Footer */}
      <footer className="border-t border-[#e7dcd0] bg-white pt-10 pb-6 text-xs text-[#6b584e]">
        <div className="mx-auto grid max-w-6xl grid-cols-1 gap-8 px-4 sm:px-6 md:grid-cols-12">
          <div className="space-y-2.5 md:col-span-4">
            <p className="font-serif text-lg font-bold text-[#7a1212]">
              Levana Studio
            </p>
            <p className="text-[10px] font-semibold tracking-wider text-[#8c776b] uppercase">
              SIMPLIFY YOUR LOOK • WEAR YOUR STORY
            </p>
            <p className="text-[11px] leading-relaxed">
              Koleksi esensial hijab micro modal dengan ukuran dan bahan ideal
              untuk melengkapi praktis dan kenyamanan di setiap aktivitas.
            </p>
            <div className="space-y-1 pt-1 text-[11px]">
              <p className="flex items-center gap-1.5">
                <MapPin className="h-3.5 w-3.5 text-[#7a1212]" />
                <span>Studio Jakarta Selatan DKI Jakarta Indonesia</span>
              </p>
              <p className="flex items-center gap-1.5">
                <Mail className="h-3.5 w-3.5 text-[#7a1212]" />
                <span>info@levanastudio.id</span>
              </p>
              <p className="flex items-center gap-1.5">
                <MessageCircle className="h-3.5 w-3.5 text-[#7a1212]" />
                <span>WhatsApp Concierge: +62 821-8892-1992</span>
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
                  Mini Pashmina (165x45 cm)
                </Link>
              </li>
              <li>
                <Link href="/shop" className="hover:text-[#7a1212]">
                  Katalog Lengkap
                </Link>
              </li>
              <li>
                <Link href="/guide" className="hover:text-[#7a1212]">
                  Panduan Bahan Micro Modal
                </Link>
              </li>
              <li>
                <Link href="/tracking" className="hover:text-[#7a1212]">
                  Cek Menentukan Warna
                </Link>
              </li>
            </ul>
          </div>

          <div className="space-y-2 text-[11px] md:col-span-2">
            <p className="text-[10px] font-bold tracking-wider text-[#241712] uppercase">
              GAYA &amp; INSPIRASI
            </p>
            <ul className="space-y-1.5">
              <li>
                <Link href="/style" className="hover:text-[#7a1212]">
                  Inspirasi Gaya Kuliah
                </Link>
              </li>
              <li>
                <Link href="/style-ai" className="hover:text-[#7a1212]">
                  Rekomendasi Padu Padan
                </Link>
              </li>
              <li>
                <Link href="/style" className="hover:text-[#7a1212]">
                  Lookbook Kampus vs Santai
                </Link>
              </li>
              <li>
                <Link href="/style-ai" className="hover:text-[#7a1212]">
                  Komunitas #LevanaStudi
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
                <Link href="/tracking" className="hover:text-[#7a1212]">
                  Kebijakan Ongkos Kirim
                </Link>
              </li>
              <li>
                <Link href="/guide" className="hover:text-[#7a1212]">
                  Proses Penukaran Umum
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
              LEVALA STUDIO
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
                <Link href="/tracking" className="hover:text-[#7a1212]">
                  Pusat &amp; Partner Store
                </Link>
              </li>
              <li>
                <Link href="/auth" className="hover:text-[#7a1212]">
                  Kontak Pesanan
                </Link>
              </li>
            </ul>
          </div>
        </div>

        <div className="mx-auto mt-8 flex max-w-6xl flex-col items-center justify-between gap-2 border-t border-[#f0e6da] px-4 pt-4 text-[10px] text-[#8c776b] sm:flex-row sm:px-6">
          <p>© 2026 Levana Studio. Hak Cipta Dilindungi. Dibuat dengan semangat di Jakarta.</p>
          <div className="flex items-center gap-3">
            <Link href="/admin/login" className="hover:text-[#7a1212]">
              Portal Admin
            </Link>
            <span>•</span>
            <Link href="/guide" className="hover:text-[#7a1212]">
              Syarat &amp; Ketentuan
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}