"use client";
// [AI - embeddings] Runs the small model all-MiniLM-L6-v2 IN THE VISITOR'S BROWSER (transformers.js
// + ONNX runtime, WebAssembly). Same model as the pipeline (pipeline/compare.py), quantized to 8 bits
// so it is ~23 MB; its vectors match the pipeline's at ~0.99 cosine (checked 2026-11-20).
//
// Privacy: the model files and the runtime are served from OUR site (public/models, public/ort),
// remote downloads are switched off, and the question never leaves the browser: only the 384
// numbers are sent to /api/search. The browser keeps the files in its cache after the first visit.

type Extractor = (text: string, options: { pooling: "mean"; normalize: boolean }) => Promise<{ data: Float32Array }>;
export type Progress = { loaded: number; total: number }; // bytes of the model files

const MODEL = "Xenova/all-MiniLM-L6-v2";
let loading: Promise<Extractor> | null = null;

export function loadEmbedder(onProgress?: (p: Progress) => void): Promise<Extractor> {
  if (!loading) {
    const files = new Map<string, Progress>();
    loading = (async () => {
      const { pipeline, env } = await import("@huggingface/transformers");
      env.allowRemoteModels = false;
      env.allowLocalModels = true;
      env.localModelPath = "/models/";
      const wasm = env.backends.onnx.wasm;
      if (wasm) wasm.wasmPaths = { mjs: "/ort/ort-wasm-simd-threaded.mjs", wasm: "/ort/ort-wasm-simd-threaded.wasm" };
      const extractor = await pipeline("feature-extraction", MODEL, {
        dtype: "q8",
        device: "wasm",
        progress_callback: (e: { status: string; file?: string; loaded?: number; total?: number }) => {
          if (e.status !== "progress" || !e.file || !e.total) return;
          files.set(e.file, { loaded: e.loaded ?? 0, total: e.total });
          const all = [...files.values()];
          onProgress?.({ loaded: all.reduce((s, f) => s + f.loaded, 0), total: all.reduce((s, f) => s + f.total, 0) });
        },
      });
      return extractor as unknown as Extractor;
    })();
    loading.catch(() => {
      loading = null; // a failed load can be tried again
    });
  }
  return loading;
}

/** The question as 384 numbers of length 1 (mean pooling + normalisation, like the pipeline). */
export async function embedQuestion(text: string, onProgress?: (p: Progress) => void): Promise<number[]> {
  const extract = await loadEmbedder(onProgress);
  const out = await extract(text, { pooling: "mean", normalize: true });
  return Array.from(out.data);
}
