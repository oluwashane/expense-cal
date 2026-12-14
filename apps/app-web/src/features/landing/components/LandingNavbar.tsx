import { Link } from '@tanstack/react-router';
import { getAccessToken } from '@/utils/request';

export function LandingNavbar() {
  const isSignedIn = Boolean(getAccessToken());

  return (
    <header className="sticky top-0 z-30 bg-background/95 backdrop-blur-xs border-b border-border">
      <div className="max-w-6xl mx-auto px-6 h-16 flex items-center justify-between">
        <Link to="/" className="text-lg font-semibold tracking-tight text-foreground">
          ExpenseCal
        </Link>

        <nav className="hidden md:flex items-center gap-7 text-sm text-muted-foreground">
          <a href="#capture" className="hover:text-foreground transition">
            AI Capture
          </a>
          <a href="#capabilities" className="hover:text-foreground transition">
            Leakage Engine
          </a>
          <a href="#workflow" className="hover:text-foreground transition">
            How It Works
          </a>
          <a href="#guarantees" className="hover:text-foreground transition">
            Accounting Core
          </a>
        </nav>

        <div className="flex items-center gap-3">
          {isSignedIn ? (
            <Link
              to="/dashboard"
              className="px-4 py-2 text-sm font-medium bg-accent text-accent-foreground rounded-sm hover:opacity-95 transition"
            >
              Open Dashboard
            </Link>
          ) : (
            <>
              <Link
                to="/sign-in"
                className="px-3.5 py-2 text-sm font-medium text-foreground border border-border rounded-sm hover:bg-secondary transition"
              >
                Sign In
              </Link>
              <Link
                to="/register"
                className="px-4 py-2 text-sm font-medium bg-accent text-accent-foreground rounded-sm hover:opacity-95 transition"
              >
                Start Free
              </Link>
            </>
          )}
        </div>
      </div>
    </header>
  );
}
