import Link from "next/link";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { RequestDetails } from "@/components/request-details";
import { getRequest } from "@/lib/requests/service";

// Looks the request up per request and returns a real 404 for unknown IDs,
// so the page must block on the lookup instead of streaming a fallback.
export const instant = false;

export default async function RequestDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  // Read the in-memory store per request instead of prerendering it at build.
  await connection();

  const request = getRequest(id);
  if (!request) {
    notFound();
  }

  return (
    <main className="mx-auto w-full max-w-3xl px-6 py-12">
      <Link
        href="/requests"
        className="text-sm text-muted-foreground hover:text-foreground"
      >
        ← Back to requests
      </Link>
      <h1 className="mt-4 text-2xl font-semibold tracking-tight">
        {request.title}
      </h1>
      <RequestDetails request={request} />
    </main>
  );
}
