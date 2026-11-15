// The Company page: /company/AAPL, /company/NKE, ...
// [ticker] in the folder name = this part of the address is a variable.
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import {
  getCompanies,
  getCompanyReport,
  getTopicNames,
  type Paragraph,
} from "@/lib/data";

// Build all 30 pages ahead of time (at "build" time), so visitors get them instantly.
export async function generateStaticParams() {
  const companies = await getCompanies();
  return companies.map((c) => ({ ticker: c.ticker }));
}

// The page frame shows at once; the company part (which depends on the address)
// streams in when ready. <Suspense> = "show this placeholder until it is ready".
export default function CompanyPage({ params }: PageProps<"/company/[ticker]">) {
  return (
    <main className="mx-auto flex w-full max-w-3xl flex-col gap-10 px-4 py-12 sm:px-6">
      <Link href="/" className="-mb-8 text-sm text-zinc-500 hover:underline">
        ← All companies
      </Link>
      <Suspense fallback={<p className="text-zinc-500">Loading…</p>}>
        {params.then(({ ticker }) => (
          <Report ticker={ticker} />
        ))}
      </Suspense>
    </main>
  );
}

async function Report({ ticker }: { ticker: string }) {
  const report = await getCompanyReport(ticker);
  if (!report) notFound(); // unknown ticker -> the 404 page
  const topicNames = await getTopicNames();

  const { company, newYear, oldYear, paragraphs, removed } = report;
  const body = paragraphs.filter((p) => p.kind === "body");
  const added = body.filter((p) => p.status === "new");
  const changed = body.filter((p) => p.status === "changed");
  const same = body.filter((p) => p.status === "unchanged" || p.status === "minor");

  // Which topics show up most in what is new or rewritten this year?
  const topicCounts = new Map<string, number>();
  for (const p of [...added, ...changed]) {
    for (const t of p.topics) topicCounts.set(t, (topicCounts.get(t) ?? 0) + 1);
  }
  const topTopics = [...topicCounts].sort((a, b) => b[1] - a[1]).slice(0, 5);

  const share = body.length ? Math.round((100 * (added.length + changed.length)) / body.length) : 0;

  return (
    <>
      <header className="flex flex-col gap-2">
        <h1 className="text-3xl font-semibold tracking-tight">{company.name}</h1>
        <p className="text-zinc-500">
          {company.sector} · Risk factors in the {newYear} annual report
          {oldYear ? `, compared with ${oldYear}` : ""}
          {report.url && (
            <>
              {" · "}
              <a href={report.url} className="underline" target="_blank" rel="noreferrer">
                Original filing
              </a>
            </>
          )}
        </p>
      </header>

      {/* Plain-language takeaway first, numbers after. */}
      <section className="flex flex-col gap-4">
        <p className="text-xl leading-relaxed">
          {company.name} wrote <strong>{added.length}</strong> new risk{" "}
          {plural(added.length, "paragraph")} and rewrote <strong>{changed.length}</strong>. That
          is {share}% of its risk section. The other {same.length}{" "}
          {plural(same.length, "paragraph")} say the same as last year.
        </p>
        {topTopics.length > 0 && (
          <div className="flex flex-col gap-2">
            <h2 className="text-sm font-medium text-zinc-500">
              What the new and rewritten paragraphs are about
            </h2>
            <ul className="flex flex-wrap gap-2">
              {topTopics.map(([slug, n]) => (
                <li
                  key={slug}
                  className="rounded-full bg-zinc-100 px-3 py-1 text-sm dark:bg-zinc-900"
                >
                  {topicNames[slug] ?? slug} · {n}
                </li>
              ))}
            </ul>
          </div>
        )}
      </section>

      <ParagraphList
        title={`New in ${newYear} (${added.length})`}
        paragraphs={added}
        topicNames={topicNames}
      />
      <ParagraphList
        title={`Rewritten (${changed.length})`}
        paragraphs={changed}
        topicNames={topicNames}
        showOld
      />
      <ParagraphList
        title={`Removed since ${oldYear} (${removed.filter((p) => p.kind === "body").length})`}
        paragraphs={removed.filter((p) => p.kind === "body")}
        topicNames={topicNames}
      />
    </>
  );
}

// "1 paragraph", "2 paragraphs".
function plural(n: number, word: string): string {
  return n === 1 ? word : `${word}s`;
}

// One list of paragraphs. Each paragraph starts closed, showing only its first words;
// a click opens the full text (and last year's version for rewritten paragraphs).
function ParagraphList({
  title,
  paragraphs,
  topicNames,
  showOld = false,
}: {
  title: string;
  paragraphs: Paragraph[];
  topicNames: Record<string, string>;
  showOld?: boolean;
}) {
  if (paragraphs.length === 0) return null;
  return (
    <section className="flex flex-col gap-3">
      <h2 className="text-xl font-semibold">{title}</h2>
      {paragraphs.map((p) => (
        <details
          key={p.position}
          className="rounded-md border border-zinc-200 p-3 dark:border-zinc-800"
        >
          <summary className="cursor-pointer">
            <span>{p.text.slice(0, 160)}{p.text.length > 160 ? "…" : ""}</span>
            {p.topics.length > 0 && (
              <span className="mt-1 block text-xs text-zinc-500">
                {p.topics.map((t) => topicNames[t] ?? t).join(" · ")}
              </span>
            )}
          </summary>
          {showOld && p.oldText ? (
            <div className="mt-3 grid gap-4 text-sm sm:grid-cols-2">
              <div>
                <h3 className="mb-1 font-medium text-zinc-500">Last year</h3>
                <p className="whitespace-pre-line">{p.oldText}</p>
              </div>
              <div>
                <h3 className="mb-1 font-medium text-zinc-500">This year</h3>
                <p className="whitespace-pre-line">{p.text}</p>
              </div>
            </div>
          ) : (
            <p className="mt-3 whitespace-pre-line text-sm">{p.text}</p>
          )}
        </details>
      ))}
    </section>
  );
}
