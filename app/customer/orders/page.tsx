"use client";

import React, { Suspense, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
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
  ChevronRight,
  Heart,
  Truck,
  FileText,
  RotateCcw,
  Star,
  Copy,
  Check,
  CheckCircle2,
  Clock,
  X,
} from "lucide-react";

type OrderListItem = {
  id: string;
  productName: string;
  variantName: string;
  specText: string;
  price: number;
  quantity: number;
  imageUrl: string;
};

type CustomerOrderCard = {
  id: string;
  orderCode: string;
  createdAt: string;
  status: string;
  statusSubtext: string;
  paymentStatus: string;
  paymentMethod: string;
  courierName: string;
  trackingCode: string;
  shippingEta: string;
  customerName: string;
  shippingAddress: string;
  subtotal: number;
  shippingCost: number;
  totalAmount: number;
  items: OrderListItem[];
};

type FilterTab =
  | "all"
  | "unpaid"
  | "processing"
  | "shipped"
  | "cancelled";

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

function formatDateOnlyId(iso: string) {
  if (!iso) return "-";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleDateString("id-ID", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });
}

function normalizeStatusCategory(
  status: string,
  paymentStatus: string
): "unpaid" | "processing" | "shipped" | "delivered" | "cancelled" {
  const s = (status || "").trim().toLowerCase();
  const p = (paymentStatus || "").trim().toLowerCase();

  if (s === "cancelled" || s === "canceled" || s === "dibatalkan") {
    return "cancelled";
  }
  if (s === "delivered" || s === "completed" || s === "selesai") {
    return "delivered";
  }
  if (s === "shipped" || s === "dikirim" || s === "in_transit") {
    return "shipped";
  }
  if (
    s === "unpaid" ||
    s === "pending_payment" ||
    p === "belum bayar" ||
    p === "unpaid" ||
    p === "pending"
  ) {
    return "unpaid";
  }
  return "processing";
}

function getOrderHeaderBadge(
  category: "unpaid" | "processing" | "shipped" | "delivered" | "cancelled"
) {
  if (category === "shipped") {
    return {
      label: "DALAM PENGIRIMAN",
      className: "bg-[#fef6e6] text-amber-800",
    };
  }
  if (category === "delivered") {
    return {
      label: "SELESAI",
      className: "bg-[#f3f0ec] text-[#523f36]",
    };
  }
  if (category === "cancelled") {
    return {
      label: "DIBATALKAN",
      className: "bg-[#fdecec] text-[#7a1212]",
    };
  }
  if (category === "unpaid") {
    return {
      label: "BELUM BAYAR",
      className: "bg-[#fef6e6] text-amber-800",
    };
  }
  return {
    label: "SEDANG DIKEMAS",
    className: "bg-[#f9e7e7] text-[#7a1212]",
  };
}

function CustomerOrdersInner(): React.JSX.Element {
  const router = useRouter();

  const [loading, setLoading] = useState<boolean>(true);
  const [userId, setUserId] = useState<string>("");
  const [fullName, setFullName] = useState<string>("Member Levana");
  const [email, setEmail] = useState<string>("");
  const [avatarUrl, setAvatarUrl] = useState<string>("");
  const [menuOpen, setMenuOpen] = useState<boolean>(false);
  const profileRef = useRef<HTMLDivElement | null>(null);

  const [cartQty, setCartQty] = useState<number>(0);
  const [orders, setOrders] = useState<CustomerOrderCard[]>([]);
  const [activeTab, setActiveTab] = useState<FilterTab>("all");
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [copiedTrackingId, setCopiedTrackingId] = useState<string | null>(null);
  const [confirmingOrderId, setConfirmingOrderId] = useState<string | null>(
    null
  );
  const [reviewOrderTarget, setReviewOrderTarget] =
    useState<CustomerOrderCard | null>(null);
  const [reviewRating, setReviewRating] = useState<number>(5);
  const [reviewText, setReviewText] = useState<string>("");
  const [reviewSavedNotice, setReviewSavedNotice] = useState<string | null>(
    null
  );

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

    async function loadOrders() {
      const { data: sessionData } = await supabase.auth.getSession();
      const authUser = sessionData?.session?.user;

      if (!authUser) {
        router.replace("/auth");
        return;
      }

      if (active) {
        setUserId(authUser.id);
      }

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

      const collected: CustomerOrderCard[] = [];
      const seenKeys = new Set<string>();

      const { data: dbOrders } = await supabase
        .from("orders")
        .select("*")
        .eq("user_id", authUser.id)
        .order("created_at", { ascending: false });

      if (Array.isArray(dbOrders) && dbOrders.length > 0) {
        const orderIds = dbOrders
          .map((o) => String(o.id || ""))
          .filter(Boolean);

        const itemsByOrder = new Map<string, OrderListItem[]>();
        const trackingByOrder = new Map<string, string>();

        if (orderIds.length > 0) {
          const { data: dbItems } = await supabase
            .from("order_items")
            .select(
              "id, order_id, product_name, variant_name, price, quantity"
            )
            .in("order_id", orderIds);

          if (Array.isArray(dbItems)) {
            for (const ir of dbItems) {
              const oid = String(ir.order_id || "");
              const list = itemsByOrder.get(oid) || [];
              list.push({
                id: String(ir.id),
                productName: String(
                  ir.product_name || "Mini Pashmina Micro-Modal"
                ),
                variantName: String(ir.variant_name || "Burgundy"),
                specText: "Ukuran: 160×65 cm",
                price: Number(ir.price || 119000),
                quantity: Math.max(1, Number(ir.quantity || 1)),
                imageUrl: "/images/product-burgundy.png",
              });
              itemsByOrder.set(oid, list);
            }
          }

          const { data: dbShippings } = await supabase
            .from("shippings")
            .select("order_id, tracking_number")
            .in("order_id", orderIds);

          if (Array.isArray(dbShippings)) {
            for (const sr of dbShippings) {
              const oid = String(sr.order_id || "");
              const trk = String(sr.tracking_number || "").trim();
              if (oid && trk) {
                trackingByOrder.set(oid, trk);
              }
            }
          }
        }

        for (const row of dbOrders) {
          const rec = row as Record<string, unknown>;
          const id = String(rec.id || "");
          const rawCode = String(rec.order_code || id);
          const orderCode = rawCode.startsWith("#") ? rawCode : `#${rawCode}`;
          const dedupKey = id || orderCode;
          if (seenKeys.has(dedupKey)) continue;
          seenKeys.add(dedupKey);

          let mappedItems = itemsByOrder.get(id) || [];
          const fallbackImg = String(
            rec.item_image || "/images/product-burgundy.png"
          );

          if (mappedItems.length > 0) {
            mappedItems = mappedItems.map((it, idx) => ({
              ...it,
              imageUrl: idx === 0 ? fallbackImg : it.imageUrl,
            }));
          } else {
            mappedItems = [
              {
                id: `${id}-summary`,
                productName: String(
                  rec.item_title || "Mini Pashmina Micro-Modal"
                ),
                variantName: String(rec.item_meta || "100% Micro-Modal"),
                specText: "Ukuran: 160×65 cm",
                price: Number(rec.subtotal || rec.total_amount || 119000),
                quantity: 1,
                imageUrl: fallbackImg,
              },
            ];
          }

          const trackingVal = String(
            rec.tracking_number ||
              rec.tracking_code ||
              trackingByOrder.get(id) ||
              ""
          ).trim();

          collected.push({
            id,
            orderCode,
            createdAt: String(rec.created_at || new Date().toISOString()),
            status: String(rec.status || "processing"),
            statusSubtext: String(
              rec.status_subtext || "Pesanan sedang diproses"
            ),
            paymentStatus: String(rec.payment_status || "Lunas"),
            paymentMethod: String(rec.payment_method || "QRIS Dinamis"),
            courierName: String(
              rec.courier_name || rec.courier || "JNE Reguler"
            ),
            trackingCode: trackingVal,
            shippingEta: String(
              rec.shipping_eta || rec.courier_eta || "Estimasi 2–3 hari kerja"
            ),
            customerName: String(rec.customer_name || resolvedName),
            shippingAddress: String(rec.shipping_address || "-"),
            subtotal: Number(rec.subtotal || rec.total_amount || 0),
            shippingCost: Number(rec.shipping_cost || 0),
            totalAmount: Number(rec.total_amount || 0),
            items: mappedItems,
          });
        }
      }

      if (typeof window !== "undefined") {
        const rawLocal = window.localStorage.getItem(
          `levana_orders_${authUser.id}`
        );
        if (rawLocal) {
          try {
            const parsed = JSON.parse(rawLocal);
            if (Array.isArray(parsed)) {
              for (const entry of parsed) {
                const rec = entry as Record<string, unknown>;
                const id = String(rec.id || rec.order_number || "");
                const rawCode = String(
                  rec.order_code || rec.order_number || id
                );
                const orderCode = rawCode.startsWith("#")
                  ? rawCode
                  : `#${rawCode}`;
                const dedupKey = id || orderCode;
                if (!dedupKey || seenKeys.has(dedupKey)) continue;
                seenKeys.add(dedupKey);

                const rawItems = Array.isArray(rec.items)
                  ? (rec.items as Record<string, unknown>[])
                  : [];

                const mappedItems: OrderListItem[] =
                  rawItems.length > 0
                    ? rawItems.map((it, idx) => ({
                        id: String(it.id || `${dedupKey}-it-${idx}`),
                        productName: String(
                          it.name || "Mini Pashmina Micro-Modal"
                        ),
                        variantName: String(it.variant || "Burgundy"),
                        specText: String(it.spec || "Ukuran: 160×65 cm"),
                        price: Number(it.price || 119000),
                        quantity: Math.max(1, Number(it.quantity || 1)),
                        imageUrl: String(
                          it.imageUrl ||
                            it.image_url ||
                            "/images/product-burgundy.png"
                        ),
                      }))
                    : [
                        {
                          id: `${dedupKey}-sum`,
                          productName: String(
                            rec.item_title || "Mini Pashmina Micro-Modal"
                          ),
                          variantName: String(
                            rec.item_meta || "100% Micro-Modal"
                          ),
                          specText: "Ukuran: 160×65 cm",
                          price: Number(
                            rec.subtotal || rec.total_amount || 119000
                          ),
                          quantity: 1,
                          imageUrl: String(
                            rec.item_image || "/images/product-burgundy.png"
                          ),
                        },
                      ];

                collected.push({
                  id: id || orderCode,
                  orderCode,
                  createdAt: String(
                    rec.created_at || new Date().toISOString()
                  ),
                  status: String(rec.status || "processing"),
                  statusSubtext: String(
                    rec.status_subtext || "Pesanan sedang diproses"
                  ),
                  paymentStatus: String(rec.payment_status || "Lunas"),
                  paymentMethod: String(rec.payment_method || "QRIS Dinamis"),
                  courierName: String(
                    rec.courier_name || rec.courier || "JNE Reguler"
                  ),
                  trackingCode: String(
                    rec.tracking_number || rec.tracking_code || ""
                  ).trim(),
                  shippingEta: String(
                    rec.shipping_eta ||
                      rec.courier_eta ||
                      "Estimasi 2–3 hari kerja"
                  ),
                  customerName: String(rec.customer_name || resolvedName),
                  shippingAddress: String(rec.shipping_address || "-"),
                  subtotal: Number(rec.subtotal || rec.total_amount || 0),
                  shippingCost: Number(rec.shipping_cost || 0),
                  totalAmount: Number(rec.total_amount || 0),
                  items: mappedItems,
                });
              }
            }
          } catch {
            // abaikan JSON tidak valid
          }
        }
      }

      if (active) {
        setOrders(collected);
        setLoading(false);
      }
    }

    loadOrders();
    return () => {
      active = false;
    };
  }, [router]);

  const handleConfirmPackageReceived = async (ord: CustomerOrderCard) => {
    setConfirmingOrderId(ord.id);
    const nowIso = new Date().toISOString();
    const nextSubtext = "Pesanan telah diterima oleh pembeli";

    if (isValidUuid(ord.id)) {
      await supabase
        .from("orders")
        .update({
          status: "delivered",
          status_subtext: nextSubtext,
        })
        .eq("id", ord.id);

      await supabase
        .from("shippings")
        .update({
          shipping_status: "Diterima",
          delivered_date: nowIso,
          updated_at: nowIso,
        })
        .eq("order_id", ord.id);
    }

    if (typeof window !== "undefined" && userId) {
      const ordersKey = `levana_orders_${userId}`;
      const rawLocal = window.localStorage.getItem(ordersKey);
      if (rawLocal) {
        try {
          const parsed = JSON.parse(rawLocal);
          if (Array.isArray(parsed)) {
            const updated = parsed.map((entry) => {
              if (!entry || typeof entry !== "object") return entry;
              const rec = entry as Record<string, unknown>;
              if (
                String(rec.id || "") === ord.id ||
                String(rec.order_code || "") === ord.orderCode
              ) {
                return {
                  ...rec,
                  status: "delivered",
                  status_badge: "SELESAI",
                  status_subtext: nextSubtext,
                };
              }
              return entry;
            });
            window.localStorage.setItem(ordersKey, JSON.stringify(updated));
          }
        } catch {
          // abaikan jika JSON tidak valid
        }
      }
    }

    setOrders((prev) =>
      prev.map((item) =>
        item.id === ord.id
          ? {
              ...item,
              status: "delivered",
              statusSubtext: nextSubtext,
            }
          : item
      )
    );

    setConfirmingOrderId(null);
  };

  const handleCopyTracking = async (orderId: string, code: string) => {
    if (!code) return;
    try {
      await navigator.clipboard.writeText(code);
      setCopiedTrackingId(orderId);
      setTimeout(() => {
        setCopiedTrackingId((prev) => (prev === orderId ? null : prev));
      }, 1800);
    } catch {
      // abaikan jika clipboard diblokir
    }
  };

  const handleBuyAgainOrder = (ord: CustomerOrderCard) => {
    if (typeof window !== "undefined") {
      try {
        const rawFallback = window.localStorage.getItem("levana_fallback_cart");
        const existing = rawFallback ? JSON.parse(rawFallback) : [];
        const nextList = Array.isArray(existing) ? existing : [];

        for (const it of ord.items) {
          nextList.push({
            id: it.id,
            name: it.productName,
            variant: it.variantName,
            spec: it.specText || "Ukuran: 160×65 cm",
            price: it.price,
            quantity: it.quantity || 1,
            imageUrl: it.imageUrl || "/images/product-burgundy.png",
          });
        }

        window.localStorage.setItem(
          "levana_fallback_cart",
          JSON.stringify(nextList)
        );
      } catch {
        // abaikan jika storage penuh
      }
    }
    router.push("/customer/cart");
  };

  const handleSubmitReview = (e: React.FormEvent) => {
    e.preventDefault();
    if (!reviewOrderTarget) return;
    if (typeof window !== "undefined") {
      try {
        const key = `levana_reviews_${reviewOrderTarget.id}`;
        window.localStorage.setItem(
          key,
          JSON.stringify({
            orderCode: reviewOrderTarget.orderCode,
            rating: reviewRating,
            comment: reviewText.trim(),
            savedAt: new Date().toISOString(),
          })
        );
      } catch {
        // abaikan
      }
    }
    setReviewSavedNotice(
      `Ulasan (${reviewRating}★) untuk pesanan ${reviewOrderTarget.orderCode} berhasil disimpan.`
    );
    setReviewOrderTarget(null);
    setReviewText("");
    setReviewRating(5);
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

  const counts = {
    all: orders.length,
    unpaid: orders.filter(
      (o) => normalizeStatusCategory(o.status, o.paymentStatus) === "unpaid"
    ).length,
    processing: orders.filter(
      (o) => normalizeStatusCategory(o.status, o.paymentStatus) === "processing"
    ).length,
    shipped: orders.filter(
      (o) => normalizeStatusCategory(o.status, o.paymentStatus) === "shipped"
    ).length,
    cancelled: orders.filter(
      (o) => normalizeStatusCategory(o.status, o.paymentStatus) === "cancelled"
    ).length,
  };

  const activeOrdersCount = counts.unpaid + counts.processing + counts.shipped;

  const filteredOrders = orders.filter((ord) => {
    const cat = normalizeStatusCategory(ord.status, ord.paymentStatus);
    if (activeTab !== "all" && cat !== activeTab) {
      return false;
    }

    const q = searchQuery.trim().toLowerCase();
    if (!q) return true;

    const matchCode = ord.orderCode.toLowerCase().includes(q);
    const matchTracking = ord.trackingCode.toLowerCase().includes(q);
    const matchItem = ord.items.some(
      (it) =>
        it.productName.toLowerCase().includes(q) ||
        it.variantName.toLowerCase().includes(q)
    );

    return matchCode || matchTracking || matchItem;
  });

  const tabs: { key: FilterTab; label: string; count: number; dot?: boolean }[] =
    [
      { key: "all", label: "Semua", count: counts.all },
      { key: "unpaid", label: "Belum Bayar", count: counts.unpaid },
      {
        key: "processing",
        label: "Sedang Dikemas",
        count: counts.processing,
      },
      {
        key: "shipped",
        label: "Dikirim",
        count: counts.shipped,
        dot: counts.shipped > 0,
      },
      { key: "cancelled", label: "Dibatalkan", count: counts.cancelled },
    ];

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
        {/* Breadcrumb */}
        <div className="flex flex-wrap items-center gap-1.5 text-[10px] font-semibold tracking-wider text-[#8c776b] uppercase">
          <Link href="/customer/dashboard" className="hover:text-[#7a1212]">
            BERANDA
          </Link>
          <span>/</span>
          <Link href="/customer/profile" className="hover:text-[#7a1212]">
            AKUN SAYA
          </Link>
          <span>/</span>
          <span className="font-bold text-[#7a1212]">PESANAN SAYA</span>
        </div>

        {reviewSavedNotice && (
          <div className="mt-4 flex items-center justify-between rounded-xl border border-emerald-200 bg-[#e8f3ec] px-4 py-2.5 text-xs text-emerald-900">
            <span>{reviewSavedNotice}</span>
            <button
              type="button"
              onClick={() => setReviewSavedNotice(null)}
              className="text-emerald-800 hover:text-emerald-950"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        )}

        <div className="mt-5 grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* Left Sidebar */}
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
                    {email || "member@levanastudio.id"}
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
                  {activeOrdersCount > 0 ? `${activeOrdersCount} AKTIF` : "0 AKTIF"}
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

          {/* Main Column */}
          <div className="space-y-4 lg:col-span-9">
            {/* Search & Status Tabs Bar */}
            <section className="rounded-2xl border border-[#e7dcd0] bg-white p-4">
              <div className="relative">
                <Search className="pointer-events-none absolute top-1/2 left-3.5 h-3.5 w-3.5 -translate-y-1/2 text-[#9c8a7e]" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Cari No. Resi / Produk.."
                  className="w-full rounded-xl border border-[#e7dcd0] bg-[#fbf7f2] py-2 pr-3.5 pl-9 text-xs text-[#241712] placeholder-[#9c8a7e] outline-none focus:border-[#7a1212]"
                />
              </div>

              <div className="mt-3.5 flex flex-wrap items-center gap-2">
                {tabs.map((t) => {
                  const isActive = activeTab === t.key;
                  return (
                    <button
                      key={t.key}
                      type="button"
                      onClick={() => setActiveTab(t.key)}
                      className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-[11px] font-semibold transition ${
                        isActive
                          ? "bg-[#7a1212] text-white"
                          : "border border-[#ede3d7] bg-[#fbf7f2] text-[#523f36] hover:border-[#cbb9a7]"
                      }`}
                    >
                      <span>
                        {t.label} ({t.count})
                      </span>
                      {t.dot && (
                        <span
                          className={`h-1.5 w-1.5 rounded-full ${
                            isActive ? "bg-amber-300" : "bg-[#7a1212]"
                          }`}
                        />
                      )}
                    </button>
                  );
                })}
              </div>
            </section>

            {/* Orders List */}
            {loading ? (
              <div className="rounded-2xl border border-[#e7dcd0] bg-white p-10 text-center text-xs text-[#7c6a60]">
                Memuat daftar pesanan Anda...
              </div>
            ) : filteredOrders.length === 0 ? (
              <div className="rounded-2xl border border-[#e7dcd0] bg-white p-10 text-center">
                <p className="font-serif text-lg font-bold text-[#241712]">
                  Belum ada pesanan yang cocok
                </p>
                <p className="mt-1 text-xs text-[#6b584e]">
                  Coba ubah filter tab status, hapus kata kunci pencarian, atau
                  mulai belanja koleksi Mini Pashmina Levana Studio.
                </p>
                <Link
                  href="/shop"
                  className="mt-4 inline-flex items-center justify-center rounded-xl bg-[#7a1212] px-5 py-2.5 text-[10px] font-bold tracking-wider text-white uppercase hover:bg-[#5e0d0d]"
                >
                  BELANJA SEKARANG
                </Link>
              </div>
            ) : (
              <div className="space-y-4">
                {filteredOrders.map((ord) => {
                  const cat = normalizeStatusCategory(
                    ord.status,
                    ord.paymentStatus
                  );
                  const headerBadge = getOrderHeaderBadge(cat);
                  const totalQty = ord.items.reduce(
                    (acc, it) => acc + it.quantity,
                    0
                  );
                  const isActiveShippingOrProcessing =
                    cat === "shipped" || cat === "processing" || cat === "unpaid";

                  return (
                    <article
                      key={ord.id}
                      className="rounded-2xl border border-[#e7dcd0] bg-white p-5"
                    >
                      {/* Top Meta Line */}
                      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#f2e8dc] pb-3">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-serif text-sm font-bold text-[#7a1212]">
                            {ord.orderCode}
                          </span>
                          <span
                            className={`rounded px-2 py-0.5 text-[9px] font-bold tracking-wider uppercase ${headerBadge.className}`}
                          >
                            {cat === "shipped" || cat === "delivered"
                              ? `• ${headerBadge.label}`
                              : headerBadge.label}
                          </span>
                          <span className="text-[11px] text-[#7c6a60]">
                            • {formatDateTimeId(ord.createdAt)} WIB
                          </span>
                        </div>

                        <p className="text-[11px] text-[#6b584e]">
                          Metode:{" "}
                          <strong className="font-semibold text-[#241712]">
                            {ord.paymentMethod}
                          </strong>{" "}
                          ({ord.paymentStatus})
                        </p>
                      </div>

                      {/* Items Rows */}
                      <div className="divide-y divide-[#f5ede3]">
                        {ord.items.map((it) => (
                          <div
                            key={it.id}
                            className="flex items-start justify-between gap-4 py-3.5"
                          >
                            <div className="flex items-start gap-3.5">
                              <img
                                src={
                                  it.imageUrl || "/images/product-burgundy.png"
                                }
                                alt={it.productName}
                                className="h-16 w-14 shrink-0 rounded-lg border border-[#e7dcd0] bg-[#fbf7f2] object-cover"
                              />
                              <div>
                                <p className="font-serif text-xs font-bold text-[#241712] sm:text-sm">
                                  {it.productName}
                                </p>
                                <p className="mt-0.5 text-[10px] text-[#7c6a60]">
                                  {it.specText || "Ukuran: 160×65 cm"} •{" "}
                                  {it.quantity} pcs • {formatRupiah(it.price)}
                                </p>
                                <p className="text-[10px] text-[#8c776b]">
                                  Bahan: Micro-Modal Silk Touch •{" "}
                                  {it.variantName}
                                </p>
                              </div>
                            </div>

                            <span className="shrink-0 font-serif text-xs font-bold text-[#241712] sm:text-sm">
                              {formatRupiah(it.price * it.quantity)}
                            </span>
                          </div>
                        ))}
                      </div>

                      {/* Tracking / Delivery Summary Box */}
                      {isActiveShippingOrProcessing ? (
                        <div className="mt-1 flex flex-col justify-between gap-2 rounded-xl border border-[#f0e6da] bg-[#fbf7f2] px-4 py-3 sm:flex-row sm:items-center">
                          <div className="flex items-start gap-2.5">
                            <Truck className="mt-0.5 h-4 w-4 shrink-0 text-[#7a1212]" />
                            <div className="text-[11px]">
                              <div className="flex flex-wrap items-center gap-1.5 font-semibold text-[#241712]">
                                <span>{ord.courierName}:</span>
                                <span className="font-mono font-bold text-[#241712]">
                                  {ord.trackingCode ||
                                    "MENUNGGU RESI KURIR"}
                                </span>
                                {ord.trackingCode && (
                                  <button
                                    type="button"
                                    onClick={() =>
                                      handleCopyTracking(
                                        ord.id,
                                        ord.trackingCode
                                      )
                                    }
                                    title="Salin nomor resi"
                                    className="inline-flex items-center gap-0.5 rounded px-1 py-0.5 text-[10px] text-[#7a1212] hover:bg-[#f3e6dc]"
                                  >
                                    {copiedTrackingId === ord.id ? (
                                      <Check className="h-3 w-3 text-emerald-700" />
                                    ) : (
                                      <Copy className="h-3 w-3" />
                                    )}
                                  </button>
                                )}
                              </div>
                              <p className="mt-0.5 text-[#6b584e]">
                                {ord.statusSubtext} •{" "}
                                <strong className="font-semibold text-[#7a1212]">
                                  {ord.shippingEta}
                                </strong>
                              </p>
                            </div>
                          </div>

                          <div className="text-left sm:text-right">
                            <span className="block text-[10px] text-[#7c6a60]">
                              Total Tagihan ({totalQty} Barang):
                            </span>
                            <span className="font-serif text-base font-bold text-[#7a1212]">
                              {formatRupiah(ord.totalAmount)}
                            </span>
                          </div>
                        </div>
                      ) : (
                        <div className="mt-1 flex flex-col justify-between gap-2 rounded-xl border border-[#f0e6da] bg-[#fbf7f2] px-4 py-3 sm:flex-row sm:items-center">
                          <div className="text-[11px] text-[#6b584e]">
                            <p>
                              Total Tagihan (Termasuk Ongkir{" "}
                              {formatRupiah(ord.shippingCost)})
                            </p>
                            <p className="mt-0.5">
                              {cat === "cancelled"
                                ? "Pesanan dibatalkan sebelum pengiriman."
                                : `Paket diterima oleh: ${
                                    ord.customerName || fullName
                                  } pada ${formatDateOnlyId(ord.createdAt)}`}
                            </p>
                          </div>

                          <span className="font-serif text-base font-bold text-[#241712]">
                            {formatRupiah(ord.totalAmount)}
                          </span>
                        </div>
                      )}

                      {/* Footer Action Bar */}
                      <div className="mt-3.5 flex flex-col justify-between gap-3 pt-1 sm:flex-row sm:items-center">
                        <div className="flex items-center gap-1.5 text-[11px] font-medium text-[#7a1212]">
                          {isActiveShippingOrProcessing ? (
                            <>
                              <Clock className="h-3.5 w-3.5" />
                              <span>Rentang pengiriman: 14:00 - 17:00 WIB</span>
                            </>
                          ) : (
                            <span className="text-[#8c776b]">
                              No. Pesanan {ord.orderCode}
                            </span>
                          )}
                        </div>

                        <div className="flex flex-wrap items-center gap-2">
                          {isActiveShippingOrProcessing ? (
                            <>
                              <button
                                type="button"
                                disabled={confirmingOrderId === ord.id}
                                onClick={() =>
                                  handleConfirmPackageReceived(ord)
                                }
                                className="inline-flex items-center gap-1.5 rounded-lg bg-[#7a1212] px-3 py-1.5 text-[10px] font-bold tracking-wider text-white uppercase transition hover:bg-[#5e0d0d] disabled:opacity-60"
                              >
                                <CheckCircle2 className="h-3 w-3" />
                                <span>
                                  {confirmingOrderId === ord.id
                                    ? "MENYIMPAN..."
                                    : "PAKET DITERIMA"}
                                </span>
                              </button>

                              <Link
                                href={`/customer/orders/${encodeURIComponent(
                                  ord.id
                                )}`}
                                className="inline-flex items-center rounded-lg border border-[#dfd2c3] bg-[#fbf7f2] px-3 py-1.5 text-[10px] font-bold tracking-wider text-[#241712] uppercase transition hover:border-[#7a1212] hover:text-[#7a1212]"
                              >
                                LIHAT RINCIAN
                              </Link>

                              <Link
                                href={`/customer/orders/${encodeURIComponent(
                                  ord.id
                                )}`}
                                className="inline-flex items-center gap-1 rounded-lg border border-[#dfd2c3] bg-[#fbf7f2] px-3 py-1.5 text-[10px] font-bold tracking-wider text-[#241712] uppercase transition hover:border-[#7a1212] hover:text-[#7a1212]"
                              >
                                <FileText className="h-3 w-3 text-[#7a1212]" />
                                <span>FAKTUR</span>
                              </Link>
                            </>
                          ) : (
                            <>
                              <button
                                type="button"
                                onClick={() => handleBuyAgainOrder(ord)}
                                className="inline-flex items-center gap-1.5 rounded-lg bg-[#7a1212] px-3 py-1.5 text-[10px] font-bold tracking-wider text-white uppercase transition hover:bg-[#5e0d0d]"
                              >
                                <RotateCcw className="h-3 w-3" />
                                <span>BELI LAGI</span>
                              </button>

                              <Link
                                href={`/customer/orders/${encodeURIComponent(
                                  ord.id
                                )}`}
                                className="inline-flex items-center rounded-lg border border-[#dfd2c3] bg-[#fbf7f2] px-3 py-1.5 text-[10px] font-bold tracking-wider text-[#241712] uppercase transition hover:border-[#7a1212] hover:text-[#7a1212]"
                              >
                                LIHAT RINCIAN
                              </Link>

                              {cat === "delivered" ? (
                                <button
                                  type="button"
                                  onClick={() => {
                                    setReviewOrderTarget(ord);
                                    setReviewRating(5);
                                    setReviewText("");
                                  }}
                                  className="inline-flex items-center gap-1 rounded-lg border border-[#dfd2c3] bg-[#fbf7f2] px-3 py-1.5 text-[10px] font-bold tracking-wider text-[#241712] uppercase transition hover:border-[#7a1212] hover:text-[#7a1212]"
                                >
                                  <Star className="h-3 w-3 text-[#7a1212]" />
                                  <span>TULIS ULASAN</span>
                                </button>
                              ) : (
                                <Link
                                  href={`/customer/orders/${encodeURIComponent(
                                    ord.id
                                  )}`}
                                  className="inline-flex items-center rounded-lg border border-[#dfd2c3] bg-[#fbf7f2] px-3 py-1.5 text-[10px] font-bold tracking-wider text-[#241712] uppercase transition hover:border-[#7a1212] hover:text-[#7a1212]"
                                >
                                  UNDUH INVOICE
                                </Link>
                              )}
                            </>
                          )}
                        </div>
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </main>

      {/* Review Modal */}
      {reviewOrderTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 px-4">
          <form
            onSubmit={handleSubmitReview}
            className="w-full max-w-md rounded-2xl border border-[#e7dcd0] bg-white p-5 shadow-xl"
          >
            <div className="flex items-center justify-between border-b border-[#f2e8dc] pb-3">
              <h2 className="font-serif text-base font-bold text-[#241712]">
                Tulis Ulasan — {reviewOrderTarget.orderCode}
              </h2>
              <button
                type="button"
                onClick={() => setReviewOrderTarget(null)}
                className="rounded-lg p-1 text-[#7c6a60] hover:bg-[#fbf7f2]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="mt-4">
              <label className="block text-[10px] font-bold tracking-wider text-[#6b584e] uppercase">
                PENILAIAN
              </label>
              <div className="mt-1.5 flex items-center gap-2">
                {[1, 2, 3, 4, 5].map((star) => (
                  <button
                    key={star}
                    type="button"
                    onClick={() => setReviewRating(star)}
                    className={`rounded-lg border px-2.5 py-1 text-xs font-bold ${
                      reviewRating >= star
                        ? "border-[#7a1212] bg-[#7a1212] text-white"
                        : "border-[#dfd2c3] bg-[#fbf7f2] text-[#523f36]"
                    }`}
                  >
                    {star} ★
                  </button>
                ))}
              </div>
            </div>

            <div className="mt-3.5">
              <label className="block text-[10px] font-bold tracking-wider text-[#6b584e] uppercase">
                KOMENTAR PESANAN
              </label>
              <textarea
                rows={3}
                required
                value={reviewText}
                onChange={(e) => setReviewText(e.target.value)}
                placeholder="Bagaimana kenyamanan bahan micro-modal dan pengiriman pesanan Anda?"
                className="mt-1.5 w-full rounded-xl border border-[#dfd2c3] bg-[#fbf7f2] p-3 text-xs text-[#241712] outline-none focus:border-[#7a1212]"
              />
            </div>

            <div className="mt-4 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setReviewOrderTarget(null)}
                className="rounded-xl border border-[#dfd2c3] px-4 py-2 text-xs font-semibold text-[#523f36]"
              >
                Batal
              </button>
              <button
                type="submit"
                className="rounded-xl bg-[#7a1212] px-4 py-2 text-xs font-bold text-white uppercase hover:bg-[#5e0d0d]"
              >
                Kirim Ulasan
              </button>
            </div>
          </form>
        </div>
      )}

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

export default function CustomerOrdersPage(): React.JSX.Element {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-[#f7f1ea] text-xs text-[#6b584e]">
          Memuat daftar pesanan...
        </div>
      }
    >
      <CustomerOrdersInner />
    </Suspense>
  );
}