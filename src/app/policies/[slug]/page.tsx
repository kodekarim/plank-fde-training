import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import ReactMarkdown from "react-markdown";
import { getPolicy, listPolicies } from "@/lib/policies/service";

type PolicyPageProps = {
  params: Promise<{ slug: string }>;
};

export async function generateStaticParams() {
  const policies = await listPolicies();
  return policies.map((policy) => ({ slug: policy.slug }));
}

export async function generateMetadata({
  params,
}: PolicyPageProps): Promise<Metadata> {
  const { slug } = await params;
  const policy = await getPolicy(slug);
  return {
    title: policy ? `${policy.title} | WorkBot` : "Policy not found | WorkBot",
  };
}

export default async function PolicyPage({ params }: PolicyPageProps) {
  const { slug } = await params;
  // Malformed slugs and unknown slugs both return null, so both render 404.
  const policy = await getPolicy(slug);
  if (!policy) {
    notFound();
  }

  return (
    <main className="mx-auto w-full max-w-2xl px-6 py-12">
      <Link
        href="/policies"
        className="text-sm text-muted-foreground hover:text-foreground"
      >
        ← All policies
      </Link>
      <h1 className="mt-4 text-2xl font-semibold tracking-tight">
        {policy.title}
      </h1>
      <p className="mt-2 text-sm text-muted-foreground">{policy.summary}</p>
      <p className="mt-2 text-xs text-muted-foreground">
        Owned by {policy.owningTeam} · Effective {policy.effectiveDate} · Last
        reviewed {policy.lastReviewed}
      </p>

      <article className="mt-8 text-sm leading-6 [&_a]:underline [&_h2]:mt-8 [&_h2]:text-lg [&_h2]:font-semibold [&_li]:mt-1 [&_ol]:mt-3 [&_ol]:list-decimal [&_ol]:pl-6 [&_p]:mt-3 [&_ul]:mt-3 [&_ul]:list-disc [&_ul]:pl-6">
        <ReactMarkdown>{policy.body}</ReactMarkdown>
      </article>
    </main>
  );
}
