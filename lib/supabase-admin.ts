import { createClient } from "@supabase/supabase-js";

// Hanya untuk server (route handler). Jangan diimpor dari komponen "use client".
export const db = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!
);