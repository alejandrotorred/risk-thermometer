import site from "@/site.config.json";

export default function Home() {
  return (
    <main className="mx-auto flex w-full max-w-3xl flex-1 flex-col justify-center gap-4 px-6 py-24">
      <h1 className="text-4xl font-semibold tracking-tight">{site.name}</h1>
      <p className="text-lg text-zinc-600 dark:text-zinc-400">{site.tagline}</p>
      <p className="text-zinc-500">Coming soon: the Topics and Company pages, for 30 companies.</p>
    </main>
  );
}
