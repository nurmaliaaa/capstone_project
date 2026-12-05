"use client";

import React, { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";
import {
  ArrowLeft,
  Printer,
  CheckCircle2,
  MapPin,
  Mail,
  MessageCircle,
  Package,
} from "lucide-react";

type InvoiceLineItem = {
  id: string;
  name: string;
  specText: string;
  unitPrice: number;
  quantity: number;
  imageUrl: string;
};

type InvoiceData = {
  id: string;
  invoiceNumber: string;
  orderNumber: string;
  createdAtText: string;
  paymentStatus: string;
  paymentMethod: string;
  courier: string;
  recipientName: string;
  recipientPhone: string;
  recipientAddress: string;
  courierNote: string;
  customerName: string;
  customerEmail: string;
  subtotal: number;
  shippingCost: number;
  discountAmount: number;
  voucherCode: string;
  serviceFee: number;
  totalAmount: number;
  items: InvoiceLineItem[];
};

function formatRupiah(amount: number) {
  return `Rp ${Number(amount || 0).toLocaleString("id-ID")}`;
}

function buildInvoiceFromRow(
  row: Record<string, unknown>,
  customerName: string,
  customerEmail: string
): InvoiceData {
  const rawItems = Array.isArray(row.items) ? row.items : [];
  const items: InvoiceLineItem[] = rawItems.map(
    (it: Record<string, unknown>, idx: number) => ({
      id: String(it.id || `inv-item-${idx}`),
      name: String(it.name || "Mini Pashmina 100% Micro-Modal"),
      specText: String(
        it.spec ||
          `${it.variant || "Varian Pilihan"} • Ukuran: 160 × 65 cm • Jahit Tepi Halus`
      ),
      unitPrice: Number(it.price || 119000),
      quantity: Math.max(1, Number(it.quantity || 1)),
      imageUrl: String(it.image_url || it.imageUrl || ""),
    })
  );

  const subtotal = items.reduce(
    (sum, i) => sum + i.unitPrice * i.quantity,
    0
  );
  const shippingCost = Number(row.shipping_cost ?? 12000);
  const discountAmount = Number(row.discount_amount ?? 0);
  const serviceFee = Number(row.service_fee ?? 0);
  const totalAmount = Number(
    row.total_amount ??
      row.total ??
      subtotal + shippingCost - discountAmount + serviceFee
  );

  const orderNumber = String(
    row.order_number ||
      `#${String(row.id || "ORDER")
        .slice(0, 8)
        .toUpperCase()}`
  );
  const cleanCode = orderNumber.replace(/[^A-Za-z0-9]/g, "");

  return {
    id: String(row.id || ""),
    invoiceNumber: String(row.invoice_number || `INV-${cleanCode}`),
    orderNumber,
    createdAtText: row.created_at
      ? new Date(String(row.created_at)).toLocaleString("id-ID", {
          day: "numeric",
          month: "long",
          year: "numeric",
          hour: "2-digit",
          minute: "2-digit",
        })
      : new Date().toLocaleString("id-ID", {
          day: "numeric",
          month: "long",
          year: "numeric",
        }),
    paymentStatus: String(row.payment_status || "LUNAS").toUpperCase(),
    paymentMethod: String(
      row.payment_method || "QRIS (Semua E-Wallet & Mobile Banking)"
    ),
    courier: String(row.courier || "JNE Reguler"),
    recipientName: String(row.recipient_name || customerName),
    recipientPhone: String(row.recipient_phone || "-"),
    recipientAddress: String(row.shipping_address || "-"),
    courierNote: String(row.courier_note || ""),
    customerName,
    customerEmail,
    subtotal,
    shippingCost,
    discountAmount,
    voucherCode: String(row.voucher_code || "HELLOMINI"),
    serviceFee,
    totalAmount,
    items,
  };
}

function CustomerOrderInvoiceContent(): React.JSX.Element {
  const router = useRouter();
  const params = useParams<{ id: string }>();
  const rawParamId = decodeURIComponent(String(params?.id || ""));

  const [invoice, setInvoice] = useState<InvoiceData | null>(null);
  const [loading, setLoading] = useState<boolean>(true);

  useEffect(() => {
    let active = true;

    async function loadInvoice() {
      const { data: sessionData } = await supabase.auth.getSession();
      const authUser = sessionData?.session?.user;

      if (!authUser) {
        router.replace("/auth");
        return;
      }

      if (!active) return;

      const { data: profileRow } = await supabase
        .from("profiles")
        .select("name, email, role")
        .eq("id", authUser.id)
        .maybeSingle();

      if (profileRow?.role === "owner" || profileRow?.role === "staff") {
        router.replace("/admin");
        return;
      }

      const meta = authUser.user_metadata || {};
      const resolvedName = String(
        profileRow?.name ||
          meta.name ||
          authUser.email?.split("@")[0] ||
          "Member Levana"
      );
      const resolvedEmail = String(profileRow?.email || authUser.email || "");

      const candidates: Record<string, unknown>[] = [];

      const { data: dbOrders } = await supabase
        .from("orders")
        .select("*")
        .eq("user_id", authUser.id);

      if (Array.isArray(dbOrders)) {
        for (const r of dbOrders) {
          candidates.push(r as Record<string, unknown>);
        }
      }

      if (typeof window !== "undefined") {
        const localRaw = window.localStorage.getItem(
          `levana_orders_${authUser.id}`
        );
        if (localRaw) {
          try {
            const parsed = JSON.parse(localRaw);
            if (Array.isArray(parsed)) {
              for (const r of parsed) {
                candidates.push(r as Record<string, unknown>);
              }
            }
          } catch {
            // abaikan format tidak valid
          }
        }
      }

      const target = rawParamId.replace(/^#/, "").toLowerCase();
      const matched = candidates.find((r) => {
        const cleanId = String(r.id || "").toLowerCase();
        const cleanNum = String(r.order_number || "")
          .replace(/^#/, "")
          .toLowerCase();
        return cleanId === target || cleanNum === target;
      });

      if (active) {
        setInvoice(
          matched
            ? buildInvoiceFromRow(matched, resolvedName, resolvedEmail)
            : null
        );
        setLoading(false);
      }
    }

    loadInvoice();
    return () => {
      active = false;
    };
  }, [router, rawParamId]);

  const handlePrintPdf = () => {
    if (typeof window !== "undefined") {
      window.print();
    }
  };

  return (
    <div className="min-h-screen bg-[#f7f1ea] text-[#241712] print:bg-white">
      <style jsx global>{`
        @media print {
          .no-print {
            display: none !important;
          }
          body {
            background: #ffffff !important;
          }
          .invoice-sheet {
            box-shadow: none !important;
            border: 1px solid #e7dcd0 !important;
            margin: 0 !important;
            max-width: 100% !important;
          }
        }
      `}</style>

      {/* Top Action Bar (Disembunyikan saat print) */}
      <header className="no-print sticky top-0 z-30 border-b border-[#e8ddd0] bg-[#fbf7f2]/95 backdrop-blur">
        <div className="mx-auto flex max-w-4xl items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <Link
            href={`/customer/orders/${encodeURIComponent(rawParamId)}`}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#523f36] hover:text-[#7a1212]"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Kembali ke Detail Pesanan</span>
          </Link>

          <div className="flex items-center gap-2.5">
            <Link
              href="/customer/orders"
              className="rounded-lg border border-[#dfd2c3] bg-white px-3 py-1.5 text-[10px] font-bold tracking-wider text-[#523f36] uppercase hover:border-[#7a1212]"
            >
              PESANAN SAYA
            </Link>
            <button
              type="button"
              onClick={handlePrintPdf}
              disabled={!invoice}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#7a1212] px-3.5 py-1.5 text-[10px] font-bold tracking-wider text-white uppercase hover:bg-[#5e0d0d] disabled:opacity-50"
            >
              <Printer className="h-3.5 w-3.5" />
              <span>CETAK / SIMPAN PDF</span>
            </button>
          </div>
        </div>
      </header>

      {/* Lembar Faktur */}
      <main className="mx-auto max-w-4xl px-4 py-8 sm:px-6">
        {loading ? (
          <div className="rounded-xl border border-[#e7dcd0] bg-white p-12 text-center text-xs text-[#7c6a60]">
            Menyiapkan dokumen faktur...
          </div>
        ) : !invoice ? (
          <div className="rounded-xl border border-[#e7dcd0] bg-white px-6 py-12 text-center">
            <p className="text-[10px] font-bold tracking-wider text-[#7a1212] uppercase">
              FAKTUR TIDAK DITEMUKAN
            </p>
            <h1 className="mt-1 font-serif text-xl font-bold text-[#241712]">
              Data Faktur Pesanan Tidak Tersedia
            </h1>
            <p className="mx-auto mt-1.5 max-w-md text-xs text-[#7c6a60]">
              Pastikan nomor pesanan valid atau kembali ke halaman Pesanan Saya.
            </p>
            <Link
              href="/customer/orders"
              className="mt-5 inline-block rounded-lg bg-[#7a1212] px-4 py-2 text-[10px] font-bold tracking-wider text-white uppercase hover:bg-[#5e0d0d]"
            >
              KEMBALI KE PESANAN SAYA
            </Link>
          </div>
        ) : (
          <article className="invoice-sheet rounded-2xl border border-[#e7dcd0] bg-white p-6 shadow-sm sm:p-8">
            {/* Kop Brand & Status Faktur */}
            <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[#f0e6da] pb-6">
              <div>
                <div className="leading-none">
                  <span className="font-serif text-2xl font-bold tracking-wide text-[#7a1212]">
                    LEVANA
                  </span>
                  <span className="ml-1.5 text-[11px] font-semibold tracking-widest text-[#8c776b] uppercase">
                    • STUDIO
                  </span>
                </div>
                <p className="mt-2 text-[11px] leading-relaxed text-[#6b584e]">
                  Studio Jakarta Selatan, DKI Jakarta, Indonesia
                  <br />
                  Email: hello@levanastudio.id • WA: +62 812-8900-1190
                </p>
              </div>

              <div className="text-left sm:text-right">
                <p className="text-[9px] font-bold tracking-widest text-[#7a1212] uppercase">
                  FAKTUR PEMBELIAN RESMI
                </p>
                <h1 className="mt-1 font-serif text-xl font-bold text-[#241712]">
                  {invoice.invoiceNumber}
                </h1>
                <p className="mt-0.5 text-[11px] text-[#7c6a60]">
                  No. Pesanan:{" "}
                  <strong className="text-[#241712]">
                    {invoice.orderNumber}
                  </strong>
                </p>
                <p className="text-[11px] text-[#7c6a60]">
                  Tanggal: {invoice.createdAtText}
                </p>

                <span className="mt-2 inline-flex items-center gap-1 rounded bg-[#eef7f1] px-2.5 py-0.5 text-[9px] font-bold tracking-wider text-emerald-700 uppercase">
                  <CheckCircle2 className="h-3 w-3" />
                  <span>{invoice.paymentStatus}</span>
                </span>
              </div>
            </div>

            {/* Informasi Pembeli & Pengiriman */}
            <div className="mt-6 grid grid-cols-1 gap-4 md:grid-cols-2">
              <div className="rounded-xl border border-[#f0e6da] bg-[#fbf7f2] p-4 text-xs">
                <p className="text-[9px] font-bold tracking-wider text-[#9c8a7e] uppercase">
                  DITAGIHKAN KEPADA
                </p>
                <p className="mt-1.5 font-bold text-[#241712]">
                  {invoice.customerName}
                </p>
                <p className="mt-0.5 text-[11px] text-[#6b584e]">
                  {invoice.customerEmail || "-"}
                </p>
                <p className="mt-2 text-[11px] text-[#523f36]">
                  Metode Pembayaran:{" "}
                  <strong className="font-semibold text-[#241712]">
                    {invoice.paymentMethod}
                  </strong>
                </p>
              </div>

              <div className="rounded-xl border border-[#f0e6da] bg-[#fbf7f2] p-4 text-xs">
                <p className="text-[9px] font-bold tracking-wider text-[#9c8a7e] uppercase">
                  TUJUAN PENGIRIMAN
                </p>
                <p className="mt-1.5 font-bold text-[#241712]">
                  {invoice.recipientName} ({invoice.recipientPhone})
                </p>
                <p className="mt-1 leading-relaxed text-[11px] text-[#523f36]">
                  {invoice.recipientAddress}
                </p>
                <p className="mt-1.5 text-[11px] text-[#6b584e]">
                  Kurir:{" "}
                  <strong className="font-semibold text-[#241712]">
                    {invoice.courier}
                  </strong>
                </p>
                {invoice.courierNote && (
                  <p className="mt-1 text-[10px] italic text-[#7c6a60]">
                    Catatan: &ldquo;{invoice.courierNote}&rdquo;
                  </p>
                )}
              </div>
            </div>

            {/* Tabel Rincian Item */}
            <div className="mt-6 overflow-x-auto rounded-xl border border-[#e7dcd0]">
              <table className="w-full border-collapse text-left text-xs">
                <thead>
                  <tr className="border-b border-[#e7dcd0] bg-[#fbf7f2] text-[9px] font-bold tracking-wider text-[#6b584e] uppercase">
                    <th className="px-4 py-3">PRODUK</th>
                    <th className="px-4 py-3 text-right">HARGA SATUAN</th>
                    <th className="px-4 py-3 text-center">JUMLAH</th>
                    <th className="px-4 py-3 text-right">SUBTOTAL</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#f0e6da]">
                  {invoice.items.map((item) => (
                    <tr key={item.id}>
                      <td className="px-4 py-3.5">
                        <div className="flex items-center gap-3">
                          <div className="flex h-11 w-11 shrink-0 items-center justify-center overflow-hidden rounded-lg border border-[#e7dcd0] bg-[#f4ede4]">
                            {item.imageUrl ? (
                              <img
                                src={item.imageUrl}
                                alt={item.name}
                                className="h-full w-full object-cover"
                              />
                            ) : (
                              <Package className="h-4 w-4 text-[#9c8a7e]" />
                            )}
                          </div>
                          <div>
                            <p className="font-serif text-xs font-bold text-[#241712]">
                              {item.name}
                            </p>
                            <p className="text-[10px] text-[#7c6a60]">
                              {item.specText}
                            </p>
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3.5 text-right font-medium text-[#523f36]">
                        {formatRupiah(item.unitPrice)}
                      </td>
                      <td className="px-4 py-3.5 text-center font-semibold text-[#241712]">
                        {item.quantity}
                      </td>
                      <td className="px-4 py-3.5 text-right font-bold text-[#241712]">
                        {formatRupiah(item.unitPrice * item.quantity)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Ringkasan Biaya Akhir */}
            <div className="mt-6 flex flex-col justify-between gap-6 sm:flex-row sm:items-end">
              <div className="space-y-1 text-[11px] text-[#7c6a60]">
                <p className="flex items-center gap-1.5">
                  <MapPin className="h-3.5 w-3.5 text-[#7a1212]" />
                  <span>Dikirim dari Studio Jakarta Selatan</span>
                </p>
                <p className="flex items-center gap-1.5">
                  <Mail className="h-3.5 w-3.5 text-[#7a1212]" />
                  <span>hello@levanastudio.id</span>
                </p>
                <p className="flex items-center gap-1.5">
                  <MessageCircle className="h-3.5 w-3.5 text-[#7a1212]" />
                  <span>Bantuan Pesanan: +62 812-8900-1190</span>
                </p>
              </div>

              <div className="w-full space-y-2 rounded-xl border border-[#f0e6da] bg-[#fbf7f2] p-4 text-xs sm:w-80">
                <div className="flex justify-between text-[#523f36]">
                  <span>Subtotal Produk</span>
                  <span className="font-semibold text-[#241712]">
                    {formatRupiah(invoice.subtotal)}
                  </span>
                </div>
                <div className="flex justify-between text-[#523f36]">
                  <span>Ongkos Kirim ({invoice.courier})</span>
                  <span className="font-semibold text-[#241712]">
                    {formatRupiah(invoice.shippingCost)}
                  </span>
                </div>
                <div className="flex justify-between text-[#7a1212]">
                  <span>Diskon Voucher ({invoice.voucherCode})</span>
                  <span className="font-semibold">
                    -{formatRupiah(invoice.discountAmount)}
                  </span>
                </div>
                <div className="flex justify-between text-[#523f36]">
                  <span>Biaya Layanan</span>
                  <span className="font-semibold text-[#241712]">
                    {formatRupiah(invoice.serviceFee)}
                  </span>
                </div>
                <div className="flex items-center justify-between border-t border-[#e7dcd0] pt-2.5 text-sm font-bold text-[#241712]">
                  <span>Total Pembayaran</span>
                  <span className="text-[#7a1212]">
                    {formatRupiah(invoice.totalAmount)}
                  </span>
                </div>
              </div>
            </div>

            {/* Catatan Kaki Faktur */}
            <div className="mt-6 border-t border-[#f0e6da] pt-4 text-center text-[10px] text-[#8c776b]">
              Terima kasih telah berbelanja di Levana Studio. Faktur ini
              merupakan bukti transaksi sah yang diterbitkan secara digital.
            </div>
          </article>
        )}
      </main>
    </div>
  );
}

export default function CustomerOrderInvoicePage(): React.JSX.Element {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-[#f7f1ea] px-4 py-12 text-center text-xs text-[#7c6a60]">
          Memuat halaman faktur...
        </div>
      }
    >
      <CustomerOrderInvoiceContent />
    </Suspense>
  );
}