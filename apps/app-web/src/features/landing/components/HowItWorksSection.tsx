import { ShieldCheck } from 'lucide-react';

const FINANCE_BANNER_IMAGE =
  'https://images.unsplash.com/photo-1553729459-efe14ef6055d?auto=format&fit=crop&w=1200&q=85';

const GUARANTEES = [
  'BIGINT integer minor-unit storage (kobo/cents)',
  'Immutable reversals — never silent balance edits',
  'Historical 6-decimal FX rate snapshots',
  'Zero LLM arithmetic — 100% deterministic SQL math',
];

export function HowItWorksSection() {
  return (
    <section id="workflow" className="border-b border-border bg-background">
      <div className="max-w-6xl mx-auto px-6 py-20">
        <div
          id="guarantees"
          className="grid grid-cols-1 lg:grid-cols-12 border border-border rounded-sm overflow-hidden bg-primary text-primary-foreground"
        >
          <div className="lg:col-span-7 p-8 sm:p-10 space-y-6">
            <div className="inline-flex items-center gap-2 text-xs font-medium opacity-80">
              <ShieldCheck className="w-4 h-4" />
              Enterprise Accounting Standard
            </div>
            <h2 className="text-2xl sm:text-3xl font-semibold tracking-tight leading-tight">
              Deterministic financial math, grounded AI reasoning.
            </h2>
            <p className="text-sm opacity-80 leading-relaxed max-w-[54ch]">
              LLMs never add or subtract your money. Every net worth total, budget pace,
              cash-wallet gap, and leakage metric is computed directly from balanced PostgreSQL
              ledger entries — and the AI explains what matters with citations.
            </p>
            <ul className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm pt-2">
              {GUARANTEES.map((g) => (
                <li
                  key={g}
                  className="px-3.5 py-2.5 rounded-sm border border-primary-foreground/20 bg-primary-foreground/5"
                >
                  {g}
                </li>
              ))}
            </ul>
          </div>

          <div className="lg:col-span-5 min-h-[280px] border-t lg:border-t-0 lg:border-l border-primary-foreground/15">
            <img
              src={FINANCE_BANNER_IMAGE}
              alt="Personal cashflow and financial planning"
              className="w-full h-full object-cover"
              loading="lazy"
            />
          </div>
        </div>
      </div>
    </section>
  );
}
