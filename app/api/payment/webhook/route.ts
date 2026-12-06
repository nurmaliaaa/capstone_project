import crypto from "crypto";
import { db } from "@/lib/supabase-admin";

export async function POST(req: Request) {
  const raw = await req.text(); // wajib raw body
  const received = req.headers.get("x-callback-api-key") ?? "";
  const secret = process.env.KOMERCE_CALLBACK_SECRET!;

  const hex = crypto.createHmac("sha256", secret).update(raw).digest("hex");
  const b64 = crypto.createHmac("sha256", secret).update(raw).digest("base64");

  // Format signature (hex/base64) harus dicocokkan dengan halaman callback-handling di docs
  const safeEq = (a: string, b: string) =>
    a.length === b.length && crypto.timingSafeEqual(Buffer.from(a), Buffer.from(b));
  if (!safeEq(received, hex) && !safeEq(received, b64)) {
    return new Response("invalid signature", { status: 401 });
  }

  const p = JSON.parse(raw);
  console.log("Payment callback:", raw); // cek struktur payload, lalu sesuaikan di bawah

  const orderId = p.order_id ?? p.data?.order_id;
  const s = String(p.status ?? p.data?.status ?? "").toUpperCase();
  const status = s === "PAID" ? "paid" : s === "EXPIRED" ? "expired" : null;

  if (orderId && status) {
    await db
      .from("orders")
      .update({ status, ...(status === "paid" && { paid_at: new Date().toISOString() }) })
      .eq("id", orderId);
  }
  return new Response("ok");
}