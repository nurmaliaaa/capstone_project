"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";
import {
  clearAdminSession,
  isActiveAdminStatus,
  normalizeAdminRole,
  saveAdminSession,
} from "@/lib/adminAuth";
import {
  Home,
  AtSign,
  Lock,
  Eye,
  EyeOff,
  ArrowRight,
  MapPin,
  Mail,
  MessageCircle,
  ShieldCheck,
} from "lucide-react";

function generateCustomerCode(userId: string): string {
  const clean = userId.replace(/-/g, "").slice(0, 6).toUpperCase();
  return `CUST-${clean || Date.now().toString().slice(-6)}`;
}

function clearAllLocalAuthSessions(): void {
  clearAdminSession();
  if (typeof window !== "undefined") {
    window.localStorage.removeItem("levana_registered_member");
    window.dispatchEvent(new Event("levana-admin-session-changed"));
  }
}

export default function AuthPage(): React.JSX.Element {
  const router = useRouter();

  const [mode, setMode] = useState<"login" | "forgot">("login");
  const [identifier, setIdentifier] = useState<string>("");
  const [password, setPassword] = useState<string>("");
  const [showPassword, setShowPassword] = useState<boolean>(false);

  const [loading, setLoading] = useState<boolean>(false);
  const [googleLoading, setGoogleLoading] = useState<boolean>(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  const handleGoogleLogin = async () => {
    setGoogleLoading(true);
    setErrorMsg(null);
    setSuccessMsg(null);

    clearAllLocalAuthSessions();
    await supabase.auth.signOut();

    const { error } = await supabase.auth.signInWithOAuth({
      provider: "google",
      options: {
        redirectTo: `${window.location.origin}/customer/dashboard`,
      },
    });

    if (error) {
      setErrorMsg(error.message);
      setGoogleLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setErrorMsg(null);
    setSuccessMsg(null);

    try {
      const cleanInput = identifier.trim().replace(/\s+/g, "");

      if (mode === "forgot") {
        if (!cleanInput.includes("@")) {
          setErrorMsg(
            "Masukkan alamat email yang terdaftar untuk mengirim tautan reset kata sandi."
          );
          setLoading(false);
          return;
        }

        const { error } = await supabase.auth.resetPasswordForEmail(
          cleanInput.toLowerCase(),
          {
            redirectTo: `${window.location.origin}/auth`,
          }
        );

        if (error) {
          setErrorMsg(error.message);
        } else {
          setSuccessMsg(
            "Tautan reset kata sandi telah dikirim ke email Anda."
          );
        }
        setLoading(false);
        return;
      }

      // Bersihkan sesi owner/customer sebelumnya agar tidak bentrok
      clearAllLocalAuthSessions();
      await supabase.auth.signOut();

      const digitsOnly = cleanInput.replace(/\D/g, "");
      const isPhone = !cleanInput.includes("@") && digitsOnly.length >= 9;

      const loginEmail = isPhone
        ? `wa${digitsOnly}@gmail.com`
        : cleanInput.toLowerCase();

      // 1. Autentikasi email/WA & password ke Supabase Auth
      const { data: authData, error: authError } =
        await supabase.auth.signInWithPassword({
          email: loginEmail,
          password,
        });

      if (authError || !authData.user) {
        setErrorMsg(
          authError?.message === "Invalid login credentials"
            ? "Email/WhatsApp atau kata sandi salah. Pastikan akun sudah terdaftar."
            : authError?.message || "Email atau password salah."
        );
        setLoading(false);
        return;
      }

      const loggedUser = authData.user;

      // 2. Cek apakah terdaftar di tabel `admins` (by auth_user_id, lalu fallback email)
      let adminRow: {
        id: string;
        auth_user_id: string | null;
        full_name: string | null;
        email: string | null;
        phone: string | null;
        role: string | null;
        status: string | null;
      } | null = null;

      const byAuthId = await supabase
        .from("admins")
        .select("id, auth_user_id, full_name, email, phone, role, status")
        .eq("auth_user_id", loggedUser.id)
        .maybeSingle();

      if (byAuthId.data) {
        adminRow = byAuthId.data;
      } else if (loginEmail.includes("@")) {
        const byEmail = await supabase
          .from("admins")
          .select("id, auth_user_id, full_name, email, phone, role, status")
          .ilike("email", loginEmail)
          .maybeSingle();
        adminRow = byEmail.data ?? null;
      }

      if (adminRow) {
        if (!isActiveAdminStatus(adminRow.status)) {
          await supabase.auth.signOut();
          clearAllLocalAuthSessions();
          setErrorMsg("Akun admin Anda sedang tidak aktif.");
          setLoading(false);
          return;
        }

        const role = normalizeAdminRole(adminRow.role);
        const displayName =
          (adminRow.full_name || "").trim() ||
          (role === "owner" ? "Owner Levana" : "Staf Operasional");

        saveAdminSession({
          id: String(adminRow.id),
          authUserId: String(adminRow.auth_user_id || loggedUser.id),
          name: displayName,
          email: adminRow.email || loginEmail,
          phone: adminRow.phone || "",
          role,
          status: adminRow.status || "active",
        });

        if (typeof window !== "undefined") {
          window.localStorage.removeItem("levana_registered_member");
          window.dispatchEvent(new Event("levana-admin-session-changed"));
        }

        router.replace("/admin");
        router.refresh();
        return;
      }

      // 3. Jika bukan admin/owner, pastikan sesi admin dibersihkan lalu sinkronkan data customer
      clearAdminSession();
      if (typeof window !== "undefined") {
        window.dispatchEvent(new Event("levana-admin-session-changed"));
      }

      const meta = loggedUser.user_metadata || {};
      const customerName =
        String(
          meta.full_name ||
            meta.name ||
            (loginEmail.includes("@") ? loginEmail.split("@")[0] : "Customer")
        ).trim() || "Customer";
      const resolvedEmail = loggedUser.email || loginEmail;
      const resolvedPhone = isPhone ? digitsOnly : meta.phone || "-";

      await supabase.from("profiles").upsert(
        {
          id: loggedUser.id,
          email: resolvedEmail,
          name: customerName,
          phone: resolvedPhone,
          role: "customer",
        },
        { onConflict: "id" }
      );

      await supabase.from("customers").upsert(
        {
          id: loggedUser.id,
          customer_code: generateCustomerCode(loggedUser.id),
          full_name: customerName,
          email: resolvedEmail,
          phone: resolvedPhone,
        },
        { onConflict: "id" }
      );

      await supabase
        .from("carts")
        .upsert({ user_id: loggedUser.id }, { onConflict: "user_id" });

      if (typeof window !== "undefined") {
        window.localStorage.setItem(
          "levana_registered_member",
          JSON.stringify({
            id: loggedUser.id,
            customer_code: generateCustomerCode(loggedUser.id),
            name: customerName,
            full_name: customerName,
            email: resolvedEmail,
            phone: resolvedPhone,
            role: "customer",
            loggedInAt: new Date().toISOString(),
          })
        );
      }

      router.replace("/customer/dashboard");
      router.refresh();
    } catch {
      setErrorMsg("Terjadi kesalahan saat proses login.");
    } finally {
      setLoading(false);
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
        </div>
      </header>

      {/* Main Content */}
      <main className="mx-auto max-w-6xl px-4 py-6 sm:px-6">
        {/* Breadcrumb */}
        <div className="flex items-center gap-1.5 text-[11px] text-[#7c6a60]">
          <Link
            href="/"
            className="inline-flex items-center gap-1 hover:text-[#7a1212]"
          >
            <Home className="h-3 w-3" />
            <span>Beranda</span>
          </Link>
          <span>/</span>
          <span className="font-semibold text-[#7a1212]">
            {mode === "login" ? "Masuk Akun" : "Reset Kata Sandi"}
          </span>
        </div>

        {/* Auth Card */}
        <div className="mx-auto mt-8 mb-10 w-full max-w-[400px] rounded-2xl border border-[#e7dcd0] bg-[#fbf7f2] p-6 shadow-xs sm:p-7">
          <div className="text-center">
            <h1 className="font-serif text-3xl font-bold text-[#7a1212]">
              {mode === "login" ? "Login" : "Lupa Kata Sandi"}
            </h1>
            <p className="mt-1.5 text-xs leading-relaxed text-[#6b584e]">
              {mode === "login"
                ? "Masuk menggunakan akun customer atau admin untuk melanjutkan"
                : "Masukkan email terdaftar untuk menerima tautan pemulihan"}
            </p>
          </div>

          <form onSubmit={handleSubmit} className="mt-6 space-y-4 text-xs">
            <div>
              <label className="block text-[11px] font-semibold text-[#241712]">
                Email atau Nomor WhatsApp
              </label>
              <div className="relative mt-1.5">
                <AtSign className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-[#8c776b]" />
                <input
                  type="text"
                  required
                  value={identifier}
                  onChange={(e) => setIdentifier(e.target.value)}
                  placeholder="nama@email.com atau 0812xxxx"
                  className="w-full rounded-lg border border-[#dfd2c3] bg-[#f4ede4] py-2.5 pr-3 pl-9 text-xs text-[#241712] placeholder:text-[#9c8a7e] outline-none focus:border-[#7a1212] focus:bg-white"
                />
              </div>
            </div>

            {mode === "login" && (
              <div>
                <div className="flex items-center justify-between">
                  <label className="text-[11px] font-semibold text-[#241712]">
                    Kata Sandi
                  </label>
                  <button
                    type="button"
                    onClick={() => {
                      setMode("forgot");
                      setErrorMsg(null);
                      setSuccessMsg(null);
                    }}
                    className="text-[10px] font-semibold text-[#7a1212] underline hover:text-[#5e0d0d]"
                  >
                    Lupa kata sandi?
                  </button>
                </div>

                <div className="relative mt-1.5">
                  <Lock className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-[#8c776b]" />
                  <input
                    type={showPassword ? "text" : "password"}
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Masukkan kata sandi"
                    className="w-full rounded-lg border border-[#dfd2c3] bg-[#f4ede4] py-2.5 pr-9 pl-9 text-xs text-[#241712] placeholder:text-[#9c8a7e] outline-none focus:border-[#7a1212] focus:bg-white"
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
              </div>
            )}

            {errorMsg && (
              <div className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-[11px] text-red-700">
                {errorMsg}
              </div>
            )}

            {successMsg && (
              <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-[11px] text-emerald-800">
                {successMsg}
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="flex w-full items-center justify-center gap-1.5 rounded-lg bg-[#7a1212] py-2.5 text-[11px] font-bold tracking-wider text-white uppercase hover:bg-[#5e0d0d] disabled:opacity-60"
            >
              <span>
                {loading
                  ? "MEMPROSES..."
                  : mode === "login"
                  ? "MASUK KE AKUN"
                  : "KIRIM TAUTAN RESET"}
              </span>
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </form>

          {mode === "login" && (
            <>
              <div className="my-4 flex items-center gap-3 text-[9px] font-semibold tracking-wider text-[#9c8a7e] uppercase">
                <span className="h-px flex-1 bg-[#e7dcd0]" />
                <span>ATAU MASUK DENGAN</span>
                <span className="h-px flex-1 bg-[#e7dcd0]" />
              </div>

              <button
                type="button"
                disabled={googleLoading}
                onClick={handleGoogleLogin}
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
            </>
          )}

          <div className="mt-5 text-center text-[11px] text-[#6b584e]">
            {mode === "login" ? (
              <p>
                Belum punya akun?{" "}
                <Link
                  href="/register"
                  className="font-bold text-[#7a1212] underline hover:text-[#5e0d0d]"
                >
                  Daftar Sekarang
                </Link>
              </p>
            ) : (
              <p>
                Kembali ke{" "}
                <button
                  type="button"
                  onClick={() => {
                    setMode("login");
                    setErrorMsg(null);
                    setSuccessMsg(null);
                  }}
                  className="font-bold text-[#7a1212] underline hover:text-[#5e0d0d]"
                >
                  Halaman Login
                </button>
              </p>
            )}
          </div>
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