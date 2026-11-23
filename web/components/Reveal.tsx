"use client";
// [CODE] Fades a block in and lifts it a little the first time it scrolls into view (the homepage
// chapters, like Simply Wall St's sections). Off for reduced motion: the block is simply there.
import type { ReactNode } from "react";
import { motion } from "motion/react";
import { useReduceMotion } from "@/lib/use-reduce-motion";

export default function Reveal({ children, delay = 0, className }: { children: ReactNode; delay?: number; className?: string }) {
  const reduce = useReduceMotion();
  return (
    <motion.div
      className={className}
      initial={reduce ? false : { opacity: 0, y: 28 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "-80px" }}
      transition={{ duration: 0.7, delay, ease: [0.2, 0.7, 0.2, 1] }}
    >
      {children}
    </motion.div>
  );
}
