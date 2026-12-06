import { NextRequest, NextResponse } from "next/server";

// Dipanggil oleh components/ShippingEstimator.tsx
//   GET  /api/rajaongkir?search=bekasi        -> cari kota/kecamatan tujuan
//   POST /api/rajaongkir {destination, weight, courier} -> hitung ongkir
//
// Mode:
// - Ada RAJAONGKIR_API_KEY (+ RAJAONGKIR_ORIGIN_ID untuk hitung tarif): memanggil
//   API RajaOngkir (Komerce).
// - Tanpa key: mode DEMO (daftar kota contoh + tarif taksiran) supaya checkout
//   tetap bisa dicoba tanpa akun RajaOngkir.

const BASE_URL =
  process.env.RAJAONGKIR_BASE_URL || "https://rajaongkir.komerce.id/api/v1";

const DEMO_DESTINATIONS = [
  "Bekasi Barat, Kota Bekasi, Jawa Barat",
  "Bekasi Selatan, Kota Bekasi, Jawa Barat",
  "Bekasi Timur, Kota Bekasi, Jawa Barat",
  "Bekasi Utara, Kota Bekasi, Jawa Barat",
  "Mustika Jaya, Kota Bekasi, Jawa Barat",
  "Cibitung, Kabupaten Bekasi, Jawa Barat",
  "Kebayoran Baru, Jakarta Selatan, DKI Jakarta",
  "Pancoran, Jakarta Selatan, DKI Jakarta",
  "Menteng, Jakarta Pusat, DKI Jakarta",
  "Cengkareng, Jakarta Barat, DKI Jakarta",
  "Pulo Gadung, Jakarta Timur, DKI Jakarta",
  "Kelapa Gading, Jakarta Utara, DKI Jakarta",
  "Beji, Kota Depok, Jawa Barat",
  "Bogor Tengah, Kota Bogor, Jawa Barat",
  "Serpong, Kota Tangerang Selatan, Banten",
  "Coblong, Kota Bandung, Jawa Barat",
  "Gubeng, Kota Surabaya, Jawa Timur",
  "Semarang Tengah, Kota Semarang, Jawa Tengah",
  "Depok, Kabupaten Sleman, DI Yogyakarta",
].map((label, i) => ({ id: `demo-${i + 1}`, label }));

const DEMO_RATES = [
  { name: "JNE", code: "jne", service: "REG", description: "Layanan Reguler", cost: 12000, etd: "2-3" },
  { name: "SiCepat", code: "sicepat", service: "BEST", description: "Besok Sampai Tujuan", cost: 18000, etd: "1" },
  { name: "J&T Express", code: "jnt", service: "EZ", description: "Layanan Reguler J&T", cost: 13000, etd: "2-3" },
];

export async function GET(req: NextRequest) {
  const search = (req.nextUrl.searchParams.get("search") || "").trim();
  if (search.length < 3) return NextResponse.json({ data: [] });

  const apiKey = process.env.RAJAONGKIR_API_KEY;

  if (!apiKey) {
    const q = search.toLowerCase();
    const data = DEMO_DESTINATIONS.filter((d) =>
      d.label.toLowerCase().includes(q)
    ).slice(0, 8);
    return NextResponse.json({ mode: "demo", data });
  }

  try {
    const res = await fetch(
      `${BASE_URL}/destination/domestic-destination?search=${encodeURIComponent(
        search
      )}&limit=10&offset=0`,
      { headers: { key: apiKey }, cache: "no-store" }
    );
    const json = await res.json().catch(() => ({}));
    if (!res.ok) {
      return NextResponse.json(
        { error: json?.meta?.message || "Gagal mencari tujuan", data: [] },
        { status: 502 }
      );
    }
    return NextResponse.json({
      data: Array.isArray(json?.data) ? json.data : [],
    });
  } catch {
    return NextResponse.json(
      { error: "Tidak bisa terhubung ke RajaOngkir", data: [] },
      { status: 502 }
    );
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const destination = String(body.destination ?? "").trim();
    const weight = Math.max(1, Math.round(Number(body.weight || 0)));
    const courier = String(body.courier || "jne:sicepat:jnt").trim();

    if (!destination) {
      return NextResponse.json(
        { error: "destination wajib diisi", data: [] },
        { status: 400 }
      );
    }

    const apiKey = process.env.RAJAONGKIR_API_KEY;
    const origin = process.env.RAJAONGKIR_ORIGIN_ID;

    // Mode demo: tanpa key, atau tujuan berasal dari daftar demo.
    if (!apiKey || !origin || destination.startsWith("demo-")) {
      return NextResponse.json({ mode: "demo", data: DEMO_RATES });
    }

    const form = new URLSearchParams({
      origin,
      destination,
      weight: String(weight),
      courier,
      price: "lowest",
    });

    const res = await fetch(`${BASE_URL}/calculate/domestic-cost`, {
      method: "POST",
      headers: {
        key: apiKey,
        "Content-Type": "application/x-www-form-urlencoded",
      },
      body: form.toString(),
      cache: "no-store",
    });
    const json = await res.json().catch(() => ({}));

    if (!res.ok) {
      return NextResponse.json(
        { error: json?.meta?.message || "Gagal menghitung ongkir", data: [] },
        { status: 502 }
      );
    }

    const list = Array.isArray(json?.data) ? json.data : [];

    // Sembunyikan layanan kargo/trucking (tidak cocok untuk paket pashmina)
    const isCargo = (r: Record<string, unknown>) =>
      /trucking|kargo|cargo/i.test(String(r.description ?? "")) ||
      /^(JTR|GOKIL|CARGO)/i.test(String(r.service ?? ""));

    const data = list
      .filter((r: Record<string, unknown>) => !isCargo(r))
      .map((r: Record<string, unknown>) => {
        // "2-3 day" -> "2-3", "0 day" atau kosong -> "1"
        const etd = String(r.etd ?? "")
          .replace(/\s*(days?|hari)\s*$/i, "")
          .trim();
        return {
          name: String(r.name ?? r.code ?? ""),
          code: String(r.code ?? "").toLowerCase(),
          service: String(r.service ?? ""),
          description: String(r.description ?? ""),
          cost: Number(r.cost ?? 0),
          etd: etd === "" || etd === "0" ? "1" : etd,
        };
      });
    return NextResponse.json({ data });
  } catch {
    return NextResponse.json(
      { error: "Terjadi kesalahan saat menghitung ongkir", data: [] },
      { status: 500 }
    );
  }
}
