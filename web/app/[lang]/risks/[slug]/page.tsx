// A risk page: /risks/cybersecurity, /risks/tax, ... (one per topic).
// /risks/supply-chain has its own deeper page (a fixed folder wins over [slug]).
// Starts with "Risk in 30 seconds" (components/TopicSnapshot.tsx): the plain summary,
// then every company's line on this risk, side by side.
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import TopicSnapshot from "@/components/TopicSnapshot";
import { getTopicExamples, getTopicGrid, getTopicSnapshot } from "@/lib/data";
import { tileStyle, topicHeat } from "@/lib/heat";
import { dict, localePath, topicName } from "@/lib/i18n";
import { getLang } from "@/lib/i18n-server";
import { explainerFor } from "@/lib/topic-explainers";
import { ArrowLeft } from "lucide-react";

export async function generateStaticParams() {
  const grid = await getTopicGrid();
  return grid.topics.filter((t) => t.slug !== "supply-chain").map((t) => ({ slug: t.slug }));
}

export async function generateMetadata({ params }: PageProps<"/[lang]/risks/[slug]">): Promise<Metadata> {
  const [{ slug }, grid, lang] = await Promise.all([params, getTopicGrid(), getLang()]);
  const topic = grid.topics.find((t) => t.slug === slug);
  if (!topic) notFound();
  const name = topicName(lang, topic.slug, topic.name);
  return {
    title: name,
    description: explainerFor(lang, slug)?.what ?? name,
  };
}

// The frame shows at once; the part that depends on the address streams in (like company pages).
export default async function TopicPage({ params }: PageProps<"/[lang]/risks/[slug]">) {
  const lang = await getLang();
  return (
    <main className="mx-auto flex w-full max-w-[1180px] flex-col gap-10 px-4 pt-10 pb-20 sm:px-6">
      <Suspense fallback={<p className="text-ink-soft">{dict(lang).company.loading}</p>}>
        {params.then(({ slug }) => (
          <Topic slug={slug} />
        ))}
      </Suspense>
    </main>
  );
}

async function Topic({ slug }: { slug: string }) {
  const [grid, examples, lang] = await Promise.all([getTopicGrid(), getTopicExamples(), getLang()]);
  const topic = grid.topics.find((t) => t.slug === slug);
  if (!topic) notFound();
  const data = await getTopicSnapshot(slug);
  const d = dict(lang);
  const total = grid.companies.length;
  const added = grid.added[slug]?.length ?? 0;
  const heat = topicHeat(grid.added, slug, total);
  const name = topicName(lang, topic.slug, topic.name);

  return (
    <>
      <header className="flex flex-col gap-5">
        <Link href={localePath(lang, "/risks")} className="-my-3 w-fit py-3 text-sm text-ink-soft hover:text-ink">
          <ArrowLeft aria-hidden className="icon-inline" />{" "}
          {d.meta.risks}
        </Link>
        <span className="w-fit rounded-full border px-2.5 py-0.5 text-sm font-semibold" style={tileStyle(heat.step)}>
          {d.bars.badge(d.heat.word[heat.step], added, total)}
        </span>
        <h1 className="font-condensed text-[clamp(52px,9vw,120px)] leading-[0.88] tracking-[-0.03em]">{name}</h1>
      </header>

      <TopicSnapshot
        slug={slug}
        name={name}
        step={heat.step}
        heatWord={d.heat.word[heat.step]}
        total={total}
        added={added}
        explainer={explainerFor(lang, slug)}
        example={examples[slug]?.[0]}
        data={data}
        lang={lang}
      />
    </>
  );
}
