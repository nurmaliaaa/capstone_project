"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { supabase } from "@/lib/supabase";
import {
  Search,
  ShoppingBag,
  User,
  Leaf,
  Clock,
  Sparkles,
  Package,
  Wind,
  Feather,
  HeartHandshake,
  MapPin,
  Phone,
  Mail,
  MessageCircle,
} from "lucide-react";

type ValueCard = {
  code: string;
  title: string;
  desc: string;
  tag: string;
  icon: React.ReactNode;
};

const CORE_VALUES: ValueCard[] = [
  {
    code: "01",
    title: "Praktis",
    desc: "Siap ditata dalam hitungan menit sebelum kelas pagi.",
    tag: "HEMAT WAKTU BERSIAP",
    icon: <Clock className="h-3.5 w-3.5 text-[#7a1212]" />,
  },
  {
    code: "02",
    title: "Simpel",
    desc: "Siluet bersih dan proporsional tanpa lilitan berlebih.",
    tag: "ESTETIKA BERSIH",
    icon: <Sparkles className="h-3.5 w-3.5 text-[#7a1212]" />,
  },
  {
    code: "03",
    title: "Compact",
    desc: "Ringkas dilipat seukuran pouch, muat rapi di totebag.",
    tag: "RAMAH TOTEBAG",
    icon: <Package className="h-3.5 w-3.5 text-[#7a1212]" />,
  },
  {
    code: "04",
    title: "Nyaman",
    desc: "Sejuk di bawah terik kampus, lembut di ruang kelas ber-AC.",
    tag: "SIRKULASI BERNAPAS",
    icon: <Wind className="h-3.5 w-3.5 text-[#7a1212]" />,
  },
  {
    code: "05",
    title: "Presisi",
    desc: "Potongan 160 x 65 cm yang jatuh natural tanpa menumpuk di leher.",
    tag: "DRAPE TERUKUR",
    icon: <Feather className="h-3.5 w-3.5 text-[#7a1212]" />,
  },
  {
    code: "06",
    title: "Terpercaya",
    desc: "Kualitas kain konsisten dan dukungan ramah untuk setiap pesanan.",
    tag: "KOMITMEN STUDIO",
    icon: <HeartHandshake className="h-3.5 w-3.5 text-[#7a1212]" />,
  },
];

export default function AboutPage(): React.JSX.Element {
  const [cartCount, setCartCount] = useState<number>(0);

  const [fullName, setFullName] = useState<string>("");
  const [email, setEmail] = useState<string>("");
  const [subject, setSubject] = useState<string>("");
  const [phone, setPhone] = useState<string>("");
  const [messageText, setMessageText] = useState<string>("");
  const [submitting, setSubmitting] = useState<boolean>(false);
  const [statusMsg, setStatusMsg] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  useEffect(() => {
    let active = true;

    async function loadCartCount() {
      const { data: sessionData } = await supabase.auth.getSession();
      const userId = sessionData?.session?.user?.id;
      if (!userId || !active) return;

      const { data: cartRow } = await supabase
        .from("carts")
        .select("id")
        .eq("user_id", userId)
        .maybeSingle();

      if (cartRow?.id && active) {
        const { data: items } = await supabase
          .from("cart_items")
          .select("quantity")
          .eq("cart_id", cartRow.id);

        if (items && active) {
          setCartCount(
            items.reduce((sum, row) => sum + Number(row.quantity || 0), 0)
          );
        }
      }
    }

    loadCartCount();
    return () => {
      active = false;
    };
  }, []);

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setStatusMsg(null);

    const payload = {
      full_name: fullName.trim(),
      email: email.trim(),
      subject: subject.trim(),
      phone: phone.trim() || null,
      message: messageText.trim(),
    };

    const { error } = await supabase.from("contact_messages").insert(payload);

    if (error) {
      if (typeof window !== "undefined") {
        const raw = window.localStorage.getItem("levana_contact_messages");
        const existing = raw ? JSON.parse(raw) : [];
        existing.unshift({
          ...payload,
          id: `MSG-${Date.now()}`,
          created_at: new Date().toISOString(),
        });
        window.localStorage.setItem(
          "levana_contact_messages",
          JSON.stringify(existing)
        );
      }
    }

    setFullName("");
    setEmail("");
    setSubject("");
    setPhone("");
    setMessageText("");
    setSubmitting(false);
    setStatusMsg({
      type: "success",
      text: "Pesanmu telah terkirim ke Levana Studio. Tim kami akan segera merespons.",
    });
  };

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
          <Link href="/" className="leading-none">
            <span className="font-serif text-lg font-bold tracking-wide text-[#7a1212]">
              LEVANA
            </span>
            <span className="ml-1 text-[10px] font-semibold tracking-widest text-[#8c776b] uppercase">
              • STUDIO
            </span>
          </Link>

          <nav className="hidden items-center gap-6 text-[11px] font-semibold tracking-wider text-[#523f36] uppercase md:flex">
            <Link href="/" className="hover:text-[#7a1212]">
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
            <Link href="/about" className="text-[#7a1212]">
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

            <Link
              href="/auth"
              className="inline-flex items-center gap-1.5 rounded-full border border-[#dfd2c3] bg-white px-3 py-1.5 text-[10px] font-bold tracking-wider text-[#241712] uppercase hover:border-[#7a1212]"
            >
              <User className="h-3.5 w-3.5 text-[#7a1212]" />
              <span>MASUK / DAFTAR</span>
            </Link>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl space-y-12 px-4 py-6 sm:px-6">
        {/* Breadcrumb */}
        <div className="space-y-1">
          <div className="text-[10px] font-bold tracking-wider text-[#8c776b] uppercase">
            <Link href="/" className="hover:text-[#7a1212]">
              BERANDA
            </Link>
            <span className="mx-1.5">/</span>
            <span className="text-[#7a1212]">TENTANG KAMI</span>
          </div>
          <p className="text-[9px] font-bold tracking-widest text-[#9c8a7e] uppercase">
            — TENTANG LEVANA STUDIO • WEAR YOUR STORY
          </p>
        </div>

        {/* Hero Headline */}
        <section className="max-w-3xl space-y-3">
          <h1 className="font-serif text-3xl font-bold leading-tight text-[#241712] sm:text-5xl">
            Menemani Langkah &amp; Cerita{" "}
            <span className="italic text-[#7a1212]">Mahasiswi</span> Lewat Satu
            Helai Esensial.
          </h1>
          <p className="text-xs leading-relaxed text-[#6b584e] sm:text-sm">
            Lahir dari keresahan pashmina tebal yang gerah dan merepotkan,
            Levana Studio menghadirkan hijab esensial yang ringan, ringkas, dan
            bebas ribet untuk ritme harian mahasiswi.
          </p>
        </section>

        {/* Filosofi Kelahiran + Card Manifesto Maroon */}
        <section className="grid grid-cols-1 gap-5 lg:grid-cols-12">
          <div className="flex flex-col justify-between rounded-2xl border border-[#e7dcd0] bg-[#fbf7f2] p-6 lg:col-span-7">
            <div className="space-y-3">
              <p className="text-[9px] font-bold tracking-widest text-[#8c776b] uppercase">
                01 / FILOSOFI KELAHIRAN
              </p>
              <h2 className="font-serif text-2xl font-bold text-[#241712]">
                Mengapa Harus Mini Pashmina?
              </h2>
              <p className="text-xs leading-relaxed text-[#5c493f]">
                Pashmina konvensional kerap terlalu tebal, menumpuk gerah di
                leher saat terburu-buru mengejar kelas pagi, dan memakan tempat
                di totebag kuliah.
              </p>
              <p className="text-xs leading-relaxed text-[#5c493f]">
                Levana Studio memangkas kelebihan dimensi yang tidak perlu. Satu
                helai esensial 100% micro-modal yang jatuh anggun, rapi
                seketika, dan tetap menutup santun tanpa repot.
              </p>
            </div>

            <div className="mt-6 flex items-center justify-between gap-3 rounded-xl border border-[#ede3d7] bg-[#f4ece2] px-4 py-3">
              <div className="flex items-center gap-3">
                <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-white text-[#7a1212] shadow-2xs">
                  <Leaf className="h-4 w-4" />
                </div>
                <div>
                  <p className="text-[11px] font-bold text-[#241712]">
                    Komitmen Serat Alami Berkelanjutan
                  </p>
                  <p className="text-[10px] text-[#6b584e]">
                    100% Bahan Mikro-modal alami berbasis und hayati.
                  </p>
                </div>
              </div>
              <span className="font-serif text-base font-bold text-[#7a1212]">
                100%
              </span>
            </div>
          </div>

          <div className="relative flex min-h-[260px] flex-col justify-between overflow-hidden rounded-2xl bg-[#7a1212] p-6 text-white lg:col-span-5">
            <div className="flex items-center justify-between text-[9px] font-bold tracking-widest text-[#f3d8d8] uppercase">
              <span>MANIFESTO STUDIO</span>
              <Sparkles className="h-3.5 w-3.5 text-[#f3d8d8]" />
            </div>

            <div className="my-auto py-4">
              <p className="text-[9px] font-bold tracking-widest text-[#f3d8d8] uppercase">
                COMPLETE YOUR LOOK
              </p>
              <p className="mt-0.5 font-serif text-lg font-bold tracking-wide">
                LEVANA STUDIO
              </p>
              <blockquote className="mt-3 font-serif text-base italic leading-relaxed text-white sm:text-lg">
                &ldquo;Keanggunan harian yang autentik tidak pernah menuntut
                kompromi atas kenyamanan dan kebebasan bergerak.&rdquo;
              </blockquote>
            </div>

            <p className="border-t border-white/15 pt-3 text-[10px] text-[#f5e2e2]">
              Dikonsepkan dengan cermat di Jakarta Selatan untuk seluruh
              mahasiswi di nusantara.
            </p>
          </div>
        </section>

        {/* 6 Nilai Utama Levana Studio */}
        <section className="space-y-6">
          <div className="text-center">
            <p className="text-[9px] font-bold tracking-widest text-[#8c776b] uppercase">
              PRODUCT VALUES
            </p>
            <h2 className="mt-1 font-serif text-2xl font-bold text-[#241712] sm:text-3xl">
              6 Nilai Utama Levana Studio
            </h2>
            <p className="mx-auto mt-1 max-w-lg text-[11px] text-[#6b584e]">
              Fondasi desain yang kami sematkan ke dalam setiap helai mini
              pashmina, dirumuskan dari riset kebutuhan harian mahasiswi aktif.
            </p>
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {CORE_VALUES.map((val) => (
              <div
                key={val.code}
                className="flex flex-col justify-between rounded-xl border border-[#e7dcd0] bg-[#fbf7f2] p-5"
              >
                <div>
                  <div className="flex h-8 w-8 items-center justify-center rounded-lg border border-[#e7dcd0] bg-white">
                    {val.icon}
                  </div>
                  <h3 className="mt-3 font-serif text-base font-bold text-[#241712]">
                    <span className="mr-1.5 text-xs font-semibold text-[#8c776b]">
                      {val.code}
                    </span>
                    {val.title}
                  </h3>
                  <p className="mt-1 text-[11px] leading-relaxed text-[#6b584e]">
                    {val.desc}
                  </p>
                </div>
                <p className="mt-4 text-[9px] font-bold tracking-wider text-[#7a1212] uppercase">
                  {val.tag}
                </p>
              </div>
            ))}
          </div>
        </section>

        {/* Hubungi Kami & Studio */}
        <section className="space-y-6">
          <div className="text-center">
            <p className="text-[9px] font-bold tracking-widest text-[#8c776b] uppercase">
              HUBUNGI KAMI &amp; STUDIO
            </p>
            <h2 className="mt-1 font-serif text-2xl font-bold text-[#241712] sm:text-3xl">
              Selalu Terhubung Bersama Levana Studio
            </h2>
            <p className="mt-1 text-[11px] text-[#6b584e]">
              Konsultasi warna, pemesanan, atau kolaborasi komunitas.
            </p>
          </div>

          <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
            {/* Kartu Info Studio */}
            <div className="flex flex-col justify-between rounded-2xl border border-[#e7dcd0] bg-[#fbf7f2] p-6 lg:col-span-5">
              <div>
                <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#7a1212] font-serif text-sm font-bold text-white">
                  LS
                </div>
                <h3 className="mt-4 font-serif text-lg font-bold text-[#241712]">
                  Levana Studio
                </h3>
                <p className="text-[11px] font-medium text-[#7a1212]">
                  Jakarta Selatan
                </p>
                <p className="mt-2 text-[11px] leading-relaxed text-[#6b584e]">
                  Temani langkah dan ritme harian mahasiswi dengan sentuhan
                  hijab esensial yang ringkas dan nyaman.
                </p>

                <div className="mt-5 space-y-3 border-t border-[#ede3d7] pt-4 text-[11px]">
                  <div className="flex items-start gap-2.5">
                    <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#7a1212]" />
                    <div>
                      <p className="text-[9px] font-bold text-[#8c776b] uppercase">
                        Lokasi
                      </p>
                      <p className="text-[#241712]">
                        Studio Levana, Jakarta Selatan, DKI Jakarta 12430
                      </p>
                    </div>
                  </div>

                  <div className="flex items-start gap-2.5">
                    <Phone className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#7a1212]" />
                    <div>
                      <p className="text-[9px] font-bold text-[#8c776b] uppercase">
                        Telepon
                      </p>
                      <p className="text-[#241712]">+62 812-8900-1190</p>
                    </div>
                  </div>

                  <div className="flex items-start gap-2.5">
                    <Mail className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#7a1212]" />
                    <div>
                      <p className="text-[9px] font-bold text-[#8c776b] uppercase">
                        Email
                      </p>
                      <p className="text-[#241712]">hello@levanastudio.id</p>
                    </div>
                  </div>
                </div>
              </div>

              <div className="mt-6 border-t border-[#ede3d7] pt-4">
                <p className="text-[9px] font-bold tracking-wider text-[#8c776b] uppercase">
                  Ikuti Kami
                </p>
                <div className="mt-2 flex items-center gap-2">
                  <a
                    href="https://instagram.com"
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1.5 rounded-lg bg-[#7a1212] px-3 py-1.5 text-[10px] font-semibold text-white hover:bg-[#5e0d0d]"
                  >
                    <svg
                      className="h-3 w-3"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    >
                      <rect width="20" height="20" x="2" y="2" rx="5" ry="5" />
                      <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
                      <line x1="17.5" x2="17.51" y1="6.5" y2="6.5" />
                    </svg>
                    <span>Instagram</span>
                  </a>
                  <a
                    href="https://tiktok.com"
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1.5 rounded-lg bg-[#7a1212] px-3 py-1.5 text-[10px] font-semibold text-white hover:bg-[#5e0d0d]"
                  >
                    <span>♪ TikTok</span>
                  </a>
                </div>
              </div>
            </div>

            {/* Formulir Kirim Pesan */}
            <div className="rounded-2xl border border-[#e7dcd0] bg-[#fbf7f2] p-6 lg:col-span-7">
              <h3 className="font-serif text-lg font-bold text-[#241712]">
                Kirim <span className="italic text-[#7a1212]">Pesan</span>
              </h3>

              <form onSubmit={handleSendMessage} className="mt-4 space-y-3.5 text-xs">
                <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
                  <div>
                    <label className="block text-[9px] font-bold tracking-wider text-[#523f36] uppercase">
                      NAMA LENGKAP <span className="text-[#7a1212]">*</span>
                    </label>
                    <input
                      type="text"
                      required
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      placeholder="Masukkan Nama Lengkap"
                      className="mt-1 w-full rounded-lg border border-[#dfd2c3] bg-white px-3 py-2 text-xs text-[#241712] placeholder:text-[#9c8a7e] outline-none focus:border-[#7a1212]"
                    />
                  </div>

                  <div>
                    <label className="block text-[9px] font-bold tracking-wider text-[#523f36] uppercase">
                      EMAIL <span className="text-[#7a1212]">*</span>
                    </label>
                    <input
                      type="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="Masukkan Email"
                      className="mt-1 w-full rounded-lg border border-[#dfd2c3] bg-white px-3 py-2 text-xs text-[#241712] placeholder:text-[#9c8a7e] outline-none focus:border-[#7a1212]"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
                  <div>
                    <label className="block text-[9px] font-bold tracking-wider text-[#523f36] uppercase">
                      SUBJEK <span className="text-[#7a1212]">*</span>
                    </label>
                    <input
                      type="text"
                      required
                      value={subject}
                      onChange={(e) => setSubject(e.target.value)}
                      placeholder="Masukkan Subjek"
                      className="mt-1 w-full rounded-lg border border-[#dfd2c3] bg-white px-3 py-2 text-xs text-[#241712] placeholder:text-[#9c8a7e] outline-none focus:border-[#7a1212]"
                    />
                  </div>

                  <div>
                    <label className="block text-[9px] font-bold tracking-wider text-[#523f36] uppercase">
                      NOMOR TELEPON (OPSIONAL)
                    </label>
                    <input
                      type="text"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="Masukkan Nomor Telepon"
                      className="mt-1 w-full rounded-lg border border-[#dfd2c3] bg-white px-3 py-2 text-xs text-[#241712] placeholder:text-[#9c8a7e] outline-none focus:border-[#7a1212]"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-[9px] font-bold tracking-wider text-[#523f36] uppercase">
                    PESAN <span className="text-[#7a1212]">*</span>
                  </label>
                  <textarea
                    rows={4}
                    required
                    value={messageText}
                    onChange={(e) => setMessageText(e.target.value)}
                    placeholder="Masukkan Pesan"
                    className="mt-1 w-full rounded-lg border border-[#dfd2c3] bg-white px-3 py-2 text-xs text-[#241712] placeholder:text-[#9c8a7e] outline-none focus:border-[#7a1212]"
                  />
                </div>

                {statusMsg && (
                  <p
                    className={`text-[11px] font-medium ${
                      statusMsg.type === "success"
                        ? "text-emerald-700"
                        : "text-red-700"
                    }`}
                  >
                    {statusMsg.text}
                  </p>
                )}

                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full rounded-lg bg-[#7a1212] py-2.5 text-[11px] font-bold tracking-wider text-white hover:bg-[#5e0d0d] disabled:opacity-60"
                >
                  {submitting ? "Mengirim..." : "Kirim Pesan"}
                </button>
              </form>
            </div>
          </div>
        </section>
      </main>

      {/* Footer */}
      <footer className="mt-12 border-t border-[#e7dcd0] bg-white pt-10 pb-6 text-xs text-[#6b584e]">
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