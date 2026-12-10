// [CODE] POST /api/search (decision 008): gets the 384 numbers the visitor's browser made from
// their question (never the question itself), checks them (lib/search.ts) and asks the database
// for the closest risk paragraphs. Nothing is stored or logged.
import { NextResponse } from "next/server";
import { db } from "@/lib/supabase";
import { MAX_RESULTS, parseRequest, toPgVector, type SearchHit } from "@/lib/search";
import { clientIp, createLimiter } from "@/lib/rate-limit";

// At most 20 searches per minute per visitor (a person rarely does more than a few). The IP is only
// held in memory for that minute; it is not stored or logged.
const allow = createLimiter(20, 60_000);

type Row = {
  paragraph_id: number; ticker: string; name: string; sector: string; fiscal_year: number; url: string | null;
  category: string | null; text: string; status: string | null; topics: string[]; similarity: number;
};

export async function POST(request: Request) {
  if (!allow(clientIp(request))) {
    return NextResponse.json({ error: "rate" }, { status: 429, headers: { "Retry-After": "60" } });
  }
  const raw = await request.text();
  if (raw.length > 20_000) return NextResponse.json({ error: "too-large" }, { status: 413 });
  let body: unknown;
  try {
    body = JSON.parse(raw);
  } catch {
    return NextResponse.json({ error: "body" }, { status: 400 });
  }
  const parsed = parseRequest(body);
  if (!parsed.ok) return NextResponse.json({ error: parsed.error }, { status: 400 });
  const { vector, ticker, topic, sector } = parsed.req;

  const { data, error } = await db.rpc("search_paragraphs", {
    query: toPgVector(vector), n: MAX_RESULTS,
    p_ticker: ticker ?? null, p_topic: topic ?? null, p_sector: sector ?? null,
  });
  if (error) {
    console.error("search_paragraphs:", error.message);
    return NextResponse.json({ error: "database" }, { status: 502 });
  }
  const hits: SearchHit[] = (data as Row[]).map((r) => ({
    paragraphId: r.paragraph_id, ticker: r.ticker, name: r.name, sector: r.sector, year: r.fiscal_year,
    url: r.url, category: r.category, text: r.text, status: r.status, topics: r.topics, similarity: r.similarity,
  }));
  return NextResponse.json({ hits }, { headers: { "Cache-Control": "no-store" } });
}
