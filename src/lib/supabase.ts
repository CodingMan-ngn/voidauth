import { createClient, SupabaseClient } from "@supabase/supabase-js";

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? "";
const supabaseServiceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY ?? "";

function createSafeClient(key: string): SupabaseClient {
  if (!supabaseUrl || !key) {
    return new Proxy({} as SupabaseClient, {
      get() {
        throw new Error(
          "Supabase environment variables (NEXT_PUBLIC_SUPABASE_URL and key) are not configured."
        );
      },
    });
  }

  return createClient(supabaseUrl, key, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
    },
  });
}

export const supabase: SupabaseClient = createSafeClient(
  supabaseAnonKey || supabaseServiceRoleKey
);

export const supabaseAdmin: SupabaseClient = createSafeClient(
  supabaseServiceRoleKey || supabaseAnonKey
);
