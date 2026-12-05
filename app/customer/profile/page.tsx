"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";
import {
  Search,
  ShoppingBag,
  ChevronDown,
  ChevronRight,
  User,
  ClipboardList,
  Heart,
  IdCard,
  Mail,
  Smartphone,
  RotateCcw,
  Camera,
  Save,
  Plus,
  Truck,
  MapPin,
  MessageCircle,
  CheckCircle2,
  X,
} from "lucide-react";

type AddressItem = {
  id: string;
  label: string;
  recipient: string;
  phone: string;
  fullAddress: string;
  courierNote: string;
  tagHint: string;
  isPrimary: boolean;
};

export default function CustomerProfilePage(): React.JSX.Element {
  const router = useRouter();
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [userId, setUserId] = useState<string | null>(null);
  const [memberCode, setMemberCode] = useState<string>("ID: LVN-NEW");
  const [fullName, setFullName] = useState<string>("Member Levana");
  const [email, setEmail] = useState<string>("");
  const [phone, setPhone] = useState<string>("");
  const [avatarUrl, setAvatarUrl] = useState<string>("");

  const [addresses, setAddresses] = useState<AddressItem[]>([]);
  const [showAddressForm, setShowAddressForm] = useState<boolean>(false);
  const [editingAddressId, setEditingAddressId] = useState<string | null>(null);
  const [addrRecipient, setAddrRecipient] = useState<string>("");
  const [addrLabel, setAddrLabel] = useState<string>("Alamat Utama");
  const [addrPhone, setAddrPhone] = useState<string>("");
  const [addrFull, setAddrFull] = useState<string>("");
  const [addrNote, setAddrNote] = useState<string>("");

  const [showPasswordModal, setShowPasswordModal] = useState<boolean>(false);
  const [newPassword, setNewPassword] = useState<string>("");
  const [confirmPassword, setConfirmPassword] = useState<string>("");

  const [cartCount, setCartCount] = useState<number>(0);
  const [activeOrdersCount, setActiveOrdersCount] = useState<number>(0);
  const [wishlistCount, setWishlistCount] = useState<number>(0);

  const [saving, setSaving] = useState<boolean>(false);
  const [feedbackMsg, setFeedbackMsg] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  useEffect(() => {
    let active = true;

    async function loadUserData() {
      const { data: sessionData } = await supabase.auth.getSession();
      const authUser = sessionData?.session?.user;

      if (!authUser) {
        router.replace("/auth");
        return;
      }

      if (!active) return;
      setUserId(authUser.id);
      setMemberCode(`ID: LVN-${authUser.id.slice(0, 6).toUpperCase()}`);

      const { data: profileRow } = await supabase
        .from("profiles")
        .select("*")
        .eq("id", authUser.id)
        .maybeSingle();

      if (profileRow?.role === "owner" || profileRow?.role === "staff") {
        router.replace("/admin");
        return;
      }

      const meta = authUser.user_metadata || {};
      const resolvedName =
        profileRow?.name ||
        meta.name ||
        authUser.email?.split("@")[0] ||
        "Member Levana";
      const resolvedEmail = profileRow?.email || authUser.email || "";
      const resolvedPhone = profileRow?.phone || meta.phone || "";

      if (active) {
        setFullName(String(resolvedName));
        setEmail(String(resolvedEmail));
        setPhone(String(resolvedPhone));
        if (profileRow?.avatar_url || meta.avatar_url) {
          setAvatarUrl(String(profileRow?.avatar_url || meta.avatar_url));
        }
      }

      if (typeof window !== "undefined") {
        const savedAddrs = window.localStorage.getItem(
          `levana_addresses_${authUser.id}`
        );
        if (savedAddrs && active) {
          try {
            const parsed = JSON.parse(savedAddrs);
            if (Array.isArray(parsed)) {
              setAddresses(parsed);
            }
          } catch {
            setAddresses([]);
          }
        }
      }

      const { data: cartRow } = await supabase
        .from("carts")
        .select("id")
        .eq("user_id", authUser.id)
        .maybeSingle();

      if (cartRow?.id && active) {
        const { data: items } = await supabase
          .from("cart_items")
          .select("quantity")
          .eq("cart_id", cartRow.id);

        if (items && active) {
          setCartCount(
            items.reduce((sum, r) => sum + Number(r.quantity || 0), 0)
          );
        }
      }

      const { data: wishRows } = await supabase
        .from("wishlists")
        .select("id")
        .eq("user_id", authUser.id);

      if (wishRows && active) {
        setWishlistCount(wishRows.length);
      }

      const { data: orderRows } = await supabase
        .from("orders")
        .select("id, status")
        .eq("user_id", authUser.id);

      if (orderRows && active) {
        const activeCount = orderRows.filter(
          (o) =>
            !["completed", "cancelled", "selesai", "batal"].includes(
              String(o.status || "").toLowerCase()
            )
        ).length;
        setActiveOrdersCount(activeCount);
      }
    }

    loadUserData();
    return () => {
      active = false;
    };
  }, [router]);

  const persistAddresses = (nextList: AddressItem[]) => {
    setAddresses(nextList);
    if (typeof window !== "undefined" && userId) {
      window.localStorage.setItem(
        `levana_addresses_${userId}`,
        JSON.stringify(nextList)
      );
    }
  };

  const handlePhotoChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setFeedbackMsg(null);
    const validTypes = ["image/jpeg", "image/png", "image/webp"];
    if (!validTypes.includes(file.type)) {
      setFeedbackMsg({
        type: "error",
        text: "Format yang didukung: JPEG, PNG.",
      });
      return;
    }

    if (file.size > 2 * 1024 * 1024) {
      setFeedbackMsg({
        type: "error",
        text: "Ukuran foto maksimal 2.0 MB.",
      });
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        setAvatarUrl(reader.result);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setFeedbackMsg(null);

    if (!fullName.trim()) {
      setFeedbackMsg({ type: "error", text: "Nama lengkap wajib diisi." });
      return;
    }

    setSaving(true);
    const primaryAddr = addresses.find((a) => a.isPrimary) || addresses[0];

    if (userId) {
      await supabase.from("profiles").upsert({
        id: userId,
        name: fullName.trim(),
        email: email.trim(),
        phone: phone.trim() || null,
        address: primaryAddr?.fullAddress || null,
        avatar_url: avatarUrl.startsWith("data:") ? null : avatarUrl || null,
        role: "customer",
        status: "active",
      });

      await supabase.auth.updateUser({
        data: {
          name: fullName.trim(),
          phone: phone.trim(),
        },
      });
    }

    setSaving(false);
    setFeedbackMsg({
      type: "success",
      text: "Perubahan profil berhasil disimpan.",
    });
  };

  const handleUpdatePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setFeedbackMsg(null);

    if (newPassword.length < 8) {
      setFeedbackMsg({
        type: "error",
        text: "Kata sandi baru minimal 8 karakter.",
      });
      return;
    }

    if (newPassword !== confirmPassword) {
      setFeedbackMsg({
        type: "error",
        text: "Konfirmasi kata sandi tidak sama.",
      });
      return;
    }

    const { error } = await supabase.auth.updateUser({ password: newPassword });
    if (error) {
      setFeedbackMsg({ type: "error", text: error.message });
    } else {
      setNewPassword("");
      setConfirmPassword("");
      setShowPasswordModal(false);
      setFeedbackMsg({
        type: "success",
        text: "Kata sandi berhasil diperbarui.",
      });
    }
  };

  const openAddAddress = () => {
    if (addresses.length >= 5) {
      setFeedbackMsg({
        type: "error",
        text: "Maksimal 5 alamat tersimpan.",
      });
      return;
    }
    setEditingAddressId(null);
    setAddrRecipient(fullName || "");
    setAddrLabel(addresses.length === 0 ? "Utama" : "Alamat Tambahan");
    setAddrPhone(phone || "");
    setAddrFull("");
    setAddrNote("");
    setShowAddressForm(true);
  };

  const openEditAddress = (addr: AddressItem) => {
    setEditingAddressId(addr.id);
    setAddrRecipient(addr.recipient);
    setAddrLabel(addr.isPrimary ? "Utama" : addr.label);
    setAddrPhone(addr.phone);
    setAddrFull(addr.fullAddress);
    setAddrNote(addr.courierNote);
    setShowAddressForm(true);
  };

  const handleSaveAddress = (e: React.FormEvent) => {
    e.preventDefault();
    if (!addrFull.trim() || !addrRecipient.trim()) return;

    if (editingAddressId) {
      const updated = addresses.map((a) =>
        a.id === editingAddressId
          ? {
              ...a,
              recipient: addrRecipient.trim(),
              label: a.isPrimary ? "Utama" : addrLabel.trim() || "Alamat",
              phone: addrPhone.trim(),
              fullAddress: addrFull.trim(),
              courierNote: addrNote.trim(),
            }
          : a
      );
      persistAddresses(updated);
    } else {
      const created: AddressItem = {
        id: `addr-${Date.now()}`,
        recipient: addrRecipient.trim(),
        label: addrLabel.trim() || "Alamat Tambahan",
        phone: addrPhone.trim(),
        fullAddress: addrFull.trim(),
        courierNote: addrNote.trim(),
        tagHint: "",
        isPrimary: addresses.length === 0,
      };
      persistAddresses([...addresses, created]);
    }

    setShowAddressForm(false);
    setEditingAddressId(null);
    setFeedbackMsg({
      type: "success",
      text: "Daftar alamat pengiriman diperbarui.",
    });
  };

  const handleSetPrimary = (id: string) => {
    const next = addresses.map((a) => ({
      ...a,
      isPrimary: a.id === id,
      label: a.id === id ? "Utama" : a.label === "Utama" ? "Alamat" : a.label,
    }));
    persistAddresses(next);
  };

  const handleDeleteAddress = (id: string) => {
    const filtered = addresses.filter((a) => a.id !== id);
    if (filtered.length > 0 && !filtered.some((a) => a.isPrimary)) {
      filtered[0].isPrimary = true;
      filtered[0].label = "Utama";
    }
    persistAddresses(filtered);
  };

  const handleLogout = async () => {
    await supabase.auth.signOut();
    router.push("/auth");
    router.refresh();
  };

  const initials =
    fullName
      .trim()
      .split(/\s+/)
      .slice(0, 2)
      .map((part) => part.charAt(0).toUpperCase())
      .join("") || "M";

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
          <Link href="/customer/dashboard" className="leading-none">
            <span className="font-serif text-lg font-bold tracking-wide text-[#7a1212]">
              LEVANA
            </span>
            <span className="ml-1 text-[10px] font-semibold tracking-widest text-[#8c776b] uppercase">
              • STUDIO
            </span>
          </Link>

          <nav className="hidden items-center gap-6 text-[11px] font-semibold tracking-wider text-[#523f36] uppercase md:flex">
            <Link href="/customer/dashboard" className="hover:text-[#7a1212]">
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

            <button
              type="button"
              onClick={handleLogout}
              title="Klik untuk keluar"
              className="inline-flex items-center gap-2 rounded-full border border-[#dfd2c3] bg-white py-1 pr-2.5 pl-1.5 text-left hover:border-[#7a1212]"
            >
              <span className="flex h-6 w-6 items-center justify-center rounded-full bg-[#7a1212] text-[10px] font-bold text-white">
                {initials}
              </span>
              <span className="hidden leading-tight sm:block">
                <span className="block text-[10px] font-bold text-[#241712]">
                  Hi, {fullName.split(" ")[0] || "Member"}
                </span>
                <span className="block text-[9px] text-[#8c776b]">
                  Member Levana
                </span>
              </span>
              <ChevronDown className="h-3 w-3 text-[#7c6a60]" />
            </button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="mx-auto max-w-6xl px-4 py-6 pb-14 sm:px-6">
        {/* Breadcrumb */}
        <div className="flex items-center gap-1.5 text-[9px] font-bold tracking-wider text-[#8c776b] uppercase">
          <Link href="/customer/dashboard" className="hover:text-[#7a1212]">
            BERANDA
          </Link>
          <span>/</span>
          <Link href="/customer/profile" className="hover:text-[#7a1212]">
            AKUN SAYA
          </Link>
          <span>/</span>
          <span className="text-[#7a1212]">PROFIL &amp; ALAMAT</span>
        </div>

        {feedbackMsg && (
          <div
            className={`mt-4 flex items-center justify-between rounded-xl border px-4 py-2.5 text-xs ${
              feedbackMsg.type === "success"
                ? "border-emerald-200 bg-emerald-50 text-emerald-800"
                : "border-red-200 bg-red-50 text-red-700"
            }`}
          >
            <span className="inline-flex items-center gap-2">
              <CheckCircle2 className="h-4 w-4 shrink-0" />
              <span>{feedbackMsg.text}</span>
            </span>
            <button
              type="button"
              onClick={() => setFeedbackMsg(null)}
              className="text-current opacity-70 hover:opacity-100"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        )}

        <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* Sidebar Kiri */}
          <aside className="space-y-4 lg:col-span-3">
            {/* Kartu Member */}
            <div className="rounded-xl border border-[#e7dcd0] bg-white p-4">
              <div className="flex items-center gap-3">
                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-[#f3e6e6] font-serif text-sm font-bold text-[#7a1212]">
                  {initials}
                </div>
                <div className="min-w-0">
                  <p className="truncate font-serif text-sm font-bold text-[#241712]">
                    {fullName}
                  </p>
                  <p className="truncate text-[10px] text-[#8c776b]">
                    {email || "Belum ada email"}
                  </p>
                  <span className="mt-1 inline-block rounded bg-[#f4ede4] px-2 py-0.5 text-[8px] font-bold tracking-wider text-[#6b584e] uppercase">
                    NEW MEMBER
                  </span>
                </div>
              </div>
            </div>

            {/* Menu Navigasi Akun */}
            <div className="rounded-xl border border-[#e7dcd0] bg-white p-2 text-xs">
              <Link
                href="/customer/profile"
                className="flex items-center justify-between rounded-lg bg-[#7a1212] px-3.5 py-2.5 text-[11px] font-bold text-white"
              >
                <span className="flex items-center gap-2.5">
                  <User className="h-3.5 w-3.5" />
                  <span>Akun Saya</span>
                </span>
                <ChevronRight className="h-3.5 w-3.5" />
              </Link>

              <Link
                href="/customer/orders"
                className="mt-1 flex items-center justify-between rounded-lg px-3.5 py-2.5 text-[11px] font-medium text-[#523f36] hover:bg-[#f7f1ea]"
              >
                <span className="flex items-center gap-2.5">
                  <ClipboardList className="h-3.5 w-3.5 text-[#7c6a60]" />
                  <span>Pesanan Saya</span>
                </span>
                <span className="rounded bg-[#f3ebe1] px-2 py-0.5 text-[9px] font-bold text-[#6b584e]">
                  {activeOrdersCount} AKTIF
                </span>
              </Link>

              <Link
                href="/customer/wishlist"
                className="mt-1 flex items-center justify-between rounded-lg px-3.5 py-2.5 text-[11px] font-medium text-[#523f36] hover:bg-[#f7f1ea]"
              >
                <span className="flex items-center gap-2.5">
                  <Heart className="h-3.5 w-3.5 text-[#7c6a60]" />
                  <span>Wishlist</span>
                </span>
                <span className="text-[11px] font-semibold text-[#6b584e]">
                  {wishlistCount}
                </span>
              </Link>
            </div>
          </aside>

          {/* Kolom Kanan: Profil Pengguna + Alamat Saya */}
          <div className="space-y-6 lg:col-span-9">
            {/* Card Profil Pengguna */}
            <form
              onSubmit={handleSaveProfile}
              className="rounded-xl border border-[#e7dcd0] bg-white p-6"
            >
              <div className="flex flex-wrap items-start justify-between gap-2 border-b border-[#f0e6da] pb-3.5">
                <div>
                  <h1 className="font-serif text-xl font-bold text-[#241712]">
                    Profil Pengguna
                  </h1>
                  <p className="mt-0.5 text-[11px] text-[#7c6a60]">
                    Kelola informasi profil dan keamanan akun Anda
                  </p>
                </div>
                <span className="text-[9px] font-bold tracking-wider text-[#9c8a7e] uppercase">
                  {memberCode}
                </span>
              </div>

              <div className="mt-5 grid grid-cols-1 gap-6 md:grid-cols-12">
                {/* Input Form Kiri */}
                <div className="space-y-4 text-xs md:col-span-8">
                  <div>
                    <label className="block text-[9px] font-bold tracking-wider text-[#523f36] uppercase">
                      NAMA LENGKAP
                    </label>
                    <div className="relative mt-1.5">
                      <input
                        type="text"
                        required
                        value={fullName}
                        onChange={(e) => setFullName(e.target.value)}
                        placeholder="Masukkan nama lengkap Anda"
                        className="w-full rounded-lg border border-[#dfd2c3] bg-white py-2.5 pr-9 pl-3 text-xs text-[#241712] outline-none focus:border-[#7a1212]"
                      />
                      <IdCard className="pointer-events-none absolute top-1/2 right-3 h-3.5 w-3.5 -translate-y-1/2 text-[#9c8a7e]" />
                    </div>
                  </div>

                  <div>
                    <div className="flex items-center justify-between">
                      <label className="text-[9px] font-bold tracking-wider text-[#523f36] uppercase">
                        ALAMAT EMAIL
                      </label>
                      {email && (
                        <span className="inline-flex items-center gap-1 text-[9px] font-bold text-[#7a1212]">
                          <CheckCircle2 className="h-3 w-3" />
                          <span>Terverifikasi</span>
                        </span>
                      )}
                    </div>
                    <div className="relative mt-1.5">
                      <input
                        type="email"
                        readOnly
                        value={email}
                        placeholder="Email akun terdaftar"
                        className="w-full rounded-lg border border-[#ebe2d6] bg-[#f7f2ec] py-2.5 pr-9 pl-3 text-xs text-[#523f36] outline-none"
                      />
                      <Mail className="pointer-events-none absolute top-1/2 right-3 h-3.5 w-3.5 -translate-y-1/2 text-[#9c8a7e]" />
                    </div>
                    <p className="mt-1 text-[10px] text-[#8c776b]">
                      Email akun terhubung untuk info pesanan dan promo Levana
                      Studio.
                    </p>
                  </div>

                  <div>
                    <label className="block text-[9px] font-bold tracking-wider text-[#523f36] uppercase">
                      NOMOR HANDPHONE
                    </label>
                    <div className="relative mt-1.5">
                      <input
                        type="text"
                        value={phone}
                        onChange={(e) => setPhone(e.target.value)}
                        placeholder="Contoh: 0812xxxxxxxx"
                        className="w-full rounded-lg border border-[#dfd2c3] bg-white py-2.5 pr-9 pl-3 text-xs text-[#241712] outline-none focus:border-[#7a1212]"
                      />
                      <Smartphone className="pointer-events-none absolute top-1/2 right-3 h-3.5 w-3.5 -translate-y-1/2 text-[#9c8a7e]" />
                    </div>
                  </div>

                  {/* Baris Kata Sandi */}
                  <div className="flex items-center justify-between border-t border-[#f0e6da] pt-3.5">
                    <div className="flex items-center gap-2.5">
                      <RotateCcw className="h-3.5 w-3.5 text-[#7c6a60]" />
                      <div>
                        <p className="text-[11px] font-bold text-[#241712]">
                          Kata Sandi
                        </p>
                        <p className="text-[10px] text-[#8c776b]">
                          Kelola keamanan kata sandi akun Anda
                        </p>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => setShowPasswordModal((prev) => !prev)}
                      className="text-[10px] font-bold tracking-wider text-[#7a1212] uppercase hover:underline"
                    >
                      UBAH KATA SANDI
                    </button>
                  </div>

                  {showPasswordModal && (
                    <div className="space-y-3 rounded-xl border border-[#e7dcd0] bg-[#fbf7f2] p-3.5">
                      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                        <input
                          type="password"
                          minLength={8}
                          value={newPassword}
                          onChange={(e) => setNewPassword(e.target.value)}
                          placeholder="Kata sandi baru (min. 8)"
                          className="rounded-lg border border-[#dfd2c3] bg-white px-3 py-2 text-xs outline-none focus:border-[#7a1212]"
                        />
                        <input
                          type="password"
                          minLength={8}
                          value={confirmPassword}
                          onChange={(e) => setConfirmPassword(e.target.value)}
                          placeholder="Konfirmasi kata sandi"
                          className="rounded-lg border border-[#dfd2c3] bg-white px-3 py-2 text-xs outline-none focus:border-[#7a1212]"
                        />
                      </div>
                      <div className="flex justify-end gap-2">
                        <button
                          type="button"
                          onClick={() => setShowPasswordModal(false)}
                          className="rounded-lg border border-[#dfd2c3] bg-white px-3 py-1.5 text-[10px] font-semibold text-[#523f36]"
                        >
                          Batal
                        </button>
                        <button
                          type="button"
                          onClick={handleUpdatePassword}
                          className="rounded-lg bg-[#7a1212] px-3.5 py-1.5 text-[10px] font-bold text-white uppercase"
                        >
                          Update Sandi
                        </button>
                      </div>
                    </div>
                  )}

                  <div className="pt-1">
                    <button
                      type="submit"
                      disabled={saving}
                      className="inline-flex items-center gap-2 rounded-lg bg-[#7a1212] px-5 py-2.5 text-[10px] font-bold tracking-wider text-white uppercase hover:bg-[#5e0d0d] disabled:opacity-60"
                    >
                      <Save className="h-3.5 w-3.5" />
                      <span>
                        {saving ? "MENYIMPAN..." : "SIMPAN PERUBAHAN"}
                      </span>
                    </button>
                  </div>
                </div>

                {/* Kolom Foto Profil Kanan */}
                <div className="flex flex-col items-center justify-start pt-1 text-center md:col-span-4">
                  <p className="text-[9px] font-bold tracking-wider text-[#523f36] uppercase">
                    FOTO PROFIL
                  </p>

                  <div className="mt-3 flex h-24 w-24 items-center justify-center overflow-hidden rounded-xl border border-[#e7dcd0] bg-[#f4ede4]">
                    {avatarUrl ? (
                      <img
                        src={avatarUrl}
                        alt={fullName}
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <span className="font-serif text-xl font-bold text-[#7a1212]">
                        {initials}
                      </span>
                    )}
                  </div>

                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    onChange={handlePhotoChange}
                    className="hidden"
                  />

                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="mt-3 inline-flex items-center gap-1.5 rounded-lg border border-[#dfd2c3] bg-white px-4 py-1.5 text-[10px] font-bold tracking-wider text-[#7a1212] uppercase hover:border-[#7a1212]"
                  >
                    <Camera className="h-3 w-3" />
                    <span>PILIH FOTO</span>
                  </button>

                  <p className="mt-2 max-w-[175px] text-[9px] leading-relaxed text-[#8c776b]">
                    Ukuran maks: 2.0 MB. Format yang didukung: JPEG, PNG.
                    Direkomendasikan rasio 1:1.
                  </p>
                </div>
              </div>
            </form>

            {/* Card Alamat Saya */}
            <section className="rounded-xl border border-[#e7dcd0] bg-white p-6">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#f0e6da] pb-3.5">
                <div>
                  <h2 className="font-serif text-xl font-bold text-[#241712]">
                    Alamat Saya
                  </h2>
                  <p className="mt-0.5 text-[11px] text-[#7c6a60]">
                    Daftar lokasi tujuan pengiriman aktif untuk pesanan hijab
                    &amp; aksesori
                  </p>
                </div>

                <button
                  type="button"
                  onClick={openAddAddress}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-[#dfd2c3] bg-white px-3.5 py-2 text-[10px] font-bold tracking-wider text-[#7a1212] uppercase hover:border-[#7a1212]"
                >
                  <Plus className="h-3.5 w-3.5" />
                  <span>TAMBAH ALAMAT</span>
                </button>
              </div>

              {showAddressForm && (
                <form
                  onSubmit={handleSaveAddress}
                  className="mt-4 space-y-3 rounded-xl border border-[#e7dcd0] bg-[#fbf7f2] p-4 text-xs"
                >
                  <p className="text-[11px] font-bold text-[#241712]">
                    {editingAddressId ? "Ubah Alamat" : "Tambah Alamat Baru"}
                  </p>
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                    <input
                      type="text"
                      required
                      value={addrRecipient}
                      onChange={(e) => setAddrRecipient(e.target.value)}
                      placeholder="Nama penerima"
                      className="rounded-lg border border-[#dfd2c3] bg-white px-3 py-2 text-xs outline-none focus:border-[#7a1212]"
                    />
                    <input
                      type="text"
                      value={addrPhone}
                      onChange={(e) => setAddrPhone(e.target.value)}
                      placeholder="No. HP penerima"
                      className="rounded-lg border border-[#dfd2c3] bg-white px-3 py-2 text-xs outline-none focus:border-[#7a1212]"
                    />
                    <input
                      type="text"
                      value={addrLabel}
                      onChange={(e) => setAddrLabel(e.target.value)}
                      placeholder="Label (mis. Kos / Rumah)"
                      className="rounded-lg border border-[#dfd2c3] bg-white px-3 py-2 text-xs outline-none focus:border-[#7a1212]"
                    />
                  </div>
                  <textarea
                    rows={2}
                    required
                    value={addrFull}
                    onChange={(e) => setAddrFull(e.target.value)}
                    placeholder="Alamat lengkap pengiriman..."
                    className="w-full rounded-lg border border-[#dfd2c3] bg-white px-3 py-2 text-xs outline-none focus:border-[#7a1212]"
                  />
                  <input
                    type="text"
                    value={addrNote}
                    onChange={(e) => setAddrNote(e.target.value)}
                    placeholder="Catatan kurir (opsional)"
                    className="w-full rounded-lg border border-[#dfd2c3] bg-white px-3 py-2 text-xs outline-none focus:border-[#7a1212]"
                  />
                  <div className="flex justify-end gap-2">
                    <button
                      type="button"
                      onClick={() => setShowAddressForm(false)}
                      className="rounded-lg border border-[#dfd2c3] bg-white px-3.5 py-1.5 text-[10px] font-semibold text-[#523f36]"
                    >
                      Batal
                    </button>
                    <button
                      type="submit"
                      className="rounded-lg bg-[#7a1212] px-4 py-1.5 text-[10px] font-bold text-white uppercase"
                    >
                      Simpan Alamat
                    </button>
                  </div>
                </form>
              )}

              {addresses.length === 0 ? (
                <div className="mt-4 rounded-xl border border-dashed border-[#e2d5c5] bg-[#fbf7f2] px-4 py-8 text-center">
                  <p className="text-xs font-semibold text-[#241712]">
                    Belum Ada Alamat Tersimpan
                  </p>
                  <p className="mt-1 text-[11px] text-[#7c6a60]">
                    Tambahkan alamat tujuan pengiriman agar proses checkout lebih
                    cepat.
                  </p>
                  <button
                    type="button"
                    onClick={openAddAddress}
                    className="mt-4 inline-flex items-center gap-1.5 rounded-lg bg-[#7a1212] px-4 py-2 text-[10px] font-bold tracking-wider text-white uppercase hover:bg-[#5e0d0d]"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    <span>TAMBAH ALAMAT PERTAMA</span>
                  </button>
                </div>
              ) : (
                <div className="mt-4 space-y-3">
                  {addresses.map((addr) => (
                    <div
                      key={addr.id}
                      className={`rounded-xl border p-4 ${
                        addr.isPrimary
                          ? "border-[#df9b9b] bg-[#fffafa]"
                          : "border-[#ebe2d6] bg-white"
                      }`}
                    >
                      <div className="flex flex-wrap items-start justify-between gap-3">
                        <div>
                          <div className="flex flex-wrap items-center gap-2 text-xs">
                            <span className="font-bold text-[#241712]">
                              {addr.recipient}
                            </span>
                            {addr.phone && (
                              <>
                                <span className="text-[#c5b5a5]">|</span>
                                <span className="text-[11px] text-[#523f36]">
                                  {addr.phone}
                                </span>
                              </>
                            )}
                            {addr.isPrimary && (
                              <span className="rounded bg-[#7a1212] px-2 py-0.5 text-[8px] font-bold tracking-wider text-white uppercase">
                                UTAMA
                              </span>
                            )}
                          </div>

                          <p className="mt-1.5 max-w-2xl text-[11px] leading-relaxed text-[#523f36]">
                            {addr.fullAddress}
                          </p>

                          {addr.courierNote && (
                            <p className="mt-1.5 inline-flex items-center gap-1.5 text-[10px] text-[#7a1212]">
                              <MapPin className="h-3 w-3" />
                              <span>Catatan Kurir: {addr.courierNote}</span>
                            </p>
                          )}

                          {addr.tagHint && (
                            <p className="mt-1.5 inline-flex items-center gap-1.5 text-[10px] text-[#7c6a60]">
                              <Truck className="h-3 w-3" />
                              <span>{addr.tagHint}</span>
                            </p>
                          )}
                        </div>

                        <div className="flex flex-col items-end gap-2">
                          <div className="flex items-center gap-2 text-[10px] font-semibold">
                            <button
                              type="button"
                              onClick={() => openEditAddress(addr)}
                              className="text-[#7a1212] hover:underline"
                            >
                              Ubah
                            </button>
                            <span className="text-[#d7c8b8]">|</span>
                            <button
                              type="button"
                              onClick={() => handleDeleteAddress(addr.id)}
                              className="text-[#7c6a60] hover:text-red-600"
                            >
                              Hapus
                            </button>
                          </div>

                          {addr.isPrimary ? (
                            <span className="inline-flex items-center gap-1 rounded border border-[#e7dcd0] bg-white px-2.5 py-1 text-[9px] font-bold tracking-wider text-[#8c776b] uppercase">
                              <CheckCircle2 className="h-3 w-3 text-emerald-600" />
                              <span>ALAMAT UTAMA</span>
                            </span>
                          ) : (
                            <button
                              type="button"
                              onClick={() => handleSetPrimary(addr.id)}
                              className="rounded border border-[#dfd2c3] bg-white px-2.5 py-1 text-[9px] font-bold tracking-wider text-[#523f36] uppercase hover:border-[#7a1212] hover:text-[#7a1212]"
                            >
                              ATUR SEBAGAI UTAMA
                            </button>
                          )}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-[#f0e6da] pt-3.5 text-[10px] text-[#7c6a60]">
                <span className="inline-flex items-center gap-1.5">
                  <Truck className="h-3.5 w-3.5 text-[#7a1212]" />
                  <span>
                    Bebas biaya pengiriman reguler Jabodetabek dengan kupon
                    mahasiswi aktif.
                  </span>
                </span>
                <span className="text-[9px] font-bold tracking-wider text-[#9c8a7e] uppercase">
                  MAKS. 5 ALAMAT
                </span>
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