# Website (Next.js)

The public site of the project: Next.js 16, React 19, TypeScript, Tailwind CSS 4, hosted on Vercel. English and Spanish under `/en` and `/es`.

```
app/[lang]/   pages (one folder per route)
components/   React components
lib/          data access (Supabase, read-only), copy (EN/ES) and helpers
public/       logos, filing images, the small search model
scripts/      build helpers (logos, ONNX runtime copy, demo recording)
```

Run it locally (needs `web/.env.local`, see `.env.example`):

```bash
npm install
npm run dev     # http://localhost:3000
npm test        # unit tests
npm run build   # production build
```

The project overview is in the [main README](../README.md).
