// [CODE] Search by meaning (decision 008): copies the ONNX runtime (the engine that runs the
// AI model in the visitor's browser) from node_modules to public/ort/, so browsers load it from
// OUR site and never contact a third-party CDN. Runs before `dev` and `build` (package.json).
// The files are generated, so public/ort/ is in .gitignore.
import { copyFileSync, mkdirSync } from "node:fs";
import { join } from "node:path";

// The copy that transformers.js itself uses (npm hoists it to node_modules/onnxruntime-web).
const dist = join(import.meta.dirname, "..", "node_modules", "onnxruntime-web", "dist");
const out = join(import.meta.dirname, "..", "public", "ort");
mkdirSync(out, { recursive: true });
for (const f of ["ort-wasm-simd-threaded.mjs", "ort-wasm-simd-threaded.wasm"]) copyFileSync(join(dist, f), join(out, f));
console.log("copied the ONNX runtime to public/ort/");
