import { z } from "zod";

/**
 * Lowercase words separated by single hyphens, e.g. `remote-work`.
 * Rejects path separators, dots, uppercase, and empty segments, so a slug can
 * never escape the policies directory when it is used to build a file path.
 */
const SLUG_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const MAX_SLUG_LENGTH = 80;

export function isValidPolicySlug(value: unknown): value is string {
  return (
    typeof value === "string" &&
    value.length > 0 &&
    value.length <= MAX_SLUG_LENGTH &&
    SLUG_PATTERN.test(value)
  );
}

/**
 * Front matter every policy file must declare. Dates are quoted `YYYY-MM-DD`
 * strings; an unquoted date would be parsed as a Date object by YAML.
 */
export const policyFrontMatterSchema = z.object({
  title: z.string().trim().min(1).max(120),
  slug: z.string().refine(isValidPolicySlug, {
    message: "slug must be lowercase words separated by hyphens",
  }),
  summary: z.string().trim().min(1).max(300),
  owningTeam: z.string().trim().min(1).max(80),
  effectiveDate: z.iso.date(),
  lastReviewed: z.iso.date(),
});

export type PolicyFrontMatter = z.infer<typeof policyFrontMatterSchema>;

export interface Policy extends PolicyFrontMatter {
  body: string;
}

export type PolicySummary = Omit<Policy, "body">;
