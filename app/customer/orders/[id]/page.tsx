"use client";

import React, { Suspense, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";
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
  ArrowLeft,
  Truck,
  Package,
  CheckCircle2,
  XCircle,
  FileText,
  Heart,
  ChevronRight,
  Check,
  Quote,
  Recycle,
  Tag,
} from "lucide-react";

type OrderItemDetail = {
  id: string;
  productName: string;
  variantName: string;
  sku: string;
  price: number;
  quantity: number;
  subtotal: number;
  imageUrl: string;
};

type PaymentDetail = {
  id: string;
  trxCode: string;
  paymentMethod: string;
  channelDetail: string;
  amount: number;
  adminFee: number;
  netAmount: number;
  paymentStatus: string;
  note: string;
  createdAt: string;
};

type ShippingDetail = {
  id: string;
  courier: string;
  service: string;
  trackingNumber: string;
  shippingStatus: string;
  shippedDate: string;
  deliveredDate: string;
};

type OrderDetailData = {
  id: string;
  orderCode: string;
  createdAt: string;
  status: string;
  statusSubtext: string;
  paymentStatus: string;
  paymentMethod: string;
  courierName: string;
  serviceType: string;
  trackingCode: string;
  shippingEta: string;
  customerName: string;
  customerPhone: string;
  customerEmail: string;
  customerNote: string;
  city: string;
  shippingAddress: string;
  subtotal: number;
  shippingCost: number;
  discountAmount: number;
  voucherCode: string;
  serviceFee: number;
  totalAmount: number;
  cancelReason: string;
  refundStatus: string;
  items: OrderItemDetail[];
  payment: PaymentDetail | null;
  shipping: ShippingDetail | null;
};

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

function isValidUuid(val: string): boolean {
  return UUID_REGEX.test(val.trim());
}

function formatRupiah(amount: number) {
  return `Rp ${Number(amount || 0).toLocaleString("id-ID")}`;
}

function formatDateTimeId(iso: string) {
  if (!iso) return "-";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleString("id-ID", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function formatShortDateId(iso: string) {
  if (!iso) return "-";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleDateString("id-ID", {
    day: "numeric",
    month: "short",
  });
}

function formatEtaDateId(iso: string, fallbackText: string) {
  const d = new Date(iso || Date.now());
  if (!Number.isNaN(d.getTime())) {
    const target = new Date(d.getTime() + 2 * 24 * 60 * 60 * 1000);
    return target.toLocaleDateString("id-ID", {
      day: "numeric",
      month: "short",
      year: "numeric",
    });
  }
  return fallbackText || "Estimasi 2–3 hari kerja";
}

function getStatusBadge(status: string) {
  const s = (status || "").toLowerCase();
  if (s === "delivered" || s === "completed" || s === "selesai") {
    return {
      label: "SELESAI",
      className: "bg-[#e8f3ec] text-emerald-700",
    };
  }
  if (s === "cancelled" || s === "canceled" || s === "dibatalkan") {
    return {
      label: "DIBATALKAN",
      className: "bg-[#fdecec] text-[#7a1212]",
    };
  }
  if (s === "shipped" || s === "dikirim") {
    return {
      label: "DIKIRIM",
      className: "bg-[#fef6e6] text-amber-800",
    };
  }
  return {
    label: "SEDANG DIKEMAS",
    className: "bg-[#f9e7e7] text-[#7a1212]",
  };
}

function CustomerOrderDetailInner(): React.JSX.Element {
  const router = useRouter();
  const params = useParams<{ id: string }>();
  const rawId = decodeURIComponent(String(params?.id || ""));

  const [loading, setLoading] = useState<boolean>(true);
  const [userId, setUserId] = useState<string>("");
  const [fullName, setFullName] = useState<string>("Member Levana");
  const [email, setEmail] = useState<string>("");
  const [avatarUrl, setAvatarUrl] = useState<string>("");
  const [menuOpen, setMenuOpen] = useState<boolean>(false);
  const profileRef = useRef<HTMLDivElement | null>(null);

  const [cartQty, setCartQty] = useState<number>(0);
  const [order, setOrder] = useState<OrderDetailData | null>(null);
  const [confirming, setConfirming] = useState<boolean>(false);
  const [buyingAgainId, setBuyingAgainId] = useState<string | null>(null);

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

    async function loadDetail() {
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
        .select("name, email, avatar_url, role")
        .eq("id", authUser.id)
        .maybeSingle();

      if (profileRow?.role === "owner" || profileRow?.role === "staff") {
        router.replace("/admin");
        return;
      }

      const meta = authUser.user_metadata || {};
      if (active) {
        setFullName(
          String(
            profileRow?.name ||
              meta.name ||
              authUser.email?.split("@")[0] ||
              "Member Levana"
          )
        );
        setEmail(String(profileRow?.email || authUser.email || ""));
        if (profileRow?.avatar_url || meta.avatar_url) {
          setAvatarUrl(String(profileRow?.avatar_url || meta.avatar_url));
        }
      }

      const { data: cartRow } = await supabase
        .from("carts")
        .select("id")
        .eq("user_id", authUser.id)
        .maybeSingle();

      if (cartRow?.id) {
        const { data: cItems } = await supabase
          .from("cart_items")
          .select("quantity")
          .eq("cart_id", cartRow.id);
        if (Array.isArray(cItems) && active) {
          setCartQty(
            cItems.reduce(
              (sum, r) => sum + Math.max(1, Number(r.quantity || 1)),
              0
            )
          );
        }
      }

      let foundOrder: Record<string, unknown> | null = null;

      if (isValidUuid(rawId)) {
        const { data } = await supabase
          .from("orders")
          .select("*")
          .eq("id", rawId)
          .maybeSingle();
        if (data) foundOrder = data as Record<string, unknown>;
      }

      if (!foundOrder) {
        const normalizedCode = rawId.startsWith("#") ? rawId : `#${rawId}`;
        const { data } = await supabase
          .from("orders")
          .select("*")
          .or(`order_code.eq.${rawId},order_code.eq.${normalizedCode}`)
          .limit(1)
          .maybeSingle();
        if (data) foundOrder = data as Record<string, unknown>;
      }

      if (!foundOrder && typeof window !== "undefined") {
        const rawLocal = window.localStorage.getItem(
          `levana_orders_${authUser.id}`
        );
        if (rawLocal) {
          try {
            const arr = JSON.parse(rawLocal);
            if (Array.isArray(arr)) {
              const matched = arr.find((item) => {
                const rec = item as Record<string, unknown>;
                return (
                  String(rec.id || "") === rawId ||
                  String(rec.order_code || "") === rawId ||
                  String(rec.order_number || "") === rawId
                );
              });
              if (matched) foundOrder = matched as Record<string, unknown>;
            }
          } catch {
            // abaikan jika JSON tidak valid
          }
        }
      }

      if (!foundOrder) {
        if (active) {
          setOrder(null);
          setLoading(false);
        }
        return;
      }

      const resolvedDbId = String(foundOrder.id || "");
      let mappedItems: OrderItemDetail[] = [];
      let mappedPayment: PaymentDetail | null = null;
      let mappedShipping: ShippingDetail | null = null;

      if (isValidUuid(resolvedDbId)) {
        const { data: itemRows } = await supabase
          .from("order_items")
          .select(
            "id, product_name, variant_name, sku, price, quantity, subtotal"
          )
          .eq("order_id", resolvedDbId);

        if (Array.isArray(itemRows) && itemRows.length > 0) {
          mappedItems = itemRows.map((ir) => ({
            id: String(ir.id),
            productName: String(ir.product_name || "Mini Pashmina Micro-Modal"),
            variantName: String(ir.variant_name || "BURGUNDY ELEGAN"),
            sku: String(ir.sku || "-"),
            price: Number(ir.price || 0),
            quantity: Number(ir.quantity || 1),
            subtotal: Number(ir.subtotal || 0),
            imageUrl: String(
              foundOrder?.item_image || "/images/product-burgundy.png"
            ),
          }));
        }

        const { data: payRow } = await supabase
          .from("payments")
          .select(
            "id, trx_code, payment_method, channel_detail, amount, admin_fee, net_amount, payment_status, note, created_at"
          )
          .eq("order_id", resolvedDbId)
          .order("created_at", { ascending: false })
          .limit(1)
          .maybeSingle();

        if (payRow) {
          mappedPayment = {
            id: String(payRow.id),
            trxCode: String(payRow.trx_code || "-"),
            paymentMethod: String(payRow.payment_method || "QRIS Dinamis"),
            channelDetail: String(payRow.channel_detail || "-"),
            amount: Number(payRow.amount || 0),
            adminFee: Number(payRow.admin_fee || 0),
            netAmount: Number(payRow.net_amount || 0),
            paymentStatus: String(payRow.payment_status || "Lunas"),
            note: String(payRow.note || ""),
            createdAt: String(payRow.created_at || ""),
          };
        }

        const { data: shipRow } = await supabase
          .from("shippings")
          .select(
            "id, courier, service, tracking_number, shipping_status, shipped_date, delivered_date"
          )
          .eq("order_id", resolvedDbId)
          .order("created_at", { ascending: false })
          .limit(1)
          .maybeSingle();

        if (shipRow) {
          mappedShipping = {
            id: String(shipRow.id),
            courier: String(shipRow.courier || "JNE Reguler"),
            service: String(shipRow.service || "REG"),
            trackingNumber: String(shipRow.tracking_number || ""),
            shippingStatus: String(shipRow.shipping_status || "Sedang Dikemas"),
            shippedDate: String(shipRow.shipped_date || ""),
            deliveredDate: String(shipRow.delivered_date || ""),
          };
        }
      }

      if (mappedItems.length === 0 && Array.isArray(foundOrder.items)) {
        mappedItems = (foundOrder.items as Record<string, unknown>[]).map(
          (it, idx) => {
            const qty = Math.max(1, Number(it.quantity || 1));
            const price = Number(it.price || 119000);
            return {
              id: String(it.id || `item-${idx}`),
              productName: String(it.name || "Mini Pashmina Micro-Modal"),
              variantName: String(it.variant || "BURGUNDY ELEGAN"),
              sku: String(it.id || "-"),
              price,
              quantity: qty,
              subtotal: price * qty,
              imageUrl: String(it.imageUrl || "/images/product-burgundy.png"),
            };
          }
        );
      }

      if (mappedItems.length === 0) {
        const sub = Number(foundOrder.subtotal || foundOrder.total_amount || 0);
        mappedItems = [
          {
            id: "summary-item",
            productName: String(
              foundOrder.item_title || "Mini Pashmina Micro-Modal"
            ),
            variantName: String(foundOrder.item_meta || "100% Micro-Modal"),
            sku: "-",
            price: sub,
            quantity: 1,
            subtotal: sub,
            imageUrl: String(
              foundOrder.item_image || "/images/product-burgundy.png"
            ),
          },
        ];
      }

      const rawCode = String(
        foundOrder.order_code || foundOrder.order_number || rawId
      );

      if (active) {
        setOrder({
          id: resolvedDbId || rawId,
          orderCode: rawCode.startsWith("#") ? rawCode : `#${rawCode}`,
          createdAt: String(foundOrder.created_at || new Date().toISOString()),
          status: String(foundOrder.status || "processing"),
          statusSubtext: String(
            foundOrder.status_subtext || "Pesanan sedang diproses"
          ),
          paymentStatus: String(foundOrder.payment_status || "Lunas"),
          paymentMethod: String(foundOrder.payment_method || "QRIS Dinamis"),
          courierName: String(
            foundOrder.courier_name ||
              foundOrder.courier ||
              mappedShipping?.courier ||
              "JNE Reguler"
          ),
          serviceType: String(
            foundOrder.service_type || mappedShipping?.service || "REG"
          ),
          trackingCode: String(
            foundOrder.tracking_number ||
              foundOrder.tracking_code ||
              mappedShipping?.trackingNumber ||
              ""
          ),
          shippingEta: String(
            foundOrder.shipping_eta ||
              foundOrder.courier_eta ||
              "Estimasi 2–3 hari kerja"
          ),
          customerName: String(
            foundOrder.customer_name || foundOrder.recipient_name || ""
          ),
          customerPhone: String(
            foundOrder.customer_phone || foundOrder.recipient_phone || "-"
          ),
          customerEmail: String(foundOrder.customer_email || ""),
          customerNote: String(
            foundOrder.customer_note || foundOrder.courier_note || ""
          ),
          city: String(foundOrder.city || ""),
          shippingAddress: String(foundOrder.shipping_address || "-"),
          subtotal: Number(
            foundOrder.subtotal ||
              mappedItems.reduce((acc, item) => acc + item.subtotal, 0)
          ),
          shippingCost: Number(foundOrder.shipping_cost || 0),
          discountAmount: Number(foundOrder.discount_amount || 0),
          voucherCode: String(foundOrder.voucher_code || "HELLOMINI"),
          serviceFee: Number(foundOrder.service_fee ?? 0),
          totalAmount: Number(foundOrder.total_amount || 0),
          cancelReason: String(foundOrder.cancel_reason || ""),
          refundStatus: String(foundOrder.refund_status || "none"),
          items: mappedItems,
          payment: mappedPayment,
          shipping: mappedShipping,
        });
        setLoading(false);
      }
    }

    loadDetail();
    return () => {
      active = false;
    };
  }, [rawId, router]);

  const handleMarkReceived = async () => {
    if (!order) return;
    setConfirming(true);
    const nowIso = new Date().toISOString();

    if (isValidUuid(order.id)) {
      await supabase
        .from("orders")
        .update({
          status: "delivered",
          status_subtext: "Pesanan telah diterima oleh pembeli",
        })
        .eq("id", order.id);

      await supabase
        .from("shippings")
        .update({
          shipping_status: "Diterima",
          delivered_date: nowIso,
          updated_at: nowIso,
        })
        .eq("order_id", order.id);
    }

    setOrder((prev) =>
      prev
        ? {
            ...prev,
            status: "delivered",
            statusSubtext: "Pesanan telah diterima oleh pembeli",
          }
        : prev
    );
    setConfirming(false);
  };

  const handleBuyAgain = async (item: OrderItemDetail) => {
    setBuyingAgainId(item.id);
    if (typeof window !== "undefined") {
      try {
        const rawFallback = window.localStorage.getItem("levana_fallback_cart");
        const currentArr = rawFallback ? JSON.parse(rawFallback) : [];
        const nextArr = Array.isArray(currentArr) ? currentArr : [];
        nextArr.push({
          id: item.sku && item.sku !== "-" ? item.sku : item.id,
          name: item.productName,
          variant: item.variantName,
          spec: "Ukuran: 160 × 65 cm • Jahit Tepi Halus",
          price: item.price,
          quantity: item.quantity || 1,
          imageUrl: item.imageUrl || "/images/product-burgundy.png",
        });
        window.localStorage.setItem(
          "levana_fallback_cart",
          JSON.stringify(nextArr)
        );
      } catch {
        // abaikan jika storage penuh
      }
    }
    setBuyingAgainId(null);
    router.push("/customer/cart");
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
      .join("") || "AS";

  const badge = getStatusBadge(order?.status || "processing");
  const stLower = (order?.status || "").toLowerCase();
  const isDelivered =
    stLower === "delivered" || stLower === "completed" || stLower === "selesai";
  const isShipped = stLower === "shipped" || stLower === "dikirim";
  const isCancelled =
    stLower === "cancelled" || stLower === "canceled" || stLower === "dibatalkan";

  const canConfirmReceived =
    stLower === "shipped" || stLower === "processing";
  const canCancel = stLower === "processing" || stLower === "pending";

  const totalItemsQty = order
    ? order.items.reduce((acc, item) => acc + item.quantity, 0)
    : 0;

  return (
    <div className="min-h-screen bg-[#f7f1ea] text-[#241712]">
      {/* Top Announcement Bar */}
      <div className="bg-[#7a1212] px-4 py-1.5 text-center text-[10px] font-semibold tracking-wider text-[#fdf7f2] uppercase">
        PENGIRIMAN CEPAT SE-INDONESIA • DISKON 10% ORDER PERTAMA: KODE
        &lsquo;HELLOMINI&rsquo;
      </div>

      {/* Header */}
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
                {cartQty}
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
        {/* Breadcrumb & Back Link */}
        <div className="flex flex-wrap items-center justify-between gap-2 text-[10px] font-semibold tracking-wider text-[#8c776b] uppercase">
          <div className="flex flex-wrap items-center gap-1.5">
            <Link href="/customer/dashboard" className="hover:text-[#7a1212]">
              BERANDA
            </Link>
            <span>/</span>
            <Link href="/customer/profile" className="hover:text-[#7a1212]">
              AKUN SAYA
            </Link>
            <span>/</span>
            <Link href="/customer/orders" className="hover:text-[#7a1212]">
              PESANAN SAYA
            </Link>
            <span>/</span>
            <span className="font-bold text-[#7a1212]">
              DETAIL {order?.orderCode || rawId || "PESANAN"}
            </span>
          </div>

          <Link
            href="/customer/orders"
            className="inline-flex items-center gap-1 text-[11px] font-medium text-[#6b584e] normal-case hover:text-[#7a1212]"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Kembali ke Daftar Pesanan</span>
          </Link>
        </div>

        {loading ? (
          <div className="mt-6 rounded-2xl border border-[#e7dcd0] bg-white p-10 text-center text-xs text-[#7c6a60]">
            Memuat detail pesanan...
          </div>
        ) : !order ? (
          <div className="mt-6 rounded-2xl border border-[#e7dcd0] bg-white p-10 text-center">
            <p className="font-serif text-lg font-bold text-[#241712]">
              Detail pesanan tidak ditemukan
            </p>
            <p className="mt-1 text-xs text-[#6b584e]">
              ID atau kode pesanan &ldquo;{rawId}&rdquo; tidak ditemukan pada akun{" "}
              {userId ? "kamu" : "ini"}.
            </p>
            <Link
              href="/customer/orders"
              className="mt-4 inline-flex items-center gap-2 rounded-xl bg-[#7a1212] px-5 py-2.5 text-[10px] font-bold tracking-wider text-white uppercase hover:bg-[#5e0d0d]"
            >
              <span>LIHAT PESANAN SAYA</span>
            </Link>
          </div>
        ) : (
          <div className="mt-5 grid grid-cols-1 gap-6 lg:grid-cols-12">
            {/* Left Sidebar (Profile Card + Navigation) */}
            <aside className="space-y-4 lg:col-span-3">
              <div className="rounded-2xl border border-[#e7dcd0] bg-white p-4">
                <div className="flex items-center gap-3">
                  {avatarUrl ? (
                    <img
                      src={avatarUrl}
                      alt={fullName}
                      className="h-11 w-11 shrink-0 rounded-xl object-cover"
                    />
                  ) : (
                    <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#f3e6dc] font-serif text-sm font-bold text-[#7a1212]">
                      {initials}
                    </div>
                  )}
                  <div className="min-w-0">
                    <p className="truncate font-serif text-sm font-bold text-[#241712]">
                      {fullName}
                    </p>
                    <p className="truncate text-[11px] text-[#7c6a60]">
                      {email || order.customerEmail || "member@levanastudio.id"}
                    </p>
                  </div>
                </div>
                <div className="mt-3">
                  <span className="inline-block rounded bg-[#f5ece2] px-2 py-0.5 text-[9px] font-bold tracking-wider text-[#6b584e] uppercase">
                    SILVER TIER MEMBER
                  </span>
                </div>
              </div>

              <nav className="overflow-hidden rounded-2xl border border-[#e7dcd0] bg-white text-xs">
                <Link
                  href="/customer/profile"
                  className="flex items-center justify-between border-b border-[#f3eae0] px-4 py-3 text-[#46342c] transition hover:bg-[#fbf7f2]"
                >
                  <span className="flex items-center gap-2.5">
                    <User className="h-3.5 w-3.5 text-[#8c776b]" />
                    <span>Akun Saya</span>
                  </span>
                  <ChevronRight className="h-3.5 w-3.5 text-[#a89588]" />
                </Link>

                <Link
                  href="/customer/orders"
                  className="flex items-center justify-between border-b border-[#f3eae0] bg-[#7a1212] px-4 py-3 font-semibold text-white"
                >
                  <span className="flex items-center gap-2.5">
                    <ShoppingBag className="h-3.5 w-3.5 text-white" />
                    <span>Pesanan Saya</span>
                  </span>
                  <span className="rounded-full bg-[#992626] px-2 py-0.5 text-[9px] font-bold text-white">
                    {isDelivered || isCancelled ? "SELESAI" : "1 AKTIF"}
                  </span>
                </Link>

                <Link
                  href="/customer/wishlist"
                  className="flex items-center justify-between px-4 py-3 text-[#46342c] transition hover:bg-[#fbf7f2]"
                >
                  <span className="flex items-center gap-2.5">
                    <Heart className="h-3.5 w-3.5 text-[#8c776b]" />
                    <span>Wishlist</span>
                  </span>
                  <span className="text-[11px] text-[#8c776b]">4</span>
                </Link>
              </nav>
            </aside>

            {/* Main Content Column */}
            <div className="space-y-5 lg:col-span-9">
              {/* Order Header Card */}
              <section className="rounded-2xl border border-[#e7dcd0] bg-white p-5">
                <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-start">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <h1 className="font-serif text-xl font-bold text-[#241712] sm:text-2xl">
                        Detail Pesanan {order.orderCode}
                      </h1>
                      <span
                        className={`rounded px-2 py-0.5 text-[9px] font-bold tracking-wider uppercase ${badge.className}`}
                      >
                        • {badge.label}
                      </span>
                    </div>
                    <p className="mt-1 text-[11px] text-[#6b584e]">
                      Waktu Pemesanan:{" "}
                      <strong className="font-semibold text-[#241712]">
                        {formatDateTimeId(order.createdAt)} WIB
                      </strong>{" "}
                      • Pembayaran{" "}
                      {order.payment?.paymentMethod || order.paymentMethod}{" "}
                      {order.payment?.paymentStatus || order.paymentStatus}
                    </p>
                    {order.trackingCode && (
                      <p className="mt-0.5 text-[11px] text-[#6b584e]">
                        No. Resi ({order.courierName}):{" "}
                        <strong className="font-mono text-[#7a1212]">
                          {order.trackingCode}
                        </strong>
                      </p>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => window.print()}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-[#dfd2c3] bg-[#fbf7f2] px-3 py-2 text-[10px] font-bold tracking-wider text-[#241712] uppercase transition hover:border-[#7a1212] hover:text-[#7a1212]"
                    >
                      <FileText className="h-3.5 w-3.5 text-[#7a1212]" />
                      <span>UNDUH FAKTUR / INVOICE</span>
                    </button>
                  </div>
                </div>

                {order.cancelReason && (
                  <div className="mt-3.5 rounded-xl border border-[#f2d4d4] bg-[#fff8f8] p-3 text-xs text-[#7a1212]">
                    <strong>Alasan Pembatalan:</strong> {order.cancelReason}
                    {order.refundStatus && order.refundStatus !== "none"
                      ? ` • Status Refund: ${order.refundStatus}`
                      : ""}
                  </div>
                )}

                {(canConfirmReceived || canCancel) && (
                  <div className="mt-3.5 flex flex-wrap items-center justify-end gap-2 border-t border-[#f3eae0] pt-3">
                    {canConfirmReceived && (
                      <button
                        type="button"
                        disabled={confirming}
                        onClick={handleMarkReceived}
                        className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-700 px-3 py-1.5 text-[10px] font-bold tracking-wider text-white uppercase hover:bg-emerald-800 disabled:opacity-60"
                      >
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        <span>KONFIRMASI DITERIMA</span>
                      </button>
                    )}
                    {canCancel && (
                      <Link
                        href={`/customer/orders/${encodeURIComponent(
                          order.id
                        )}/cancel`}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-[#e6c8c8] bg-[#fff8f8] px-3 py-1.5 text-[10px] font-bold tracking-wider text-[#7a1212] uppercase hover:bg-[#fdecec]"
                      >
                        <XCircle className="h-3.5 w-3.5" />
                        <span>BATALKAN PESANAN</span>
                      </Link>
                    )}
                  </div>
                )}
              </section>

              {/* Status Pemrosesan Pesanan (4-Step Timeline) */}
              <section className="rounded-2xl border border-[#e7dcd0] bg-white p-5">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <p className="text-[9px] font-bold tracking-widest text-[#7a1212] uppercase">
                      STATUS PROGRES
                    </p>
                    <h2 className="mt-0.5 font-serif text-base font-bold text-[#241712]">
                      Status Pemrosesan Pesanan
                    </h2>
                  </div>
                  <div className="text-right">
                    <p className="text-[9px] font-bold tracking-wider text-[#8c776b] uppercase">
                      ESTIMASI SAMPAI
                    </p>
                    <p className="font-serif text-xs font-bold text-[#241712]">
                      {formatEtaDateId(order.createdAt, order.shippingEta)}
                    </p>
                  </div>
                </div>

                {(() => {
                  const step1Done = true;
                  const step2Done =
                    isShipped || isDelivered || stLower === "processing";
                  const step3Active = isShipped;
                  const step3Done = isDelivered;
                  const step4Done = isDelivered;

                  return (
                    <div className="relative mt-6 grid grid-cols-4 gap-2 text-center">
                      <div className="flex flex-col items-center">
                        <div
                          className={`flex h-9 w-9 items-center justify-center rounded-xl ${
                            step1Done
                              ? "bg-[#7a1212] text-white"
                              : "border border-[#dfd2c3] bg-[#fbf7f2] text-[#8c776b]"
                          }`}
                        >
                          <Check className="h-4 w-4" />
                        </div>
                        <p className="mt-2 text-[11px] font-bold text-[#241712]">
                          1. Belum Bayar
                        </p>
                        <p className="mt-0.5 text-[10px] text-[#7a1212]">
                          {order.paymentStatus} ({formatShortDateId(order.createdAt)})
                        </p>
                      </div>

                      <div className="flex flex-col items-center">
                        <div
                          className={`flex h-9 w-9 items-center justify-center rounded-xl ${
                            step2Done
                              ? "bg-[#7a1212] text-white"
                              : "border border-[#dfd2c3] bg-[#fbf7f2] text-[#8c776b]"
                          }`}
                        >
                          <Check className="h-4 w-4" />
                        </div>
                        <p className="mt-2 text-[11px] font-bold text-[#241712]">
                          2. Sedang Dikemas
                        </p>
                        <p className="mt-0.5 text-[10px] text-[#7a1212]">
                          {isShipped || isDelivered
                            ? `Selesai (${formatShortDateId(order.createdAt)})`
                            : "Sedang Diproses"}
                        </p>
                      </div>

                      <div className="flex flex-col items-center">
                        <div
                          className={`flex h-9 w-9 items-center justify-center rounded-xl ${
                            step3Done
                              ? "bg-[#7a1212] text-white"
                              : step3Active
                              ? "border-2 border-[#7a1212] bg-[#fff8f8] text-[#7a1212]"
                              : "border border-[#dfd2c3] bg-[#fbf7f2] text-[#8c776b]"
                          }`}
                        >
                          <Truck className="h-4 w-4" />
                        </div>
                        <p className="mt-2 text-[11px] font-bold text-[#241712]">
                          3. Dikirim
                        </p>
                        <p className="mt-0.5 text-[10px] text-[#7a1212]">
                          {step3Active
                            ? "Dalam Perjalanan"
                            : step3Done
                            ? "Telah Dikirim"
                            : "Menunggu Jadwal"}
                        </p>
                      </div>

                      <div className="flex flex-col items-center">
                        <div
                          className={`flex h-9 w-9 items-center justify-center rounded-xl ${
                            step4Done
                              ? "bg-emerald-700 text-white"
                              : "border border-[#dfd2c3] bg-[#fbf7f2] text-[#9c8a7e]"
                          }`}
                        >
                          <Package className="h-4 w-4" />
                        </div>
                        <p className="mt-2 text-[11px] font-bold text-[#8c776b]">
                          4. Selesai
                        </p>
                        <p className="mt-0.5 text-[10px] text-[#9c8a7e]">
                          {step4Done
                            ? "Pesanan Diterima"
                            : "Menunggu Penerimaan"}
                        </p>
                      </div>
                    </div>
                  );
                })()}
              </section>

              {/* Daftar Produk */}
              <section className="rounded-2xl border border-[#e7dcd0] bg-white p-5">
                <div className="flex flex-wrap items-start justify-between gap-2 pb-3.5">
                  <div>
                    <p className="text-[9px] font-bold tracking-widest text-[#7a1212] uppercase">
                      KOLEKSI TERPILIH
                    </p>
                    <h2 className="mt-0.5 font-serif text-base font-bold text-[#241712]">
                      Daftar Produk ({totalItemsQty} Barang)
                    </h2>
                  </div>
                  <span className="text-[10px] text-[#8c776b]">
                    Edisi Micro-Modal Silk Touch
                  </span>
                </div>

                <div className="space-y-3">
                  {order.items.map((it, idx) => (
                    <div
                      key={it.id}
                      className="flex flex-col justify-between gap-4 rounded-xl border border-[#f0e6da] bg-[#fbf7f2] p-3.5 sm:flex-row sm:items-center"
                    >
                      <div className="flex items-start gap-3.5">
                        <img
                          src={it.imageUrl || "/images/product-burgundy.png"}
                          alt={it.productName}
                          className="h-20 w-16 shrink-0 rounded-lg border border-[#e7dcd0] bg-white object-cover"
                        />
                        <div>
                          <span className="inline-block rounded bg-[#f5dfd9] px-1.5 py-0.5 text-[8px] font-bold tracking-wider text-[#7a1212] uppercase">
                            {idx === 0 ? "SIGNATURE HUE" : "SOFT NEUTRAL"}
                          </span>
                          <p className="mt-1 font-serif text-xs font-bold text-[#241712] sm:text-sm">
                            {it.productName}
                          </p>
                          <p className="mt-0.5 text-[10px] text-[#7c6a60]">
                            {it.variantName} • Ukuran: 160 × 65 cm • Jahit Tepi
                            Halus
                          </p>
                          <p className="text-[10px] text-[#8c776b]">
                            Bahan: Micro-Modal Silk Touch
                          </p>
                          <p className="mt-1.5 text-[11px] text-[#3b2a22]">
                            <strong className="font-bold">
                              {formatRupiah(it.price)}
                            </strong>{" "}
                            <span className="text-[#8c776b]">
                              × {it.quantity} pcs
                            </span>
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center justify-between gap-3 sm:flex-col sm:items-end sm:justify-center">
                        <span className="font-serif text-sm font-bold text-[#241712]">
                          {formatRupiah(it.subtotal)}
                        </span>
                        <button
                          type="button"
                          disabled={buyingAgainId === it.id}
                          onClick={() => handleBuyAgain(it)}
                          className="rounded border border-[#dfd2c3] bg-white px-2.5 py-1 text-[9px] font-bold tracking-wider text-[#523f36] uppercase transition hover:border-[#7a1212] hover:text-[#7a1212] disabled:opacity-60"
                        >
                          BELI LAGI
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </section>

              {/* Informasi Pengiriman & Penerima */}
              <section className="rounded-2xl border border-[#e7dcd0] bg-white p-5">
                <div className="flex items-center gap-2 pb-3.5">
                  <MapPin className="h-4 w-4 text-[#7a1212]" />
                  <h2 className="font-serif text-base font-bold text-[#241712]">
                    Informasi Pengiriman &amp; Penerima
                  </h2>
                </div>

                <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                  <div className="rounded-xl border border-[#f0e6da] bg-[#fbf7f2] p-4">
                    <p className="text-[9px] font-bold tracking-wider text-[#8c776b] uppercase">
                      ALAMAT PENERIMA
                    </p>
                    <p className="mt-1.5 text-xs font-bold text-[#241712]">
                      {order.customerName || fullName}
                    </p>
                    <p className="mt-0.5 text-[11px] text-[#6b584e]">
                      {order.customerPhone}
                    </p>
                    <p className="mt-2 text-[11px] leading-relaxed text-[#523f36]">
                      {order.shippingAddress}
                    </p>
                  </div>

                  <div className="flex flex-col justify-between rounded-xl border border-[#f0e6da] bg-[#fbf7f2] p-4">
                    <div>
                      <p className="text-[9px] font-bold tracking-wider text-[#8c776b] uppercase">
                        CATATAN KHUSUS UNTUK KURIR
                      </p>
                      <div className="mt-2 flex items-start gap-2 rounded-lg border border-[#ebe0d3] bg-white p-3 text-[11px] italic text-[#523f36]">
                        <Quote className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#8c776b]" />
                        <span>
                          &ldquo;
                          {order.customerNote ||
                            "Tolong titipkan ke resepsionis atau pos sekuriti jika sedang kuliah."}
                          &rdquo;
                        </span>
                      </div>
                    </div>

                    <p className="mt-3 flex items-center gap-1.5 text-[10px] text-[#7c6a60]">
                      <Recycle className="h-3.5 w-3.5 text-[#7a1212]" />
                      <span>Kemasan bersertifikasi daur ulang ramah lingkungan</span>
                    </p>
                  </div>
                </div>
              </section>

              {/* Ringkasan Pembayaran */}
              <section className="rounded-2xl border border-[#e7dcd0] bg-white p-5">
                <div className="flex items-center justify-between border-b border-[#f3eae0] pb-3">
                  <h2 className="font-serif text-base font-bold text-[#241712]">
                    Ringkasan Pembayaran
                  </h2>
                  <span className="rounded bg-[#e8f3ec] px-2 py-0.5 text-[9px] font-bold tracking-wider text-emerald-700 uppercase">
                    {order.payment?.paymentStatus || order.paymentStatus}
                  </span>
                </div>

                <div className="mt-3.5 space-y-2 text-xs">
                  <div className="flex justify-between text-[#523f36]">
                    <span>Subtotal Produk ({totalItemsQty} barang)</span>
                    <span className="text-[#241712]">
                      {formatRupiah(order.subtotal)}
                    </span>
                  </div>

                  <div className="flex justify-between text-[#523f36]">
                    <span>
                      Ongkos Kirim ({order.courierName} • {order.serviceType})
                    </span>
                    <span className="text-[#241712]">
                      {formatRupiah(order.shippingCost)}
                    </span>
                  </div>

                  {order.discountAmount > 0 && (
                    <div className="flex justify-between text-[#7a1212]">
                      <span className="inline-flex items-center gap-1">
                        <Tag className="h-3 w-3" />
                        <span>
                          Diskon Voucher ({order.voucherCode || "HELLOMINI"})
                        </span>
                      </span>
                      <span className="font-semibold">
                        -{formatRupiah(order.discountAmount)}
                      </span>
                    </div>
                  )}

                  <div className="flex justify-between text-[#523f36]">
                    <span>Biaya Layanan</span>
                    <span className="text-[#241712]">
                      {formatRupiah(order.serviceFee)}
                    </span>
                  </div>

                  <div className="flex items-baseline justify-between border-t border-[#e7dcd0] pt-3">
                    <span className="font-serif text-sm font-bold text-[#241712]">
                      Total Tagihan
                    </span>
                    <span className="font-serif text-lg font-bold text-[#7a1212]">
                      {formatRupiah(order.totalAmount)}
                    </span>
                  </div>

                  <div className="flex items-center justify-between pt-1 text-[11px] text-[#7c6a60]">
                    <span>Metode Pembayaran</span>
                    <span className="font-medium text-[#241712]">
                      •{" "}
                      {order.payment?.paymentMethod || order.paymentMethod}{" "}
                      (Terverifikasi)
                    </span>
                  </div>
                </div>
              </section>
            </div>
          </div>
        )}
      </main>

      {/* Footer */}
      <footer className="border-t border-[#e7dcd0] bg-[#fbf7f2] pt-10 pb-6 text-xs text-[#6b584e]">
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

        <div className="mx-auto mt-8 flex max-w-6xl flex-col items-center justify-between gap-3 border-t border-[#e7dcd0] px-4 pt-4 text-[10px] text-[#8c776b] sm:flex-row sm:px-6">
          <p>
            © 2025 Levana Studio. Hak Cipta Dilindungi. Dibuat dengan bangga di
            Jakarta.
          </p>
          <div className="flex flex-wrap items-center gap-1.5">
            {["BCA", "MANDIRI", "QRIS", "GOPAY", "JNE", "SICEPAT"].map(
              (badge) => (
                <span
                  key={badge}
                  className="rounded border border-[#e7dcd0] bg-white px-2 py-0.5 text-[9px] font-bold text-[#523f36]"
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

export default function CustomerOrderDetailPage(): React.JSX.Element {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-[#f7f1ea] text-xs text-[#6b584e]">
          Memuat detail pesanan...
        </div>
      }
    >
      <CustomerOrderDetailInner />
    </Suspense>
  );
}