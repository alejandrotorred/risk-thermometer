"use client";
// [CODE] One feed on the Feeds page: its name, its address (a link) and a Copy button,
// because feed readers want the address pasted, not clicked.
// Some browsers block the clipboard (permissions, embedded pages). Then: the older copy
// command, and if that fails too, the address is selected so the visitor can press Ctrl+C.
import { useRef, useState } from "react";

function legacyCopy(text: string): boolean {
  const area = document.createElement("textarea");
  area.value = text;
  area.setAttribute("readonly", "");
  area.style.position = "fixed";
  area.style.opacity = "0";
  document.body.appendChild(area);
  area.select();
  let ok = false;
  try {
    ok = document.execCommand("copy");
  } catch {
    ok = false;
  }
  area.remove();
  return ok;
}

export default function FeedLink({ name, url, copy, copied }: { name: string; url: string; copy: string; copied: string }) {
  const [done, setDone] = useState(false);
  const link = useRef<HTMLAnchorElement>(null);

  async function onCopy() {
    let ok = false;
    try {
      await navigator.clipboard.writeText(url);
      ok = true;
    } catch {
      ok = legacyCopy(url);
    }
    if (ok) {
      setDone(true);
      setTimeout(() => setDone(false), 1500);
    } else if (link.current) {
      // Last resort: select the address on the page.
      const range = document.createRange();
      range.selectNodeContents(link.current);
      const sel = window.getSelection();
      sel?.removeAllRanges();
      sel?.addRange(range);
    }
  }

  return (
    <li className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 py-2.5">
      <span className="min-w-0">
        <span className="block font-semibold">{name}</span>
        <a ref={link} href={url} className="block text-sm break-all text-ink-soft underline-offset-2 hover:underline">{url}</a>
      </span>
      <button
        type="button"
        onClick={onCopy}
        className="min-h-9 shrink-0 rounded-full border border-line px-3.5 text-sm font-semibold hover:border-ink-soft"
        aria-live="polite"
      >
        {done ? copied : copy}
      </button>
    </li>
  );
}
