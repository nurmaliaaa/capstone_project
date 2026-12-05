"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";
import {
  Home,
  IdCard,
  Mail,
  Eye,
  EyeOff,
  ArrowRight,
  Lock,
  ShieldCheck,
  MapPin,
  MessageCircle,
  ChevronDown,
} from "lucide-react";

function getPasswordStrength(pwd: string): {
  label: string;
  level: number;
  colorClass: string;
  textClass: string;
} {
  if (!pwd) {
    return {
      label: "Belum diisi",
      level: 0,
      colorClass: "bg-[#e7dcd0]",
      textClass: "text-[#8c776b]",
    };
  }

  let score = 0;
  if (pwd.length >= 8) score += 1;
  if (pwd.length >= 12) score += 1;
  if (/[A-Z]/.test(pwd) && /[a-z]/.test(pwd)) score += 1;
  if (/[0-9]/.test(pwd) || /[^A-Za-z0-9]/.test(pwd)) score += 1;

  if (score <= 1) {
    return {
      label: "Lemah",
      level: 1,
      colorClass: "bg-red-500",
      textClass: "text-red-600",
    };
  }
  if (score === 2) {
    return {
      label: "Cukup",
      level: 2,
      colorClass: "bg-amber-500",
      textClass: "text-amber-700",
    };
  }
  return {
    label: "Kuat",
    level: 3,
    colorClass: "bg-emerald-600",
    textClass: "text-emerald-700",
  };
}

function generateCustomerCode(userId: string): string {
  const clean = userId.replace(/-/g, "").slice(0, 6).toUpperCase();
  return `CUST-${clean || Date.now().toString().slice(-6)}`;
}

function clearPreviousRegistrationState() {
  if (typeof window === "undefined") return;
  window.localStorage.removeItem("levana_registered_member");
  window.localStorage.removeItem("levana_admin_session");
}

export default function RegisterPage(): React.JSX.Element {
  const router = useRouter();

  const [fullName, setFullName] = useState<string>("");
  const [identifier, setIdentifier] = useState<string>("");
  const [password, setPassword] = useState<string>("");
  const [confirmPassword, setConfirmPassword] = useState<string>("");
  const [showPassword, setShowPassword] = useState<boolean>(false);
  const [showConfirmPassword, setShowConfirmPassword] =
    useState<boolean>(false);
  const [agreedTerms, setAgreedTerms] = useState<boolean>(false);

  const [loading, setLoading] = useState<boolean>(false);
  const [googleLoading, setGoogleLoading] = useState<boolean>(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const strength = getPasswordStrength(password);

  useEffect(() => {
    let active = true;

    async function resetForCleanRegisterPage() {
      clearPreviousRegistrationState();

      if (!active) return;
      setFullName("");
      setIdentifier("");
      setPassword("");
      setConfirmPassword("");
      setShowPassword(false);
      setShowConfirmPassword(false);
      setAgreedTerms(false);
      setErrorMsg(null);

      await supabase.auth.getSession();
    }

    resetForCleanRegisterPage();
    return () => {
      active = false;
    };
  }, []);

  const handleGoogleRegister = async () => {
    setGoogleLoading(true);
    setErrorMsg(null);
    clearPreviousRegistrationState();

    const { error } = await supabase.auth.signInWithOAuth({
      provider: "google",
      options: {
        redirectTo: `${window.location.origin}/auth`,
      },
    });

    if (error) {
      setErrorMsg(error.message);
      setGoogleLoading(false);
    }
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    const cleanName = fullName.trim();
    const cleanId = identifier.trim().replace(/\s+/g, "");

    if (!cleanName) {
      setErrorMsg("Nama lengkap wajib diisi.");
      return;
    }

    const isEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanId);
    const digitsOnly = cleanId.replace(/\D/g, "");
    const isPhone = !isEmail && digitsOnly.length >= 9;

    if (!isEmail && !isPhone) {
      setErrorMsg(
        "Masukkan alamat email yang valid (contoh: nama@gmail.com) atau nomor WhatsApp aktif."
      );
      return;
    }

    if (password.length < 8) {
      setErrorMsg("Kata sandi minimal 8 karakter.");
      return;
    }

    if (password !== confirmPassword) {
      setErrorMsg("Konfirmasi kata sandi tidak sama dengan kata sandi.");
      return;
    }

    if (!agreedTerms) {
      setErrorMsg(
        "Centang persetujuan Syarat & Ketentuan dan Kebijakan Privasi terlebih dahulu."
      );
      return;
    }

    setLoading(true);

    try {
      clearPreviousRegistrationState();

      const authEmail = isEmail
        ? cleanId.toLowerCase()
        : `wa${digitsOnly}@gmail.com`;
      const phoneValue = isPhone ? digitsOnly : "-";

      const { data, error } = await supabase.auth.signUp({
        email: authEmail,
        password,
        options: {
          data: {
            full_name: cleanName,
            name: cleanName,
            phone: phoneValue,
            role: "customer",
          },
        },
      });

      if (error) {
        setErrorMsg(error.message);
        setLoading(false);
        return;
      }

      let activeUser = data.session?.user || data.user;

      if (!data.session && activeUser) {
        const { data: loginData } = await supabase.auth.signInWithPassword({
          email: authEmail,
          password,
        });
        if (loginData?.user) {
          activeUser = loginData.user;
        }
      }

      if (activeUser) {
        const customerCode = generateCustomerCode(activeUser.id);

        const { error: profileUpsertError } = await supabase
          .from("profiles")
          .upsert(
            {
              id: activeUser.id,
              email: authEmail,
              name: cleanName,
              phone: phoneValue,
              role: "customer",
              status: "active",
              password,
            },
            { onConflict: "id" }
          );

        if (profileUpsertError) {
          setLoading(false);
          setErrorMsg(
            `Akun dibuat, tetapi gagal menyimpan ke tabel profiles: ${profileUpsertError.message}`
          );
          return;
        }

        const { error: customerInsertError } = await supabase
          .from("customers")
          .upsert(
            {
              id: activeUser.id,
              customer_code: customerCode,
              full_name: cleanName,
              email: authEmail,
              phone: phoneValue,
            },
            { onConflict: "id" }
          );

        if (customerInsertError) {
          setLoading(false);
          setErrorMsg(
            `Akun dibuat, tetapi gagal menyimpan ke tabel customers: ${customerInsertError.message}`
          );
          return;
        }

        await supabase
          .from("carts")
          .upsert({ user_id: activeUser.id }, { onConflict: "user_id" });
      }

      await supabase.auth.signOut();

      setFullName("");
      setIdentifier("");
      setPassword("");
      setConfirmPassword("");
      setAgreedTerms(false);
      setLoading(false);

      router.replace("/auth");
      router.refresh();
    } catch {
      setLoading(false);
      setErrorMsg("Terjadi kesalahan saat mendaftarkan akun.");
    }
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
        <div className="relative mx-auto flex max-w-6xl items-center justify-between px-4 py-3 sm:px-6">
          <Link href="/" className="leading-none">
            <span className="font-serif text-lg font-bold tracking-wide text-[#7a1212]">
              LEVANA
            </span>
            <span className="ml-1 text-[10px] font-semibold tracking-widest text-[#8c776b] uppercase">
              - STUDIO
            </span>
          </Link>

          <nav className="hidden items-center gap-6 text-[11px] font-semibold tracking-wider text-[#523f36] uppercase md:absolute md:left-1/2 md:flex md:-translate-x-1/2">
            <Link href="/" className="hover:text-[#7a1212]">
              BERANDA
            </Link>
            <Link href="/shop" className="hover:text-[#7a1212]">
              BELANJA
            </Link>

            <div className="group relative">
              <Link
                href="/style"
                className="inline-flex items-center gap-1 py-1 hover:text-[#7a1212]"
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
        </div>
      </header>

      {/* Main Content */}
      <main className="mx-auto max-w-6xl px-4 py-6 sm:px-6">
        {/* Breadcrumb */}
        <div className="flex items-center gap-1.5 text-[10px] font-bold tracking-wider text-[#8c776b] uppercase">
          <Link
            href="/"
            className="inline-flex items-center gap-1 hover:text-[#7a1212]"
          >
            <Home className="h-3 w-3" />
            <span>BERANDA</span>
          </Link>
          <span>/</span>
          <span className="text-[#7a1212]">DAFTAR AKUN</span>
        </div>

        {/* Badge Klub Anggota Levana */}
        <div className="mt-6 flex justify-center">
          <span className="rounded-full border border-[#e5d8c8] bg-[#f3ebe1] px-3.5 py-1 text-[9px] font-bold tracking-widest text-[#6b584e] uppercase">
            KLUB ANGGOTA LEVANA
          </span>
        </div>

        {/* Register Card */}
        <div className="mx-auto mt-3 w-full max-w-[420px] overflow-hidden rounded-2xl border border-[#e7dcd0] bg-[#fbf7f2] shadow-xs">
          <div className="h-1 w-full bg-[#7a1212]" />

          <div className="p-6 sm:p-7">
            <div className="text-center">
              <h1 className="font-serif text-3xl font-bold text-[#7a1212]">
                Daftar
              </h1>
              <p className="mt-1.5 text-xs leading-relaxed text-[#6b584e]">
                Buat akun baru, lalu masuk lewat halaman login untuk membuka
                dashboard.
              </p>
            </div>

            <form
              onSubmit={handleRegister}
              autoComplete="off"
              className="mt-6 space-y-4 text-xs"
            >
              <div>
                <label className="block text-[9px] font-bold tracking-wider text-[#523f36] uppercase">
                  NAMA LENGKAP
                </label>
                <div className="relative mt-1.5">
                  <input
                    type="text"
                    required
                    autoComplete="off"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="Nama lengkap Anda"
                    className="w-full rounded-lg border border-[#dfd2c3] bg-[#f4ede4] py-2.5 pr-9 pl-3 text-xs text-[#241712] placeholder:text-[#9c8a7e] outline-none focus:border-[#7a1212] focus:bg-white"
                  />
                  <IdCard className="pointer-events-none absolute top-1/2 right-3 h-3.5 w-3.5 -translate-y-1/2 text-[#9c8a7e]" />
                </div>
              </div>

              <div>
                <label className="block text-[9px] font-bold tracking-wider text-[#523f36] uppercase">
                  EMAIL ATAU NOMOR WHATSAPP
                </label>
                <div className="relative mt-1.5">
                  <input
                    type="text"
                    required
                    autoComplete="off"
                    value={identifier}
                    onChange={(e) => setIdentifier(e.target.value)}
                    placeholder="nama@email.com atau 0812xxxx"
                    className="w-full rounded-lg border border-[#dfd2c3] bg-[#f4ede4] py-2.5 pr-9 pl-3 text-xs text-[#241712] placeholder:text-[#9c8a7e] outline-none focus:border-[#7a1212] focus:bg-white"
                  />
                  <Mail className="pointer-events-none absolute top-1/2 right-3 h-3.5 w-3.5 -translate-y-1/2 text-[#9c8a7e]" />
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between">
                  <label className="text-[9px] font-bold tracking-wider text-[#523f36] uppercase">
                    KATA SANDI
                  </label>
                  <span className="text-[9px] text-[#8c776b]">
                    Minimal 8 karakter
                  </span>
                </div>
                <div className="relative mt-1.5">
                  <input
                    type={showPassword ? "text" : "password"}
                    required
                    minLength={8}
                    autoComplete="new-password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                    className="w-full rounded-lg border border-[#dfd2c3] bg-[#f4ede4] py-2.5 pr-9 pl-3 text-xs text-[#241712] placeholder:text-[#9c8a7e] outline-none focus:border-[#7a1212] focus:bg-white"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    aria-label="Tampilkan atau sembunyikan kata sandi"
                    className="absolute top-1/2 right-2.5 -translate-y-1/2 text-[#7c6a60] hover:text-[#241712]"
                  >
                    {showPassword ? (
                      <Eye className="h-3.5 w-3.5" />
                    ) : (
                      <EyeOff className="h-3.5 w-3.5" />
                    )}
                  </button>
                </div>

                <div className="mt-2">
                  <div className="flex items-center justify-between text-[9px]">
                    <span className="text-[#8c776b]">Kekuatan Sandi</span>
                    <span className={`font-semibold ${strength.textClass}`}>
                      {strength.label}
                    </span>
                  </div>
                  <div className="mt-1 grid grid-cols-3 gap-1">
                    {[1, 2, 3].map((step) => (
                      <span
                        key={step}
                        className={`h-1 rounded-full transition-colors ${
                          strength.level >= step
                            ? strength.colorClass
                            : "bg-[#e7dcd0]"
                        }`}
                      />
                    ))}
                  </div>
                </div>
              </div>

              <div>
                <label className="block text-[9px] font-bold tracking-wider text-[#523f36] uppercase">
                  KONFIRMASI KATA SANDI
                </label>
                <div className="relative mt-1.5">
                  <input
                    type={showConfirmPassword ? "text" : "password"}
                    required
                    minLength={8}
                    autoComplete="new-password"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="••••••••"
                    className="w-full rounded-lg border border-[#dfd2c3] bg-[#f4ede4] py-2.5 pr-9 pl-3 text-xs text-[#241712] placeholder:text-[#9c8a7e] outline-none focus:border-[#7a1212] focus:bg-white"
                  />
                  <button
                    type="button"
                    onClick={() => setShowConfirmPassword((prev) => !prev)}
                    aria-label="Tampilkan atau sembunyikan konfirmasi kata sandi"
                    className="absolute top-1/2 right-2.5 -translate-y-1/2 text-[#7c6a60] hover:text-[#241712]"
                  >
                    {showConfirmPassword ? (
                      <Eye className="h-3.5 w-3.5" />
                    ) : (
                      <EyeOff className="h-3.5 w-3.5" />
                    )}
                  </button>
                </div>
              </div>

              <label className="flex cursor-pointer items-start gap-2 pt-0.5 text-[10px] leading-relaxed text-[#6b584e]">
                <input
                  type="checkbox"
                  checked={agreedTerms}
                  onChange={(e) => setAgreedTerms(e.target.checked)}
                  className="mt-0.5 h-3.5 w-3.5 rounded border-[#cbb9a6] accent-[#7a1212]"
                />
                <span>
                  Saya menyetujui{" "}
                  <Link
                    href="/guide"
                    className="font-semibold text-[#7a1212] underline hover:text-[#5e0d0d]"
                  >
                    Syarat &amp; Ketentuan
                  </Link>{" "}
                  dan{" "}
                  <Link
                    href="/guide"
                    className="font-semibold text-[#7a1212] underline hover:text-[#5e0d0d]"
                  >
                    Kebijakan Privasi
                  </Link>{" "}
                  Levana Studio.
                </span>
              </label>

              {errorMsg && (
                <div className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-[11px] text-red-700">
                  {errorMsg}
                </div>
              )}

              <button
                type="submit"
                disabled={loading}
                className="flex w-full items-center justify-center gap-1.5 rounded-lg bg-[#7a1212] py-2.5 text-[10px] font-bold tracking-wider text-white uppercase hover:bg-[#5e0d0d] disabled:opacity-60"
              >
                <span>
                  {loading ? "MEMBUAT AKUN..." : "DAFTAR SEKARANG"}
                </span>
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </form>

            <div className="my-4 flex items-center gap-3 text-[9px] font-semibold tracking-wider text-[#9c8a7e] uppercase">
              <span className="h-px flex-1 bg-[#e7dcd0]" />
              <span>ATAU DAFTAR DENGAN</span>
              <span className="h-px flex-1 bg-[#e7dcd0]" />
            </div>

            <button
              type="button"
              disabled={googleLoading}
              onClick={handleGoogleRegister}
              className="flex w-full items-center justify-center gap-2 rounded-lg border border-[#dfd2c3] bg-[#f7f2ec] py-2.5 text-xs font-semibold text-[#241712] hover:bg-white disabled:opacity-60"
            >
              <svg className="h-4 w-4" viewBox="0 0 24 24">
                <path
                  fill="#4285F4"
                  d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.54-1.14 2.85-2.4 3.72v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9z"
                />
                <path
                  fill="#34A853"
                  d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24z"
                />
                <path
                  fill="#FBBC05"
                  d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14z"
                />
                <path
                  fill="#EA4335"
                  d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96z"
                />
              </svg>
              <span>
                {googleLoading ? "Mengalihkan..." : "Lanjutkan dengan Google"}
              </span>
            </button>

            <div className="mt-5 text-center text-[11px] text-[#6b584e]">
              <p>
                Sudah punya akun?{" "}
                <Link
                  href="/auth"
                  className="inline-flex items-center gap-1 font-bold text-[#7a1212] underline hover:text-[#5e0d0d]"
                >
                  <span>Masuk Sekarang</span>
                  <span>-&gt;</span>
                </Link>
              </p>
            </div>
          </div>
        </div>

        {/* Footer badges di bawah card */}
        <div className="mt-4 mb-10 flex items-center justify-center gap-3 text-[10px] text-[#7c6a60]">
          <span className="inline-flex items-center gap-1">
            <Lock className="h-3 w-3 text-[#7a1212]" />
            <span>Privasi Data Terjamin</span>
          </span>
          <span>•</span>
          <span className="inline-flex items-center gap-1">
            <ShieldCheck className="h-3 w-3 text-[#7a1212]" />
            <span>Tanpa Biaya Tersembunyi</span>
          </span>
        </div>
      </main>

      {/* Footer */}
      <footer className="border-t border-[#e7dcd0] bg-[#fbf7f2] pt-10 pb-6 text-xs text-[#6b584e]">
        <div className="mx-auto grid max-w-6xl grid-cols-1 gap-8 px-4 sm:px-6 md:grid-cols-12">
          <div className="space-y-2.5 md:col-span-5">
            <div className="leading-none">
              <span className="font-serif text-lg font-bold tracking-wide text-[#7a1212]">
                LEVANA
              </span>
              <span className="ml-1 text-[10px] font-semibold tracking-widest text-[#8c776b] uppercase">
                - STUDIO
              </span>
            </div>
            <p className="max-w-sm text-[11px] leading-relaxed">
              Koleksi busana modest kontemporer dan esensial chic kurasi khusus
              mahasiswi dan Gen Z modern Indonesia.
            </p>
            <div className="space-y-1.5 pt-1 text-[11px]">
              <p className="flex items-center gap-1.5">
                <MapPin className="h-3.5 w-3.5 text-[#7a1212]" />
                <span>Jakarta Selatan, DKI Jakarta, Indonesia</span>
              </p>
              <p className="flex items-center gap-1.5">
                <Mail className="h-3.5 w-3.5 text-[#7a1212]" />
                <span>hello@levanastudio.com</span>
              </p>
              <p className="flex items-center gap-1.5">
                <MessageCircle className="h-3.5 w-3.5 text-[#7a1212]" />
                <span>WhatsApp: +62 812-3456-7890</span>
              </p>
            </div>
          </div>

          <div className="space-y-2 text-[11px] md:col-span-2">
            <p className="text-[10px] font-bold tracking-wider text-[#241712] uppercase">
              NAVIGASI &amp; KATALOG
            </p>
            <ul className="space-y-1.5">
              <li>
                <Link href="/" className="hover:text-[#7a1212]">
                  Beranda
                </Link>
              </li>
              <li>
                <Link href="/shop" className="hover:text-[#7a1212]">
                  Belanja / Katalog Lengkap
                </Link>
              </li>
              <li>
                <Link href="/style" className="hover:text-[#7a1212]">
                  Inspirasi Gaya &amp; Lookbook
                </Link>
              </li>
              <li>
                <Link href="/about" className="hover:text-[#7a1212]">
                  Tentang Kami
                </Link>
              </li>
            </ul>
          </div>

          <div className="space-y-2 text-[11px] md:col-span-2">
            <p className="text-[10px] font-bold tracking-wider text-[#241712] uppercase">
              BANTUAN PELANGGAN
            </p>
            <ul className="space-y-1.5">
              <li>
                <Link href="/guide" className="hover:text-[#7a1212]">
                  Pertanyaan Umum (FAQ)
                </Link>
              </li>
              <li>
                <Link href="/guide" className="hover:text-[#7a1212]">
                  Kebijakan Pengiriman &amp; Ongkir
                </Link>
              </li>
              <li>
                <Link href="/guide" className="hover:text-[#7a1212]">
                  Kebijakan Pengembalian
                </Link>
              </li>
              <li>
                <Link href="/guide" className="hover:text-[#7a1212]">
                  Syarat &amp; Ketentuan
                </Link>
              </li>
              <li>
                <Link href="/guide" className="hover:text-[#7a1212]">
                  Kebijakan Privasi
                </Link>
              </li>
            </ul>
          </div>

          <div className="space-y-2.5 text-[11px] md:col-span-3">
            <p className="text-[10px] font-bold tracking-wider text-[#241712] uppercase">
              PEMBAYARAN &amp; KURIR
            </p>
            <p className="text-[10px] text-[#7c6a60]">
              Metode pembayaran aman dan terverifikasi:
            </p>
            <div className="flex flex-wrap gap-1.5">
              {["QRIS", "BCA", "Mandiri", "GoPay", "ShopeePay"].map((pay) => (
                <span
                  key={pay}
                  className="rounded border border-[#e7dcd0] bg-white px-2 py-0.5 text-[9px] font-semibold text-[#523f36]"
                >
                  {pay}
                </span>
              ))}
            </div>

            <p className="pt-1 text-[10px] text-[#7c6a60]">Ekspedisi partner:</p>
            <div className="flex flex-wrap gap-1.5">
              {["JNE Express", "SiCepat", "J&T"].map((kurir) => (
                <span
                  key={kurir}
                  className="rounded border border-[#e7dcd0] bg-white px-2 py-0.5 text-[9px] font-semibold text-[#523f36]"
                >
                  {kurir}
                </span>
              ))}
            </div>
          </div>
        </div>

        <div className="mx-auto mt-8 flex max-w-6xl flex-col items-center justify-between gap-3 border-t border-[#ece2d6] px-4 pt-4 text-[10px] text-[#8c776b] sm:flex-row sm:px-6">
          <p>© 2025 Levana Studio. Hak Cipta Dilindungi.</p>
          <p className="inline-flex items-center gap-1">
            <ShieldCheck className="h-3 w-3 text-[#7a1212]" />
            <span>Enkripsi SSL 256-Bit Terjamin</span>
            <span className="mx-1">•</span>
            <span>Pengiriman Cepat Se-Indonesia</span>
          </p>
        </div>
      </footer>
    </div>
  );
}