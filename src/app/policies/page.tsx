import Link from "next/link";
import { listPolicies } from "@/lib/policies/service";

export default async function PoliciesPage() {
  const policies = await listPolicies();

  return (
    <main className="mx-auto w-full max-w-4xl px-6 py-12">
      <h1 className="text-2xl font-semibold tracking-tight">Company policies</h1>
      <p className="mt-2 text-sm text-muted-foreground">
        Each policy lists the team that owns it and when it was last reviewed.
      </p>

      <ul className="mt-8 divide-y divide-black/[.08] dark:divide-white/[.145]">
        {policies.map((policy) => (
          <li key={policy.slug} className="py-5">
            <Link
              href={`/policies/${policy.slug}`}
              className="text-lg font-medium underline underline-offset-4"
            >
              {policy.title}
            </Link>
            <p className="mt-1 text-sm text-muted-foreground">{policy.summary}</p>
            <p className="mt-2 text-xs text-muted-foreground">
              Owned by {policy.owningTeam} · Last reviewed {policy.lastReviewed}
            </p>
          </li>
        ))}
      </ul>
    </main>
  );
}
