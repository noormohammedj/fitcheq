// The single Supabase client for the app. The real client is created on first use; tests and preview mode swap in a stand-in with setClient().
import { Platform } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { CONFIG } from '@/config';
import { loggedFetch } from '@/lib/telemetry/netLog';

let client: SupabaseClient | null = null;

export function getClient(): SupabaseClient {
  if (!client) {
    client = createClient(CONFIG.supabaseUrl, CONFIG.supabaseAnonKey, {
      global: { fetch: loggedFetch },                          // logs each call (kind, table, status, time), never bodies
      auth: {
        // phones keep the session in AsyncStorage; the web build uses the browser's localStorage (the default)
        ...(Platform.OS === 'web' ? {} : { storage: AsyncStorage }),
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: false,
      },
    });
  }
  return client;
}

export function setClient(c: unknown): void { client = c as SupabaseClient | null; }
