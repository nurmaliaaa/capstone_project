const BASE = process.env.KOMERCE_BASE_URL!;
const KEY = process.env.KOMERCE_API_KEY!;

export async function komerce<T = any>(path: string, init: RequestInit = {}): Promise<T> {
  const res = await fetch(`${BASE}${path}`, {
    ...init,
    headers: { "x-api-key": KEY, "Content-Type": "application/json", ...init.headers },
    cache: "no-store",
  });
  const json = await res.json().catch(() => null);
  if (!res.ok) throw new Error(`Komerce ${res.status}: ${JSON.stringify(json)}`);
  return json;
}