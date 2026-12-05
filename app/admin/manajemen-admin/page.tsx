"use client";

import React, { useState, useEffect, useCallback } from "react";
import AdminLayout from "@/components/admin/AdminLayout";
import { supabase } from "@/lib/supabase";
import {
  UserPlus,
  Search,
  Lock,
  Trash2,
  X,
  Eye,
  EyeOff,
} from "lucide-react";

export type AdminRole = "admin_staf" | "owner";

export type AdminAccount = {
  id: string;
  auth_user_id?: string | null;
  full_name: string;
  email: string;
  phone: string;
  password?: string | null;
  role: AdminRole;
  status: "Aktif" | "Nonaktif";
  created_at?: string;
};

const STAFF_AVATAR_PALETTE = [
  "bg-[#355e14]",
  "bg-[#3b5b78]",
  "bg-[#6e4b3a]",
  "bg-[#4f6344]",
  "bg-[#5a4a6e]",
];

function normalizeRole(raw?: string): AdminRole {
  const lower = (raw || "").toLowerCase();
  if (lower === "owner" || lower === "super_admin" || lower === "super admin") {
    return "owner";
  }
  return "admin_staf";
}

function getInitial(name?: string): string {
  const clean = (name || "").trim();
  return clean ? clean.charAt(0).toUpperCase() : "A";
}

function getAvatarColorClass(admin: AdminAccount): string {
  if (admin.role === "owner") {
    return "bg-[#800a0a]";
  }
  const seed = `${admin.id}-${admin.full_name}-${admin.email}`;
  let hash = 0;
  for (let i = 0; i < seed.length; i += 1) {
    hash = (hash * 31 + seed.charCodeAt(i)) >>> 0;
  }
  return STAFF_AVATAR_PALETTE[hash % STAFF_AVATAR_PALETTE.length];
}

export default function ManajemenAdminPage(): React.JSX.Element {
  const [currentUserRole, setCurrentUserRole] = useState<AdminRole>("owner");
  const [currentAuthUserId, setCurrentAuthUserId] = useState<string | null>(
    null
  );
  const [currentUserEmail, setCurrentUserEmail] = useState<string | null>(null);

  const [admins, setAdmins] = useState<AdminAccount[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [visiblePasswordIds, setVisiblePasswordIds] = useState<Set<string>>(
    new Set()
  );

  // State form input admin baru oleh Owner
  const [isModalOpen, setIsModalOpen] = useState<boolean>(false);
  const [fullName, setFullName] = useState<string>("");
  const [email, setEmail] = useState<string>("");
  const [phone, setPhone] = useState<string>("");
  const [password, setPassword] = useState<string>("");
  const [showPassword, setShowPassword] = useState<boolean>(false);
  const [submitting, setSubmitting] = useState<boolean>(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const canManageAdmins = currentUserRole === "owner";

  const toggleRowPassword = (id: string) => {
    setVisiblePasswordIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) {
        next.delete(id);
      } else {
        next.add(id);
      }
      return next;
    });
  };

  const loadAdmins = useCallback(async () => {
    setLoading(true);
    try {
      const {
        data: { user },
      } = await supabase.auth.getUser();

      setCurrentAuthUserId(user?.id ?? null);
      setCurrentUserEmail(user?.email ?? null);

      const { data, error } = await supabase
        .from("admins")
        .select("*")
        .order("created_at", { ascending: false });

      if (!error && data) {
        const rows: AdminAccount[] = data.map((row) => ({
          id: String(row.id),
          auth_user_id: row.auth_user_id ?? null,
          full_name: row.full_name || "Admin Levana",
          email: row.email || "",
          phone: row.phone || "",
          password: row.password ?? null,
          role: normalizeRole(row.role),
          status: row.status === "Nonaktif" ? "Nonaktif" : "Aktif",
          created_at: row.created_at,
        }));

        setAdmins(rows);

        if (user) {
          const matched = rows.find(
            (r) => r.auth_user_id === user.id || r.email === user.email
          );
          if (matched) {
            setCurrentUserRole(matched.role);
          }
        }
      }
    } catch {
      setErrorMsg("Gagal memuat data admin dari Supabase.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadAdmins();
  }, [loadAdmins]);

  const isAccountOnline = (admin: AdminAccount): boolean => {
    if (admin.status === "Nonaktif") return false;
    if (currentAuthUserId && admin.auth_user_id === currentAuthUserId) {
      return true;
    }
    if (
      currentUserEmail &&
      admin.email &&
      admin.email.toLowerCase() === currentUserEmail.toLowerCase()
    ) {
      return true;
    }
    if (!currentAuthUserId && !currentUserEmail && admin.role === "owner") {
      return true;
    }
    return false;
  };

  const handleCreateAdmin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!canManageAdmins) return;

    setSubmitting(true);
    setErrorMsg(null);

    try {
      const res = await fetch("/api/admin/create-user", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          full_name: fullName.trim(),
          email: email.trim().toLowerCase(),
          phone: phone.trim(),
          password,
          role: "admin_staf" as AdminRole,
        }),
      });

      const result = await res.json();

      if (!res.ok) {
        setErrorMsg(result.error || "Gagal menambahkan akun admin.");
      } else if (result.admin) {
        const createdItem: AdminAccount = {
          ...(result.admin as AdminAccount),
          password: (result.admin as AdminAccount).password ?? password,
          role: normalizeRole(result.admin.role),
        };
        setAdmins((prev) => [createdItem, ...prev]);
        setFullName("");
        setEmail("");
        setPhone("");
        setPassword("");
        setShowPassword(false);
        setIsModalOpen(false);
      }
    } catch {
      setErrorMsg("Terjadi kesalahan saat menyimpan akun admin.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleToggleStatus = async (admin: AdminAccount) => {
    if (!canManageAdmins) return;
    const nextStatus = admin.status === "Aktif" ? "Nonaktif" : "Aktif";
    setAdmins((prev) =>
      prev.map((a) => (a.id === admin.id ? { ...a, status: nextStatus } : a))
    );
    await supabase
      .from("admins")
      .update({ status: nextStatus })
      .eq("id", admin.id);
  };

  const handleDeleteAdmin = async (admin: AdminAccount) => {
    if (!canManageAdmins || admin.role === "owner") return;
    setAdmins((prev) => prev.filter((a) => a.id !== admin.id));
    await supabase.from("admins").delete().eq("id", admin.id);
  };

  const filteredAdmins = admins.filter((item) => {
    const q = searchQuery.trim().toLowerCase();
    return (
      !q ||
      item.full_name.toLowerCase().includes(q) ||
      item.email.toLowerCase().includes(q) ||
      (item.phone || "").toLowerCase().includes(q)
    );
  });

  if (!loading && !canManageAdmins) {
    return (
      <AdminLayout requiredRole="owner">
        <div className="rounded-2xl border border-[#eee3d9] bg-white p-8 text-center">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-red-50 text-[#800a0a]">
            <Lock className="h-6 w-6" />
          </div>
          <h1 className="mt-4 font-serif text-2xl font-bold text-[#2d221b]">
            Akses Terbatas
          </h1>
          <p className="mx-auto mt-2 max-w-md text-xs text-[#6d5a4c]">
            Data dan pengaturan akun admin hanya dapat diakses oleh{" "}
            <strong>Owner</strong>.
          </p>
        </div>
      </AdminLayout>
    );
  }

  return (
    <AdminLayout requiredRole="owner">
      <div className="space-y-5">
        {/* Header */}
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-[10px] font-bold tracking-wider text-[#9a8b80] uppercase">
              PENGATURAN / <span className="text-[#800a0a]">MANAJEMEN ADMIN</span>
            </p>
            <h1 className="mt-1 font-serif text-3xl font-bold text-[#2d221b]">
              Manajemen Admin
            </h1>
            <p className="mt-1 text-xs text-[#6d5a4c]">
              Kelola akun Owner dan Admin Staf untuk operasional Levana Studio.
            </p>
          </div>

          <button
            type="button"
            onClick={() => {
              setErrorMsg(null);
              setShowPassword(false);
              setIsModalOpen(true);
            }}
            className="inline-flex items-center gap-2 self-start rounded-lg bg-[#800a0a] px-4 py-2.5 text-xs font-semibold text-white transition-colors hover:bg-[#640707] sm:self-auto"
          >
            <UserPlus className="h-4 w-4" />
            <span>Tambah Admin</span>
          </button>
        </div>

        {/* Pencarian */}
        <section className="rounded-xl border border-[#eee3d9] bg-white p-4">
          <div className="relative">
            <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#897a70]" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Cari nama, email, atau nomor HP admin..."
              className="w-full rounded-lg border border-[#e8dfd3] bg-[#fdfaf7] py-2.5 pr-4 pl-10 text-xs text-[#2d221b] outline-none focus:border-[#800a0a]"
            />
          </div>
        </section>

        {/* Tabel Admin */}
        <section className="overflow-hidden rounded-xl border border-[#eee3d9] bg-white">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[1040px] text-left text-xs">
              <thead>
                <tr className="border-b border-[#eee3d9] bg-[#fdfaf7] text-[10px] font-bold tracking-wider text-[#897a70] uppercase">
                  <th className="px-5 py-3.5">NAMA</th>
                  <th className="px-5 py-3.5">NO HP</th>
                  <th className="px-5 py-3.5">EMAIL</th>
                  <th className="px-5 py-3.5">PASSWORD</th>
                  <th className="px-5 py-3.5">ROLE</th>
                  <th className="px-5 py-3.5">STATUS</th>
                  <th className="px-5 py-3.5">ONLINE</th>
                  <th className="px-5 py-3.5 text-right">AKSI</th>
                </tr>
              </thead>

              <tbody>
                {loading ? (
                  <tr>
                    <td
                      colSpan={8}
                      className="py-12 text-center text-xs text-[#897a70]"
                    >
                      Memuat data admin dari Supabase...
                    </td>
                  </tr>
                ) : filteredAdmins.length === 0 ? (
                  <tr>
                    <td
                      colSpan={8}
                      className="py-12 text-center text-xs text-[#897a70]"
                    >
                      Belum ada data admin di database. Klik{" "}
                      <strong>Tambah Admin</strong> untuk menginput data baru.
                    </td>
                  </tr>
                ) : (
                  filteredAdmins.map((admin) => {
                    const isOwnerRow = admin.role === "owner";
                    const online = isAccountOnline(admin);
                    const avatarColor = getAvatarColorClass(admin);
                    const isPassVisible = visiblePasswordIds.has(admin.id);

                    return (
                      <tr
                        key={admin.id}
                        className="border-b border-[#f3ebe2] last:border-0 hover:bg-[#fffaf7]"
                      >
                        {/* Kolom Nama */}
                        <td className="px-5 py-4 align-middle">
                          <div className="flex items-center gap-3">
                            <div
                              className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full ${avatarColor} text-sm font-semibold text-white select-none`}
                              aria-hidden="true"
                            >
                              {getInitial(admin.full_name)}
                            </div>
                            <span className="text-sm font-medium text-[#202124]">
                              {admin.full_name}
                            </span>
                          </div>
                        </td>

                        {/* Kolom No HP */}
                        <td className="px-5 py-4 align-middle text-xs text-[#2d221b]">
                          {admin.phone || "-"}
                        </td>

                        {/* Kolom Email */}
                        <td className="px-5 py-4 align-middle text-xs text-[#5f6368]">
                          {admin.email || "-"}
                        </td>

                        {/* Kolom Password */}
                        <td className="px-5 py-4 align-middle font-mono text-xs text-[#2d221b]">
                          {admin.password ? (
                            <div className="inline-flex items-center gap-1.5">
                              <span>
                                {isPassVisible ? admin.password : "••••••••"}
                              </span>
                              <button
                                type="button"
                                onClick={() => toggleRowPassword(admin.id)}
                                aria-label={
                                  isPassVisible
                                    ? "Sembunyikan password"
                                    : "Tampilkan password"
                                }
                                className="rounded p-1 text-[#7c6d63] hover:bg-[#f3ebe2] hover:text-[#2d221b]"
                              >
                                {isPassVisible ? (
                                  <Eye className="h-3.5 w-3.5" />
                                ) : (
                                  <EyeOff className="h-3.5 w-3.5" />
                                )}
                              </button>
                            </div>
                          ) : (
                            <span className="font-sans text-[11px] text-[#897a70]">
                              Tersimpan di Auth
                            </span>
                          )}
                        </td>

                        {/* Kolom Role */}
                        <td className="px-5 py-4 align-middle">
                          <span
                            className={`inline-flex items-center rounded-full px-3 py-1 text-[11px] font-semibold ${
                              isOwnerRow
                                ? "border border-[#e6c8c8] bg-[#fdf3f3] text-[#800a0a]"
                                : "border border-[#e6dcd1] bg-[#fdfaf7] text-[#2d221b]"
                            }`}
                          >
                            {isOwnerRow ? "Owner" : "Admin Staf"}
                          </span>
                        </td>

                        {/* Kolom Status */}
                        <td className="px-5 py-4 align-middle">
                          <button
                            type="button"
                            onClick={() => handleToggleStatus(admin)}
                            className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-semibold ${
                              admin.status === "Aktif"
                                ? "border border-emerald-200 bg-emerald-50 text-emerald-700"
                                : "border border-red-200 bg-red-50 text-red-700"
                            }`}
                          >
                            <span
                              className={`h-1.5 w-1.5 rounded-full ${
                                admin.status === "Aktif"
                                  ? "bg-emerald-600"
                                  : "bg-red-600"
                              }`}
                            />
                            <span>{admin.status}</span>
                          </button>
                        </td>

                        {/* Kolom Online */}
                        <td className="px-5 py-4 align-middle">
                          <span
                            className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-medium ${
                              online
                                ? "border border-sky-200 bg-sky-50 text-sky-700"
                                : "border border-[#e6dcd1] bg-[#f8f5f2] text-[#7c6d63]"
                            }`}
                          >
                            <span
                              className={`h-1.5 w-1.5 rounded-full ${
                                online ? "bg-sky-500" : "bg-[#9a8b80]"
                              }`}
                            />
                            <span>{online ? "Online" : "Offline"}</span>
                          </span>
                        </td>

                        {/* Kolom Aksi */}
                        <td className="px-5 py-4 align-middle text-right">
                          {isOwnerRow ? (
                            <span className="text-[11px] font-medium text-[#897a70]">
                              Terkunci (Owner)
                            </span>
                          ) : (
                            <button
                              type="button"
                              onClick={() => handleDeleteAdmin(admin)}
                              title="Hapus admin"
                              className="inline-flex items-center gap-1 rounded-lg border border-[#e6dcd1] bg-white px-2.5 py-1.5 text-xs font-medium text-red-700 hover:bg-red-50"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                              <span>Hapus</span>
                            </button>
                          )}
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </section>
      </div>

      {/* Modal Form Input Admin Baru oleh Owner */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/35 p-4">
          <div className="w-full max-w-md rounded-2xl border border-[#eee3d9] bg-white p-6 shadow-xl">
            <div className="flex items-center justify-between border-b border-[#f3ebe2] pb-3.5">
              <h2 className="font-serif text-lg font-bold text-[#2d221b]">
                Tambah Akun Admin
              </h2>
              <button
                type="button"
                onClick={() => setIsModalOpen(false)}
                className="rounded-lg p-1 text-[#897a70] hover:bg-[#f6eee5]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form
              onSubmit={handleCreateAdmin}
              className="mt-4 space-y-3.5 text-xs"
            >
              <div>
                <label className="block font-semibold text-[#2d221b]">
                  Nama Lengkap
                </label>
                <input
                  type="text"
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="Masukkan nama lengkap"
                  className="mt-1 w-full rounded-lg border border-[#e6dcd1] bg-[#fdfaf7] px-3 py-2 text-[#2d221b] outline-none focus:border-[#800a0a]"
                />
              </div>

              <div>
                <label className="block font-semibold text-[#2d221b]">
                  Email
                </label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="nama@email.com"
                  className="mt-1 w-full rounded-lg border border-[#e6dcd1] bg-[#fdfaf7] px-3 py-2 text-[#2d221b] outline-none focus:border-[#800a0a]"
                />
              </div>

              <div>
                <label className="block font-semibold text-[#2d221b]">
                  Nomor HP
                </label>
                <input
                  type="text"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="+62 8..."
                  className="mt-1 w-full rounded-lg border border-[#e6dcd1] bg-[#fdfaf7] px-3 py-2 text-[#2d221b] outline-none focus:border-[#800a0a]"
                />
              </div>

              <div>
                <label
                  htmlFor="admin-password-input"
                  className="block font-semibold text-[#2d221b]"
                >
                  Password
                </label>
                <div className="relative mt-1">
                  <input
                    id="admin-password-input"
                    type={showPassword ? "text" : "password"}
                    required
                    minLength={6}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Minimal 6 karakter"
                    className="w-full rounded-lg border border-[#e6dcd1] bg-[#fdfaf7] py-2 pr-10 pl-3 text-[#2d221b] outline-none focus:border-[#800a0a]"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    aria-label={
                      showPassword ? "Sembunyikan password" : "Tampilkan password"
                    }
                    className="absolute top-1/2 right-2.5 -translate-y-1/2 rounded p-1 text-[#7c6d63] hover:bg-[#f3ebe2] hover:text-[#2d221b]"
                  >
                    {showPassword ? (
                      <Eye className="h-4 w-4" />
                    ) : (
                      <EyeOff className="h-4 w-4" />
                    )}
                  </button>
                </div>
              </div>

              {errorMsg && (
                <p className="rounded-lg bg-red-50 px-3 py-2 text-[11px] font-medium text-red-700">
                  {errorMsg}
                </p>
              )}

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="rounded-lg border border-[#e6dcd1] bg-white px-4 py-2 font-semibold text-[#2d221b]"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="rounded-lg bg-[#800a0a] px-4 py-2 font-semibold text-white hover:bg-[#640707] disabled:opacity-60"
                >
                  {submitting ? "Menyimpan..." : "Simpan Admin"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </AdminLayout>
  );
}