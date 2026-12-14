interface EditorialSplit {
  id: string;
  heading: string;
  summary: string;
  points: string[];
  imageUrl: string;
  imageAlt: string;
  caption: string;
  reverse?: boolean;
}

const EDITORIAL_SPLITS: EditorialSplit[] = [
  {
    id: 'capture-and-cash',
    heading: 'Log daily spending in seconds — and close the cash black hole.',
    summary:
      'Snap a receipt, paste a bank alert, or speak a voice note. ATM withdrawals transfer directly into your Cash Wallet instead of distorting expenses, so pocket cash never vanishes untracked.',
    points: [
      'Natural-language multi-transaction capture with Review Inbox confidence gate',
      '72-hour cash-on-hand reconciliation to surface untracked cash leakage',
      'Envelope budgets per life bucket with real-time burn-rate pace warnings',
    ],
    imageUrl:
      'https://images.unsplash.com/photo-1556742517-fde6c2abbe11?auto=format&fit=crop&w=1200&q=85',
    imageAlt: 'Everyday contactless card payment at a counter',
    caption: 'Real-time capture across bank transfers, cards, and cash wallets',
  },
  {
    id: 'gigs-and-goals',
    heading: 'Turn irregular gig payouts into funded goals like your next car.',
    summary:
      'When a client pays in USD, EUR, or NGN, ExpenseCal locks the historical FX rate and proposes an automatic split across Rent Reserve, Investments, Car Fund, and spendable cash.',
    points: [
      'Track invoiced vs. paid freelance gigs across multiple currencies',
      'Flag post-gig spending spikes before lifestyle creep eats your payout',
      'See exactly how many months cutting a leak moves your Car Fund forward',
    ],
    imageUrl:
      'https://images.unsplash.com/photo-1634131519329-1f7bc5e0ea86?auto=format&fit=crop&w=1200&q=85',
    imageAlt: 'Modern black car driving on an open road',
    caption: 'Dedicated sinking funds tied directly to leakage opportunity cost',
    reverse: true,
  },
  {
    id: 'rent-and-networth',
    heading: 'Stay ahead of annual rent while compounding true net worth.',
    summary:
      'Moving money into your Rent Sinking Fund or Investment Portfolio is recorded as an asset allocation — never falsely inflated as an expense — giving you an exact Assets-minus-Liabilities view.',
    points: [
      'Rollover budgets for annual rent, utilities, and predictable obligations',
      'Unified Net Worth across Bank, Cash Wallet, Investments, and Goal Funds',
      'Immutable audit trail with zero balance drift across currencies',
    ],
    imageUrl:
      'https://images.unsplash.com/photo-1600121848594-d8644e57abab?auto=format&fit=crop&w=1200&q=85',
    imageAlt: 'Bright contemporary minimalist apartment living room',
    caption: 'Rent reserves and investments tracked cleanly on one balance sheet',
  },
];

export function EditorialFeaturesSection() {
  return (
    <section id="capabilities" className="border-b border-border bg-secondary">
      <div className="max-w-6xl mx-auto px-6 py-20 space-y-20">
        {EDITORIAL_SPLITS.map((split) => (
          <article
            key={split.id}
            className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center"
          >
            <div className={`lg:col-span-6 ${split.reverse ? 'lg:order-2' : ''}`}>
              <figure className="overflow-hidden rounded-sm border border-border bg-card">
                <img
                  src={split.imageUrl}
                  alt={split.imageAlt}
                  className="w-full h-[320px] sm:h-[380px] object-cover"
                  loading="lazy"
                />
                <figcaption className="px-4 py-2.5 text-xs text-muted-foreground border-t border-border">
                  {split.caption}
                </figcaption>
              </figure>
            </div>

            <div className={`lg:col-span-6 space-y-5 ${split.reverse ? 'lg:order-1' : ''}`}>
              <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-foreground leading-tight">
                {split.heading}
              </h2>
              <p className="text-sm sm:text-base text-muted-foreground leading-[1.65]">
                {split.summary}
              </p>
              <ul className="space-y-2.5 pt-1">
                {split.points.map((point) => (
                  <li
                    key={point}
                    className="text-sm text-foreground pl-3.5 border-l-2 border-accent leading-relaxed"
                  >
                    {point}
                  </li>
                ))}
              </ul>
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}
