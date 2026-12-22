import { mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { isValidPolicySlug } from "./schema";
import {
  POLICIES_DIRECTORY,
  getPolicy,
  listPolicies,
  parsePolicySource,
} from "./service";

const validSource = `---
title: "Remote Work"
slug: "remote-work"
summary: "Expectations for remote work."
owningTeam: "People Operations"
effectiveDate: "2026-02-01"
lastReviewed: "2026-11-01"
---

## Availability

Keep your calendar current.
`;

describe("isValidPolicySlug", () => {
  it.each(["remote-work", "a", "policy-2026", "data-retention-and-deletion"])(
    "accepts %s",
    (slug) => {
      expect(isValidPolicySlug(slug)).toBe(true);
    },
  );

  it.each([
    "",
    "../secrets",
    "..",
    "a/b",
    "a\\b",
    "remote-work.md",
    "Remote-Work",
    "remote--work",
    "-remote",
    "remote-",
    "remote work",
    "%2e%2e",
    "a\0b",
    "x".repeat(81),
  ])("rejects %j", (slug) => {
    expect(isValidPolicySlug(slug)).toBe(false);
  });

  it("rejects non-string values", () => {
    expect(isValidPolicySlug(undefined)).toBe(false);
    expect(isValidPolicySlug(["remote-work"])).toBe(false);
  });
});

describe("parsePolicySource", () => {
  it("returns validated front matter and the trimmed body", () => {
    const policy = parsePolicySource(validSource, "remote-work");

    expect(policy).toMatchObject({
      title: "Remote Work",
      slug: "remote-work",
      owningTeam: "People Operations",
      effectiveDate: "2026-02-01",
      lastReviewed: "2026-11-01",
    });
    expect(policy.body).toBe("## Availability\n\nKeep your calendar current.");
  });

  it("names the file and the missing field when a required field is absent", () => {
    const source = validSource.replace('owningTeam: "People Operations"\n', "");

    expect(() => parsePolicySource(source, "remote-work")).toThrow(
      /Invalid policy "remote-work": owningTeam/,
    );
  });

  it("rejects unquoted dates, which YAML would parse as Date objects", () => {
    const source = validSource.replace(
      'effectiveDate: "2026-02-01"',
      "effectiveDate: 2026-02-01",
    );

    expect(() => parsePolicySource(source, "remote-work")).toThrow(
      /effectiveDate/,
    );
  });

  it("rejects a front matter slug that does not match the file name", () => {
    expect(() =>
      parsePolicySource(validSource, "expense-reimbursement"),
    ).toThrow(/must match the file name/);
  });

  it("rejects an unsafe slug in front matter", () => {
    const source = validSource.replace(
      'slug: "remote-work"',
      'slug: "../remote-work"',
    );

    expect(() => parsePolicySource(source, "remote-work")).toThrow(/slug/);
  });
});

describe("policy files on disk", () => {
  let directory: string;

  beforeEach(async () => {
    directory = await mkdtemp(path.join(tmpdir(), "policies-test-"));
  });

  afterEach(async () => {
    await rm(directory, { recursive: true, force: true });
  });

  it("getPolicy returns null for a missing file", async () => {
    expect(await getPolicy("remote-work", directory)).toBeNull();
  });

  it("getPolicy returns null for an unsafe slug without reading the disk", async () => {
    await writeFile(path.join(directory, "secret.md"), validSource);

    expect(await getPolicy("../secret", directory)).toBeNull();
    expect(await getPolicy("secret.md", directory)).toBeNull();
  });

  it("getPolicy returns a validated policy", async () => {
    await writeFile(path.join(directory, "remote-work.md"), validSource);

    const policy = await getPolicy("remote-work", directory);
    expect(policy?.title).toBe("Remote Work");
  });

  it("listPolicies ignores non-Markdown files and sorts by title", async () => {
    await writeFile(path.join(directory, "remote-work.md"), validSource);
    await writeFile(
      path.join(directory, "alpha.md"),
      validSource
        .replace('title: "Remote Work"', 'title: "Alpha"')
        .replace('slug: "remote-work"', 'slug: "alpha"'),
    );
    await writeFile(path.join(directory, "notes.txt"), "not a policy");

    const policies = await listPolicies(directory);
    expect(policies.map((policy) => policy.slug)).toEqual([
      "alpha",
      "remote-work",
    ]);
    expect(policies[0]).not.toHaveProperty("body");
  });

  it("listPolicies ignores Markdown files that are not policy slugs", async () => {
    await writeFile(path.join(directory, "remote-work.md"), validSource);
    await writeFile(
      path.join(directory, "CLAUDE.md"),
      "# Policy Instructions\n",
    );

    const policies = await listPolicies(directory);
    expect(policies.map((policy) => policy.slug)).toEqual(["remote-work"]);
  });

  it("listPolicies fails when any file is invalid", async () => {
    await writeFile(path.join(directory, "remote-work.md"), "no front matter");

    await expect(listPolicies(directory)).rejects.toThrow(/remote-work/);
  });
});

describe("company policy content", () => {
  it("ships eight valid policies with unique slugs and owning teams", async () => {
    const policies = await listPolicies(POLICIES_DIRECTORY);

    expect(policies).toHaveLength(8);
    expect(new Set(policies.map((policy) => policy.slug)).size).toBe(8);
    for (const policy of policies) {
      expect(policy.owningTeam.length).toBeGreaterThan(0);
      expect(isValidPolicySlug(policy.slug)).toBe(true);
    }
  });
});
