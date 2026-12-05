"use client";

import React from "react";
import {
  ShoppingBag,
  Clock,
  Archive,
  Truck,
  Search,
  Calendar,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Check,
  TrendingUp,
} from "lucide-react";

export type OrderStatusKey =
  | "Belum bayar"
  | "Sedang dikemas"
  | "Dikirim"
  | "Selesai"
  | "Dibatalkan";

export type OrderItem = {
  id: string;
  rowNo: string;
  orderCode: string;
  serviceBadge: "Regular" | "Express";
  dateLabel: string;
  timeLabel: string;
  customerName: string;
  customerRoleOrCampus: string;
  customerCity: string;
  customerPhone: string;
  customerAddress: string;
  itemTitle: string;
  itemMeta: string;
  itemImage: string;
  courierName: string;
  courierEta: string;
  shippingCost: number;
  trackingCode?: string;
  totalPrice: number;
  paymentMethod: string;
  paymentStatus: "Berhasil" | "Menunggu";
  paymentDeadlineText?: string;
  status: OrderStatusKey;
  statusSubtext?: string;
};

const PLACEHOLDER_IMG = "/images/products/placeholder.jpg";

export const INITIAL_ORDERS: OrderItem[] = [
  {
    id: "1",
    rowNo: "01",
    orderCode: "#LVN-98421",
    serviceBadge: "Regular",
    dateLabel: "14 Agu 2024",
    timeLabel: "14:20 WIB",
    customerName: "Anisa Safira",
    customerRoleOrCampus: "Mahasiswi UI",
    customerCity: "Depok",
    customerPhone: "+62 812-9988-7711",
    customerAddress:
      "Asrama Mahasiswi UI Gedung C No. 204, Pondok Cina, Beji, Kota Depok, Jawa Barat 16424",
    itemTitle: "Silk Touch - Burgundy",
    itemMeta: "Qty: 2 pcs • Wine Edition",
    itemImage: "/images/products/burgundy.jpg",
    courierName: "JNE Reguler",
    courierEta: "Estimasi 2–3 Hari",
    shippingCost: 18000,
    totalPrice: 256000,
    paymentMethod: "BCA Virtual Account",
    paymentStatus: "Berhasil",
    status: "Sedang dikemas",
    statusSubtext: "Siap Dikemas",
  },
  {
    id: "2",
    rowNo: "02",
    orderCode: "#LVN-98420",
    serviceBadge: "Express",
    dateLabel: "14 Agu 2024",
    timeLabel: "13:05 WIB",
    customerName: "Dinda Kirana",
    customerRoleOrCampus: "ITB Bandung",
    customerCity: "",
    customerPhone: "+62 857-1234-9090",
    customerAddress:
      "Jl. Ganesha No. 10, Lb. Siliwangi, Coblong, Kota Bandung, Jawa Barat",
    itemTitle: "Silk Touch - Espresso",
    itemMeta: "Qty: 1 pcs • Brown Earth",
    itemImage: "/images/products/espresso.jpg",
    courierName: "JNE Express",
    courierEta: "Estimasi 1 Hari",
    shippingCost: 19000,
    trackingCode: "JNE-90218841",
    totalPrice: 137000,
    paymentMethod: "QRIS Instant",
    paymentStatus: "Berhasil",
    status: "Dikirim",
    statusSubtext: "JNE-90218841",
  },
  {
    id: "3",
    rowNo: "03",
    orderCode: "#LVN-98419",
    serviceBadge: "Regular",
    dateLabel: "14 Agu 2024",
    timeLabel: "11:45 WIB",
    customerName: "Nabila Putri",
    customerRoleOrCampus: "UGM Yogyakarta",
    customerCity: "",
    customerPhone: "+62 821-4433-2211",
    customerAddress:
      "Jl. Bulaksumur, Caturtunggal, Depok, Kabupaten Sleman, DI Yogyakarta",
    itemTitle: "Silk Touch - Sage Olive",
    itemMeta: "Qty: 3 pcs • Bundle Chic",
    itemImage: "/images/products/sage.jpg",
    courierName: "SiCepat Reguler",
    courierEta: "Estimasi 2–3 Hari",
    shippingCost: 18000,
    trackingCode: "SCP-88120492",
    totalPrice: 375000,
    paymentMethod: "GoPay E-Wallet",
    paymentStatus: "Berhasil",
    status: "Dikirim",
    statusSubtext: "SCP-88120492",
  },
  {
    id: "4",
    rowNo: "04",
    orderCode: "#LVN-98418",
    serviceBadge: "Regular",
    dateLabel: "14 Agu 2024",
    timeLabel: "09:12 WIB",
    customerName: "Syifa Aulia",
    customerRoleOrCampus: "Unpad Jatinangor",
    customerCity: "",
    customerPhone: "+62 896-7788-9900",
    customerAddress:
      "Jl. Raya Bandung-Sumedang KM 21, Jatinangor, Kabupaten Sumedang, Jawa Barat",
    itemTitle: "Silk Touch - Oat Cream",
    itemMeta: "Qty: 1 pcs • Everyday Basic",
    itemImage: "/images/products/sage.jpg",
    courierName: "J&T Reguler",
    courierEta: "Estimasi 1–2 Hari",
    shippingCost: 18000,
    totalPrice: 128000,
    paymentMethod: "Mandiri Virtual Account",
    paymentStatus: "Berhasil",
    status: "Sedang dikemas",
    statusSubtext: "Packing Batch 2",
  },
  {
    id: "5",
    rowNo: "05",
    orderCode: "#LVN-98417",
    serviceBadge: "Regular",
    dateLabel: "14 Agu 2024",
    timeLabel: "08:30 WIB",
    customerName: "Zahra Amelia",
    customerRoleOrCampus: "Binus Anggrek",
    customerCity: "Jakarta",
    customerPhone: "+62 813-5566-7788",
    customerAddress:
      "Jl. Kebon Jeruk Raya No. 27, Kemanggisan, Palmerah, Jakarta Barat",
    itemTitle: "Silk Touch - Rose Quartz",
    itemMeta: "Qty: 1 pcs • Pastel Edition",
    itemImage: "/images/products/dusty-rose.jpg",
    courierName: "JNE Reguler",
    courierEta: "Estimasi 2–3 Hari",
    shippingCost: 18000,
    totalPrice: 128000,
    paymentMethod: "BCA Virtual Account",
    paymentStatus: "Menunggu",
    paymentDeadlineText: "Sisa 11 jam 40m",
    status: "Belum bayar",
  },
  {
    id: "6",
    rowNo: "06",
    orderCode: "#LVN-98416",
    serviceBadge: "Regular",
    dateLabel: "13 Agu 2024",
    timeLabel: "17:50 WIB",
    customerName: "Fathia Nurul",
    customerRoleOrCampus: "Undip Semarang",
    customerCity: "",
    customerPhone: "+62 878-1122-3344",
    customerAddress:
      "Jl. Prof. Sudarto SH, Tembalang, Kota Semarang, Jawa Tengah",
    itemTitle: "Silk Touch - Midnight Noir",
    itemMeta: "Qty: 2 pcs • Timeless Black",
    itemImage: "/images/products/espresso.jpg",
    courierName: "JNE Reguler",
    courierEta: "Estimasi 2–3 Hari",
    shippingCost: 18000,
    totalPrice: 248000,
    paymentMethod: "ShopeePay",
    paymentStatus: "Berhasil",
    status: "Selesai",
    statusSubtext: "Diterima Customer",
  },
];

const STATUS_BADGE_MAP: Record<
  OrderStatusKey,
  { pill: string; dot: string; subtextColor: string }
> = {
  "Sedang dikemas": {
    pill: "bg-sky-50 text-sky-700 border border-sky-100",
    dot: "bg-sky-500",
    subtextColor: "text-sky-700",
  },
  Dikirim: {
    pill: "bg-indigo-50 text-indigo-700 border border-indigo-100",
    dot: "bg-indigo-600",
    subtextColor: "text-indigo-600",
  },
  "Belum bayar": {
    pill: "bg-[#f3ece4] text-[#6d5a4c] border border-[#e6dcd0]",
    dot: "bg-[#6d5a4c]",
    subtextColor: "text-[#897a70]",
  },
  Selesai: {
    pill: "bg-emerald-50 text-emerald-700 border border-emerald-200",
    dot: "bg-emerald-600",
    subtextColor: "text-emerald-600",
  },
  Dibatalkan: {
    pill: "bg-red-50 text-red-700 border border-red-200",
    dot: "bg-red-600",
    subtextColor: "text-red-600",
  },
};

function formatRupiah(amount: number) {
  return `Rp ${Number(amount || 0).toLocaleString("id-ID")}`;
}

type OrdersListViewProps = {
  orders: OrderItem[];
  isUsingFallback: boolean;
  searchQuery: string;
  onSearchChange: (val: string) => void;
  dropdownStatus: string;
  onDropdownStatusChange: (val: string) => void;
  activeTab: string;
  onActiveTabChange: (val: string) => void;
  dateRangeLabel: string;
  onDateRangeChange: (val: string) => void;
  page: number;
  onPageChange: (nextPage: number) => void;
  onSelectOrder: (order: OrderItem) => void;
};

export default function OrdersListView({
  orders,
  isUsingFallback,
  searchQuery,
  onSearchChange,
  dropdownStatus,
  onDropdownStatusChange,
  activeTab,
  onActiveTabChange,
  dateRangeLabel,
  onDateRangeChange,
  page,
  onPageChange,
  onSelectOrder,
}: OrdersListViewProps): React.JSX.Element {
  const pageSize = 6;

  const totalAllOrders = isUsingFallback ? 148 : orders.length;
  const waitingPaymentCount = isUsingFallback
    ? 18
    : orders.filter((o) => o.status === "Belum bayar").length;
  const needProcessCount = isUsingFallback
    ? 24
    : orders.filter((o) => o.status === "Sedang dikemas").length;
  const shippingCount = isUsingFallback
    ? 42
    : orders.filter((o) => o.status === "Dikirim").length;
  const completedCount = isUsingFallback
    ? 60
    : orders.filter((o) => o.status === "Selesai").length;
  const cancelledCount = isUsingFallback
    ? 4
    : orders.filter((o) => o.status === "Dibatalkan").length;

  const effectiveStatusFilter = activeTab !== "Semua" ? activeTab : dropdownStatus;

  const filteredOrders = orders.filter((order) => {
    const q = searchQuery.trim().toLowerCase();
    const matchesSearch =
      !q ||
      order.orderCode.toLowerCase().includes(q) ||
      order.customerName.toLowerCase().includes(q) ||
      order.itemTitle.toLowerCase().includes(q);

    const matchesStatus =
      effectiveStatusFilter === "Semua" || order.status === effectiveStatusFilter;

    return matchesSearch && matchesStatus;
  });

  const totalPages = isUsingFallback
    ? 25
    : Math.max(1, Math.ceil(filteredOrders.length / pageSize));
  const currentPage = Math.min(page, totalPages);
  const visibleOrders = filteredOrders.slice(
    (currentPage - 1) * pageSize,
    currentPage * pageSize
  );

  const quickTabs: {
    key: string;
    label: string;
    count: number;
    showBlueDot?: boolean;
    pillClass: string;
  }[] = [
    {
      key: "Semua",
      label: `Semua Pesanan (${totalAllOrders})`,
      count: totalAllOrders,
      pillClass: "bg-white/20 text-white",
    },
    {
      key: "Belum bayar",
      label: "Menunggu Bayar",
      count: waitingPaymentCount,
      pillClass: "bg-[#f3e6cc] text-[#8a6219]",
    },
    {
      key: "Sedang dikemas",
      label: "Perlu Diproses",
      count: needProcessCount,
      showBlueDot: true,
      pillClass: "bg-[#e3f2fd] text-[#1d6fa5]",
    },
    {
      key: "Dikirim",
      label: `Dikirim (${shippingCount})`,
      count: shippingCount,
      pillClass: "bg-[#eee8e1] text-[#57443c]",
    },
    {
      key: "Selesai",
      label: `Selesai (${completedCount})`,
      count: completedCount,
      pillClass: "bg-[#eee8e1] text-[#57443c]",
    },
    {
      key: "Dibatalkan",
      label: `Dibatalkan (${cancelledCount})`,
      count: cancelledCount,
      pillClass: "bg-[#eee8e1] text-[#57443c]",
    },
  ];

  return (
    <div className="space-y-5">
      <div>
        <p className="text-[10px] font-bold tracking-wider text-[#897a70] uppercase">
          PESANAN / <span className="text-[#800a0a]">DAFTAR PESANAN</span>
        </p>
        <h1 className="mt-1 font-serif text-3xl font-bold text-[#2d221b]">
          Daftar Pesanan
        </h1>
        <p className="mt-1 text-xs text-[#6d5a4c]">
          Kelola status pemesanan, verifikasi pembayaran, dan input resi pengiriman kurir Mini Pashmina.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <div className="rounded-xl border border-[#eee3d9] bg-white p-4">
          <div className="flex items-start justify-between">
            <span className="text-[10px] font-bold tracking-wider text-[#897a70] uppercase leading-snug">
              TOTAL SELURUH
              <br />
              PESANAN
            </span>
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#f6eee5] text-[#57443c]">
              <ShoppingBag className="h-4 w-4" />
            </div>
          </div>
          <p className="mt-3 font-serif text-xl font-bold text-[#2d221b]">
            {totalAllOrders} Pesanan
          </p>
          <p className="mt-1.5 flex items-center gap-1 text-[11px] font-semibold text-emerald-700">
            <TrendingUp className="h-3.5 w-3.5" />
            <span>+12% dari pekan lalu</span>
          </p>
        </div>

        <div className="rounded-xl border border-[#f5e3b3] bg-[#fffdf7] p-4">
          <div className="flex items-start justify-between">
            <span className="text-[10px] font-bold tracking-wider text-[#9c7324] uppercase leading-snug">
              MENUNGGU
              <br />
              PEMBAYARAN
            </span>
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#fef3d6] text-[#b47b14]">
              <Clock className="h-4 w-4" />
            </div>
          </div>
          <div className="mt-3 flex items-center gap-2">
            <p className="font-serif text-xl font-bold text-[#2d221b]">
              {waitingPaymentCount} Pesanan
            </p>
            <span className="rounded bg-[#fef0c7] px-2 py-0.5 text-[10px] font-bold text-[#9c7324]">
              Prioritas
            </span>
          </div>
          <p className="mt-1.5 text-[11px] text-[#9c7324]">
            • Perlu konfirmasi / Expired batas 24 jam
          </p>
        </div>

        <div className="rounded-xl border border-[#d6e8f7] bg-[#f9fcff] p-4">
          <div className="flex items-start justify-between">
            <span className="text-[10px] font-bold tracking-wider text-[#2e6f9e] uppercase leading-snug">
              PERLU DIPROSES
            </span>
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#e6f2fc] text-[#2563eb]">
              <Archive className="h-4 w-4" />
            </div>
          </div>
          <p className="mt-3 font-serif text-xl font-bold text-[#2d221b]">
            {needProcessCount} Pesanan
          </p>
        </div>

        <div className="rounded-xl border border-[#dbe3fa] bg-[#fafbff] p-4">
          <div className="flex items-start justify-between">
            <span className="text-[10px] font-bold tracking-wider text-[#4f67b8] uppercase leading-snug">
              DALAM PENGIRIMAN
            </span>
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#e8edfd] text-[#4358b0]">
              <Truck className="h-4 w-4" />
            </div>
          </div>
          <p className="mt-3 font-serif text-xl font-bold text-[#2d221b]">
            {shippingCount} Pesanan
          </p>
        </div>
      </div>

      <section className="rounded-xl border border-[#eee3d9] bg-white p-4 space-y-3.5">
        <div className="flex flex-col gap-2.5 md:flex-row md:items-center">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#897a70]" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => {
                onSearchChange(e.target.value);
                onPageChange(1);
              }}
              placeholder="Cari nomor pesanan (#LVN-...) atau nama customer..."
              className="w-full rounded-lg border border-[#e8dfd3] bg-[#fdfaf7] py-2.5 pr-3.5 pl-10 text-xs text-[#2d221b] placeholder:text-[#9c8e83] outline-none focus:border-[#800a0a]"
            />
          </div>

          <div className="relative md:w-36">
            <select
              value={dropdownStatus}
              onChange={(e) => {
                onDropdownStatusChange(e.target.value);
                onActiveTabChange("Semua");
                onPageChange(1);
              }}
              className="w-full appearance-none rounded-lg border border-[#e8dfd3] bg-white py-2.5 pr-8 pl-3.5 text-xs font-medium text-[#2d221b] outline-none focus:border-[#800a0a]"
            >
              <option value="Semua">Status: Semua</option>
              <option value="Belum bayar">Belum bayar</option>
              <option value="Sedang dikemas">Sedang dikemas</option>
              <option value="Dikirim">Dikirim</option>
              <option value="Selesai">Selesai</option>
              <option value="Dibatalkan">Dibatalkan</option>
            </select>
            <ChevronDown className="pointer-events-none absolute top-1/2 right-2.5 h-3.5 w-3.5 -translate-y-1/2 text-[#6d5a4c]" />
          </div>

          <div className="relative md:w-52">
            <Calendar className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-[#6d5a4c]" />
            <select
              value={dateRangeLabel}
              onChange={(e) => {
                onDateRangeChange(e.target.value);
                onPageChange(1);
              }}
              className="w-full appearance-none rounded-lg border border-[#e8dfd3] bg-white py-2.5 pr-7 pl-9 text-xs font-medium text-[#2d221b] outline-none focus:border-[#800a0a]"
            >
              <option value="1 Agu 2024 - 15 Agu 2024">
                1 Agu 2024 - 15 Agu 2024
              </option>
              <option value="16 Agu 2024 - 31 Agu 2024">
                16 Agu 2024 - 31 Agu 2024
              </option>
              <option value="Semua Tanggal">Semua Tanggal</option>
            </select>
            <ChevronDown className="pointer-events-none absolute top-1/2 right-2.5 h-3.5 w-3.5 -translate-y-1/2 text-[#6d5a4c]" />
          </div>
        </div>

        <div className="flex items-center gap-2 overflow-x-auto pb-1">
          {quickTabs.map((tab) => {
            const isSelected =
              activeTab === tab.key ||
              (tab.key === "Semua" &&
                activeTab === "Semua" &&
                dropdownStatus === "Semua");

            return (
              <button
                key={tab.key}
                type="button"
                onClick={() => {
                  onActiveTabChange(tab.key);
                  onDropdownStatusChange("Semua");
                  onPageChange(1);
                }}
                className={`inline-flex shrink-0 items-center gap-2 rounded-lg px-3.5 py-2 text-xs font-medium transition-colors ${
                  isSelected
                    ? "bg-[#800a0a] font-semibold text-white"
                    : "bg-[#f8f3ed] text-[#4a3b32] hover:bg-[#efe6da]"
                }`}
              >
                <span>{tab.label}</span>
                {tab.key !== "Semua" &&
                  !tab.label.includes(`(${tab.count})`) && (
                    <span
                      className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-bold ${
                        isSelected ? "bg-white/20 text-white" : tab.pillClass
                      }`}
                    >
                      {tab.showBlueDot && (
                        <span className="h-1.5 w-1.5 rounded-full bg-sky-500" />
                      )}
                      {tab.count}
                    </span>
                  )}
              </button>
            );
          })}
        </div>
      </section>

      <section className="overflow-hidden rounded-xl border border-[#eee3d9] bg-white">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[1020px] text-left text-xs">
            <thead>
              <tr className="border-b border-[#eee3d9] bg-[#fdfaf7] text-[10px] font-bold tracking-wider text-[#897a70] uppercase">
                <th className="px-4 py-3.5">NO. &amp; ID PESANAN</th>
                <th className="px-4 py-3.5">TANGGAL &amp; WAKTU</th>
                <th className="px-4 py-3.5">NAMA CUSTOMER</th>
                <th className="px-4 py-3.5">ITEM MINI PASHMINA</th>
                <th className="px-4 py-3.5">TOTAL PEMBAYARAN</th>
                <th className="px-4 py-3.5">STATUS PEMBAYARAN</th>
                <th className="px-4 py-3.5">STATUS PESANAN</th>
                <th className="px-4 py-3.5 text-center">AKSI</th>
              </tr>
            </thead>

            <tbody>
              {visibleOrders.map((order, idx) => {
                const style = STATUS_BADGE_MAP[order.status];
                const isHighlightedRow = idx === 0;

                return (
                  <tr
                    key={order.id}
                    className={`border-b border-[#f3ebe2] last:border-0 transition-colors ${
                      isHighlightedRow
                        ? "bg-[#fffaf5]"
                        : "bg-white hover:bg-[#fffaf7]"
                    }`}
                  >
                    <td className="px-4 py-4 align-top">
                      <div className="flex items-start gap-2">
                        <span className="text-[11px] font-medium text-[#897a70]">
                          {order.rowNo}
                        </span>
                        <div>
                          <p className="font-bold text-[#800a0a]">
                            {order.orderCode.slice(0, 5)}
                          </p>
                          <p className="font-bold text-[#800a0a]">
                            {order.orderCode.slice(5)}
                          </p>
                          <span className="mt-1.5 inline-block rounded border border-[#e8dfd3] bg-[#fdfaf7] px-1.5 py-0.5 text-[10px] text-[#6d5a4c]">
                            {order.serviceBadge}
                          </span>
                        </div>
                      </div>
                    </td>

                    <td className="px-4 py-4 align-top whitespace-nowrap">
                      <p className="font-medium text-[#2d221b]">
                        {order.dateLabel}
                      </p>
                      <p className="mt-1 text-[11px] text-[#897a70]">
                        {order.timeLabel}
                      </p>
                    </td>

                    <td className="px-4 py-4 align-top">
                      <p className="font-bold text-[#2d221b]">
                        {order.customerName}
                      </p>
                      {order.customerRoleOrCampus && (
                        <p className="mt-0.5 text-[11px] text-[#897a70]">
                          {order.customerRoleOrCampus}
                        </p>
                      )}
                      {order.customerCity && (
                        <p className="text-[11px] text-[#897a70]">
                          {order.customerCity}
                        </p>
                      )}
                      {order.customerPhone && (
                        <p className="mt-1 text-[11px] text-[#897a70]">
                          {order.customerPhone}
                        </p>
                      )}
                    </td>

                    <td className="px-4 py-4 align-top">
                      <div className="flex items-start gap-2.5">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={order.itemImage}
                          alt={order.itemTitle}
                          className="h-9 w-9 shrink-0 rounded-md border border-[#eee3d9] bg-[#f6eee5] object-cover"
                          onError={(e) => {
                            const img = e.currentTarget;
                            img.onerror = null;
                            img.src = PLACEHOLDER_IMG;
                          }}
                        />
                        <div>
                          <p className="font-semibold text-[#2d221b]">
                            {order.itemTitle}
                          </p>
                          <p className="mt-0.5 text-[11px] text-[#897a70]">
                            {order.itemMeta}
                          </p>
                        </div>
                      </div>
                    </td>

                    <td className="px-4 py-4 align-top whitespace-nowrap">
                      <p className="font-bold text-[#2d221b]">
                        {formatRupiah(order.totalPrice)}
                      </p>
                      <p className="mt-1 text-[11px] text-[#897a70]">
                        {order.paymentMethod}
                      </p>
                    </td>

                    <td className="px-4 py-4 align-top whitespace-nowrap">
                      {order.paymentStatus === "Berhasil" ? (
                        <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-2.5 py-1 text-[11px] font-semibold text-emerald-700">
                          <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                          <span>Berhasil</span>
                        </span>
                      ) : (
                        <div>
                          <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-50 px-2.5 py-1 text-[11px] font-semibold text-amber-700">
                            <span className="h-1.5 w-1.5 rounded-full bg-amber-500" />
                            <span>Menunggu</span>
                          </span>
                          {order.paymentDeadlineText && (
                            <p className="mt-1.5 text-[10px] font-medium text-amber-700">
                              {order.paymentDeadlineText}
                            </p>
                          )}
                        </div>
                      )}
                    </td>

                    <td className="px-4 py-4 align-top whitespace-nowrap">
                      <span
                        className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-semibold ${style.pill}`}
                      >
                        {order.status === "Selesai" ? (
                          <Check className="h-3 w-3 text-emerald-600" />
                        ) : (
                          <span
                            className={`h-1.5 w-1.5 rounded-full ${style.dot}`}
                          />
                        )}
                        <span>{order.status}</span>
                      </span>

                      {order.statusSubtext && (
                        <p
                          className={`mt-1.5 text-[11px] font-medium ${style.subtextColor}`}
                        >
                          {order.statusSubtext}
                        </p>
                      )}
                    </td>

                    <td className="px-4 py-4 align-top text-center">
                      <button
                        type="button"
                        onClick={() => onSelectOrder(order)}
                        className="inline-flex flex-col items-center justify-center rounded-lg border border-[#e6dcd1] bg-white px-3 py-1.5 text-[11px] font-medium text-[#2d221b] leading-tight transition-colors hover:bg-[#faf6f0]"
                      >
                        <span>Lihat</span>
                        <span>Detail</span>
                      </button>
                    </td>
                  </tr>
                );
              })}

              {visibleOrders.length === 0 && (
                <tr>
                  <td
                    colSpan={8}
                    className="py-12 text-center text-xs text-[#897a70]"
                  >
                    Tidak ada pesanan yang sesuai dengan filter.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#eee3d9] bg-[#fdfaf7] px-5 py-3.5 text-xs">
          <p className="text-[#6d5a4c]">
            Menampilkan{" "}
            <strong className="font-semibold text-[#2d221b]">
              {filteredOrders.length === 0
                ? 0
                : (currentPage - 1) * pageSize + 1}
            </strong>{" "}
            –{" "}
            <strong className="font-semibold text-[#2d221b]">
              {Math.min(currentPage * pageSize, filteredOrders.length)}
            </strong>{" "}
            dari{" "}
            <strong className="font-semibold text-[#2d221b]">
              {totalAllOrders}
            </strong>{" "}
            pesanan aktif
          </p>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              disabled={currentPage === 1}
              onClick={() => onPageChange(Math.max(1, currentPage - 1))}
              className="inline-flex items-center gap-1 rounded-lg border border-[#e6dcd1] bg-white px-3 py-1.5 text-xs font-medium text-[#57443c] hover:bg-[#faf6f0] disabled:cursor-not-allowed disabled:opacity-40"
            >
              <ChevronLeft className="h-3.5 w-3.5" />
              <span>Sebelumnya</span>
            </button>

            <button
              type="button"
              onClick={() => onPageChange(1)}
              className={`h-7 min-w-[28px] rounded-lg px-2 text-xs font-bold ${
                currentPage === 1
                  ? "bg-[#800a0a] text-white"
                  : "border border-[#e6dcd1] bg-white text-[#2d221b]"
              }`}
            >
              1
            </button>

            {totalPages >= 2 && (
              <button
                type="button"
                onClick={() => onPageChange(2)}
                className={`h-7 min-w-[28px] rounded-lg px-2 text-xs font-medium ${
                  currentPage === 2
                    ? "bg-[#800a0a] text-white font-bold"
                    : "border border-[#e6dcd1] bg-white text-[#2d221b] hover:bg-[#faf6f0]"
                }`}
              >
                2
              </button>
            )}

            {totalPages >= 3 && (
              <button
                type="button"
                onClick={() => onPageChange(3)}
                className={`h-7 min-w-[28px] rounded-lg px-2 text-xs font-medium ${
                  currentPage === 3
                    ? "bg-[#800a0a] text-white font-bold"
                    : "border border-[#e6dcd1] bg-white text-[#2d221b] hover:bg-[#faf6f0]"
                }`}
              >
                3
              </button>
            )}

            {totalPages > 4 && (
              <span className="px-1.5 text-[#897a70]">...</span>
            )}

            {totalPages > 3 && (
              <button
                type="button"
                onClick={() => onPageChange(totalPages)}
                className={`h-7 min-w-[28px] rounded-lg px-2 text-xs font-medium ${
                  currentPage === totalPages
                    ? "bg-[#800a0a] text-white font-bold"
                    : "border border-[#e6dcd1] bg-white text-[#2d221b] hover:bg-[#faf6f0]"
                }`}
              >
                {totalPages}
              </button>
            )}

            <button
              type="button"
              disabled={currentPage >= totalPages}
              onClick={() => onPageChange(Math.min(totalPages, currentPage + 1))}
              className="inline-flex items-center gap-1 rounded-lg border border-[#e6dcd1] bg-white px-3 py-1.5 text-xs font-medium text-[#2d221b] hover:bg-[#faf6f0] disabled:cursor-not-allowed disabled:opacity-40"
            >
              <span>Selanjutnya</span>
              <ChevronRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      </section>
    </div>
  );
}