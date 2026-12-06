import { komerce } from "@/lib/komerce";

// Jalur 1: Payment API (VA & QRIS)
export function createViaPayment(o: {
  orderId: string;
  amount: number;
  channelCode?: string;
  items?: unknown[];
}) {
  return komerce("/api/v1/user/payment/create", {
    method: "POST",
    body: JSON.stringify({
      order_id: o.orderId,
      amount: o.amount,
      ...(o.channelCode && { channel_code: o.channelCode }), // hanya untuk VA
      items: o.items,
      callback_url: `${process.env.NEXT_PUBLIC_APP_URL}/api/payment/webhook`,
      callback_api_key: process.env.KOMERCE_CALLBACK_SECRET,
    }),
  });
}

// Jalur 2: QRISLY
export function createViaQrisly(amount: number) {
  return komerce("/api/v1/qrisly/generate-qris", {
    method: "POST",
    body: JSON.stringify({
      qris_id: Number(process.env.QRISLY_QRIS_ID),
      amount,
      output_type: "string",
      unique_amount: true,
    }),
  });
}

export const statusPayment = (id: string) => komerce(`/api/v1/user/payment/status/${id}`);
export const statusQrisly = (id: string) => komerce(`/api/v1/qrisly/payment-status/${id}`);