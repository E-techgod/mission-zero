import { createBrowserClient } from "@supabase/ssr";
import { getSupabaseEnv } from "@/lib/supabase/env";

let browserClient: ReturnType<typeof createClient> | undefined;

export function createClient() {
  const { url, publishableKey } = getSupabaseEnv();

  return createBrowserClient(
    url,
    publishableKey,
  );
}

/**
 * Optional singleton wrapper for client components/hooks.
 * Prevents recreating the client on every render in the browser.
 */
export function getSupabaseBrowserClient() {
  if (!browserClient) {
    browserClient = createClient();
  }

  return browserClient;
}
