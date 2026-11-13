import 'react-native-url-polyfill/auto';

import { createClient } from '@supabase/supabase-js';

function requireEnv(value: string | undefined, name: string): string {
  if (!value) {
    throw new Error(`Supabase bağlantısı için ${name} gerekli.`);
  }

  return value;
}

const supabaseUrl = requireEnv(process.env.EXPO_PUBLIC_SUPABASE_URL, 'EXPO_PUBLIC_SUPABASE_URL');
const supabasePublishableKey = requireEnv(
  process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
  'EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY'
);

export const supabase = createClient(supabaseUrl, supabasePublishableKey, {
  auth: {
    autoRefreshToken: false,
    detectSessionInUrl: false,
    persistSession: false,
  },
});

/** Checks API availability with a GET request; this does not verify database tables or RLS. */
export async function checkSupabaseConnection(): Promise<boolean> {
  try {
    const response = await fetch(`${supabaseUrl}/auth/v1/health`, {
      method: 'GET',
      headers: { apikey: supabasePublishableKey },
    });

    return response.ok;
  } catch {
    return false;
  }
}
