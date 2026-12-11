// [EXTERNAL] The one connection to Supabase for the whole website.
//
// It uses the PUBLISHABLE key: thanks to Row Level Security (pipeline/sql/schema.sql)
// it can only READ. Writing is done by the Python loader, never by the website.
// The variables have no NEXT_PUBLIC_ prefix, so Next.js keeps them on the server:
// they never reach a visitor's browser.
import { createClient } from "@supabase/supabase-js";

const url = process.env.SUPABASE_URL;
const key = process.env.SUPABASE_PUBLISHABLE_KEY;

if (!url || !key) {
  // Fail loudly with a clear message instead of a confusing error later.
  throw new Error("SUPABASE_URL or SUPABASE_PUBLISHABLE_KEY is missing (see web/.env.example)");
}

export const db = createClient(url, key);
