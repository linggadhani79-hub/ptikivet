import { supabase } from "@/integrations/supabase/client";
import {
  DEFAULT_FOOTER,
  DEFAULT_HOME,
  type FooterContent,
  type HomeContent,
} from "@/content/situs";

function merge<T>(base: T, patch: unknown): T {
  if (!patch || typeof patch !== "object" || Array.isArray(patch)) return base;
  const out: Record<string, unknown> = { ...(base as Record<string, unknown>) };
  for (const [key, value] of Object.entries(patch as Record<string, unknown>)) {
    const current = out[key];
    if (
      current &&
      typeof current === "object" &&
      !Array.isArray(current) &&
      value &&
      typeof value === "object" &&
      !Array.isArray(value)
    ) {
      out[key] = merge(current, value);
    } else if (value !== undefined && value !== null) {
      out[key] = value;
    }
  }
  return out as T;
}

async function fetchSetting(key: string): Promise<unknown> {
  const { data, error } = await supabase
    .from("site_settings")
    .select("value")
    .eq("key", key)
    .maybeSingle();
  if (error || !data) return null;
  return data.value;
}

export async function fetchHomeContent(): Promise<HomeContent> {
  return merge(DEFAULT_HOME, await fetchSetting("home"));
}

export async function fetchFooterContent(): Promise<FooterContent> {
  return merge(DEFAULT_FOOTER, await fetchSetting("footer"));
}

export async function saveSetting(key: string, value: unknown, userId: string) {
  const { error } = await supabase
    .from("site_settings")
    .upsert({ key, value: value as never, updated_by: userId }, { onConflict: "key" });
  if (error) throw error;
}

export async function resetSetting(key: string) {
  const { error } = await supabase.from("site_settings").delete().eq("key", key);
  if (error) throw error;
}
