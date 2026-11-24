// [CODE] Fills the Atom feeds (lib/feeds.ts) from our data. Used by the routes in app/feeds/.
//   /feeds/alerts.xml               every alert (new 10-Ks, new risks, risk 8-Ks of our companies)
//   /feeds/company/AAPL.xml         alerts about one company
//   /feeds/topic/cybersecurity.xml  alerts about one risk topic
//   /feeds/8k/1.05.xml              risk 8-Ks of ALL US companies with one item (all.xml = any)
// English only for now: feed readers show one language, and most readers of SEC data read English.
import type { Alert } from "./alerts";
import { alertNames, titleCase } from "./alert-names";
import { getAlerts, getCompanies, getEventTypeNames, getRiskEventsByItem, getTopicNames } from "./data";
import { atomResponse, toAtom, type FeedItem } from "./feeds";
import { dict } from "./i18n";
import site from "@/site.config.json";

const notFound = () => new Response("Feed not found", { status: 404 });

export async function alertFeed(kind: "all" | "company" | "topic", name: string | null): Promise<Response> {
  const [alerts, companies, topics] = await Promise.all([getAlerts(), getCompanies(), getTopicNames()]);
  let list: Alert[] = alerts;
  let title = `${site.name}: all alerts`;
  let subtitle = "New annual reports, new and rewritten risks, risks spreading in a sector, and risk 8-Ks of the companies we follow.";
  let path = "/feeds/alerts.xml";

  if (kind === "company") {
    const c = companies.find((x) => x.ticker === name?.toUpperCase());
    if (!c) return notFound();
    list = alerts.filter((a) => a.ticker === c.ticker || ((a.facts.companies as string[] | undefined) ?? []).includes(c.ticker));
    title = `${site.name}: ${c.name} (${c.ticker})`;
    subtitle = `New risks, rewritten risks, annual reports and risk 8-Ks of ${c.name}.`;
    path = `/feeds/company/${c.ticker}.xml`;
  } else if (kind === "topic") {
    if (!name || name === "other" || !topics[name]) return notFound();
    list = alerts.filter((a) => a.topic === name);
    title = `${site.name}: ${topics[name]}`;
    subtitle = `Companies adding or rewriting risks about ${topics[name].toLowerCase()}, and the topic spreading in a sector.`;
    path = `/feeds/topic/${name}.xml`;
  }

  const names = alertNames("en", { companies, topics }, list);
  const d = dict("en").alerts;
  const items: FeedItem[] = list.slice(0, 100).map((a) => ({
    id: `${site.url}/alerts/${a.id}`,
    title: d.title(a, names),
    link: `${site.url}/alerts/${a.id}`,
    updated: a.eventDate,
    category: a.form ?? undefined,
    summary: `Filed ${a.eventDate}${a.form ? ` (${a.form})` : ""}. Open it to see the numbers and the SEC filing.`,
  }));
  return atomResponse(toAtom({ id: `${site.url}${path}`, title, subtitle, link: `${site.url}/alerts`, self: `${site.url}${path}`, items }));
}

export async function eightKFeed(item: string): Promise<Response> {
  const labels = await getEventTypeNames();
  if (item !== "all" && !labels[item]) return notFound();
  const events = await getRiskEventsByItem(item === "all" ? null : item);
  const label = item === "all" ? "all risk events" : `item ${item}, ${labels[item]}`;
  const path = `/feeds/8k/${item}.xml`;
  const items: FeedItem[] = events.map((e) => ({
    id: `https://www.sec.gov/Archives/edgar/data/${e.accession}`,
    title: `${titleCase(e.company)}: ${e.items.map((i) => labels[i] ?? i).join(", ")}`,
    link: e.url,
    updated: e.filed,
    category: "8-K",
    summary: `8-K filed ${e.filed} at the SEC (items ${e.items.join(", ")}).${e.ticker ? ` See ${site.url}/company/${e.ticker}` : ""}`,
  }));
  return atomResponse(toAtom({
    id: `${site.url}${path}`,
    title: `${site.name}: 8-K ${label}`,
    subtitle: "Serious-event reports (8-Ks) of every US public company, checked every hour while the SEC is open.",
    link: site.url, self: `${site.url}${path}`, items,
  }));
}
