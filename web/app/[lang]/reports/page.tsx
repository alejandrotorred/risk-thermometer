// The Monthly report page: /reports (MASTER_PLAN growth item 7, decision 011).
// Shows the newest report (this month's draft, or the last final one) and the archive.
// [CODE] reads monthly_reports, made by pipeline/monthly_report.py in the nightly job.
import type { Metadata } from "next";
import MonthlyReport from "@/components/MonthlyReport";
import { getReport, getReportMonths } from "@/lib/data";
import { dict } from "@/lib/i18n";
import { getLang } from "@/lib/i18n-server";
import { reportsCopy } from "@/lib/reports-copy";

export async function generateMetadata(): Promise<Metadata> {
  return { title: dict(await getLang()).meta.reports };
}

export default async function ReportsPage() {
  const [months, lang] = await Promise.all([getReportMonths(), getLang()]);
  const t = reportsCopy(lang);
  const report = months[0] ? await getReport(months[0].month) : null;

  return (
    <main className="mx-auto flex w-full max-w-[1000px] flex-col gap-10 px-4 pt-14 pb-20 sm:px-6">
      <header className="flex flex-col gap-5">
        <h1 className="font-condensed text-[clamp(56px,10vw,120px)] leading-[0.86] tracking-[-0.03em]">{t.h1}</h1>
        <p className="max-w-[62ch] text-lg text-ink-soft">{t.intro}</p>
      </header>
      {report ? <MonthlyReport report={report} months={months} lang={lang} /> : <p className="text-ink-soft">{t.empty}</p>}
    </main>
  );
}
