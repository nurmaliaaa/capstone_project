"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";
import {
  Home,
  UserCheck,
  ShieldAlert,
  Lock,
  CheckCircle2,
  ArrowRight,
  LogOut,
} from "lucide-react";

const ADMIN_SESSION_KEY = "levana_admin_session";

type AccessStatus =
  | "checking"
  | "customer"
  | "admin_detected"
  | "guest";

export default function CustomerAccessBoundaryPage(): React.JSX.Element {
  const router = useRouter();
  const [status, setStatus] = useState<AccessStatus>("checking");
  const [userEmail, setUserEmail] = useState<string>("");
  const [userName, setUserName] = useState<string>("");

  useEffect(() => {
    let active = true;

    async function checkCustomerScope() {
      try {
        const { data: userData } = await supabase.auth.getUser();
        const authUser = userData?.user;

        if (!authUser) {
          if (active) setStatus("guest");
          return;
        }

        const { data: adminRecord } = await supabase
          .from("admins")
          .select("full_name, role, status")
          .eq("auth_user_id", authUser.id)
          .maybeSingle();

        const hasAdminStorage =
          typeof window !== "undefined" &&
          Boolean(window.localStorage.getItem(ADMIN_SESSION_KEY));

        if (adminRecord || hasAdminStorage) {
          if (active) {
            setUserName(
              adminRecord?.full_name ||
                authUser.user_metadata?.full_name ||
                "Akun Admin"
            );
            setUserEmail(authUser.email || "");
            setStatus("admin_detected");
          }
          return;
        }

        if (active) {
          setUserName(
            authUser.user_metadata?.full_name ||
              authUser.user_metadata?.name ||
              "Customer Levana"
          );
          setUserEmail(authUser.email || "");
          setStatus("customer");
        }
      } catch {
        if (active) setStatus("guest");
      }
    }

    checkCustomerScope();
    return () => {
      active = false;
    };
  }, []);

  const handleSignOut = async () => {
    await supabase.auth.signOut();
    if (typeof window !== "undefined") {
      window.localStorage.removeItem(ADMIN_SESSION_KEY);
      window.localStorage.removeItem("levana_registered_member");
      window.dispatchEvent(new Event("levana-admin-session-changed"));
    }
    router.replace("/auth");
    router.refresh();
  };

  return (
    <div className="min-h-screen bg-[#f7f1ea] text-[#241712]">
      <header className="border-b border-[#e8ddd0] bg-[#fbf7f2]">
        <div className="mx-auto flex max-w-5xl items-center justify-between px-4 py-3.5 sm:px-6">
          <Link href="/" className="leading-none">
            <span className="font-serif text-lg font-bold tracking-wide text-[#7a1212]">
              LEVANA
            </span>
            <span className="ml-1 text-[10px] font-semibold tracking-widest text-[#8c776b] uppercase">
              - STUDIO
            </span>
          </Link>

          <div className="flex items-center gap-3 text-xs">
            <Link
              href="/"
              className="inline-flex items-center gap-1 font-semibold text-[#523f36] hover:text-[#7a1212]"
            >
              <Home className="h-3.5 w-3.5" />
              <span>Beranda</span>
            </Link>
            <Link
              href="/shop"
              className="font-semibold text-[#523f36] hover:text-[#7a1212]"
            >
              Belanja
            </Link>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-4xl px-4 py-8 sm:px-6">
        <div className="rounded-2xl border border-[#e7dcd0] bg-[#fbf7f2] p-6 shadow-xs sm:p-8">
          <p className="text-[10px] font-bold tracking-wider text-[#8c776b] uppercase">
            AREA PELANGGAN /{" "}
            <span className="text-[#7a1212]">PEMBATASAN HAK AKSES</span>
          </p>
          <h1 className="mt-1 font-serif text-3xl font-bold text-[#7a1212]">
            Pembatasan Akses Customer
          </h1>
          <p className="mt-1.5 text-xs leading-relaxed text-[#6b584e]">
            Halaman ini menjelaskan batas hak akses akun customer serta mencegah
            sesi admin/owner tercampur ke halaman pelanggan.
          </p>

          {status === "checking" && (
            <div className="mt-6 rounded-xl border border-[#e7dcd0] bg-white p-4 text-xs text-[#6b584e]">
              Memeriksa status sesi akun Anda...
            </div>
          )}

          {status === "admin_detected" && (
            <div className="mt-6 rounded-xl border border-amber-200 bg-amber-50 p-4 text-xs text-amber-900">
              <div className="flex items-start gap-2.5">
                <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-amber-700" />
                <div className="space-y-2">
                  <p className="font-bold">
                    Terdeteksi Sesi Admin/Owner ({userName}{" "}
                    {userEmail ? `• ${userEmail}` : ""})
                  </p>
                  <p>
                    Akun admin tidak diperlakukan sebagai akun customer di area
                    pelanggan. Gunakan halaman portal admin atau keluar dulu
                    sebelum login menggunakan akun customer.
                  </p>
                  <div className="flex flex-wrap gap-2 pt-1">
                    <Link
                      href="/admin"
                      className="inline-flex items-center gap-1.5 rounded-lg bg-[#7a1212] px-3.5 py-2 text-[11px] font-semibold text-white hover:bg-[#5e0d0d]"
                    >
                      <span>Buka Portal Admin</span>
                      <ArrowRight className="h-3.5 w-3.5" />
                    </Link>
                    <button
                      type="button"
                      onClick={handleSignOut}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-amber-300 bg-white px-3.5 py-2 text-[11px] font-semibold text-amber-900 hover:bg-amber-100"
                    >
                      <LogOut className="h-3.5 w-3.5" />
                      <span>Keluar Sesi</span>
                    </button>
                  </div>
                </div>
              </div>
            </div>
          )}

          {status === "customer" && (
            <div className="mt-6 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-xs text-emerald-900">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2.5">
                  <UserCheck className="h-4 w-4 shrink-0 text-emerald-700" />
                  <div>
                    <p className="font-bold">
                      Login Sebagai Customer: {userName}
                    </p>
                    <p className="text-[11px] text-emerald-800">
                      {userEmail} • Role: customer
                    </p>
                  </div>
                </div>
                <Link
                  href="/customer/dashboard"
                  className="inline-flex items-center gap-1.5 rounded-lg bg-[#7a1212] px-3.5 py-2 text-[11px] font-semibold text-white hover:bg-[#5e0d0d]"
                >
                  <span>Ke Dashboard Customer</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>
            </div>
          )}

          {status === "guest" && (
            <div className="mt-6 rounded-xl border border-[#e7dcd0] bg-white p-4 text-xs text-[#523f36]">
              <p className="font-semibold">Anda belum login sebagai customer.</p>
              <div className="mt-2.5 flex flex-wrap gap-2">
                <Link
                  href="/auth"
                  className="inline-flex items-center gap-1.5 rounded-lg bg-[#7a1212] px-3.5 py-2 text-[11px] font-semibold text-white hover:bg-[#5e0d0d]"
                >
                  <span>Masuk Akun</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
                <Link
                  href="/register"
                  className="inline-flex items-center gap-1.5 rounded-lg border border-[#dfd2c3] bg-[#f7f2ec] px-3.5 py-2 text-[11px] font-semibold text-[#241712] hover:bg-white"
                >
                  <span>Daftar Customer</span>
                </Link>
              </div>
            </div>
          )}

          {/* Ringkasan Batas Akses Customer */}
          <div className="mt-6 grid grid-cols-1 gap-4 md:grid-cols-2">
            <div className="rounded-xl border border-[#e7dcd0] bg-white p-4">
              <h2 className="flex items-center gap-1.5 font-serif text-base font-bold text-[#241712]">
                <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                <span>Diizinkan untuk Customer</span>
              </h2>
              <ul className="mt-3 space-y-2 text-xs text-[#523f36]">
                <li>• Melihat katalog produk, lookbook, dan Style AI</li>
                <li>• Mengelola keranjang belanja, checkout, dan pesanan sendiri</li>
                <li>• Melacak status pengiriman / nomor resi pesanan sendiri</li>
                <li>• Mengubah data profil pelanggan milik sendiri</li>
              </ul>
            </div>

            <div className="rounded-xl border border-[#e7dcd0] bg-white p-4">
              <h2 className="flex items-center gap-1.5 font-serif text-base font-bold text-[#241712]">
                <Lock className="h-4 w-4 text-[#7a1212]" />
                <span>Dibatasi (Khusus Admin / Owner)</span>
              </h2>
              <ul className="mt-3 space-y-2 text-xs text-[#523f36]">
                <li>• Mengakses portal backoffice (`/admin`) dan data internal</li>
                <li>• Mengelola daftar seluruh customer, status aktif/nonaktif, atau refund</li>
                <li>• Mengubah katalog produk, stok, atau laporan keuangan toko</li>
              </ul>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}