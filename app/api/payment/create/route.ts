import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";

// Dipanggil oleh checkout: POST /api/payment/create
// Body: { orderId, grossAmount, customerName, customerEmail, paymentMethod }

function getSupabaseAdmin() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) return null;
  return createClient(url, key, { auth: { persistSession: false } });
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const orderId = String(body.orderId || "").trim(); // contoh: LS-2026-1234
    let grossAmount = Math.round(Number(body.grossAmount || 0));
    const customerName = String(body.customerName || "Member Levana").trim();
    const customerEmail = String(
      body.customerEmail || "member@levanastudio.id"
    ).trim();
    const paymentMethod = String(body.paymentMethod || "qris").trim();

    if (!orderId || grossAmount <= 0) {
      return NextResponse.json(
        { error: "orderId dan grossAmount wajib valid" },
        { status: 400 }
      );
    }

    // Jangan percaya nominal dari browser: ambil total asli dari tabel orders.
    // Di database, order_code disimpan dengan awalan "#" (contoh: #LS-2026-1234).
    const supabase = getSupabaseAdmin();
    if (supabase) {
      const { data: order, error: orderError } = await supabase
        .from("orders")
        .select("order_code, total_amount")
        .eq("order_code", `#${orderId}`)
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

    const paymentApiKey =
      process.env.KOMERCE_PAYMENT_API_KEY || process.env.QRIS_PAYMENT_API_KEY;
    const createUrl =
      process.env.KOMERCE_PAYMENT_CREATE_URL ||
      "https://api-sandbox.collaborator.komerce.id/payment/api/v1/create";

    // Tanpa API key: mode simulasi, user diarahkan ke halaman pesanan.
    if (!paymentApiKey) {
      return NextResponse.json({
        mode: "simulation",
        orderId,
        grossAmount,
        paymentUrl: fallbackUrl,
      });
    }

    const res = await fetch(createUrl, {
      method: "POST",
      headers: {
        key: paymentApiKey,
        Authorization: `Bearer ${paymentApiKey}`,
        "Content-Type": "application/json",
        Accept: "application/json",
      },
      body: JSON.stringify({
        order_id: orderId,
        gross_amount: grossAmount,
        payment_method: paymentMethod,
        customer_name: customerName,
        customer_email: customerEmail,
      }),
      cache: "no-store",
    });

    const rawText = await res.text();
    let parsed: Record<string, unknown> = {};
    try {
      parsed = rawText ? (JSON.parse(rawText) as Record<string, unknown>) : {};
    } catch {
      parsed = {};
    }

    const dataObj =
      parsed.data && typeof parsed.data === "object"
        ? (parsed.data as Record<string, unknown>)
        : parsed;

    const redirectUrl =
      typeof dataObj.payment_url === "string"
        ? dataObj.payment_url
        : typeof dataObj.redirect_url === "string"
        ? dataObj.redirect_url
        : typeof dataObj.invoice_url === "string"
        ? dataObj.invoice_url
        : typeof dataObj.url === "string"
        ? dataObj.url
        : null;

    if (!res.ok) {
      return NextResponse.json({
        mode: "fallback",
        orderId,
        grossAmount,
        gatewayStatus: res.status,
        gatewayMessage:
          typeof parsed.message === "string"
            ? parsed.message
            : "Respons payment API belum mengembalikan URL transaksi",
        paymentUrl: fallbackUrl,
      });
    }

    return NextResponse.json({
      mode: "komerce-payment",
      orderId,
      grossAmount,
      redirectUrl,
      paymentUrl: redirectUrl || fallbackUrl,
      raw: dataObj,
    });
  } catch {
    return NextResponse.json(
      { error: "Terjadi kesalahan saat memproses payment gateway" },
      { status: 500 }
    );
  }
}
