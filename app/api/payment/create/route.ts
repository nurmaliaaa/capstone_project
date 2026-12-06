import { NextRequest, NextResponse } from "next/server";
import {
  getAdminSupabase,
  getKomerceConfig,
  normalizeCreateResponse,
  normalizeQrislyGenerate,
  qrisIdValue,
  toOrderCode,
} from "@/lib/komercePayment";

// Dipanggil oleh checkout: POST /api/payment/create
// Body: { orderId, grossAmount, customerName, customerEmail, customerPhone,
//         paymentMethod: "qris" | "va", bankCode }

const ALLOWED_BANKS = ["BCA", "MANDIRI", "BNI", "BRI", "PERMATA"];

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const orderId = String(body.orderId || "").trim(); // contoh: LS-2026-1234
    let grossAmount = Math.round(Number(body.grossAmount || 0));
    const customerName = String(body.customerName || "Member Levana").trim();
    const customerEmail = String(
      body.customerEmail || "member@levanastudio.id"
    ).trim();
    const customerPhone = String(body.customerPhone || "").trim() || "-";
    const method = String(body.paymentMethod || "qris").trim();
    const bankCode = String(body.bankCode || "BCA").trim().toUpperCase();

    if (!orderId || grossAmount <= 0) {
      return NextResponse.json(
        { error: "orderId dan grossAmount wajib valid" },
        { status: 400 }
      );
    }
    if (method !== "qris" && method !== "va") {
      return NextResponse.json(
        { error: "Metode pembayaran ini belum didukung" },
        { status: 400 }
      );
    }
    if (method === "va" && !ALLOWED_BANKS.includes(bankCode)) {
      return NextResponse.json(
        { error: "Bank Virtual Account tidak valid" },
        { status: 400 }
      );
    }

    // Jangan percaya nominal dari browser: ambil total asli dari tabel orders.
    const supabase = getAdminSupabase();
    if (supabase) {
      const { data: order, error: orderError } = await supabase
        .from("orders")
        .select("order_code, total_amount")
        .eq("order_code", toOrderCode(orderId))
        .maybeSingle();
      if (orderError) {
        return NextResponse.json(
          { error: "Gagal memverifikasi pesanan" },
          { status: 500 }
        );
      }
      if (!order) {
        return NextResponse.json(
          { error: "Pesanan tidak ditemukan" },
          { status: 404 }
        );
      }
      grossAmount = Math.round(Number(order.total_amount || 0));
      if (grossAmount <= 0) {
        return NextResponse.json(
          { error: "Total pesanan tidak valid" },
          { status: 400 }
        );
      }
    }

    const fallbackUrl = `/customer/orders?order=${encodeURIComponent(orderId)}`;
    const cfg = getKomerceConfig();
    const useQrisly = method === "qris" && cfg.qrisProvider === "qrisly";

    // QRISLY: QRIS dinamis dari QRIS toko sendiri (perlu qris_id hasil upload).
    // Satu kali generate dikenai biaya Rp100, jadi jangan dipanggil berulang.
    if (useQrisly && cfg.qrislyKey && cfg.qrislyQrisId) {
      const qres = await fetch(`${cfg.baseUrl}/api/v1/qrisly/generate-qris`, {
        method: "POST",
        headers: {
          "X-API-Key": cfg.qrislyKey,
          "Content-Type": "application/json",
          Accept: "application/json",
        },
        body: JSON.stringify({
          qris_id: qrisIdValue(cfg.qrislyQrisId),
          amount: grossAmount,
          output_type: "string",
          unique_amount: true,
        }),
        cache: "no-store",
      });
      const qtext = await qres.text();
      let qjson: unknown = {};
      try {
        qjson = qtext ? JSON.parse(qtext) : {};
      } catch {
        qjson = {};
      }
      const q = normalizeQrislyGenerate(qjson);
      if (!qres.ok || !q.historyId || !q.qrString) {
        const msg = (qjson as { message?: string })?.message;
        return NextResponse.json({
          mode: "fallback",
          orderId,
          grossAmount,
          gatewayStatus: qres.status,
          gatewayMessage: msg || "QRISLY belum mengembalikan QR pembayaran",
          paymentUrl: fallbackUrl,
        });
      }
      return NextResponse.json({
        mode: "komerce",
        provider: "qrisly",
        method: "qris",
        orderId,
        grossAmount: q.finalAmount || grossAmount, // sudah termasuk kode unik
        paymentId: q.historyId,
        qrString: q.qrString,
        vaNumber: "",
        bankCode: "",
        expiresAt: q.expiresAt,
        paymentPageUrl: "",
        createdAt: Date.now(),
      });
    }

    // Tanpa API key: mode simulasi (user diarahkan ke halaman pesanan).
    if (!cfg.apiKey) {
      return NextResponse.json({
        mode: "simulation",
        orderId,
        grossAmount,
        paymentUrl: fallbackUrl,
      });
    }

    const payload: Record<string, unknown> = {
      order_id: orderId,
      payment_type: method === "qris" ? "qris" : "bank_transfer",
      amount: grossAmount,
      customer: {
        name: customerName,
        email: customerEmail,
        phone: customerPhone,
      },
      items: [{ name: `Pesanan ${orderId}`, quantity: 1, price: grossAmount }],
    };
    if (method === "va") {
      payload.channel_code = bankCode;
      payload.expiry_duration = 86400; // 24 jam (minimal 3600 detik)
    }

    // Callback hanya bisa dipakai bila aplikasi punya alamat publik (bukan localhost).
    if (
      cfg.callbackKey &&
      cfg.appUrl.startsWith("https://") &&
      !cfg.appUrl.includes("localhost")
    ) {
      payload.callback_url = `${cfg.appUrl}/api/payment/webhook`;
      // Dokumentasi menulis nama field ini dengan dua huruf besar-kecil berbeda.
      payload.callback_api_key = cfg.callbackKey;
      payload.callback_API_KEY = cfg.callbackKey;
    }

    const res = await fetch(`${cfg.baseUrl}/api/v1/user/payment/create`, {
      method: "POST",
      headers: {
        "x-api-key": cfg.apiKey,
        "Content-Type": "application/json",
        Accept: "application/json",
      },
      body: JSON.stringify(payload),
      cache: "no-store",
    });

    const rawText = await res.text();
    let parsed: unknown = {};
    try {
      parsed = rawText ? JSON.parse(rawText) : {};
    } catch {
      parsed = {};
    }

    const info = normalizeCreateResponse(parsed);
    const hasInstruction = Boolean(
      info.paymentId && (info.qrString || info.vaNumber || info.paymentPageUrl)
    );

    if (!res.ok || !hasInstruction) {
      const meta = (parsed as { meta?: { message?: string } })?.meta;
      return NextResponse.json({
        mode: "fallback",
        orderId,
        grossAmount,
        gatewayStatus: res.status,
        gatewayMessage:
          meta?.message ||
          "Payment gateway belum mengembalikan instruksi pembayaran",
        paymentUrl: fallbackUrl,
      });
    }

    return NextResponse.json({
      mode: "komerce",
      provider: "payment",
      method,
      orderId,
      grossAmount,
      paymentId: info.paymentId,
      qrString: info.qrString,
      vaNumber: info.vaNumber,
      bankCode: info.bankCode || (method === "va" ? bankCode : ""),
      expiresAt: info.expiresAt,
      paymentPageUrl: info.paymentPageUrl,
      createdAt: Date.now(),
    });
  } catch {
    return NextResponse.json(
      { error: "Terjadi kesalahan saat memproses payment gateway" },
      { status: 500 }
    );
  }
}
