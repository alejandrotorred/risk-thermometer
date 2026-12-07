// One month's report: /reports/2026-11 (decision 011). Same view as /reports.
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import MonthlyReport from "@/components/MonthlyReport";
import { getReport, getReportMonths } from "@/lib/data";
import { dict, localePath } from "@/lib/i18n";
import { getLang } from "@/lib/i18n-server";
import { isMonth, monthName } from "@/lib/reports";
import { reportsCopy } from "@/lib/reports-copy";
import { ArrowLeft } from "lucide-react";

export async function generateStaticParams() {
  const months = await getReportMonths();
  return months.length ? months.map((m) => ({ month: m.month })) : [{ month: "2026-11" }];
}

export async function generateMetadata({ params }: PageProps<"/[lang]/reports/[month]">): Promise<Metadata> {
  const [{ month }, lang] = await Promise.all([params, getLang()]);
  if (!isMonth(month)) notFound();
  return { title: `${dict(lang).meta.reports}: ${monthName(lang, month)}` };
}

export default async function ReportMonthPage({ params }: PageProps<"/[lang]/reports/[month]">) {
  const lang = await getLang();
  const t = reportsCopy(lang);
  return (
    <main className="mx-auto flex w-full max-w-[1000px] flex-col gap-10 px-4 pt-10 pb-20 sm:px-6">
      <Link href={localePath(lang, "/reports")} className="-mt-3 -mb-7 w-fit py-3 text-sm text-ink-soft hover:text-ink">
        <ArrowLeft aria-hidden className="icon-inline" /> {t.back}
      </Link>
      <h1 className="font-condensed text-[clamp(44px,8vw,96px)] leading-[0.9] tracking-[-0.03em]">{t.h1}</h1>
      <Suspense fallback={<p className="text-ink-soft">…</p>}>
        {params.then(({ month }) => <Month month={month} />)}
      </Suspense>
    </main>
  );
}

async function Month({ month }: { month: string }) {
  if (!isMonth(month)) notFound();
  const [report, months, lang] = await Promise.all([getReport(month), getReportMonths(), getLang()]);
  if (!report) notFound();
  return <MonthlyReport report={report} months={months} lang={lang} />;
}
