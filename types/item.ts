import { z } from "zod";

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
  source: "manual" | "receipt" | "photo";
  status: "active" | "used" | "discarded";
};

// Validates what the user submits in the add / edit form
export const itemFormSchema = z.object({
  name: z.string().min(1, "Name is required"),
  quantity: z.coerce.number().positive().optional(),
  unit: z.string().optional(),
  category: z.string().optional(),
  expires_at: z.string().optional(),
});

export type ItemFormData = z.infer<typeof itemFormSchema>;
