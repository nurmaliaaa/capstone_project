"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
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
  Clock,
  Package,
  Wind,
  Maximize2,
  Layers,
  Star,
  MapPin,
  Mail,
  MessageCircle,
  LogOut,
  ClipboardList,
  UserCircle,
  ShieldCheck,
  Truck,
  RefreshCw,
} from "lucide-react";

type ProductCardItem = {
  id: string;
  slug: string;
  name: string;
  shadeLabel: string;
  shadeColor: string;
  price: number;
  imageUrl: string;
  badge?: string;
};

const DEFAULT_PRODUCTS: ProductCardItem[] = [
  {
    id: "burgundy-elegan",
    slug: "burgundy-elegan",
    name: "Mini Pashmina — ...",
    shadeLabel: "Burgundy Classic",
    shadeColor: "#7a1212",
    price: 119000,
    imageUrl: "/images/pdp-burgundy-main.png",
    badge: "PALING DIMINATI",
  },
  {
    id: "mawar-dusty",
    slug: "mawar-dusty",
    name: "Mini Pashmina — Mawar",
    shadeLabel: "Mawar Dusty",
    shadeColor: "#c88686",
    price: 119000,
    imageUrl: "/images/product-mawar.png",
    badge: "KOLEKSI BARU",
  },
  {
    id: "sage-lembut",
    slug: "sage-lembut",
    name: "Mini Pashmina — Sage...",
    shadeLabel: "Sage Lembut",
    shadeColor: "#8c9c88",
    price: 119000,
    imageUrl: "/images/product-sage.png",
    badge: "EDISI TERBATAS",
  },
  {
    id: "espresso-klasik",
    slug: "espresso-klasik",
    name: "Mini Pashmina — ...",
    shadeLabel: "Espresso Klasik",
    shadeColor: "#3f2920",
    price: 119000,
    imageUrl: "/images/product-espresso.png",
    badge: "FAVORIT HARIAN",
  },
];

const HERO_STRIP_IMAGES = [
  "/images/hero-campus-walk.png",
  "/images/pdp-burgundy-main.png",
  "/images/hero-lookbook-center.png",
  "/images/hero-cafe-laptop.png",
  "/images/product-sage.png",
];

const VALUE_ITEMS = [
  {
    id: "praktis",
    title: "Praktis",
    detail:
      "Siap ditata rapi dalam hitungan menit sebelum mengejar kelas pagi tanpa perlu banyak jarum.",
    icon: <Clock className="h-3.5 w-3.5 text-[#7a1212]" />,
  },
  {
    id: "simpel",
    title: "Simpel",
    detail:
      "Siluet bersih dan proporsional tanpa lipatan berlebih di leher maupun bahu.",
    icon: <Sparkles className="h-3.5 w-3.5 text-[#7a1212]" />,
  },
  {
    id: "compact",
    title: "Compact",
    detail:
      "Ringkas dilipat seukuran pouch kecil sehingga hemat tempat di dalam totebag kuliah.",
    icon: <Package className="h-3.5 w-3.5 text-[#7a1212]" />,
  },
  {
    id: "nyaman",
    title: "Nyaman",
    detail:
      "Serat micro-modal sejuk di bawah terik kampus sekaligus lembut di ruang kelas ber-AC.",
    icon: <Wind className="h-3.5 w-3.5 text-[#7a1212]" />,
  },
  {
    id: "slim",
    title: "Slim",
    detail:
      "Ketebalan presisi yang tidak membuat tampilan leher dan dada terlihat penuh atau menumpuk.",
    icon: <Maximize2 className="h-3.5 w-3.5 text-[#7a1212]" />,
  },
  {
    id: "versatile",
    title: "Versatile",
    detail:
      "Mudah dipadukan untuk gaya drape bahu santai, lilitan asimetris formal, maupun clean neat loop.",
    icon: <Layers className="h-3.5 w-3.5 text-[#7a1212]" />,
  },
];

const STYLE_INSPIRATIONS = [
  {
    title: "Drape Bahu Santai",
    desc: "Cukup selempangkan satu sisi ke pundak. Ringan, adem, dan rapi seketika.",
    shade: "SHADE: DUSTY PINK",
    tag: "KULIAH",
    image: "/images/hero-cafe-laptop.png",
  },
  {
    title: "Lilitan Asimetris Rapi",
    desc: "Gaya semi-formal untuk presentasi kelas atau magang. Rapi sepanjang hari.",
    shade: "SHADE: ESPRESSO",
    tag: "PRESENTASI",
    image: "/images/hero-campus-walk.png",
  },
  {
    title: "Clean Neat Loop",
    desc: "Simpel dengan satu peniti kecil di dagu. Praktis untuk jadwal padat.",
    shade: "SHADE: SAGE LEMBUT",
    tag: "HANGOUT",
    image: "/images/hero-lookbook-center.png",
  },
];

const TESTIMONIALS = [
  {
    quote:
      '"Ukurannya pas banget buat ngampus! Nggak kepanjangan sampai ke pinggang, gampang diatur, dan nggak gampang berantakan waktu jalan cepat antar kelas."',
    author: "Nadia Putri",
    role: "Mahasiswi Ilmu Komunikasi • Memakai Shade Burgundy Classic",
  },
  {
    quote:
      '"Bahannya juara ademnya. Kuliah seharian outdoor dan lanjut kelas siang yang AC-nya super dingin, kepala tetap sejuk dan nggak gerah sama sekali."',
    author: "Salma Amanda",
    role: "Mahasiswi Desain • Memakai Shade Mawar Dusty",
  },
  {
    quote:
      '"Dimensi compact-nya penyelamat tas kuliahku yang selalu penuh laptop. Dilipatnya kecil, nggak kusut, tinggal pakai jarum langsung rapi."',
    author: "Aulia Rahma",
    role: "Mahasiswi Akuntansi • Memakai Shade Sage Lembut",
  },
];

const FAQ_ITEMS = [
  {
    q: "Berapa ukuran Mini Pashmina Levana Studio dan apakah cukup untuk menutup leher dengan rapi?",
    a: "Mini Pashmina memiliki dimensi presisi 160 x 65 cm. Ukuran ini dirancang khusus agar jatuh proporsional di pundak tanpa tumpukan kain yang tebal dan gerah di leher, serta tetap menutup leher dan dada atas dengan rapi menggunakan peniti atau jarum pentul favoritmu.",
  },
  {
    q: "Bahan apa yang digunakan dan apakah mudah kusut saat disimpan di tas kuliah?",
    a: "Kami menggunakan 100% serat Micro-Modal alami yang ultra-ringan, bernapas, dan jatuh natural. Seratnya tidak mudah kusut meski dilipat ringkas di dalam totebag bersama laptop dan buku kuliah.",
  },
  {
    q: "Apakah butuh jarum atau peniti khusus saat memakainya?",
    a: "Tidak perlu. Kamu bisa memakai peniti kecil, jarum pentul, atau magnet hijab standar yang biasa kamu gunakan sehari-hari.",
  },
  {
    q: "Berapa lama estimasi dan ketentuan ongkos kirim?",
    a: "Pengiriman dilakukan setiap hari kerja dari Studio Jakarta Selatan menggunakan JNE Express, SiCepat, dan J&T dengan estimasi 1–3 hari kerja untuk Jabodetabek dan 2–5 hari kerja untuk luar Jabodetabek.",
  },
  {
    q: "Bagaimana jika warna yang diterima tidak sesuai dengan ekspektasi?",
    a: "Levana Studio memberikan garansi 7 hari tukar warna selama segel kemasan dan hangtag masih utuh serta disertakan video unboxing.",
  },
];

function formatRupiah(amount: number) {
  return `Rp ${Number(amount || 0).toLocaleString("id-ID")}`;
}

export default function CustomerDashboardPage(): React.JSX.Element {
  const router = useRouter();

  const [userName, setUserName] = useState<string>("Lia");
  const [userEmail, setUserEmail] = useState<string>("hello@levanastudio.id");
  const [userId, setUserId] = useState<string | null>(null);
  const [menuOpen, setMenuOpen] = useState<boolean>(true);

  const [products, setProducts] = useState<ProductCardItem[]>(DEFAULT_PRODUCTS);
  const [cartCount, setCartCount] = useState<number>(0);
  const [wishlistIds, setWishlistIds] = useState<string[]>([]);
  const [expandedValue, setExpandedValue] = useState<string | null>(null);
  const [openFaq, setOpenFaq] = useState<number | null>(0);
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  useEffect(() => {
    let active = true;

    async function initCustomerDashboard() {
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
        .select("name, email, role")
        .eq("id", authUser.id)
        .maybeSingle();

      if (profileRow?.role === "owner" || profileRow?.role === "staff") {
        router.replace("/admin");
        return;
      }

      const resolvedName =
        profileRow?.name ||
        authUser.user_metadata?.name ||
        authUser.email?.split("@")[0] ||
        "Member Levana";
      const resolvedEmail = profileRow?.email || authUser.email || "";

      if (active) {
        setUserName(String(resolvedName));
        setUserEmail(String(resolvedEmail));
      }

      // Ambil produk dari tabel menus
      const { data: menuRows } = await supabase
        .from("menus")
        .select("*")
        .eq("is_active", true)
        .order("created_at", { ascending: false })
        .limit(4);

      if (menuRows && menuRows.length > 0 && active) {
        const mapped: ProductCardItem[] = menuRows.map((row, idx) => {
          const fb = DEFAULT_PRODUCTS[idx % DEFAULT_PRODUCTS.length];
          return {
            id: String(row.id),
            slug: String(row.id),
            name: String(row.name || fb.name),
            shadeLabel: String(row.shade_label || fb.shadeLabel),
            shadeColor: String(row.shade_color || fb.shadeColor),
            price: Number(row.price ?? fb.price),
            imageUrl: String(row.image_url || fb.imageUrl),
            badge: fb.badge,
          };
        });
        setProducts(mapped);
      }

      // Ambil jumlah keranjang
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
            cartItems.reduce((sum, item) => sum + Number(item.quantity || 0), 0)
          );
        }
      }

      // Ambil wishlist user
      const { data: wishRows } = await supabase
        .from("wishlists")
        .select("menu_id")
        .eq("user_id", authUser.id);

      if (wishRows && active) {
        setWishlistIds(wishRows.map((w) => String(w.menu_id)));
      }
    }

    initCustomerDashboard();
    return () => {
      active = false;
    };
  }, [router]);

  const showToast = (msg: string) => {
    setToastMsg(msg);
    setTimeout(() => {
      setToastMsg((prev) => (prev === msg ? null : prev));
    }, 3000);
  };

  const handleQuickAddCart = async (product: ProductCardItem) => {
    if (!userId) {
      router.push("/auth");
      return;
    }

    let { data: cartRow } = await supabase
      .from("carts")
      .select("id")
      .eq("user_id", userId)
      .maybeSingle();

    if (!cartRow) {
      const { data: created } = await supabase
        .from("carts")
        .insert({ user_id: userId })
        .select("id")
        .single();
      cartRow = created;
    }

    const isUuid =
      /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(
        product.id
      );

    if (cartRow?.id && isUuid) {
      const { data: existing } = await supabase
        .from("cart_items")
        .select("id, quantity")
        .eq("cart_id", cartRow.id)
        .eq("menu_id", product.id)
        .maybeSingle();

      if (existing) {
        await supabase
          .from("cart_items")
          .update({ quantity: Number(existing.quantity || 0) + 1 })
          .eq("id", existing.id);
      } else {
        await supabase.from("cart_items").insert({
          cart_id: cartRow.id,
          menu_id: product.id,
          quantity: 1,
        });
      }
    } else if (typeof window !== "undefined") {
      const raw = window.localStorage.getItem("levana_fallback_cart");
      const list = raw ? JSON.parse(raw) : [];
      const foundIdx = list.findIndex(
        (item: { id: string }) => item.id === product.id
      );
      if (foundIdx >= 0) {
        list[foundIdx].quantity += 1;
      } else {
        list.push({
          id: product.id,
          name: `${product.name} (${product.shadeLabel})`,
          price: product.price,
          imageUrl: product.imageUrl,
          quantity: 1,
        });
      }
      window.localStorage.setItem("levana_fallback_cart", JSON.stringify(list));
    }

    setCartCount((prev) => prev + 1);
    showToast(`${product.shadeLabel} ditambahkan ke keranjang.`);
  };

  const handleToggleWishlist = async (product: ProductCardItem) => {
    if (!userId) {
      router.push("/auth");
      return;
    }

    const exists = wishlistIds.includes(product.id);
    const nextIds = exists
      ? wishlistIds.filter((id) => id !== product.id)
      : [...wishlistIds, product.id];
    setWishlistIds(nextIds);

    const isUuid =
      /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(
        product.id
      );
    if (isUuid) {
      if (exists) {
        await supabase
          .from("wishlists")
          .delete()
          .eq("user_id", userId)
          .eq("menu_id", product.id);
      } else {
        await supabase.from("wishlists").upsert({
          user_id: userId,
          menu_id: product.id,
        });
      }
    }

    showToast(
      exists
        ? `${product.shadeLabel} dihapus dari wishlist.`
        : `${product.shadeLabel} disimpan ke wishlist.`
    );
  };

  const handleLogout = async () => {
    await supabase.auth.signOut();
    router.push("/auth");
    router.refresh();
  };

  const userInitial = userName.trim().charAt(0).toUpperCase() || "L";

  return (
    <div className="min-h-screen bg-[#f7f1ea] text-[#241712]">
      {/* Top Announcement Bar */}
      <div className="bg-[#7a1212] px-4 py-1.5 text-center text-[10px] font-semibold tracking-wider text-[#fdf7f2] uppercase">
        PENGIRIMAN CEPAT SE-INDONESIA • DISKON 10% ORDER PERTAMA: KODE
        &lsquo;HELLOMINI&rsquo;
      </div>

      {/* Navbar dengan User Dropdown */}
      <header className="sticky top-0 z-30 border-b border-[#e8ddd0] bg-[#fbf7f2]/95 backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3 sm:px-6">
          <Link href="/customer/dashboard" className="leading-none">
            <span className="font-serif text-lg font-bold tracking-wide text-[#7a1212]">
              LEVANA
            </span>
            <span className="ml-1 text-[10px] font-semibold tracking-widest text-[#8c776b] uppercase">
              • STUDIO
            </span>
          </Link>

          <nav className="hidden items-center gap-6 text-[11px] font-semibold tracking-wider text-[#523f36] uppercase md:flex">
            <Link
              href="/customer/dashboard"
              className="border-b-2 border-[#7a1212] pb-0.5 text-[#7a1212]"
            >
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

          <div className="flex items-center gap-3 text-[#46342c]">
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

            {/* User Profile Pill + Dropdown */}
            <div className="relative">
              <button
                type="button"
                onClick={() => setMenuOpen((prev) => !prev)}
                className="inline-flex items-center gap-2 rounded-full border border-[#dfd2c3] bg-white py-1 pr-2.5 pl-1.5 text-left hover:border-[#7a1212]"
              >
                <span className="flex h-6 w-6 items-center justify-center rounded-full bg-[#7a1212] text-[10px] font-bold text-white">
                  {userInitial}
                </span>
                <span className="hidden leading-tight sm:block">
                  <span className="block text-[10px] font-bold text-[#241712]">
                    {userName}
                  </span>
                  <span className="block max-w-[110px] truncate text-[9px] text-[#8c776b]">
                    {userEmail}
                  </span>
                </span>
                <ChevronDown className="h-3 w-3 text-[#7c6a60]" />
              </button>

              {menuOpen && (
                <div className="absolute right-0 mt-2 w-48 overflow-hidden rounded-xl border border-[#e7dcd0] bg-white py-1.5 text-xs shadow-md">
                  <div className="border-b border-[#f0e6da] px-3.5 py-2">
                    <p className="text-[11px] font-bold text-[#241712]">
                      {userName}
                    </p>
                    <p className="truncate text-[10px] text-[#8c776b]">
                      {userEmail}
                    </p>
                  </div>

                  <Link
                    href="/customer/profile"
                    onClick={() => setMenuOpen(false)}
                    className="flex items-center gap-2 px-3.5 py-2 text-[11px] text-[#3d2d25] hover:bg-[#f7f1ea] hover:text-[#7a1212]"
                  >
                    <UserCircle className="h-3.5 w-3.5 text-[#7a1212]" />
                    <span>Profil Saya</span>
                  </Link>

                  <Link
                    href="/customer/orders"
                    onClick={() => setMenuOpen(false)}
                    className="flex items-center gap-2 px-3.5 py-2 text-[11px] text-[#3d2d25] hover:bg-[#f7f1ea] hover:text-[#7a1212]"
                  >
                    <ClipboardList className="h-3.5 w-3.5 text-[#7a1212]" />
                    <span>Pesanan Saya</span>
                  </Link>

                  <button
                    type="button"
                    onClick={handleLogout}
                    className="mt-1 flex w-full items-center gap-2 border-t border-[#f0e6da] px-3.5 py-2 text-left text-[11px] font-semibold text-[#7a1212] hover:bg-[#fdf2f2]"
                  >
                    <LogOut className="h-3.5 w-3.5" />
                    <span>Log Out</span>
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      </header>

      {toastMsg && (
        <div className="fixed right-4 bottom-4 z-40 rounded-xl border border-[#e7dcd0] bg-[#241712] px-4 py-2.5 text-xs font-medium text-white shadow-lg">
          {toastMsg}
        </div>
      )}

      <main className="space-y-14 pb-12">
        {/* Hero Section */}
        <section className="mx-auto max-w-6xl px-4 pt-10 text-center sm:px-6">
          <span className="inline-block rounded-full border border-[#e5d8c8] bg-[#f3ebe1] px-3.5 py-1 text-[9px] font-bold tracking-widest text-[#7a1212] uppercase">
            • LEVANA STUDIO • COMPLETE YOUR LOOK
          </span>

          <h1 className="mx-auto mt-4 max-w-2xl font-serif text-3xl font-bold leading-tight text-[#241712] sm:text-5xl">
            Praktis Tanpa Ribet,{" "}
            <span className="block italic text-[#7a1212]">
              Nyaman Seharian di Kampus
            </span>
          </h1>

          <p className="mx-auto mt-3 max-w-lg text-xs leading-relaxed text-[#6b584e] sm:text-sm">
            Mini pashmina berdesain simpel, praktis, dan compact untuk
            menyempurnakan gaya kuliah harianmu. Ringan, adem, dan mudah
            ditata rapi.
          </p>

          <div className="mt-5 flex flex-wrap items-center justify-center gap-3">
            <Link
              href="/shop"
              className="inline-flex items-center gap-2 rounded-full bg-[#7a1212] px-5 py-2.5 text-[10px] font-bold tracking-wider text-white uppercase hover:bg-[#5e0d0d]"
            >
              <span>BELANJA MINI PASHMINA</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>

            <Link
              href="/style"
              className="inline-flex items-center gap-1.5 rounded-full border border-[#dfd2c3] bg-white px-5 py-2.5 text-[10px] font-bold tracking-wider text-[#241712] uppercase hover:border-[#7a1212]"
            >
              <span>LIHAT PANDUAN GAYA</span>
              <Sparkles className="h-3.5 w-3.5 text-[#7a1212]" />
            </Link>
          </div>

          {/* 5 Card Lookbook Strip */}
          <div className="mt-8 grid grid-cols-2 gap-3 sm:grid-cols-5">
            {HERO_STRIP_IMAGES.map((img, idx) => (
              <div
                key={`${img}-${idx}`}
                className="aspect-[3/4] overflow-hidden rounded-2xl border border-[#e7dcd0] bg-[#efe5d8]"
              >
                <img
                  src={img}
                  alt={`Lookbook kampus Levana ${idx + 1}`}
                  className="h-full w-full object-cover"
                />
              </div>
            ))}
          </div>

          {/* 3 Keunggulan Ringkas */}
          <div className="mt-8 grid grid-cols-1 gap-4 border-y border-[#e7dcd0] py-5 text-center sm:grid-cols-3">
            <div>
              <p className="font-serif text-sm font-bold text-[#241712]">
                Mudah Dibentuk &amp; Rapi
              </p>
              <p className="mt-1 text-[11px] text-[#6b584e]">
                Potongan pas yang fleksibel di-styling dengan jarum sederhana
                tanpa tumpukan kain berlebih.
              </p>
            </div>
            <div>
              <p className="font-serif text-sm font-bold text-[#241712]">
                100% Micro-Modal Adem
              </p>
              <p className="mt-1 text-[11px] text-[#6b584e]">
                Serat alami lembut dan bernapas, tetap sejuk saat terik kampus
                maupun ruang kelas ber-AC full waktu.
              </p>
            </div>
            <div>
              <p className="font-serif text-sm font-bold text-[#241712]">
                Ringkas &amp; Siap Pakai
              </p>
              <p className="mt-1 text-[11px] text-[#6b584e]">
                Ukuran 160 x 65 cm yang pas di totebag kuliah, praktis dibawa ke
                mana pun kamu beraktivitas.
              </p>
            </div>
          </div>
        </section>

        {/* Mini Pashmina dalam 4 Nuansa Warna */}
        <section className="mx-auto max-w-6xl px-4 sm:px-6">
          <div className="flex flex-wrap items-end justify-between gap-2">
            <div>
              <p className="text-[9px] font-bold tracking-widest text-[#8c776b] uppercase">
                RILISAN PERDANA • READY STOCK
              </p>
              <h2 className="mt-1 font-serif text-2xl font-bold text-[#241712] sm:text-3xl">
                Mini Pashmina dalam 4 Nuansa Warna
              </h2>
              <p className="mt-1 text-xs text-[#6b584e]">
                Satu ukuran esensial (160 x 65 cm) yang jatuh anggun natural,
                hadir dalam pilihan warna elegan untuk kelas pagi hingga hangout
                santai.
              </p>
            </div>

            <span className="rounded-full border border-[#dfd2c3] bg-white px-3 py-1 text-[9px] font-bold tracking-wider text-[#7a1212] uppercase">
              UKURAN IDEAL 160 × 65 CM
            </span>
          </div>

          <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {products.map((item) => {
              const isWished = wishlistIds.includes(item.id);
              return (
                <div
                  key={item.id}
                  className="group overflow-hidden rounded-2xl border border-[#e7dcd0] bg-white"
                >
                  <div className="relative aspect-[4/5] overflow-hidden bg-[#efe6db]">
                    <Link href={`/product/${item.slug}`}>
                      <img
                        src={item.imageUrl}
                        alt={item.shadeLabel}
                        className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
                      />
                    </Link>

                    {item.badge && (
                      <span className="absolute top-3 left-3 rounded bg-[#241712]/85 px-2 py-0.5 text-[8px] font-bold tracking-wider text-white uppercase">
                        {item.badge}
                      </span>
                    )}

                    <button
                      type="button"
                      onClick={() => handleToggleWishlist(item)}
                      aria-label="Simpan wishlist"
                      className="absolute top-3 right-3 flex h-7 w-7 items-center justify-center rounded-full bg-white/95 text-[#7a1212] shadow-2xs hover:scale-105"
                    >
                      <Heart
                        className={`h-3.5 w-3.5 ${
                          isWished ? "fill-[#7a1212]" : ""
                        }`}
                      />
                    </button>
                  </div>

                  <div className="p-3.5">
                    <div className="flex items-center gap-1.5 text-[10px] text-[#6b584e]">
                      <span
                        className="h-2.5 w-2.5 rounded-full border border-black/10"
                        style={{ backgroundColor: item.shadeColor }}
                      />
                      <span>{item.shadeLabel}</span>
                    </div>

                    <Link
                      href={`/product/${item.slug}`}
                      className="mt-1 block truncate font-serif text-sm font-bold text-[#241712] hover:text-[#7a1212]"
                    >
                      {item.name}
                    </Link>

                    <div className="mt-2 flex items-center justify-between">
                      <span className="text-xs font-bold text-[#241712]">
                        {formatRupiah(item.price)}
                      </span>
                      <button
                        type="button"
                        onClick={() => handleQuickAddCart(item)}
                        className="text-[9px] font-bold tracking-wider text-[#7a1212] uppercase hover:underline"
                      >
                        100% MICRO-MODAL
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* Diciptakan Khusus untuk Dinamika Mahasiswi */}
        <section className="mx-auto max-w-6xl px-4 sm:px-6">
          <div className="text-center">
            <p className="text-[9px] font-bold tracking-widest text-[#8c776b] uppercase">
              SIMPEL DAN RAPI • COMPLETE YOUR LOOK
            </p>
            <h2 className="mt-1 font-serif text-2xl font-bold text-[#241712] sm:text-3xl">
              Diciptakan Khusus untuk Dinamika Mahasiswi
            </h2>
            <p className="mx-auto mt-1 max-w-lg text-xs text-[#6b584e]">
              Kami memahami padatnya jadwal kuliah dan mobilitas harianmu. Levana
              Studio hadir menyederhanakan rutinitas hijabmu tanpa mengurangi
              keanggunan.
            </p>
          </div>

          <div className="mt-6 rounded-2xl border border-[#e7dcd0] bg-[#fbf7f2] p-5">
            <div className="flex items-center justify-between text-[9px] font-bold tracking-wider text-[#8c776b] uppercase">
              <span>• 6 NILAI UTAMA LEVANA STUDIO</span>
              <span>Klik tiap nilai untuk detail</span>
            </div>

            <div className="mt-4 grid grid-cols-1 gap-4 lg:grid-cols-12">
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:col-span-7">
                {VALUE_ITEMS.map((v) => {
                  const isExpanded = expandedValue === v.id;
                  return (
                    <button
                      key={v.id}
                      type="button"
                      onClick={() =>
                        setExpandedValue(isExpanded ? null : v.id)
                      }
                      className="flex flex-col justify-between rounded-xl border border-[#e7dcd0] bg-white p-4 text-left transition hover:border-[#7a1212]"
                    >
                      <div className="flex items-center justify-between">
                        <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-[#f7f1ea]">
                          {v.icon}
                        </span>
                        <ChevronDown
                          className={`h-3.5 w-3.5 text-[#8c776b] transition-transform ${
                            isExpanded ? "rotate-180 text-[#7a1212]" : ""
                          }`}
                        />
                      </div>

                      <div className="mt-4">
                        <p className="font-serif text-sm font-bold text-[#241712]">
                          {v.title}
                        </p>
                        {isExpanded && (
                          <p className="mt-1.5 text-[10px] leading-relaxed text-[#6b584e]">
                            {v.detail}
                          </p>
                        )}
                      </div>
                    </button>
                  );
                })}
              </div>

              {/* Kartu Mengenal Levana Studio */}
              <div className="flex flex-col justify-between rounded-2xl bg-[#7a1212] p-6 text-white lg:col-span-5">
                <div>
                  <p className="text-[9px] font-bold tracking-widest text-[#f3d8d8] uppercase">
                    TENTANG LEVANA STUDIO
                  </p>
                  <h3 className="mt-2 font-serif text-2xl font-bold leading-snug">
                    Mengenal Levana Studio
                  </h3>
                  <p className="mt-3 text-xs leading-relaxed text-[#f7e5e5]">
                    Levana Studio merupakan brand fashion hijab yang
                    menghadirkan mini pashmina untuk melengkapi gaya sehari-hari.
                    Dengan desain simpel, praktis, dan compact, Levana
                    menawarkan pashmina yang nyaman dan mudah dipadukan dengan
                    berbagai gaya aktif anak muda.
                  </p>
                </div>

                <div className="mt-6 flex items-center justify-between border-t border-white/15 pt-4">
                  <span className="text-[9px] font-bold tracking-wider text-[#f3d8d8] uppercase">
                    CERITA LENGKAP
                  </span>
                  <Link
                    href="/about"
                    className="inline-flex items-center gap-1 rounded-full bg-white px-3.5 py-1.5 text-[10px] font-bold text-[#7a1212] uppercase hover:bg-[#f7f1ea]"
                  >
                    <span>PELAJARI LEBIH LANJUT</span>
                    <ArrowRight className="h-3 w-3" />
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Inspirasi Padu-Padan Kampus */}
        <section className="mx-auto max-w-6xl px-4 sm:px-6">
          <div className="flex items-end justify-between gap-2">
            <div>
              <p className="text-[9px] font-bold tracking-widest text-[#8c776b] uppercase">
                INSPIRASI GAYA • LOOKBOOK KAMPUS
              </p>
              <h2 className="mt-1 font-serif text-2xl font-bold text-[#241712] sm:text-3xl">
                Inspirasi Padu-Padan Kampus
              </h2>
              <p className="mt-1 text-xs text-[#6b584e]">
                Gaya drape simpel dan rapi yang effortless untuk perkuliahan
                hingga hangout santai.
              </p>
            </div>

            <Link
              href="/style"
              className="text-[10px] font-bold tracking-wider text-[#7a1212] uppercase hover:underline"
            >
              JELAJAHI KOLEKSI -&gt;
            </Link>
          </div>

          <div className="mt-6 grid grid-cols-1 gap-4 md:grid-cols-3">
            {STYLE_INSPIRATIONS.map((style) => (
              <div
                key={style.title}
                className="overflow-hidden rounded-2xl border border-[#e7dcd0] bg-white"
              >
                <div className="relative aspect-[4/3] overflow-hidden bg-[#efe6db]">
                  <img
                    src={style.image}
                    alt={style.title}
                    className="h-full w-full object-cover"
                  />
                  <span className="absolute bottom-3 left-3 rounded bg-white/95 px-2.5 py-0.5 text-[9px] font-bold tracking-wider text-[#241712] uppercase">
                    {style.tag}
                  </span>
                </div>

                <div className="p-4">
                  <h3 className="font-serif text-base font-bold text-[#241712]">
                    {style.title}
                  </h3>
                  <p className="mt-1 text-[11px] leading-relaxed text-[#6b584e]">
                    {style.desc}
                  </p>
                  <div className="mt-3 flex items-center justify-between border-t border-[#f2eae0] pt-2.5 text-[9px] font-bold tracking-wider uppercase">
                    <span className="text-[#8c776b]">{style.shade}</span>
                    <Link
                      href="/style"
                      className="text-[#7a1212] hover:underline"
                    >
                      PILIH GAYA -&gt;
                    </Link>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* Cerita Mahasiswi yang Memakainya Tiap Hari */}
        <section className="mx-auto max-w-6xl px-4 sm:px-6">
          <div className="text-center">
            <p className="text-[9px] font-bold tracking-widest text-[#8c776b] uppercase">
              SUARA KOMUNITAS • ULASAN ASLI
            </p>
            <h2 className="mt-1 font-serif text-2xl font-bold text-[#241712] sm:text-3xl">
              Cerita Mahasiswi yang Memakainya Tiap Hari
            </h2>
            <p className="mt-1 text-xs text-[#6b584e]">
              Ulasan jujur dari komunitas pemakai dalam aktivitas kuliah rutin,
              tugas, hingga perjalanan harian.
            </p>
          </div>

          <div className="mt-6 grid grid-cols-1 gap-4 md:grid-cols-3">
            {TESTIMONIALS.map((t) => (
              <div
                key={t.author}
                className="flex flex-col justify-between rounded-2xl border border-[#e7dcd0] bg-[#fbf7f2] p-5"
              >
                <div>
                  <div className="flex items-center gap-0.5 text-[#7a1212]">
                    {[1, 2, 3, 4, 5].map((s) => (
                      <Star
                        key={s}
                        className="h-3 w-3 fill-[#7a1212] text-[#7a1212]"
                      />
                    ))}
                  </div>
                  <p className="mt-3 text-xs italic leading-relaxed text-[#3d2d25]">
                    {t.quote}
                  </p>
                </div>

                <div className="mt-4 border-t border-[#ece2d6] pt-3">
                  <p className="text-[11px] font-bold text-[#241712]">
                    {t.author}
                  </p>
                  <p className="text-[10px] text-[#8c776b]">{t.role}</p>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* Pertanyaan yang Sering Ditanyakan */}
        <section className="mx-auto max-w-4xl px-4 sm:px-6">
          <div className="text-center">
            <p className="text-[9px] font-bold tracking-widest text-[#8c776b] uppercase">
              • INFORMASI &amp; BANTUAN
            </p>
            <h2 className="mt-1 font-serif text-2xl font-bold text-[#241712] sm:text-3xl">
              Pertanyaan yang Sering Ditanyakan
            </h2>
            <p className="mt-1 text-xs text-[#6b584e]">
              Segala hal yang ingin kamu ketahui tentang produk Mini Pashmina
              Levana Studio, bahan, perawatan, hingga pengiriman pesananmu.
            </p>
          </div>

          <div className="mt-6 space-y-2.5">
            {FAQ_ITEMS.map((item, idx) => {
              const isOpen = openFaq === idx;
              return (
                <div
                  key={item.q}
                  className="overflow-hidden rounded-xl border border-[#e7dcd0] bg-white"
                >
                  <button
                    type="button"
                    onClick={() => setOpenFaq(isOpen ? null : idx)}
                    className="flex w-full items-center justify-between gap-3 px-4 py-3.5 text-left text-xs font-bold text-[#241712]"
                  >
                    <span>{item.q}</span>
                    <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#7a1212] text-white">
                      {isOpen ? (
                        <ChevronUp className="h-3.5 w-3.5" />
                      ) : (
                        <ChevronDown className="h-3.5 w-3.5" />
                      )}
                    </span>
                  </button>
                  {isOpen && (
                    <div className="border-t border-[#f2eae0] bg-[#fbf7f2] px-4 py-3 text-[11px] leading-relaxed text-[#5c493f]">
                      {item.a}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </section>

        {/* Bottom CTA Banner */}
        <section className="mx-auto max-w-5xl px-4 sm:px-6">
          <div className="rounded-3xl border border-[#e7dcd0] bg-[#fbf7f2] px-6 py-10 text-center">
            <span className="inline-block rounded-full border border-[#e5d8c8] bg-[#f3ebe1] px-3 py-1 text-[9px] font-bold tracking-widest text-[#7a1212] uppercase">
              • SIAP TAMPIL PERCAYA DIRI
            </span>

            <h2 className="mx-auto mt-3 max-w-md font-serif text-3xl font-bold leading-tight text-[#241712]">
              Kuliah Nyaman dengan{" "}
              <span className="italic text-[#7a1212]">Mini Pashmina</span>
            </h2>

            <p className="mx-auto mt-2 max-w-md text-xs text-[#6b584e]">
              Bahan 100% micro-modal 160 x 65 cm yang adem, praktis, dan rapi
              seharian di kampus.
            </p>

            <div className="mt-5">
              <Link
                href="/shop"
                className="inline-flex items-center gap-2 rounded-full bg-[#7a1212] px-6 py-2.5 text-[10px] font-bold tracking-wider text-white uppercase hover:bg-[#5e0d0d]"
              >
                <span>BELANJA MINI PASHMINA</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>

            <div className="mt-5 flex flex-wrap items-center justify-center gap-4 text-[10px] text-[#6b584e]">
              <span className="inline-flex items-center gap-1">
                <ShieldCheck className="h-3.5 w-3.5 text-[#7a1212]" />
                <span>100% SERAT ALAMI</span>
              </span>
              <span className="inline-flex items-center gap-1">
                <Truck className="h-3.5 w-3.5 text-[#7a1212]" />
                <span>PENGIRIMAN CEPAT SE-INDONESIA</span>
              </span>
              <span className="inline-flex items-center gap-1">
                <RefreshCw className="h-3.5 w-3.5 text-[#7a1212]" />
                <span>GARANSI TUKAR 7 HARI</span>
              </span>
            </div>
          </div>
        </section>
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
                  Mini Pashmina (160x65 cm)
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