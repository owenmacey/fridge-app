import { z } from "zod";
import { CATEGORIES } from "@/lib/catalog";
import { capitalizeFirst } from "@/lib/text";

// Matches a row returned by Supabase from the `items` table
export type Item = {
  id: string;
  user_id: string;
  name: string;
  category: string | null;
  quantity: number;
  unit: string | null;
  added_at: string;       // ISO timestamp, e.g. "2026-11-24T10:00:00+00:00"
  expires_at: string | null; // date string, e.g. "2026-12-01"
  expiry_estimated: boolean;  // true if expires_at came from the shelf-life lookup
  source: "manual" | "receipt" | "photo";
  status: "active" | "used" | "discarded";
  finished_at: string | null; // ISO timestamp of when it was used or tossed
};

// Validates what the user submits in the add / edit form
export const itemFormSchema = z.object({
  // "milk" is saved as "Milk"; the rest stays as typed, so brands keep
  // their own capitals ("Kraft mac and cheese").
  name: z.string().trim().min(1, "Name is required").transform(capitalizeFirst),
  quantity: z.coerce.number().positive().optional(),
  unit: z.string().trim().optional(),
  // Only the fixed list from the dropdown is accepted.
  category: z.enum(CATEGORIES, "Choose a category from the list").optional(),
  // Must be a real calendar date in YYYY-MM-DD form (rejects "2026-02-31").
  // Our date helpers rely on this format.
  expires_at: z.iso.date("Enter a valid expiry date").optional(),
});

export type ItemFormData = z.infer<typeof itemFormSchema>;
