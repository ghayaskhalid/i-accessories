import { Database, Terminal } from "lucide-react";

export function SetupNotice({ dbConnected }: { dbConnected: boolean }) {
  return (
    <div className="mx-auto my-12 max-w-2xl rounded-2xl border border-black/10 bg-apple-surface p-8">
      <div className="flex items-center gap-3 text-apple-ink">
        <Database className="h-5 w-5 text-apple-blue" />
        <h2 className="text-base font-semibold text-apple-ink">
          {dbConnected
            ? "Catalog Is Empty — Seed Required"
            : "Connect Supabase PostgreSQL to Load Catalog"}
        </h2>
      </div>
      <p className="mt-2.5 text-sm leading-relaxed text-apple-secondary">
        {dbConnected
          ? "Your PostgreSQL database is connected, but no products have been seeded yet."
          : "Add DATABASE_URL and DIRECT_URL to your .env file, push the Prisma schema, and run the seed script."}
      </p>
      <div className="mt-5 rounded-xl border border-black/10 bg-white p-4 font-mono text-xs text-apple-ink">
        <div className="mb-2 flex items-center gap-2 text-apple-secondary">
          <Terminal className="h-3.5 w-3.5" />
          <span>Run in your terminal</span>
        </div>
        <pre className="overflow-x-auto leading-relaxed">
{`Copy-Item .env.example .env
npx prisma db push
npm run db:seed`}
        </pre>
      </div>
    </div>
  );
}
