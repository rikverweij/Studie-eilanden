"use client";
// De verbinding met de database (Supabase).
// De twee waarden komen uit .env.local (op je laptop) of uit Vercel (op de live site).
// Ze zijn openbaar: de "publishable key" mag alleen wat de database zelf toestaat (zie supabase/klassement.sql).
// Zijn ze er niet, dan is supabase "null" en werkt de site gewoon zonder klassement.

import { createClient } from "@supabase/supabase-js";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const sleutel = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;

export const supabase = url && sleutel ? createClient(url, sleutel) : null;
