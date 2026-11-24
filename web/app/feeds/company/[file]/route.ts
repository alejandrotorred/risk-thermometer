// [CODE] /feeds/company/<name>.xml as an Atom feed (lib/feed-data.ts). Unknown names: 404.
import { alertFeed } from "@/lib/feed-data";
import { feedName } from "@/lib/feeds";

export async function GET(_req: Request, ctx: { params: Promise<{ file: string }> }) {
  const name = feedName((await ctx.params).file);
  return name ? alertFeed("company", name) : new Response("Feed not found", { status: 404 });
}
