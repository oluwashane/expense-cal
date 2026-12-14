import { Link } from '@tanstack/react-router';
import { ArrowRight } from 'lucide-react';

export function LandingFooter() {
  return (
    <footer className="bg-secondary">
      <div className="max-w-6xl mx-auto px-6 py-16">
        <div className="bg-card border border-border rounded-sm p-8 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div>
            <h2 className="text-xl font-semibold tracking-tight text-foreground">
              Ready to see where every Naira and Dollar actually goes?
            </h2>
            <p className="text-sm text-muted-foreground mt-1">
              Create your personal multi-currency ledger in under 30 seconds.
            </p>
          </div>
          <Link
            to="/register"
            className="inline-flex items-center justify-center gap-2 px-5 py-2.5 text-sm font-medium bg-accent text-accent-foreground rounded-sm hover:opacity-95 transition shrink-0"
          >
            Create Ledger Account
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>

        <div className="mt-10 pt-6 border-t border-border flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-muted-foreground">
          <span className="font-medium text-foreground">ExpenseCal</span>
          <span>Double-Entry Personal Finance &amp; Leakage Intelligence</span>
        </div>
      </div>
    </footer>
  );
}
