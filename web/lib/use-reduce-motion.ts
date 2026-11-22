"use client";
// Reduced-motion setting that is safe for server rendering.
// motion's useReducedMotion() is null on the server but true/false in the browser, so markup that
// depends on it (delays, initial styles) did not match and React threw a hydration error.
// This hook says "false" for the server render and the first browser render, then the real value.
import { useSyncExternalStore } from "react";
import { useReducedMotion } from "motion/react";

const noop = () => () => {};

export function useReduceMotion(): boolean {
  const reduce = useReducedMotion();
  const hydrated = useSyncExternalStore(noop, () => true, () => false);
  return hydrated && !!reduce;
}
