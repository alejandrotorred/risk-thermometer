// [CODE] One section of a text page (About, Privacy, Contact): the title on the left
// (on wide screens), the content on the right, with a thin line above.
import type { ReactNode } from "react";

export default function PageSection({ id, title, children }: { id: string; title: string; children: ReactNode }) {
  return (
    <section
      id={id}
      aria-labelledby={`${id}-title`}
      className="grid scroll-mt-8 gap-5 border-t border-line pt-10 md:grid-cols-[280px_1fr] md:gap-12"
    >
      <h2 id={`${id}-title`} className="text-[28px] leading-tight tracking-tight">
        {title}
      </h2>
      <div className="min-w-0">{children}</div>
    </section>
  );
}
