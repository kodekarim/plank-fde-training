const features = [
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

export function Features() {
  return (
    <section
      aria-labelledby="features-heading"
      className="border-t border-black/[.08] bg-zinc-50 dark:border-white/[.145] dark:bg-zinc-950"
    >
      <div className="mx-auto w-full max-w-6xl px-6 py-20">
        <h2
          id="features-heading"
          className="text-center text-3xl font-semibold tracking-tight"
        >
          Everything you need to stay on top of work
        </h2>

        <ul className="mt-12 grid gap-6 md:grid-cols-3">
          {features.map((feature) => (
            <li
              key={feature.title}
              className="rounded-2xl border border-black/[.08] bg-background p-6 dark:border-white/[.145]"
            >
              <h3 className="text-lg font-semibold">{feature.title}</h3>
              <p className="mt-3 text-sm leading-6 text-zinc-600 dark:text-zinc-400">
                {feature.description}
              </p>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
