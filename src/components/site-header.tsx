import Link from "next/link";

export function SiteHeader() {
  return (
    <header className="sticky top-0 z-10 border-b border-black/[.08] bg-background/80 backdrop-blur dark:border-white/[.145]">
      <nav
        aria-label="Primary"
        className="mx-auto flex h-16 w-full max-w-6xl items-center justify-between px-6"
      >
        <Link
          href="/"
          className="font-mono text-lg font-semibold tracking-tight"
        >
          WorkBot
        </Link>

        <ul className="flex items-center gap-6 text-sm font-medium text-zinc-600 dark:text-zinc-400">
          <li>
            <Link
              href="/requests"
              className="transition-colors hover:text-foreground"
            >
              Requests
            </Link>
          </li>
          <li>
            <Link
              href="/policies"
              className="transition-colors hover:text-foreground"
            >
              Policies
            </Link>
          </li>
          <li>
            <Link
              href="/settings"
              className="transition-colors hover:text-foreground"
            >
              Settings
            </Link>
          </li>
          <li>
            {/* /api/health is a route handler, not a page, so it is linked with a plain anchor. */}
            <a
              href="/api/health"
              className="transition-colors hover:text-foreground"
            >
              Health
            </a>
          </li>
        </ul>
      </nav>
    </header>
  );
}
