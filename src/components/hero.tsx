import Link from "next/link";

export function Hero() {
  return (
    <section className="mx-auto flex w-full max-w-6xl flex-col items-center gap-8 px-6 py-24 text-center sm:py-32">
      <span className="rounded-full border border-black/[.08] px-3 py-1 text-xs font-medium text-zinc-600 dark:border-white/[.145] dark:text-zinc-400">
        AI-powered productivity assistant
      </span>

      <div className="flex max-w-3xl flex-col gap-6">
        <h1 className="text-4xl font-semibold leading-tight tracking-tight sm:text-6xl">
          Get more done with an assistant that works as hard as you do.
        </h1>
        <p className="mx-auto max-w-2xl text-lg leading-8 text-zinc-600 dark:text-zinc-400">
          WorkBot summarizes your messages, plans your day, and takes care of
          routine tasks so you can focus on the work that matters.
        </p>
      </div>

      <div className="flex flex-col items-center gap-4 sm:flex-row">
        <Link
          href="/settings"
          className="flex h-12 items-center justify-center rounded-full bg-foreground px-6 text-sm font-medium text-background transition-colors hover:opacity-90"
        >
          Get started
        </Link>
      </div>
    </section>
  );
}
