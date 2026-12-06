import { db } from "@/lib/supabase-admin";
import { statusPayment, statusQrisly } from "@/lib/payments";

export async function GET(_: Request, { params }: { params: Promise<{ orderId: string }> }) {
  try {
    const { orderId } = await params;
    const { data: order } = await db.from("orders").select("*").eq("id", orderId).single();
    if (!order) return Response.json({ error: "not found" }, { status: 404 });
    if (order.status !== "pending" || !order.external_id) {
      return Response.json({ status: order.status });
    }

    let raw: string | undefined;
    if (order.provider === "qrisly") {
      raw = (await statusQrisly(order.external_id)).data?.payment_status; // unpaid|paid|expired|cancelled
    } else {
      const r = await statusPayment(order.external_id);
      raw = r.data?.status ?? r.status; // PENDING|PAID|EXPIRED
    }

    const map: Record<string, string> = {
      paid: "paid", PAID: "paid",
      expired: "expired", EXPIRED: "expired",
      cancelled: "cancelled",
    };
    const status = (raw && map[raw]) || "pending";

    if (status !== "pending") {
      await db
        .from("orders")
        .update({ status, ...(status === "paid" && { paid_at: new Date().toISOString() }) })
        .eq("id", orderId);
    }
    return Response.json({ status });
  } catch (e: any) {
    return Response.json({ error: e.message }, { status: 500 });
  }
}