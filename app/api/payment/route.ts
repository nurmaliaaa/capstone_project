import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";

function getSupabaseClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key =
    process.env.SUPABASE_SERVICE_ROLE_KEY ||
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  if (!url || !key) {
    return null;
  }

  return createClient(url, key, {
    auth: { persistSession: false },
  });
}

export async function GET(req: NextRequest) {
  try {
    const supabase = getSupabaseClient();
    if (!supabase) {
      return NextResponse.json(
        { error: "Konfigurasi Supabase belum lengkap di .env.local" },
        { status: 500 }
      );
    }

    const orderCode = (req.nextUrl.searchParams.get("order_code") || "").trim();

    let query = supabase
      .from("payments")
      .select("*")
      .order("created_at", { ascending: false });

    if (orderCode) {
      query = query.eq("order_code", orderCode);
    }

    const { data, error } = await query;

    if (error) {
      return NextResponse.json(
        { error: error.message || "Gagal mengambil data pembayaran" },
        { status: 500 }
      );
    }

    return NextResponse.json({ data: data || [] });
  } catch {
    return NextResponse.json(
      { error: "Terjadi kesalahan saat memuat data pembayaran" },
      { status: 500 }
    );
  }
}

export async function PATCH(req: NextRequest) {
  try {
    const supabase = getSupabaseClient();
    if (!supabase) {
      return NextResponse.json(
        { error: "Konfigurasi Supabase belum lengkap di .env.local" },
        { status: 500 }
      );
    }

    const body = await req.json();
    const paymentId = String(body.id || "").trim();
    const orderId = String(body.order_id || "").trim();
    const paymentStatus = String(body.payment_status || "Lunas").trim();
    const note = typeof body.note === "string" ? body.note.trim() : undefined;

    if (!paymentId && !orderId) {
      return NextResponse.json(
        { error: "Wajib menyertakan id pembayaran atau order_id" },
        { status: 400 }
      );
    }

    const updatePayload: Record<string, unknown> = {
      payment_status: paymentStatus,
    };

    if (note !== undefined) {
      updatePayload.note = note;
    }

    const filterColumn = paymentId ? "id" : "order_id";
    const filterValue = paymentId || orderId;

    const { data, error } = await supabase
      .from("payments")
      .update(updatePayload)
      .eq(filterColumn, filterValue)
      .select()
      .maybeSingle();

    if (error) {
      return NextResponse.json(
        { error: error.message || "Gagal memperbarui status pembayaran" },
        { status: 500 }
      );
    }

    const targetOrderId = orderId || (data?.order_id ? String(data.order_id) : "");
    if (targetOrderId) {
      const isPaid =
        paymentStatus.toLowerCase() === "lunas" ||
        paymentStatus.toLowerCase() === "paid" ||
        paymentStatus.toLowerCase() === "settlement";

      await supabase
        .from("orders")
        .update({
          payment_status: paymentStatus,
          status: isPaid ? "processing" : "pending",
          status_subtext: isPaid
            ? "Pembayaran terverifikasi, pesanan sedang dikemas"
            : "Menunggu penyelesaian pembayaran",
        })
        .eq("id", targetOrderId);
    }

    return NextResponse.json({ ok: true, data });
  } catch {
    return NextResponse.json(
      { error: "Terjadi kesalahan saat memperbarui pembayaran" },
      { status: 500 }
    );
  }
}