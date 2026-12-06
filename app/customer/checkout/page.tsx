"use client";

import React, { Suspense, useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { supabase } from "@/lib/supabase";
import ShippingEstimator, {
  ShippingRateOption,
} from "@/components/ShippingEstimator";
import {
  ChevronDown,
  User,
  ClipboardList,
  LogOut,
  ShoppingBag,
  Search,
  MapPin,
  Mail,
  MessageCircle,
  Check,
  Tag,
  ArrowRight,
  Lock,
  QrCode,
} from "lucide-react";

type CheckoutItem = {
  id: string;
  menuId?: string | null;
  name: string;
  variant: string;
  specText: string;
  price: number;
  quantity: number;
  imageUrl: string;
  tagLabel?: string;
};

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

function isValidUuid(val: unknown): val is string {
  return typeof val === "string" && UUID_REGEX.test(val.trim());
}

const MAX_LOCAL_ORDERS = 12;

function formatRupiah(amount: number) {
  return `Rp ${Number(amount || 0).toLocaleString("id-ID")}`;
}

function sanitizeImageForStorage(img: unknown): string {
  if (typeof img !== "string") return "";
  if (img.startsWith("data:image/")) return "";
  return img;
}

function sanitizeOrderRecord(
  record: Record<string, unknown>
): Record<string, unknown> {
  const rawItems = Array.isArray(record.items) ? record.items : [];
  const cleanItems = rawItems.map((entry) => {
    if (!entry || typeof entry !== "object") return entry;
    const item = entry as Record<string, unknown>;
    return {
      ...item,
      imageUrl: sanitizeImageForStorage(item.imageUrl),
      image_url: sanitizeImageForStorage(item.image_url),
    };
  });

  return {
    ...record,
    imageUrl: sanitizeImageForStorage(record.imageUrl),
    image_url: sanitizeImageForStorage(record.image_url),
    item_image: sanitizeImageForStorage(record.item_image),
    items: cleanItems,
  };
}

function saveOrdersSafelyToStorage(
  ordersKey: string,
  newOrderRecord: Record<string, unknown>,
  existingList: unknown[]
) {
  if (typeof window === "undefined") return;

  const cleanNew = sanitizeOrderRecord(newOrderRecord);
  const cleanExisting = existingList
    .filter(
      (item): item is Record<string, unknown> =>
        Boolean(item) && typeof item === "object"
    )
    .filter(
      (existing) =>
        String(existing.order_code || "") !== String(cleanNew.order_code || "")
    )
    .map(sanitizeOrderRecord);

  const candidateLengths = [MAX_LOCAL_ORDERS, 5, 2, 1];

  for (const maxLen of candidateLengths) {
    try {
      const nextList = [
        cleanNew,
        ...cleanExisting.slice(0, Math.max(0, maxLen - 1)),
      ];
      window.localStorage.setItem(ordersKey, JSON.stringify(nextList));
      return;
    } catch {
      // Coba kurangi jumlah riwayat order jika kuota masih penuh
    }
  }

  try {
    window.localStorage.removeItem(ordersKey);
    window.localStorage.setItem(ordersKey, JSON.stringify([cleanNew]));
  } catch {
    // Jika kuota browser benar-benar penuh, biarkan data tetap tersimpan di Supabase
  }
}

function mergeCheckoutItems(rawItems: Record<string, unknown>[]): CheckoutItem[] {
  const merged = new Map<string, CheckoutItem>();

  rawItems.forEach((raw, index) => {
    const rawMenuId = isValidUuid(raw.menu_id)
      ? String(raw.menu_id)
      : isValidUuid(raw.product_id)
      ? String(raw.product_id)
      : isValidUuid(raw.id)
      ? String(raw.id)
      : null;

    const id = String(
      raw.id || raw.product_id || raw.menu_id || `item-${index}`
    );
    const variant = String(
      raw.variant || raw.shade_name || raw.shade || "BURGUNDY ELEGAN"
    );
    const mergeKey = `${rawMenuId || id}::${variant}`;
    const qty = Math.max(1, Number(raw.quantity || raw.qty || 1));
    const price = Number(raw.price ?? 119000);
    const name = String(raw.name || "Mini Pashmina — Burgundy Elegan");
    const specText = String(raw.spec || "Dimensi 160 × 65 cm");
    const imageUrl = String(
      raw.imageUrl || raw.image_url || "/images/product-burgundy.png"
    );
    const tagLabel = raw.tagLabel ? String(raw.tagLabel) : undefined;

    const existing = merged.get(mergeKey);
    if (existing) {
      existing.quantity += qty;
      if (!existing.menuId && rawMenuId) {
        existing.menuId = rawMenuId;
      }
    } else {
      merged.set(mergeKey, {
        id,
        menuId: rawMenuId,
        name,
        variant,
        specText,
        price,
        quantity: qty,
        imageUrl,
        tagLabel,
      });
    }
  });

  return Array.from(merged.values());
}

async function resolveOrCreateCustomerId(params: {
  authUserId: string;
  fullName: string;
  email: string;
  phone: string;
  address: string;
  city: string;
  orderTotal: number;
}): Promise<{ customerId: string | null; errorText: string | null }> {
  const { authUserId, fullName, email, phone, address, city, orderTotal } =
    params;

  const { data: byId } = await supabase
    .from("customers")
    .select("id, total_spent, success_orders_count")
    .eq("id", authUserId)
    .maybeSingle();

  if (byId?.id && isValidUuid(byId.id)) {
    await supabase
      .from("customers")
      .update({
        full_name: fullName.trim(),
        email: email.trim() || null,
        phone: phone.trim() || "-",
        address: address.trim(),
        city: city.trim(),
        total_spent: Number(byId.total_spent || 0) + Number(orderTotal),
        success_orders_count: Number(byId.success_orders_count || 0) + 1,
      })
      .eq("id", byId.id);

    return { customerId: String(byId.id), errorText: null };
  }

  if (email.trim()) {
    const { data: byEmail } = await supabase
      .from("customers")
      .select("id, total_spent, success_orders_count")
      .eq("email", email.trim())
      .maybeSingle();

    if (byEmail?.id && isValidUuid(byEmail.id)) {
      await supabase
        .from("customers")
        .update({
          full_name: fullName.trim(),
          phone: phone.trim() || "-",
          address: address.trim(),
          city: city.trim(),
          total_spent: Number(byEmail.total_spent || 0) + Number(orderTotal),
          success_orders_count: Number(byEmail.success_orders_count || 0) + 1,
        })
        .eq("id", byEmail.id);

      return { customerId: String(byEmail.id), errorText: null };
    }
  }

  const customerCode = `CUST-${Date.now().toString().slice(-6)}-${Math.floor(
    10 + Math.random() * 89
  )}`;

  const statusCandidates = ["Aktif", "Active", "aktif", "active"];
  let lastErrorText = "Tidak dapat membuat data pada tabel customers.";

  for (const candidateStatus of statusCandidates) {
    const { data: insertedCustomer, error: insertErr } = await supabase
      .from("customers")
      .insert({
        customer_code: customerCode,
        full_name: fullName.trim(),
        email: email.trim() || null,
        phone: phone.trim() || "-",
        city: city.trim(),
        address: address.trim(),
        total_spent: Number(orderTotal),
        success_orders_count: 1,
        status: candidateStatus,
        is_verified: true,
      })
      .select("id")
      .maybeSingle();

    if (insertedCustomer?.id && isValidUuid(insertedCustomer.id)) {
      return { customerId: String(insertedCustomer.id), errorText: null };
    }

    if (insertErr?.message) {
      lastErrorText = insertErr.message;
      if (!insertErr.message.includes("customers_status_check")) {
        break;
      }
    }
  }

  return { customerId: null, errorText: lastErrorText };
}

function CheckoutPageInner(): React.JSX.Element {
  const router = useRouter();
  const searchParams = useSearchParams();
  const queryProductId = searchParams?.get("product") || "";
  const queryShade = searchParams?.get("shade") || "BURGUNDY ELEGAN";
  const queryQty = Math.max(1, Number(searchParams?.get("qty") || 1));

  const [loading, setLoading] = useState<boolean>(true);
  const [userId, setUserId] = useState<string>("");
  const [fullName, setFullName] = useState<string>("Member Levana");
  const [email, setEmail] = useState<string>("");
  const [avatarUrl, setAvatarUrl] = useState<string>("");
  const [menuOpen, setMenuOpen] = useState<boolean>(false);
  const profileRef = useRef<HTMLDivElement | null>(null);

  const [contactEmail, setContactEmail] = useState<string>("");
  const [sendWhatsappUpdates, setSendWhatsappUpdates] = useState<boolean>(true);

  const [recipientName, setRecipientName] = useState<string>("");
  const [recipientPhone, setRecipientPhone] = useState<string>("");
  const [shippingAddress, setShippingAddress] = useState<string>("");
  const [cityProvince, setCityProvince] = useState<string>(
    "Kota Depok, Jawa Barat"
  );
  const [postalCode, setPostalCode] = useState<string>("16424");
  const [courierNote, setCourierNote] = useState<string>("");

  const [selectedShipping, setSelectedShipping] =
    useState<ShippingRateOption | null>(null);
  const [paymentMethodId, setPaymentMethodId] = useState<string>("qris");
  const [vaBank, setVaBank] = useState<string>("BCA");

  const [items, setItems] = useState<CheckoutItem[]>([]);
  const [voucherCode, setVoucherCode] = useState<string>("HELLOMINI");
  const [voucherActive, setVoucherActive] = useState<boolean>(true);
  const [submitting, setSubmitting] = useState<boolean>(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleSelectShipping = useCallback((rate: ShippingRateOption | null) => {
    setSelectedShipping(rate);
  }, []);

  useEffect(() => {
    function handleOutsideClick(e: MouseEvent) {
      if (profileRef.current && !profileRef.current.contains(e.target as Node)) {
        setMenuOpen(false);
      }
    }
    document.addEventListener("mousedown", handleOutsideClick);
    return () => document.removeEventListener("mousedown", handleOutsideClick);
  }, []);

  useEffect(() => {
    let active = true;

    async function loadCheckoutData() {
      const { data: sessionData } = await supabase.auth.getSession();
      const authUser = sessionData?.session?.user;

      if (!authUser) {
        router.replace("/auth");
        return;
      }

      if (!active) return;
      setUserId(authUser.id);

      const { data: profileRow } = await supabase
        .from("profiles")
        .select("name, email, phone, avatar_url, role")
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

      if (active) {
        setFullName(resolvedName);
        setEmail(resolvedEmail);
        setContactEmail(resolvedEmail);
        setRecipientName(resolvedName);
        setRecipientPhone(String(profileRow?.phone || meta.phone || ""));
        setShippingAddress(String(meta.address || ""));
        if (profileRow?.avatar_url || meta.avatar_url) {
          setAvatarUrl(String(profileRow?.avatar_url || meta.avatar_url));
        }
      }

      const collectedRaw: Record<string, unknown>[] = [];

      if (queryProductId) {
        const { data: menuRow } = await supabase
          .from("menus")
          .select("*")
          .eq("id", queryProductId)
          .maybeSingle();

        const resolvedImg =
          Array.isArray(menuRow?.images) && menuRow.images.length > 0
            ? String(menuRow.images[0])
            : menuRow?.image_url
            ? String(menuRow.image_url)
            : "/images/product-burgundy.png";

        collectedRaw.push({
          id: String(menuRow?.id || queryProductId),
          menu_id: isValidUuid(menuRow?.id)
            ? String(menuRow?.id)
            : isValidUuid(queryProductId)
            ? queryProductId
            : null,
          name: String(menuRow?.name || "Mini Pashmina — Burgundy Elegan"),
          variant: queryShade,
          price: Number(menuRow?.price ?? 119000),
          quantity: queryQty,
          imageUrl: resolvedImg,
          tagLabel: "Dipilih langsung",
        });
      }

      if (typeof window !== "undefined") {
        const fallbackRaw = window.localStorage.getItem("levana_fallback_cart");
        if (fallbackRaw) {
          try {
            const parsed = JSON.parse(fallbackRaw);
            if (Array.isArray(parsed)) {
              for (const row of parsed) {
                collectedRaw.push(row as Record<string, unknown>);
              }
            }
          } catch {
            // abaikan format tidak valid
          }
        }
      }

      const { data: cartRow } = await supabase
        .from("carts")
        .select("id")
        .eq("user_id", authUser.id)
        .maybeSingle();

      if (cartRow?.id) {
        const { data: dbItems } = await supabase
          .from("cart_items")
          .select("id, menu_id, quantity")
          .eq("cart_id", cartRow.id);

        if (Array.isArray(dbItems) && dbItems.length > 0) {
          for (const dbRow of dbItems) {
            collectedRaw.push({
              id: String(dbRow.menu_id || dbRow.id),
              menu_id: dbRow.menu_id ? String(dbRow.menu_id) : null,
              quantity: Number(dbRow.quantity || 1),
            });
          }
        }
      }

      const merged = mergeCheckoutItems(collectedRaw);

      if (active) {
        setItems(
          merged.length > 0
            ? merged
            : [
                {
                  id: "burgundy-elegan",
                  menuId: null,
                  name: "Mini Pashmina — Burgundy Elegan",
                  variant: "BURGUNDY ELEGAN",
                  specText: "Dimensi 160 × 65 cm",
                  price: 119000,
                  quantity: 1,
                  imageUrl: "/images/product-burgundy.png",
                  tagLabel: "Varian utama",
                },
                {
                  id: "mawar-dusty",
                  menuId: null,
                  name: "Mini Pashmina — Dusty Rose",
                  variant: "DUSTY ROSE",
                  specText: "Dimensi 160 × 65 cm",
                  price: 119000,
                  quantity: 1,
                  imageUrl: "/images/product-mawar.png",
                  tagLabel: "Varian Populer",
                },
              ]
        );
        setLoading(false);
      }
    }

    loadCheckoutData();
    return () => {
      active = false;
    };
  }, [queryProductId, queryQty, queryShade, router]);

  const activeCourierName = selectedShipping
    ? `${selectedShipping.code.toUpperCase()} — ${selectedShipping.service}`
    : "Belum dipilih";
  const activeCourierService = selectedShipping?.service || "REG";
  const activeCourierEta = selectedShipping?.etd
    ? `Estimasi ${selectedShipping.etd} hari kerja • Dari Studio Jakarta Selatan`
    : "Estimasi 2–3 hari kerja • Dari Studio Jakarta Selatan";
  const shippingCost = selectedShipping?.cost ?? 0;

  const paymentLabelMap: Record<string, string> = {
    qris: "QRIS Dinamis",
    va: "Transfer Virtual Account",
    card: "Kartu Debit / Kredit Online",
  };

  const paymentChannelMap: Record<string, string> = {
    qris: "QRIS • GoPay / OVO / ShopeePay / DANA / BCA / Mandiri",
    va: "Virtual Account • BCA / Mandiri / BNI / BRI / Permata",
    card: "Kartu Debit / Kredit • Visa / Mastercard / JCB (3D Secure)",
  };

  const totalQty = items.reduce((sum, item) => sum + item.quantity, 0);
  const subtotal = items.reduce(
    (sum, item) => sum + item.price * item.quantity,
    0
  );
  const discountAmount = voucherActive ? Math.round(subtotal * 0.1) : 0;
  const serviceFee = 1000;
  const totalPayment = Math.max(
    0,
    subtotal - discountAmount + shippingCost + serviceFee
  );

  const handleApplyVoucher = () => {
    const clean = voucherCode.trim().toUpperCase();
    if (clean === "HELLOMINI" || clean === "LEVANA10") {
      setVoucherCode(clean);
      setVoucherActive(true);
      setErrorMsg(null);
    } else {
      setVoucherActive(false);
      setErrorMsg(
        "Kupon tidak berlaku. Gunakan kode HELLOMINI untuk diskon 10%."
      );
    }
  };

  const handlePayNow = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    const { data: sessionData } = await supabase.auth.getSession();
    const activeAuthId = sessionData?.session?.user?.id || userId;

    if (!activeAuthId || !isValidUuid(activeAuthId)) {
      setErrorMsg(
        "Sesi login belum valid. Silakan login ulang terlebih dahulu."
      );
      return;
    }

    if (!contactEmail.trim()) {
      setErrorMsg(
        "Mohon isi alamat email aktif untuk pengiriman nota digital."
      );
      return;
    }

    if (!recipientName.trim() || !shippingAddress.trim()) {
      setErrorMsg("Mohon lengkapi nama penerima dan alamat pengiriman.");
      return;
    }

    if (!selectedShipping) {
      setErrorMsg(
        "Mohon pilih tujuan dan layanan kurir RajaOngkir terlebih dahulu."
      );
      return;
    }

    setSubmitting(true);

    const fullAddress = `${shippingAddress.trim()}, ${cityProvince.trim()} ${postalCode.trim()}`.trim();

    const { customerId, errorText: customerErr } =
      await resolveOrCreateCustomerId({
        authUserId: activeAuthId,
        fullName: recipientName.trim(),
        email: contactEmail.trim(),
        phone: recipientPhone.trim() || "-",
        address: fullAddress,
        city: cityProvince.trim(),
        orderTotal: totalPayment,
      });

    if (!customerId) {
      setErrorMsg(
        `Gagal menyiapkan data customer: ${
          customerErr || "customer_id tidak ditemukan"
        }`
      );
      setSubmitting(false);
      return;
    }

    const randomNum = Math.floor(1000 + Math.random() * 9000);
    const orderNumber = `LS-2026-${randomNum}`;
    const orderCode = `#${orderNumber}`;
    const trxCode = `TRX-${randomNum}-${Date.now().toString().slice(-4)}`;
    const paymentMethodText =
      paymentLabelMap[paymentMethodId] || paymentLabelMap.qris;
    const channelDetailText =
      paymentChannelMap[paymentMethodId] || paymentChannelMap.qris;
    const cleanItemsForStorage = sanitizeOrderRecord({
      items,
    }).items as CheckoutItem[];

    const primaryItem = cleanItemsForStorage[0];
    const itemTitleSummary =
      cleanItemsForStorage.length > 1
        ? `${primaryItem?.name || "Mini Pashmina Micro-Modal"} +${
            cleanItemsForStorage.length - 1
          } item`
        : primaryItem?.name || "Mini Pashmina Micro-Modal";

    const itemMetaSummary =
      cleanItemsForStorage
        .map((it) => `${it.variant} (${it.quantity} pcs)`)
        .join(" • ") || `${totalQty} pcs • Micro-Modal`;

    const cleanPrimaryImage = sanitizeImageForStorage(
      primaryItem?.imageUrl || ""
    );

    const { data: insertedOrder, error: orderInsertError } = await supabase
      .from("orders")
      .insert({
        order_code: orderCode,
        customer_id: customerId,
        user_id: activeAuthId,
        customer_name: recipientName.trim(),
        customer_phone: recipientPhone.trim() || "-",
        customer_email: contactEmail.trim(),
        customer_note: courierNote.trim(),
        city: cityProvince.trim(),
        shipping_address: fullAddress,
        item_title: itemTitleSummary,
        item_meta: itemMetaSummary,
        item_image: cleanPrimaryImage || null,
        service_type: activeCourierService,
        courier_name: activeCourierName,
        courier: activeCourierName,
        courier_eta: activeCourierEta,
        shipping_eta: activeCourierEta,
        subtotal: Number(subtotal),
        shipping_cost: Number(shippingCost),
        total_amount: Number(totalPayment),
        payment_method: paymentMethodText,
        payment_status: "Menunggu Pembayaran",
        status: "pending",
        status_subtext: "Menunggu penyelesaian pembayaran di payment gateway",
        refund_status: "none",
      })
      .select("id, created_at")
      .maybeSingle();

    if (orderInsertError || !insertedOrder?.id) {
      setErrorMsg(
        `Gagal menyimpan ke tabel orders: ${
          orderInsertError?.message || "ID pesanan tidak dikembalikan database"
        }`
      );
      setSubmitting(false);
      return;
    }

    const resolvedOrderId = String(insertedOrder.id);

    if (cleanItemsForStorage.length > 0) {
      await supabase.from("order_items").insert(
        cleanItemsForStorage.map((it) => ({
          order_id: insertedOrder.id,
          menu_id: isValidUuid(it.menuId) ? it.menuId : null,
          product_name: it.name,
          variant_name: it.variant,
          sku: it.id.slice(0, 24),
          price: Number(it.price),
          quantity: Number(it.quantity),
          subtotal: Number(it.price * it.quantity),
        }))
      );
    }

    await supabase.from("payments").insert({
      trx_code: trxCode,
      order_id: insertedOrder.id,
      order_code: orderCode,
      customer_name: recipientName.trim(),
      customer_meta: `${contactEmail.trim()} • ${
        recipientPhone.trim() || "-"
      }`,
      payment_method: paymentMethodText,
      channel_detail: channelDetailText,
      amount: Number(totalPayment),
      admin_fee: 0,
      net_amount: Number(totalPayment),
      payment_status: "Menunggu Pembayaran",
      note: voucherActive
        ? `Voucher ${voucherCode.trim().toUpperCase()} (-${formatRupiah(
            discountAmount
          )}) • Biaya layanan ${formatRupiah(serviceFee)}`
        : `Biaya layanan ${formatRupiah(serviceFee)}`,
    });

    await supabase.from("shippings").insert({
      order_id: insertedOrder.id,
      courier: activeCourierName,
      service: activeCourierService,
      shipping_status: "Menunggu Pembayaran",
    });

    const newOrderRecord = {
      id: resolvedOrderId,
      user_id: activeAuthId,
      customer_id: customerId,
      customer_email: contactEmail.trim(),
      order_number: orderNumber,
      order_code: orderCode,
      invoice_number: `INV-${orderNumber}`,
      created_at: insertedOrder.created_at || new Date().toISOString(),
      status: "pending",
      status_badge: "MENUNGGU PEMBAYARAN",
      status_subtext: "Menunggu penyelesaian pembayaran di payment gateway",
      payment_status: "Menunggu Pembayaran",
      payment_method: paymentMethodText,
      courier: activeCourierName,
      courier_name: activeCourierName,
      service_type: activeCourierService,
      courier_eta: activeCourierEta,
      shipping_eta: activeCourierEta,
      contact_email: contactEmail.trim(),
      send_whatsapp_updates: sendWhatsappUpdates,
      customer_name: recipientName.trim(),
      recipient_name: recipientName.trim(),
      customer_phone: recipientPhone.trim() || "-",
      recipient_phone: recipientPhone.trim() || "-",
      city: cityProvince.trim(),
      customer_note: courierNote.trim(),
      shipping_address: fullAddress,
      courier_note: courierNote.trim(),
      item_title: itemTitleSummary,
      item_meta: itemMetaSummary,
      item_image: cleanPrimaryImage || "/images/product-burgundy.png",
      subtotal,
      shipping_cost: shippingCost,
      discount_amount: discountAmount,
      voucher_code: voucherActive ? voucherCode.trim().toUpperCase() : "",
      service_fee: serviceFee,
      total_amount: totalPayment,
      items: cleanItemsForStorage,
      db_synced: true,
    };

    if (typeof window !== "undefined") {
      const ordersKey = `levana_orders_${activeAuthId}`;
      const existingRaw = window.localStorage.getItem(ordersKey);
      let existingList: unknown[] = [];
      if (existingRaw) {
        try {
          const parsed = JSON.parse(existingRaw);
          if (Array.isArray(parsed)) existingList = parsed;
        } catch {
          existingList = [];
        }
      }

      saveOrdersSafelyToStorage(ordersKey, newOrderRecord, existingList);
      try {
        window.localStorage.removeItem("levana_fallback_cart");
      } catch {
        // abaikan jika gagal
      }
    }

    try {
      const payRes = await fetch("/api/payment/create", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          orderId: orderNumber,
          grossAmount: totalPayment,
          customerName: recipientName.trim(),
          customerEmail: contactEmail.trim(),
          customerPhone: recipientPhone.trim(),
          paymentMethod: paymentMethodId,
          bankCode: vaBank,
        }),
      });

      const payJson = await payRes.json();
      setSubmitting(false);

      // Payment gateway aktif: tampilkan QR / nomor VA di halaman bayar.
      if (payJson?.mode === "komerce" && payJson?.paymentId) {
        try {
          window.sessionStorage.setItem(
            `levana_pay_${orderNumber}`,
            JSON.stringify(payJson)
          );
        } catch {
          // abaikan jika penyimpanan sesi gagal
        }
        router.push(`/customer/pay/${encodeURIComponent(orderNumber)}`);
        return;
      }

      if (payJson?.redirectUrl) {
        window.location.href = payJson.redirectUrl;
        return;
      }

      router.push(
        payJson?.paymentUrl ||
          `/customer/orders?order=${encodeURIComponent(orderNumber)}`
      );
    } catch {
      setSubmitting(false);
      router.push(`/customer/orders?order=${encodeURIComponent(orderNumber)}`);
    }
  };

  const handleLogout = async () => {
    setMenuOpen(false);
    await supabase.auth.signOut();
    router.push("/auth");
    router.refresh();
  };

  const firstName =
    fullName.trim().split(/\s+/)[0] ||
    (email ? email.split("@")[0] : "Member");

  const initials =
    fullName
      .trim()
      .split(/\s+/)
      .slice(0, 2)
      .map((part) => part.charAt(0).toUpperCase())
      .join("") || "NI";

  return (
    <div className="min-h-screen bg-[#f7f1ea] text-[#241712]">
      <div className="bg-[#7a1212] px-4 py-1.5 text-center text-[10px] font-semibold tracking-wider text-[#fdf7f2] uppercase">
        PENGIRIMAN CEPAT SE-INDONESIA • DISKON 10% ORDER PERTAMA: KODE
        &lsquo;HELLOMINI&rsquo;
      </div>

      <header className="sticky top-0 z-30 border-b border-[#e8ddd0] bg-[#fbf7f2]/95 backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3 sm:px-6">
          <Link href="/customer/dashboard" className="leading-none">
            <span className="font-serif text-lg font-bold tracking-wide text-[#7a1212]">
              LEVANA
            </span>
            <span className="ml-1 text-[10px] font-semibold tracking-widest text-[#8c776b] uppercase">
              - STUDIO
            </span>
          </Link>

          <nav className="hidden items-center gap-6 text-[11px] font-semibold tracking-wider text-[#523f36] uppercase md:flex">
            <Link href="/customer/dashboard" className="hover:text-[#7a1212]">
              BERANDA
            </Link>
            <Link href="/shop" className="hover:text-[#7a1212]">
              BELANJA
            </Link>
            <Link href="/style" className="hover:text-[#7a1212]">
              INSPIRASI GAYA
            </Link>
            <Link href="/guide" className="hover:text-[#7a1212]">
              PANDUAN
            </Link>
            <Link href="/about" className="hover:text-[#7a1212]">
              TENTANG KAMI
            </Link>
          </nav>

          <div
            ref={profileRef}
            className="relative flex items-center gap-2.5 text-[#46342c]"
          >
            <Link
              href="/shop"
              aria-label="Cari produk"
              className="rounded-full p-1.5 hover:bg-[#efe5d8]"
            >
              <Search className="h-4 w-4 text-[#241712]" />
            </Link>

            <Link
              href="/customer/cart"
              aria-label="Keranjang belanja"
              className="relative rounded-full p-1.5 hover:bg-[#efe5d8]"
            >
              <ShoppingBag className="h-4 w-4 text-[#241712]" />
              <span className="absolute -top-0.5 -right-0.5 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-[#7a1212] px-1 text-[9px] font-bold text-white">
                {totalQty}
              </span>
            </Link>

            <button
              type="button"
              onClick={() => setMenuOpen((prev) => !prev)}
              aria-expanded={menuOpen}
              className="inline-flex items-center gap-2.5 rounded-full border border-[#dfd2c3] bg-white py-1 pr-3 pl-1.5 text-left transition hover:border-[#7a1212]"
            >
              {avatarUrl ? (
                <img
                  src={avatarUrl}
                  alt={fullName}
                  className="h-7 w-7 rounded-full object-cover"
                />
              ) : (
                <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#7a1212] text-[10px] font-bold tracking-wide text-white">
                  {initials}
                </span>
              )}
              <span className="hidden leading-tight sm:block">
                <span className="block text-[11px] font-bold text-[#241712]">
                  Hi, {firstName}
                </span>
                <span className="block text-[10px] text-[#8c776b]">
                  Member Levana
                </span>
              </span>
              <ChevronDown
                className={`h-3.5 w-3.5 text-[#523f36] transition-transform ${
                  menuOpen ? "rotate-180" : ""
                }`}
              />
            </button>

            {menuOpen && (
              <div className="absolute top-full right-0 z-40 mt-2 w-60 overflow-hidden rounded-2xl border border-[#e7dcd0] bg-white shadow-lg">
                <div className="border-b border-[#f0e6da] px-4 py-3">
                  <p className="truncate text-xs font-bold text-[#241712]">
                    {fullName}
                  </p>
                  <p className="mt-0.5 truncate text-[11px] text-[#8c776b]">
                    {email || "member@levanastudio.id"}
                  </p>
                </div>

                <div className="divide-y divide-[#f5ede3] text-xs">
                  <Link
                    href="/customer/profile"
                    onClick={() => setMenuOpen(false)}
                    className="flex items-center gap-3 px-4 py-2.5 text-[#3b2a22] transition hover:bg-[#fbf7f2]"
                  >
                    <User className="h-4 w-4 text-[#7a1212]" />
                    <span>Profil Saya</span>
                  </Link>

                  <Link
                    href="/customer/orders"
                    onClick={() => setMenuOpen(false)}
                    className="flex items-center gap-3 px-4 py-2.5 text-[#3b2a22] transition hover:bg-[#fbf7f2]"
                  >
                    <ClipboardList className="h-4 w-4 text-[#7a1212]" />
                    <span>Pesanan Saya</span>
                  </Link>

                  <button
                    type="button"
                    onClick={handleLogout}
                    className="flex w-full items-center gap-3 px-4 py-2.5 text-left font-semibold text-[#7a1212] transition hover:bg-[#fff8f8]"
                  >
                    <LogOut className="h-4 w-4 text-[#7a1212]" />
                    <span>Log Out</span>
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 py-6 pb-14 sm:px-6">
        <div className="text-[9px] font-bold tracking-wider text-[#8c776b] uppercase">
          <Link href="/customer/dashboard" className="hover:text-[#7a1212]">
            BERANDA
          </Link>
          <span className="mx-1.5">/</span>
          <Link href="/customer/cart" className="hover:text-[#7a1212]">
            KERANJANG
          </Link>
          <span className="mx-1.5">/</span>
          <span className="text-[#7a1212]">CHECKOUT</span>
        </div>

        <div className="mt-4 grid grid-cols-1 gap-3 rounded-2xl border border-[#e7dcd0] bg-white p-4 sm:grid-cols-3 sm:items-center">
          <div className="flex items-center gap-3">
            <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#e8f3ec] text-emerald-700">
              <Check className="h-3.5 w-3.5" />
            </span>
            <div className="leading-tight">
              <p className="text-[9px] font-bold tracking-wider text-emerald-700 uppercase">
                TAHAP 1
              </p>
              <p className="text-xs font-bold text-[#241712]">
                Keranjang Belanja
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#7a1212] text-xs font-bold text-white">
              2
            </span>
            <div className="leading-tight">
              <p className="text-[9px] font-bold tracking-wider text-[#7a1212] uppercase">
                SEDANG AKTIF
              </p>
              <p className="text-xs font-bold text-[#7a1212]">
                Pengiriman &amp; Pembayaran
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3 opacity-55">
            <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-[#dfd2c3] bg-[#fbf7f2] text-xs font-bold text-[#8c776b]">
              3
            </span>
            <div className="leading-tight">
              <p className="text-[9px] font-bold tracking-wider text-[#8c776b] uppercase">
                TAHAP 3
              </p>
              <p className="text-xs font-semibold text-[#6b584e]">
                Pesanan Saya &amp; Detail
              </p>
            </div>
          </div>
        </div>

        <div className="mt-6">
          <p className="text-[9px] font-bold tracking-widest text-[#7a1212] uppercase">
            PRESISI &amp; KEANGGUNAN HARIAN
          </p>
          <h1 className="mt-1 font-serif text-3xl font-bold text-[#241712]">
            Checkout Pembayaran
          </h1>
          <p className="mt-1 text-xs text-[#6b584e]">
            Lengkapi alamat pengiriman dan pilih metode pembayaran untuk
            menyelesaikan pesanan Mini Pashmina Micro-Modal Anda.
          </p>
        </div>

        {loading ? (
          <div className="mt-6 rounded-2xl border border-[#e7dcd0] bg-white p-10 text-center text-xs text-[#7c6a60]">
            Memuat data checkout...
          </div>
        ) : (
          <form
            onSubmit={handlePayNow}
            className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-12"
          >
            <div className="space-y-5 lg:col-span-7">
              <section className="rounded-2xl border border-[#e7dcd0] bg-white p-5">
                <div className="flex items-center justify-between gap-2 border-b border-[#f2e8dc] pb-3.5">
                  <div className="flex items-center gap-2.5">
                    <span className="flex h-6 w-6 items-center justify-center rounded-md bg-[#f9e7e7] text-[11px] font-bold text-[#7a1212]">
                      A
                    </span>
                    <h2 className="font-serif text-base font-bold text-[#241712]">
                      Informasi Kontak
                    </h2>
                  </div>
                  <span className="rounded bg-[#fbf7f2] px-2.5 py-1 text-[9px] font-bold tracking-wider text-[#8c776b] uppercase">
                    AKUN TERVERIFIKASI
                  </span>
                </div>

                <div className="mt-4">
                  <label className="block text-[9px] font-bold tracking-wider text-[#6b584e] uppercase">
                    ALAMAT EMAIL KAMPUS / PRIBADI
                  </label>
                  <div className="relative mt-1.5">
                    <input
                      type="email"
                      value={contactEmail}
                      onChange={(e) => setContactEmail(e.target.value)}
                      required
                      placeholder="nama@mahasiswa.upnvj.ac.id"
                      className="w-full rounded-xl border border-[#dfd2c3] bg-[#fbf7f2] py-2.5 pr-9 pl-3.5 text-xs text-[#241712] outline-none focus:border-[#7a1212]"
                    />
                    <Mail className="pointer-events-none absolute top-1/2 right-3 h-3.5 w-3.5 -translate-y-1/2 text-[#9c8a7e]" />
                  </div>
                </div>

                <label className="mt-3.5 flex cursor-pointer items-center gap-2.5 rounded-xl border border-[#f2e8dc] bg-[#fffdfb] px-3.5 py-2.5 text-[11px] text-[#3b2a22]">
                  <input
                    type="checkbox"
                    checked={sendWhatsappUpdates}
                    onChange={(e) => setSendWhatsappUpdates(e.target.checked)}
                    className="h-3.5 w-3.5 rounded accent-[#7a1212]"
                  />
                  <span className="flex-1">
                    Kirim nota digital, nomor resi otomatis &amp; update tracking
                    ke WhatsApp
                  </span>
                  <MessageCircle className="h-3.5 w-3.5 text-[#8c776b]" />
                </label>
              </section>

              <section className="rounded-2xl border border-[#e7dcd0] bg-white p-5">
                <div className="flex items-center justify-between gap-2 border-b border-[#f2e8dc] pb-3.5">
                  <div className="flex items-center gap-2.5">
                    <span className="flex h-6 w-6 items-center justify-center rounded-md bg-[#f9e7e7] text-[11px] font-bold text-[#7a1212]">
                      B
                    </span>
                    <h2 className="font-serif text-base font-bold text-[#241712]">
                      Alamat Pengiriman
                    </h2>
                  </div>
                  <Link
                    href="/customer/profile"
                    className="text-[9px] font-bold tracking-wider text-[#7a1212] uppercase hover:underline"
                  >
                    GANTI ALAMAT
                  </Link>
                </div>

                <div className="mt-4 grid grid-cols-1 gap-3.5 sm:grid-cols-2">
                  <div>
                    <label className="block text-[9px] font-bold tracking-wider text-[#6b584e] uppercase">
                      NAMA LENGKAP PENERIMA
                    </label>
                    <input
                      type="text"
                      value={recipientName}
                      onChange={(e) => setRecipientName(e.target.value)}
                      required
                      className="mt-1.5 w-full rounded-xl border border-[#dfd2c3] bg-[#fbf7f2] px-3.5 py-2.5 text-xs text-[#241712] outline-none focus:border-[#7a1212]"
                    />
                  </div>
                  <div>
                    <label className="block text-[9px] font-bold tracking-wider text-[#6b584e] uppercase">
                      NO. WHATSAPP AKTIF
                    </label>
                    <input
                      type="text"
                      value={recipientPhone}
                      onChange={(e) => setRecipientPhone(e.target.value)}
                      placeholder="0812-8900-1190"
                      className="mt-1.5 w-full rounded-xl border border-[#dfd2c3] bg-[#fbf7f2] px-3.5 py-2.5 text-xs text-[#241712] outline-none focus:border-[#7a1212]"
                    />
                  </div>
                </div>

                <div className="mt-3.5">
                  <label className="block text-[9px] font-bold tracking-wider text-[#6b584e] uppercase">
                    ALAMAT LENGKAP (KOSAN, GEDUNG, NO. KAMAR, JALAN)
                  </label>
                  <textarea
                    rows={2}
                    value={shippingAddress}
                    onChange={(e) => setShippingAddress(e.target.value)}
                    required
                    placeholder="Jalan, nomor rumah / kosan, RT/RW, kelurahan, kecamatan..."
                    className="mt-1.5 w-full rounded-xl border border-[#dfd2c3] bg-[#fbf7f2] px-3.5 py-2.5 text-xs text-[#241712] outline-none focus:border-[#7a1212]"
                  />
                </div>

                <div className="mt-3.5 grid grid-cols-1 gap-3.5 sm:grid-cols-3">
                  <div className="sm:col-span-2">
                    <label className="block text-[9px] font-bold tracking-wider text-[#6b584e] uppercase">
                      KOTA / KABUPATEN &amp; PROVINSI
                    </label>
                    <input
                      type="text"
                      value={cityProvince}
                      onChange={(e) => setCityProvince(e.target.value)}
                      className="mt-1.5 w-full rounded-xl border border-[#dfd2c3] bg-[#fbf7f2] px-3.5 py-2.5 text-xs text-[#241712] outline-none focus:border-[#7a1212]"
                    />
                  </div>
                  <div>
                    <label className="block text-[9px] font-bold tracking-wider text-[#6b584e] uppercase">
                      KODE POS
                    </label>
                    <input
                      type="text"
                      value={postalCode}
                      onChange={(e) => setPostalCode(e.target.value)}
                      className="mt-1.5 w-full rounded-xl border border-[#dfd2c3] bg-[#fbf7f2] px-3.5 py-2.5 text-xs text-[#241712] outline-none focus:border-[#7a1212]"
                    />
                  </div>
                </div>

                <div className="mt-3.5">
                  <label className="block text-[9px] font-bold tracking-wider text-[#6b584e] uppercase">
                    CATATAN KHUSUS UNTUK KURIR (OPSIONAL)
                  </label>
                  <div className="relative mt-1.5">
                    <input
                      type="text"
                      value={courierNote}
                      onChange={(e) => setCourierNote(e.target.value)}
                      placeholder="Titip di pos sekuriti / meja paket lobi jika sedang kelas kuliah"
                      className="w-full rounded-xl border border-[#dfd2c3] bg-[#fbf7f2] py-2.5 pr-9 pl-3.5 text-xs text-[#241712] outline-none focus:border-[#7a1212]"
                    />
                    <MapPin className="pointer-events-none absolute top-1/2 right-3 h-3.5 w-3.5 -translate-y-1/2 text-[#9c8a7e]" />
                  </div>
                </div>
              </section>

              <section className="rounded-2xl border border-[#e7dcd0] bg-white p-5">
                <div className="flex items-center justify-between gap-2 border-b border-[#f2e8dc] pb-3.5">
                  <div className="flex items-center gap-2.5">
                    <span className="flex h-6 w-6 items-center justify-center rounded-md bg-[#f9e7e7] text-[11px] font-bold text-[#7a1212]">
                      C
                    </span>
                    <h2 className="font-serif text-base font-bold text-[#241712]">
                      Opsi Pengiriman Cepat
                    </h2>
                  </div>
                  <span className="text-[9px] font-bold tracking-wider text-[#8c776b] uppercase">
                    RAJAONGKIR • TERBAYAR
                  </span>
                </div>

                <p className="mt-3 text-[11px] text-[#7c6a60]">
                  Pengiriman diproses hari yang sama dari Studio Jakarta
                  Selatan dengan taksiran ongkir RajaOngkir.
                </p>

                <div className="mt-3.5">
                  <ShippingEstimator
  totalItems={totalQty}
  selectShippingAction={handleSelectShipping}
/>
                </div>
              </section>

              <section className="rounded-2xl border border-[#e7dcd0] bg-white p-5">
                <div className="flex items-center justify-between gap-2 border-b border-[#f2e8dc] pb-3.5">
                  <div className="flex items-center gap-2.5">
                    <span className="flex h-6 w-6 items-center justify-center rounded-md bg-[#f9e7e7] text-[11px] font-bold text-[#7a1212]">
                      D
                    </span>
                    <h2 className="font-serif text-base font-bold text-[#241712]">
                      Metode Pembayaran
                    </h2>
                  </div>
                  <span className="inline-flex items-center gap-1 text-[9px] font-bold tracking-wider text-[#8c776b] uppercase">
                    <Lock className="h-3 w-3 text-[#7a1212]" />
                    <span>TERENKRIPSI AMAN</span>
                  </span>
                </div>

                <div className="mt-4 space-y-2.5">
                  <div
                    onClick={() => setPaymentMethodId("qris")}
                    role="button"
                    tabIndex={0}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" || e.key === " ") {
                        setPaymentMethodId("qris");
                      }
                    }}
                    className={`cursor-pointer rounded-xl border p-3.5 transition ${
                      paymentMethodId === "qris"
                        ? "border-[#7a1212] bg-[#fff8f8]"
                        : "border-[#e7dcd0] bg-[#fbf7f2]"
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-start gap-3">
                        <span
                          className={`mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-full border ${
                            paymentMethodId === "qris"
                              ? "border-[#7a1212]"
                              : "border-[#b8a597]"
                          }`}
                        >
                          {paymentMethodId === "qris" && (
                            <span className="h-2 w-2 rounded-full bg-[#7a1212]" />
                          )}
                        </span>
                        <div>
                          <p className="text-xs font-bold text-[#241712]">
                            QRIS (Semua E-Wallet &amp; Mobile Banking)
                          </p>
                          <p className="mt-0.5 text-[11px] text-[#6b584e]">
                            GoPay, OVO, ShopeePay, DANA, BCA Mobile, Livin
                            Mandiri
                          </p>
                        </div>
                      </div>
                      <span className="rounded bg-[#e8f3ec] px-2 py-0.5 text-[8px] font-bold tracking-wider text-emerald-700 uppercase">
                        BEBAS BIAYA ADMIN
                      </span>
                    </div>

                    {paymentMethodId === "qris" && (
                      <div className="mt-3 flex items-start gap-2.5 rounded-lg border border-[#edd9d9] bg-white p-3 text-[11px] leading-relaxed text-[#523f36]">
                        <QrCode className="mt-0.5 h-4 w-4 shrink-0 text-[#7a1212]" />
                        <div>
                          <p className="text-[9px] font-bold tracking-wider text-[#7a1212] uppercase">
                            INSTRUKSI PEMBAYARAN OTOMATIS
                          </p>
                          <p className="mt-0.5">
                            Transaksi akan diproses melalui payment gateway
                            setelah Anda mengklik tombol{" "}
                            <strong>&lsquo;Bayar Sekarang&rsquo;</strong>.
                          </p>
                        </div>
                      </div>
                    )}
                  </div>

                  <button
                    type="button"
                    onClick={() => setPaymentMethodId("va")}
                    className={`flex w-full items-center justify-between gap-2 rounded-xl border p-3.5 text-left transition ${
                      paymentMethodId === "va"
                        ? "border-[#7a1212] bg-[#fff8f8]"
                        : "border-[#e7dcd0] bg-[#fbf7f2]"
                    }`}
                  >
                    <div className="flex items-start gap-3">
                      <span
                        className={`mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-full border ${
                          paymentMethodId === "va"
                            ? "border-[#7a1212]"
                            : "border-[#b8a597]"
                        }`}
                      >
                        {paymentMethodId === "va" && (
                          <span className="h-2 w-2 rounded-full bg-[#7a1212]" />
                        )}
                      </span>
                      <div>
                        <p className="text-xs font-bold text-[#241712]">
                          Transfer Virtual Account (Verifikasi Instan)
                        </p>
                        <p className="mt-0.5 text-[11px] text-[#6b584e]">
                          BCA, Mandiri, BNI, BRI, Permata Bank
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-1">
                      <span className="rounded border border-[#dfd2c3] bg-white px-1.5 py-0.5 text-[8px] font-bold text-[#523f36]">
                        BCA
                      </span>
                      <span className="rounded border border-[#dfd2c3] bg-white px-1.5 py-0.5 text-[8px] font-bold text-[#523f36]">
                        MANDIRI
                      </span>
                    </div>
                  </button>

                  {paymentMethodId === "va" && (
                    <div className="flex flex-wrap gap-2 rounded-xl border border-[#e7dcd0] bg-white p-3">
                      <p className="w-full text-[11px] font-semibold text-[#523f36]">
                        Pilih bank
                      </p>
                      {["BCA", "MANDIRI", "BNI", "BRI", "PERMATA"].map((b) => (
                        <button
                          key={b}
                          type="button"
                          onClick={() => setVaBank(b)}
                          className={`rounded-lg border px-3 py-1.5 text-[11px] font-bold ${
                            vaBank === b
                              ? "border-[#7a1212] bg-[#fff8f8] text-[#7a1212]"
                              : "border-[#e7dcd0] bg-[#fbf7f2] text-[#523f36]"
                          }`}
                        >
                          {b}
                        </button>
                      ))}
                    </div>
                  )}

                  <button
                    type="button"
                    disabled
                    aria-disabled="true"
                    title="Belum tersedia"
                    className="flex w-full cursor-not-allowed items-center justify-between gap-2 rounded-xl border border-[#e7dcd0] bg-[#fbf7f2] p-3.5 text-left opacity-60"
                  >
                    <div className="flex items-start gap-3">
                      <span
                        className={`mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-full border ${
                          paymentMethodId === "card"
                            ? "border-[#7a1212]"
                            : "border-[#b8a597]"
                        }`}
                      >
                        {paymentMethodId === "card" && (
                          <span className="h-2 w-2 rounded-full bg-[#7a1212]" />
                        )}
                      </span>
                      <div>
                        <p className="text-xs font-bold text-[#241712]">
                          Kartu Debit / Kredit Online{" "}
                          <span className="ml-1 rounded bg-stone-200 px-1.5 py-0.5 text-[8px] font-bold text-stone-600">
                            SEGERA HADIR
                          </span>
                        </p>
                        <p className="mt-0.5 text-[11px] text-[#6b584e]">
                          Visa, Mastercard, JCB berlogo 3D Secure OTP
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-1">
                      <span className="rounded border border-[#dfd2c3] bg-white px-1.5 py-0.5 text-[8px] font-bold text-[#523f36]">
                        VISA
                      </span>
                      <span className="rounded border border-[#dfd2c3] bg-white px-1.5 py-0.5 text-[8px] font-bold text-[#523f36]">
                        MASTER
                      </span>
                    </div>
                  </button>
                </div>
              </section>
            </div>

            <div className="lg:col-span-5">
              <section className="sticky top-20 rounded-2xl border border-[#e7dcd0] bg-white p-5">
                <div className="flex items-center justify-between border-b border-[#f2e8dc] pb-3.5">
                  <h2 className="font-serif text-base font-bold text-[#241712]">
                    Ringkasan Pesanan
                  </h2>
                  <span className="rounded bg-[#fbf7f2] px-2.5 py-1 text-[9px] font-bold tracking-wider text-[#6b584e] uppercase">
                    {totalQty} ITEM
                  </span>
                </div>

                <div className="mt-4 space-y-3.5">
                  {items.map((item, idx) => (
                    <div
                      key={`${item.id}-${item.variant}-${idx}`}
                      className="flex items-start justify-between gap-3 border-b border-[#f5ede3] pb-3.5 last:border-b-0 last:pb-0"
                    >
                      <div className="flex items-start gap-3">
                        <div className="relative h-14 w-12 shrink-0 overflow-hidden rounded-lg border border-[#e7dcd0] bg-[#efe6db]">
                          <img
                            src={item.imageUrl}
                            alt={item.name}
                            className="h-full w-full object-cover"
                          />
                          <span className="absolute right-1 bottom-1 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-[#241712] px-1 text-[9px] font-bold text-white">
                            {item.quantity}
                          </span>
                        </div>
                        <div>
                          <p className="text-[8px] font-bold tracking-wider text-[#8c776b] uppercase">
                            100% MICRO-MODAL
                          </p>
                          <p className="font-serif text-xs font-bold text-[#241712]">
                            {item.name}
                          </p>
                          <p className="text-[10px] text-[#7c6a60]">
                            {item.variant} • {item.specText}
                          </p>
                          <p className="mt-1 text-xs font-bold text-[#241712]">
                            {formatRupiah(item.price * item.quantity)}
                          </p>
                        </div>
                      </div>

                      {item.tagLabel && (
                        <span className="shrink-0 text-[9px] font-medium text-[#8c776b]">
                          {item.tagLabel}
                        </span>
                      )}
                    </div>
                  ))}
                </div>

                <div className="mt-4 rounded-xl border border-[#edd9d9] bg-[#fffaf9] p-3">
                  <p className="text-[8px] font-bold tracking-wider text-[#8c776b] uppercase">
                    KUPON DISKON TERPASANG
                  </p>
                  <div className="mt-1.5 flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <Tag className="h-3.5 w-3.5 text-[#7a1212]" />
                      <div>
                        <p className="text-[10px] font-bold tracking-wider text-[#7a1212] uppercase">
                          {voucherCode || "HELLOMINI"}
                        </p>
                        <p className="text-[10px] text-[#6b584e]">
                          Diskon 10% Mahasiswi Baru
                        </p>
                      </div>
                    </div>
                    <span className="rounded bg-[#e8f3ec] px-2 py-0.5 text-[8px] font-bold tracking-wider text-emerald-700 uppercase">
                      {voucherActive ? "AKTIF" : "NONAKTIF"}
                    </span>
                  </div>

                  <div className="mt-2.5 flex gap-1.5">
                    <input
                      type="text"
                      value={voucherCode}
                      onChange={(e) => setVoucherCode(e.target.value)}
                      placeholder="Kode kupon"
                      className="flex-1 rounded-lg border border-[#dfd2c3] bg-white px-2.5 py-1.5 text-[11px] text-[#241712] outline-none focus:border-[#7a1212]"
                    />
                    <button
                      type="button"
                      onClick={handleApplyVoucher}
                      className="rounded-lg border border-[#dfd2c3] bg-white px-2.5 py-1.5 text-[9px] font-bold tracking-wider text-[#523f36] uppercase hover:border-[#7a1212] hover:text-[#7a1212]"
                    >
                      TERAPKAN
                    </button>
                  </div>
                </div>

                {errorMsg && (
                  <p className="mt-3 rounded-lg bg-[#fff4f4] px-3 py-2 text-[11px] font-medium text-[#7a1212]">
                    {errorMsg}
                  </p>
                )}

                <div className="mt-4 space-y-2 border-t border-[#f2e8dc] pt-3.5 text-[11px]">
                  <div className="flex justify-between text-[#523f36]">
                    <span>Subtotal Produk ({totalQty} Item)</span>
                    <span className="font-semibold text-[#241712]">
                      {formatRupiah(subtotal)}
                    </span>
                  </div>

                  <div className="flex justify-between text-[#7a1212]">
                    <span>
                      Diskon Promo (10%{" "}
                      <strong className="uppercase">
                        {voucherCode || "HELLOMINI"}
                      </strong>
                      )
                    </span>
                    <span className="font-semibold">
                      - {formatRupiah(discountAmount)}
                    </span>
                  </div>

                  <div className="flex items-start justify-between text-[#523f36]">
                    <div>
                      <span className="block">
                        Ongkos Kirim ({activeCourierName})
                      </span>
                      <span className="block text-[9px] text-[#8c776b]">
                        Studio Jaksel → {cityProvince || "Jabodetabek"}
                      </span>
                    </div>
                    <span className="font-semibold text-[#241712]">
                      {formatRupiah(shippingCost)}
                    </span>
                  </div>

                  <div className="flex justify-between text-[#523f36]">
                    <span>Biaya Penanganan Sistem</span>
                    <span className="font-semibold text-[#241712]">
                      {formatRupiah(serviceFee)}
                    </span>
                  </div>

                  <div className="flex items-baseline justify-between border-t border-[#e7dcd0] pt-3">
                    <div>
                      <span className="block text-[10px] font-bold tracking-wider text-[#241712] uppercase">
                        TOTAL PEMBAYARAN
                      </span>
                      <span className="block text-[9px] text-[#8c776b]">
                        Termasuk PPN &amp; Kode Unik Verifikasi
                      </span>
                    </div>
                    <span className="font-serif text-xl font-bold text-[#7a1212]">
                      {formatRupiah(totalPayment)}
                    </span>
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={submitting}
                  className="mt-4 flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-[#7a1212] px-4 text-[10px] font-bold tracking-wider text-white uppercase transition hover:bg-[#5e0d0d] disabled:opacity-60"
                >
                  <span>
                    {submitting
                      ? "MEMPROSES PEMBAYARAN..."
                      : `BAYAR SEKARANG — ${formatRupiah(totalPayment)}`}
                  </span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </button>

                <p className="mt-2.5 text-center text-[9px] leading-relaxed text-[#8c776b]">
                  Dengan menekan tombol, Anda menyetujui Ketentuan Layanan
                  Levana Studio.
                </p>
              </section>
            </div>
          </form>
        )}
      </main>

      <footer className="border-t border-[#e7dcd0] bg-white pt-10 pb-6 text-xs text-[#6b584e]">
        <div className="mx-auto grid max-w-6xl grid-cols-1 gap-8 px-4 sm:px-6 md:grid-cols-12">
          <div className="space-y-2.5 md:col-span-4">
            <p className="font-serif text-lg font-bold text-[#241712]">
              Levana Studio
            </p>
            <p className="text-[9px] font-semibold tracking-wider text-[#8c776b] uppercase">
              COMPLETE YOUR LOOK • LEVANA STUDIO
            </p>
            <p className="text-[11px] leading-relaxed">
              Koleksi esensial hijab micro-modal ultra-ringan dengan kurasi
              siluet presisi untuk keanggunan praktis dan kenyamanan aktif
              harian mahasiswi.
            </p>
            <div className="space-y-1 pt-1 text-[11px]">
              <p className="flex items-center gap-1.5">
                <MapPin className="h-3.5 w-3.5 text-[#7a1212]" />
                <span>Studio Jakarta Selatan, DKI Jakarta, Indonesia</span>
              </p>
              <p className="flex items-center gap-1.5">
                <Mail className="h-3.5 w-3.5 text-[#7a1212]" />
                <span>hello@levanastudio.id</span>
              </p>
              <p className="flex items-center gap-1.5">
                <MessageCircle className="h-3.5 w-3.5 text-[#7a1212]" />
                <span>WhatsApp Concierge: +62 812-8900-1190</span>
              </p>
            </div>
          </div>

          <div className="space-y-2 text-[11px] md:col-span-2">
            <p className="text-[10px] font-bold tracking-wider text-[#241712] uppercase">
              BELANJA
            </p>
            <ul className="space-y-1.5">
              <li>
                <Link href="/shop" className="hover:text-[#7a1212]">
                  Mini Pashmina (160×65 cm)
                </Link>
              </li>
              <li>
                <Link href="/shop" className="hover:text-[#7a1212]">
                  Katalog Lengkap
                </Link>
              </li>
              <li>
                <Link href="/guide" className="hover:text-[#7a1212]">
                  Panduan Bahan Micro-Modal
                </Link>
              </li>
              <li>
                <Link href="/shop" className="hover:text-[#7a1212]">
                  Cek Ketersediaan Varian
                </Link>
              </li>
            </ul>
          </div>

          <div className="space-y-2 text-[11px] md:col-span-2">
            <p className="text-[10px] font-bold tracking-wider text-[#241712] uppercase">
              GAYA &amp; KOMUNITAS
            </p>
            <ul className="space-y-1.5">
              <li>
                <Link href="/style" className="hover:text-[#7a1212]">
                  Inspirasi Gaya Kuliah
                </Link>
              </li>
              <li>
                <Link href="/style-ai" className="hover:text-[#7a1212]">
                  Panduan Padu-Padan
                </Link>
              </li>
              <li>
                <Link href="/style" className="hover:text-[#7a1212]">
                  Lookbook Kampus &amp; Kafe
                </Link>
              </li>
              <li>
                <Link href="/style-ai" className="hover:text-[#7a1212]">
                  Komunitas #LevanaInStyle
                </Link>
              </li>
            </ul>
          </div>

          <div className="space-y-2 text-[11px] md:col-span-2">
            <p className="text-[10px] font-bold tracking-wider text-[#241712] uppercase">
              PANDUAN &amp; BANTUAN
            </p>
            <ul className="space-y-1.5">
              <li>
                <Link href="/guide" className="hover:text-[#7a1212]">
                  Panduan Perawatan Kain
                </Link>
              </li>
              <li>
                <Link href="/guide" className="hover:text-[#7a1212]">
                  Kebijakan Ongkos Kirim
                </Link>
              </li>
              <li>
                <Link href="/guide" className="hover:text-[#7a1212]">
                  FAQ &amp; Pertanyaan Umum
                </Link>
              </li>
              <li>
                <Link href="/about" className="hover:text-[#7a1212]">
                  Garansi 7 Hari Tukar Warna
                </Link>
              </li>
            </ul>
          </div>

          <div className="space-y-2 text-[11px] md:col-span-2">
            <p className="text-[10px] font-bold tracking-wider text-[#241712] uppercase">
              AKUN &amp; TENTANG
            </p>
            <ul className="space-y-1.5">
              <li>
                <Link href="/about" className="hover:text-[#7a1212]">
                  Cerita Brand
                </Link>
              </li>
              <li>
                <Link href="/about" className="hover:text-[#7a1212]">
                  Nilai &amp; Komitmen Studio
                </Link>
              </li>
              <li>
                <Link href="/customer/profile" className="hover:text-[#7a1212]">
                  Profil Saya
                </Link>
              </li>
              <li>
                <Link href="/customer/orders" className="hover:text-[#7a1212]">
                  Status Pesanan
                </Link>
              </li>
            </ul>
          </div>
        </div>

        <div className="mx-auto mt-8 flex max-w-6xl flex-col items-center justify-between gap-3 border-t border-[#f0e6da] px-4 pt-4 text-[10px] text-[#8c776b] sm:flex-row sm:px-6">
          <p>
            © 2025 Levana Studio. Hak Cipta Dilindungi. Dibuat dengan bangga di
            Jakarta.
          </p>
          <div className="flex flex-wrap items-center gap-1.5">
            {["BCA", "MANDIRI", "QRIS", "GOPAY", "JNE", "SICEPAT"].map(
              (badge) => (
                <span
                  key={badge}
                  className="rounded border border-[#e7dcd0] bg-[#fbf7f2] px-2 py-0.5 text-[9px] font-bold text-[#523f36]"
                >
                  {badge}
                </span>
              )
            )}
          </div>
          <div className="flex items-center gap-3 uppercase">
            <Link href="/guide" className="hover:text-[#7a1212]">
              KEBIJAKAN PRIVASI
            </Link>
            <span>•</span>
            <Link href="/guide" className="hover:text-[#7a1212]">
              SYARAT &amp; KETENTUAN
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}

export default function CustomerCheckoutPage(): React.JSX.Element {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-[#f7f1ea] text-xs text-[#6b584e]">
          Memuat halaman checkout...
        </div>
      }
    >
      <CheckoutPageInner />
    </Suspense>
  );
}