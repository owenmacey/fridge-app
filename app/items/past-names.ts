import { cookies } from "next/headers";
import { createClient } from "@/utils/supabase/server";
import { rankPastNames } from "@/lib/suggest";

/**
 * The names this user has added before (used, tossed or still in the
 * fridge), most often first, for the name suggestions. RLS limits the
 * query to their own rows. If it fails, suggestions just fall back to the
 * built-in list, so errors are ignored on purpose.
 */
export async function getPastNames(): Promise<string[]> {
  const supabase = createClient(await cookies());
  const { data, error } = await supabase
    .from("items")
    .select("name")
    .order("added_at", { ascending: false })
    .limit(1000);
  if (error || !data) return [];
  return rankPastNames(data);
}
