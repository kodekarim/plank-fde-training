import type { ReactNode } from "react";
import Link from "next/link";
import {
  REQUEST_STATUSES,
  REQUEST_STATUS_LABELS,
  REQUEST_TEAM_LABELS,
  REQUEST_TEAMS,
} from "@/lib/request-model";
import type { RequestFilters } from "@/lib/request-filters";
import { cn } from "@/lib/utils";

const FILTER_GROUPS: {
  key: "team" | "status";
  label: string;
  options: readonly string[];
  labels: Record<string, string>;
}[] = [
  {
    key: "team",
    label: "Team",
    options: REQUEST_TEAMS,
    labels: REQUEST_TEAM_LABELS,
  },
  {
    key: "status",
    label: "Status",
    options: REQUEST_STATUSES,
    labels: REQUEST_STATUS_LABELS,
  },
];

/**
 * Builds the `/requests` URL for the given filters. Unset filters are left out
 * of the query string, so "All" links drop their parameter.
 */
export function buildRequestsHref(filters: RequestFilters): string {
  const params = new URLSearchParams();
  if (filters.team !== undefined) params.set("team", filters.team);
  if (filters.status !== undefined) params.set("status", filters.status);
  const query = params.toString();
  return query ? `/requests?${query}` : "/requests";
}

/**
 * Renders each filter as a row of links. Clicking a link changes only its own
 * filter and keeps the other one, so filters combine through the URL.
 */
export function RequestFilters({ filters }: { filters: RequestFilters }) {
  return (
    <nav aria-label="Filter requests" className="mt-6 grid gap-3">
      {FILTER_GROUPS.map((group) => {
        const current = filters[group.key];
        return (
          <div
            key={group.key}
            className="flex flex-wrap items-center gap-2 text-sm"
          >
            <span className="w-16 text-muted-foreground">{group.label}</span>
            <FilterLink
              href={buildRequestsHref({ ...filters, [group.key]: undefined })}
              active={current === undefined}
            >
              All
            </FilterLink>
            {group.options.map((option) => (
              <FilterLink
                key={option}
                href={buildRequestsHref({ ...filters, [group.key]: option })}
                active={current === option}
              >
                {group.labels[option]}
              </FilterLink>
            ))}
          </div>
        );
      })}
    </nav>
  );
}

function FilterLink({
  href,
  active,
  children,
}: {
  href: string;
  active: boolean;
  children: ReactNode;
}) {
  return (
    <Link
      href={href}
      aria-current={active ? "true" : undefined}
      className={cn(
        "rounded-md px-2 py-1 transition-colors",
        active
          ? "bg-muted font-medium text-foreground"
          : "text-muted-foreground hover:text-foreground",
      )}
    >
      {children}
    </Link>
  );
}
