import Link from "next/link";
import { RequestForm } from "@/components/request-form";
import { Track } from "@/lib/analytics";

export default function NewRequestPage() {
  return (
    <main className="mx-auto w-full max-w-2xl px-6 py-12">
      <Link
        href="/requests"
        className="text-sm text-muted-foreground hover:text-foreground"
      >
        ← Back to requests
      </Link>
      <h1 className="mt-4 text-2xl font-semibold tracking-tight">
        New request
      </h1>
      <p className="mt-2 mb-8 text-sm text-muted-foreground">
        Describe the work you need and choose the team that should handle it.
      </p>
      <Track />
      <RequestForm />
    </main>
  );
}
