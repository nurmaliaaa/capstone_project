import { db } from "@/lib/supabase-admin";
import { createViaPayment, createViaQrisly } from "@/lib/payments";

export async function POST(req: Request) {
  try {
    const { orderId, method, channelCode } = await req.json();
    // method: "va" | "qris" | "qrisly"

    if (!["va", "qris", "qrisly"].includes(method)) {
      return Response.json({ error: "Metode tidak valid" }, { status: 400 });
    }

    // Nominal selalu dari database, bukan dari client
    const { data: order } = await db.from("orders").select("*").eq("id", orderId).single();
    if (!order) return Response.json({ error: "Order tidak ditemukan" }, { status: 404 });

    // Cegah double-generate (tidak ada idempotency key; QRISLY menarik Rp100 per generate)
    if (order.external_id && order.status === "pending") return Response.json(order);

    let update: Record<string, any>;

    if (method === "qrisly") {
      const r = await createViaQrisly(order.total);
      update = {
        provider: "qrisly",
        method,
        external_id: String(r.data.history_id),
        qris_string: r.data.qris_string,
        pay_amount: r.data.final_amount,
        expires_at: r.data.expiry_time,
      };
    } else {
      const r = await createViaPayment({
        orderId: String(orderId),
        amount: order.total,
        channelCode: method === "va" ? channelCode : undefined,
      });
      console.log("Payment create response:", JSON.stringify(r)); // cek bentuk respons, lalu petakan field
      update = {
        provider: "payment",
        method,
        external_id: String(r.data?.payment_id ?? r.data?.id ?? ""),
        va_number: r.data?.va_number ?? null,
        qris_string: r.data?.qr_string ?? r.data?.qris_string ?? null,
        pay_amount: order.total,
        expires_at: r.data?.expired_at ?? null,
      };
    }

    const { data, error } = await db.from("orders").update(update).eq("id", orderId).select().single();
    if (error) throw new Error(error.message);
    return Response.json(data);
  } catch (e: any) {
    return Response.json({ error: e.message }, { status: 500 });
  }
}