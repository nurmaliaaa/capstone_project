"use client";

import React, { useState } from "react";
import Link from "next/link";
import { supabase } from "@/lib/supabase";

type TrackingResult = {
  order_code: string;
  status: string;
  payment_status: string;
  courier: string | null;
  tracking_number: string | null;
  customer_name: string | null;
};

export default function TrackingPage(): React.JSX.Element {
  const [code, setCode] = useState("");
  const [result, setResult] = useState<TrackingResult | null>(null);
  const [notFound, setNotFound] = useState(false);
  const [loading, setLoading] = useState(false);

  const handleSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    const q = code.trim();
    if (!q) return;
    setLoading(true);
    setNotFound(false);
    setResult(null);

    const { data } = await supabase
      .from("orders")
      .select(
        "order_code, status, payment_status, courier, courier_name, tracking_number, tracking_code, customer_name"
      )
      .or(`tracking_number.ilike.${q},tracking_code.ilike.${q},order_code.ilike.${q}`)
      .limit(1);

    if (data && data.length > 0) {
      const row = data[0];
      setResult({
        order_code: String(row.order_code || q),
        status: String(row.status || "pending"),
        payment_status: String(row.payment_status || "pending"),
        courier: row.courier || row.courier_name || null,
        tracking_number: row.tracking_number || row.tracking_code || null,
        customer_name: row.customer_name || null,
      });
    } else {
      setNotFound(true);
    }
    setLoading(false);
  };

  return (
    <div className="min-h-screen bg-[#fdfaf7] text-[#231914]">
      <header className="border-b border-[#eee3d9] bg-white">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3.5 sm:px-6">
          <Link href="/" className="font-serif text-lg font-bold">
            LEVANA STUDIO
          </Link>
          <Link href="/shop" className="text-xs font-semibold text-[#800a0a]">
            Kembali ke Shop
          </Link>
        </div>
      </header>

      <main className="mx-auto max-w-xl space-y-5 px-4 py-10">
        <div className="rounded-2xl border border-[#eee3d9] bg-white p-6">
          <p className="text-[10px] font-bold tracking-wider text-[#800a0a] uppercase">
            PELACAKAN PENGIRIMAN
          </p>
          <h1 className="mt-1 font-serif text-2xl font-bold">
            Lacak Nomor Resi / Pesanan
          </h1>

          <form onSubmit={handleSearch} className="mt-4 flex gap-2">
            <input
              type="text"
              value={code}
              onChange={(e) => setCode(e.target.value)}
              placeholder="Masukkan nomor resi atau kode pesanan..."
              className="w-full rounded-lg border border-[#e6dcd1] bg-[#fdfaf7] px-3.5 py-2 text-xs outline-none focus:border-[#800a0a]"
            />
            <button
              type="submit"
              disabled={loading}
              className="rounded-lg bg-[#800a0a] px-4 py-2 text-xs font-semibold text-white"
            >
              {loading ? "Mencari..." : "Lacak"}
            </button>
          </form>

          {notFound && (
            <p className="mt-4 text-xs text-red-700">
              Data resi atau pesanan tidak ditemukan.
            </p>
          )}

          {result && (
            <div className="mt-4 rounded-xl border border-[#eee3d9] bg-[#fdfaf7] p-4 text-xs space-y-1.5">
              <p>
                <strong>Kode Pesanan:</strong> {result.order_code}
              </p>
              <p>
                <strong>Ekspedisi &amp; Resi:</strong>{" "}
                {result.courier || "-"} • {result.tracking_number || "Belum terbit"}
              </p>
              <p>
                <strong>Status Pesanan:</strong> {result.status} (Pembayaran:{" "}
                {result.payment_status})
              </p>
            </div>
          )}
        </div>
      </main>
    </div>
  );
}