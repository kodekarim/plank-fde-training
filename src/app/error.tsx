"use client";

import Link from "next/link";
import { useEffect } from "react";

/**
 * Fallback for unexpected errors in a route segment, such as a database
 * outage. Expected problems (validation, unknown requests) are handled where
 * they occur and never reach this boundary.
 */
export default function ErrorPage({
  error,
  retry,
}: {
  error: unknown;
  retry: () => void;
}) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <main className="mx-auto w-full max-w-3xl px-6 py-12">
      <h1 className="text-2xl font-semibold tracking-tight">
        Something went wrong
      </h1>
      <p className="mt-2 text-sm text-muted-foreground">
        This page could not be loaded. Try again in a moment.
      </p>
      <div className="mt-6 flex items-center gap-4 text-sm">
        <button
          type="button"
          onClick={() => retry()}
          className="font-medium underline underline-offset-4"
        >
          Try again
        </button>
        <Link href="/" className="text-muted-foreground hover:text-foreground">
          Go to home
        </Link>
      </div>
    </main>
  );
}
