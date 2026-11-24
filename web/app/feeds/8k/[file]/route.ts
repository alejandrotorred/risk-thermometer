// [CODE] /feeds/8k/<item>.xml (e.g. 1.05.xml, or all.xml) as an Atom feed (lib/feed-data.ts).
import { eightKFeed } from "@/lib/feed-data";
import { feedName } from "@/lib/feeds";

export async function GET(_req: Request, ctx: { params: Promise<{ file: string }> }) {
  const name = feedName((await ctx.params).file);
  return name ? eightKFeed(name) : new Response("Feed not found", { status: 404 });
}
