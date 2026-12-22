const capabilities = [
  {
    title: "Summarize anything",
    description:
      "Turn long threads, documents, and meeting notes into short summaries with the key decisions highlighted.",
  },
  {
    title: "Plan your day",
    description:
      "WorkBot turns your priorities into a realistic schedule and adjusts it when plans change.",
  },
  {
    title: "Automate routine work",
    description:
      "Handle repetitive follow-ups, reminders, and status updates in the background.",
  },
];

export default function Home() {
  return (
    <div className="flex flex-1 flex-col bg-background font-sans text-foreground">
      <header className="border-b border-black/[.08] dark:border-white/[.145]">
        <div className="mx-auto flex h-16 w-full max-w-6xl items-center px-6">
          <p className="font-mono text-lg font-semibold tracking-tight">
            WorkBot
          </p>
        </div>
      </header>

      <main className="flex flex-1 flex-col">
        <section className="mx-auto flex w-full max-w-6xl flex-col items-center gap-8 px-6 py-24 text-center sm:py-32">
          <span className="rounded-full border border-black/[.08] px-3 py-1 text-xs font-medium text-zinc-600 dark:border-white/[.145] dark:text-zinc-400">
            AI-powered productivity assistant
          </span>

          <div className="flex max-w-3xl flex-col gap-6">
            <h1 className="text-4xl font-semibold leading-tight tracking-tight sm:text-6xl">
              Get more done with an assistant that works as hard as you do.
            </h1>
            <p className="mx-auto max-w-2xl text-lg leading-8 text-zinc-600 dark:text-zinc-400">
              WorkBot is an AI-powered productivity assistant that summarizes,
              plans, and automates your routine work.
            </p>
          </div>
        </section>

        <section
          aria-labelledby="capabilities-heading"
          className="border-t border-black/[.08] bg-zinc-50 dark:border-white/[.145] dark:bg-zinc-950"
        >
          <div className="mx-auto w-full max-w-6xl px-6 py-20">
            <h2
              id="capabilities-heading"
              className="text-center text-3xl font-semibold tracking-tight"
            >
              Three ways WorkBot helps
            </h2>

            <ul className="mt-12 grid gap-6 md:grid-cols-3">
              {capabilities.map((capability) => (
                <li
                  key={capability.title}
                  className="rounded-2xl border border-black/[.08] bg-background p-6 dark:border-white/[.145]"
                >
                  <h3 className="text-lg font-semibold">{capability.title}</h3>
                  <p className="mt-3 text-sm leading-6 text-zinc-600 dark:text-zinc-400">
                    {capability.description}
                  </p>
                </li>
              ))}
            </ul>
          </div>
        </section>
      </main>

      <footer className="border-t border-black/[.08] dark:border-white/[.145]">
        <div className="mx-auto flex w-full max-w-6xl px-6 py-8 text-sm text-zinc-600 dark:text-zinc-400">
          WorkBot helps teams spend less time on routine work.
        </div>
      </footer>
    </div>
  );
}
