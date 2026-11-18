// [CODE] "Catch-all" page: [...rest] matches ANY address no other page matches
// (like /does-not-exist or /es/no-existe). It only calls notFound(), so the visitor
// sees our own 404 page (app/[lang]/not-found.tsx) in their language, with the header,
// instead of the plain default one.
import { notFound } from "next/navigation";

// This page never shows content of its own, so skip the "instant navigation" check
// (it would warn that the page can't render, which is exactly the point here).
export const instant = false;

export default function CatchAll() {
  notFound();
}
