"use client";

import React, { useEffect, useState } from "react";
import { Truck, Search, Loader2 } from "lucide-react";

type DestinationOption = {
  id: number | string;
  label?: string;
  subdistrict_name?: string;
  district_name?: string;
  city_name?: string;
  province_name?: string;
  zip_code?: string;
};

export type ShippingRateOption = {
  name: string;
  code: string;
  service: string;
  description: string;
  cost: number;
  etd: string;
};

type ShippingEstimatorProps = {
  totalItems: number;
  selectShippingAction: (rate: ShippingRateOption | null) => void;
};

const FALLBACK_RATES: ShippingRateOption[] = [
  {
    name: "JNE",
    code: "jne",
    service: "REG",
    description: "Layanan Reguler",
    cost: 12000,
    etd: "2-3",
  },
  {
    name: "SiCepat",
    code: "sicepat",
    service: "BEST",
    description: "Besok Sampai Tujuan",
    cost: 18000,
    etd: "1",
  },
  {
    name: "J&T Express",
    code: "jnt",
    service: "EZ",
    description: "Layanan Reguler J&T",
    cost: 13000,
    etd: "2-3",
  },
];

export function ShippingEstimator({
  totalItems,
  selectShippingAction,
}: ShippingEstimatorProps) {
  const [keyword, setKeyword] = useState("");
  const [destinations, setDestinations] = useState<DestinationOption[]>([]);
  const [selectedDest, setSelectedDest] = useState<DestinationOption | null>(
    null
  );
  const [loadingDest, setLoadingDest] = useState(false);

  const [rates, setRates] = useState<ShippingRateOption[]>([]);
  const [selectedRateKey, setSelectedRateKey] = useState<string>("");
  const [loadingRates, setLoadingRates] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const totalWeightGram = Math.max(150, totalItems * 150);

  useEffect(() => {
    if (selectedDest && keyword === selectedDest.label) return;
    if (keyword.trim().length < 3) {
      setDestinations([]);
      return;
    }

    const timer = setTimeout(async () => {
      setLoadingDest(true);
      try {
        const res = await fetch(
          `/api/rajaongkir?search=${encodeURIComponent(keyword.trim())}`
        );
        const json = await res.json();
        setDestinations(Array.isArray(json?.data) ? json.data : []);
      } catch {
        setDestinations([]);
      } finally {
        setLoadingDest(false);
      }
    }, 400);

    return () => clearTimeout(timer);
  }, [keyword, selectedDest]);

  useEffect(() => {
    if (!selectedDest) return;

    let active = true;
    async function calculateCost() {
      setLoadingRates(true);
      setErrorMsg(null);
      try {
        const res = await fetch("/api/rajaongkir", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            destination: selectedDest?.id,
            weight: totalWeightGram,
            courier: "jne:sicepat:jnt",
          }),
        });
        const json = await res.json();
        if (!active) return;

        const apiList: ShippingRateOption[] = Array.isArray(json?.data)
          ? json.data
          : [];

        const finalList = apiList.length > 0 ? apiList : FALLBACK_RATES;
        setRates(finalList);

        if (!res.ok || apiList.length === 0) {
          setErrorMsg(
            json?.error ||
              "Menampilkan tarif taksiran sementara karena respons RajaOngkir kosong."
          );
        }

        const first = finalList[0];
        const firstKey = `${first.code}-${first.service}`;
        setSelectedRateKey(firstKey);
        selectShippingAction(first);
      } catch {
        if (!active) return;
        setErrorMsg(
          "Gagal terhubung ke API RajaOngkir, memakai tarif taksiran sementara."
        );
        setRates(FALLBACK_RATES);
        const first = FALLBACK_RATES[0];
        setSelectedRateKey(`${first.code}-${first.service}`);
        selectShippingAction(first);
      } finally {
        if (active) setLoadingRates(false);
      }
    }

    calculateCost();
    return () => {
      active = false;
    };
  }, [selectedDest, totalWeightGram, selectShippingAction]);

  return (
    <div className="space-y-3 rounded-xl border border-[#e7dcd0] bg-[#fbf7f2] p-3.5">
      <div className="flex items-center justify-between gap-2">
        <span className="flex items-center gap-2 text-[11px] font-bold text-[#241712]">
          <Truck className="h-3.5 w-3.5 text-[#7a1212]" />
          Taksiran Ongkir (Dari Studio Jakarta Selatan)
        </span>
        <span className="text-[10px] font-semibold text-[#8c776b]">
          Berat: {totalWeightGram} gr
        </span>
      </div>

      <div className="relative">
        <Search className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-[#8c776b]" />
        <input
          type="text"
          value={keyword}
          onChange={(e) => {
            setKeyword(e.target.value);
            if (selectedDest) {
              setSelectedDest(null);
              setRates([]);
              setSelectedRateKey("");
              selectShippingAction(null);
            }
          }}
          placeholder="Ketik kecamatan atau kota tujuan (min. 3 huruf)..."
          className="w-full rounded-xl border border-[#dfd2c3] bg-white py-2 pr-8 pl-9 text-xs text-[#241712] outline-none focus:border-[#7a1212]"
        />
        {loadingDest && (
          <Loader2 className="absolute top-1/2 right-3 h-3.5 w-3.5 -translate-y-1/2 animate-spin text-[#7a1212]" />
        )}

        {destinations.length > 0 && !selectedDest && (
          <ul className="absolute z-20 mt-1 max-h-44 w-full overflow-y-auto rounded-xl border border-[#e7dcd0] bg-white shadow-lg">
            {destinations.map((item) => {
              const labelText =
                item.label ||
                [
                  item.subdistrict_name,
                  item.district_name,
                  item.city_name,
                  item.province_name,
                ]
                  .filter(Boolean)
                  .join(", ");
              return (
                <li key={String(item.id)}>
                  <button
                    type="button"
                    onClick={() => {
                      const chosen = { ...item, label: labelText };
                      setSelectedDest(chosen);
                      setKeyword(labelText);
                      setDestinations([]);
                    }}
                    className="w-full px-3.5 py-2 text-left text-xs text-[#241712] hover:bg-[#fbf7f2]"
                  >
                    {labelText}
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </div>

      {errorMsg && (
        <p className="text-[10px] font-medium text-[#7a1212]">{errorMsg}</p>
      )}

      {loadingRates && (
        <div className="flex items-center gap-2 py-1.5 text-[11px] text-[#6b584e]">
          <Loader2 className="h-3.5 w-3.5 animate-spin text-[#7a1212]" />
          <span>Menghitung tarif ongkir...</span>
        </div>
      )}

      {!loadingRates && rates.length > 0 && (
        <div className="space-y-2">
          {rates.map((rate) => {
            const key = `${rate.code}-${rate.service}`;
            const isSelected = selectedRateKey === key;
            return (
              <button
                key={key}
                type="button"
                onClick={() => {
                  setSelectedRateKey(key);
                  selectShippingAction(rate);
                }}
                className={`flex w-full items-center justify-between gap-2 rounded-xl border p-3 text-left transition ${
                  isSelected
                    ? "border-[#7a1212] bg-[#fff8f8]"
                    : "border-[#e7dcd0] bg-white hover:border-[#cbb9a7]"
                }`}
              >
                <div>
                  <p className="text-xs font-bold text-[#241712] uppercase">
                    {rate.code} — {rate.service}
                  </p>
                  <p className="text-[10px] text-[#6b584e]">
                    {rate.description} • Estimasi {rate.etd || "1-3"} hari
                  </p>
                </div>
                <span className="shrink-0 text-xs font-bold text-[#241712]">
                  Rp {Number(rate.cost || 0).toLocaleString("id-ID")}
                </span>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}

export default ShippingEstimator;