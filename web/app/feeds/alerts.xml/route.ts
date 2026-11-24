// [CODE] /feeds/alerts.xml: every alert as an Atom feed (lib/feed-data.ts).
import { alertFeed } from "@/lib/feed-data";

export async function GET() {
  return alertFeed("all", null);
}
