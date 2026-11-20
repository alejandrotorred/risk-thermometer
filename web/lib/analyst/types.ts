// [CODE] The shape of an /api/analyst answer, shared by the route and the page (decision 010).
import type { Answer } from "./answer.ts";
import type { Evidence } from "./evidence.ts";
import type { Intent, Scope } from "./plan.ts";

export type AnalystResponse = {
  intent: Intent;
  planner: "llm" | "fallback"; // who understood the question
  scope: Scope; // kept by the browser for the next follow-up
  answer: Answer;
  evidence: Evidence;
  notice: "none" | "llm-busy" | "llm-off" | "no-search"; // why part of the pipeline ran without AI
};

export type AnalystError = { error: "body" | "question" | "vector" | "history" | "scope" | "portfolio" | "lang" | "too-large" | "rate-visitor" | "rate-global" | "config" | "database" | "server" };
