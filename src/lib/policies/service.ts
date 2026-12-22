import { readdir, readFile } from "node:fs/promises";
import path from "node:path";
import matter from "gray-matter";
import {
  isValidPolicySlug,
  policyFrontMatterSchema,
  type Policy,
  type PolicySummary,
} from "./schema";

/** Policy Markdown files live here, relative to the project root. */
export const POLICIES_DIRECTORY = path.join(
  process.cwd(),
  "content",
  "policies",
);

const POLICY_EXTENSION = ".md";

/**
 * Parses and validates one policy file. Throws with the file name when the
 * content is invalid, so a malformed policy fails loudly instead of rendering
 * partially.
 */
export function parsePolicySource(source: string, fileSlug: string): Policy {
  const { data, content } = matter(source);
  const result = policyFrontMatterSchema.safeParse(data);

  if (!result.success) {
    const problems = result.error.issues
      .map((issue) => `${issue.path.join(".") || "(root)"}: ${issue.message}`)
      .join("; ");
    throw new Error(`Invalid policy "${fileSlug}": ${problems}`);
  }

  if (result.data.slug !== fileSlug) {
    throw new Error(
      `Invalid policy "${fileSlug}": front matter slug "${result.data.slug}" must match the file name`,
    );
  }

  return { ...result.data, body: content.trim() };
}

/**
 * Lists every policy, sorted by title. Invalid files cause an error.
 *
 * Policies change only in source control, so results are cached. The
 * `turbopackIgnore` comments stop Turbopack from tracing the whole project for
 * these reads; `outputFileTracingIncludes` in next.config.ts ships the files.
 */
export async function listPolicies(
  directory: string = POLICIES_DIRECTORY,
): Promise<PolicySummary[]> {
  "use cache";
  const entries = await readdir(/*turbopackIgnore: true*/ directory);
  const files = entries.filter((name) => {
    if (!name.endsWith(POLICY_EXTENSION)) {
      return false;
    }

    // Folder docs such as CLAUDE.md live beside the policies and are not policies.
    return isValidPolicySlug(name.slice(0, -POLICY_EXTENSION.length));
  });

  const policies = await Promise.all(
    files.map(async (name) => {
      const slug = name.slice(0, -POLICY_EXTENSION.length);
      const source = await readFile(
        path.join(/*turbopackIgnore: true*/ directory, name),
        "utf8",
      );
      return toSummary(parsePolicySource(source, slug));
    }),
  );

  return policies.sort((a, b) => a.title.localeCompare(b.title));
}

/**
 * Returns one policy, or `null` when the slug is malformed or no file exists.
 * The slug is validated before it touches the file system, so it cannot
 * contain path separators or `..` segments.
 */
export async function getPolicy(
  slug: string,
  directory: string = POLICIES_DIRECTORY,
): Promise<Policy | null> {
  "use cache";
  if (!isValidPolicySlug(slug)) {
    return null;
  }

  try {
    const source = await readFile(
      /*turbopackIgnore: true*/ path.join(
        directory,
        `${slug}${POLICY_EXTENSION}`,
      ),
      "utf8",
    );
    return parsePolicySource(source, slug);
  } catch (error) {
    if (isMissingFileError(error)) {
      return null;
    }
    throw error;
  }
}

function toSummary(policy: Policy): PolicySummary {
  const { title, slug, summary, owningTeam, effectiveDate, lastReviewed } =
    policy;
  return { title, slug, summary, owningTeam, effectiveDate, lastReviewed };
}

function isMissingFileError(error: unknown): boolean {
  return (
    typeof error === "object" &&
    error !== null &&
    "code" in error &&
    error.code === "ENOENT"
  );
}
