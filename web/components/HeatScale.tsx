// [CODE] The heat scale: what each colour means (cold ... very hot) and its range, as a share
// of our companies that wrote something new about a risk. Used on Home (chapter 01) and Risks.
import { LEGEND } from "@/lib/heat";
import { dict, type Locale } from "@/lib/i18n";

export default function HeatScale({ lang, className = "" }: { lang: Locale; className?: string }) {
  const h = dict(lang).heat;
  return (
    <div className={`flex max-w-[720px] flex-col gap-2 ${className}`}>
      <p className="text-sm text-ink-soft">
        <b className="font-semibold">{h.scale}.</b> {h.scaleNote}
      </p>
      <ul className="grid grid-cols-5 gap-1.5">
        {LEGEND.map((l) => (
          <li key={l.step} className="flex flex-col gap-1.5">
            <span aria-hidden className="h-2 rounded-full" style={{ background: `var(--heat-${l.step})` }} />
            <span className="text-sm">
              <b className="font-semibold" style={{ color: `var(--heat-${l.step}-text)` }}>
                {h.legend[l.step]}
              </b>
              <span className="block text-xs text-ink-soft">{h.range[l.step]}</span>
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}
