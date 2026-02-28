import Link from 'next/link';

export default function Home() {
  return (
    <div className="min-h-screen bg-gradient-to-b from-[#0a0505] via-[#020202] to-black text-slate-50">
      <main className="mx-auto flex min-h-screen max-w-4xl flex-col items-center justify-center px-6 py-16">
        <div className="flex flex-col items-center gap-8 text-center">
          <div className="inline-flex items-center gap-2 rounded-full border border-[#8C1C1C]/50 bg-[#8C1C1C]/15 px-4 py-1.5 text-xs font-semibold uppercase tracking-[0.2em] text-rose-100">
            <span className="h-2 w-2 rounded-full bg-[#4A773C]" />
            NemaBite
          </div>

          <h1 className="text-4xl font-bold tracking-tight sm:text-5xl md:text-6xl">
            Saving food. Saving money.{' '}
            <span className="text-[#4A773C]">🌍</span>
          </h1>

          <p className="max-w-xl text-lg text-slate-300 sm:text-xl">
            NemaBite connects you with discounted surplus meals from local
            restaurants in real-time.
          </p>

          <Link
            href="/marketplace"
            className="inline-flex items-center justify-center rounded-xl bg-[#4A773C] px-8 py-4 text-lg font-semibold text-slate-50 shadow-xl shadow-[#4A773C]/25 transition hover:bg-[#3f6534] active:scale-[0.98]"
          >
            Launch Web App
          </Link>
        </div>
      </main>
    </div>
  );
}
