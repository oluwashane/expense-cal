import { Link } from '@tanstack/react-router';
import { ArrowRight, CheckCircle2 } from 'lucide-react';
import { useState } from 'react';

const HERO_IMAGE =
  'https://images.unsplash.com/photo-1752223638233-4c9545333f89?auto=format&fit=crop&w=1400&q=85';

interface CaptureSample {
  id: string;
  label: string;
  prompt: string;
  entries: Array<{ direction: 'DEBIT' | 'CREDIT'; account: string; amount: string }>;
}

const CAPTURE_SAMPLES: CaptureSample[] = [
  {
    id: 'gig',
    label: 'Gig Payout',
    prompt: 'Client paid 1,500 USD for API architecture gig',
    entries: [
      { direction: 'DEBIT', account: 'USD Checking Bank', amount: '$1,500.00' },
      { direction: 'CREDIT', account: 'Income: Gigs & Freelance', amount: '$1,500.00' },
    ],
  },
  {
    id: 'withdrawal',
    label: 'ATM Withdrawal',
    prompt: 'Withdrew 50,000 NGN cash at GTBank ATM',
    entries: [
      { direction: 'DEBIT', account: 'Cash Wallet (NGN)', amount: '₦50,000.00' },
      { direction: 'CREDIT', account: 'Main Bank Account (NGN)', amount: '₦50,000.00' },
    ],
  },
  {
    id: 'leak',
    label: 'Spend & Leak',
    prompt: 'Spent 18,500 on fuel and 14,200 on late-night delivery',
    entries: [
      { direction: 'DEBIT', account: 'Expense: Needs (Fuel)', amount: '₦18,500.00' },
      { direction: 'DEBIT', account: 'Expense: Leakage / Delivery', amount: '₦14,200.00' },
      { direction: 'CREDIT', account: 'Main Bank Account (NGN)', amount: '₦32,700.00' },
    ],
  },
];

export function HeroSection() {
  const [activeId, setActiveId] = useState<string>(CAPTURE_SAMPLES[0].id);
  const activeSample = CAPTURE_SAMPLES.find((s) => s.id === activeId) ?? CAPTURE_SAMPLES[0];

  return (
    <section id="capture" className="border-b border-border bg-background">
      <div className="max-w-6xl mx-auto px-6 py-16 lg:py-24 grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
        <div className="lg:col-span-6 space-y-6">
          <h1 className="text-4xl sm:text-5xl font-bold tracking-tight text-foreground leading-[1.08]">
            Stop silent financial leakages. Fund the life you&apos;re building.
          </h1>
          <p className="text-base sm:text-lg text-muted-foreground leading-[1.65] max-w-[52ch]">
            A double-entry multi-currency ledger with AI capture for text, voice, and receipts —
            built to track gigs, ATM withdrawals, budgets, rent, investments, and big goals like
            your next car.
          </p>

          <div className="flex flex-wrap items-center gap-3 pt-1">
            <Link
              to="/register"
              className="inline-flex items-center gap-2 px-5 py-3 text-sm font-medium bg-accent text-accent-foreground rounded-sm hover:opacity-95 transition"
            >
              Create Your Ledger
              <ArrowRight className="w-4 h-4" />
            </Link>
            <Link
              to="/sign-in"
              className="px-5 py-3 text-sm font-medium text-foreground bg-card border border-border rounded-sm hover:bg-secondary transition"
            >
              Sign In
            </Link>
          </div>

          <div className="pt-4 border-t border-border space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="inline-flex rounded-sm border border-border bg-card overflow-hidden divide-x divide-border">
                {CAPTURE_SAMPLES.map((sample) => (
                  <button
                    key={sample.id}
                    type="button"
                    onClick={() => setActiveId(sample.id)}
                    className={`px-3 py-1.5 text-xs font-medium transition ${
                      sample.id === activeSample.id
                        ? 'bg-primary text-primary-foreground'
                        : 'text-muted-foreground hover:text-foreground'
                    }`}
                  >
                    {sample.label}
                  </button>
                ))}
              </div>
              <span className="inline-flex items-center gap-1 text-xs text-success font-medium">
                <CheckCircle2 className="w-3.5 h-3.5" />
                Balanced (DR = CR)
              </span>
            </div>

            <p className="text-xs text-muted-foreground">“{activeSample.prompt}”</p>

            <div className="divide-y divide-border border border-border rounded-sm bg-card">
              {activeSample.entries.map((line) => (
                <div
                  key={`${line.direction}-${line.account}`}
                  className="px-3 py-2 flex items-center justify-between text-xs"
                >
                  <div className="flex items-center gap-2">
                    <span className="font-mono font-semibold text-accent">
                      {line.direction === 'DEBIT' ? 'DR' : 'CR'}
                    </span>
                    <span className="text-foreground font-medium">{line.account}</span>
                  </div>
                  <span className="font-mono tabular-nums text-foreground">{line.amount}</span>
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className="lg:col-span-6">
          <figure className="overflow-hidden rounded-sm border border-border bg-secondary">
            <img
              src={HERO_IMAGE}
              alt="Minimalist personal finance workspace with laptop in natural light"
              className="w-full h-[460px] lg:h-[540px] object-cover"
              loading="eager"
            />
            <figcaption className="px-4 py-3 bg-card border-t border-border flex items-center justify-between text-xs text-muted-foreground">
              <span>Multi-currency double-entry personal ledger</span>
              <span className="font-mono tabular-nums text-foreground">NGN · USD · EUR · GBP</span>
            </figcaption>
          </figure>
        </div>
      </div>
    </section>
  );
}
