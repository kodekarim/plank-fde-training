/** Username expected in the Basic auth header. The password is `ADMIN_PASSWORD`. */
export const ADMIN_USERNAME = "admin";

/**
 * Checks an `Authorization` header against the admin credentials.
 *
 * Fails closed: if no password is configured, nothing is authorized.
 */
export function isAuthorizedAdminHeader(
  header: string | null,
  expectedPassword: string | undefined,
): boolean {
  if (!expectedPassword || !header?.startsWith("Basic ")) return false;

  let decoded: string;
  try {
    const bytes = Uint8Array.from(atob(header.slice("Basic ".length)), (c) =>
      c.charCodeAt(0),
    );
    decoded = new TextDecoder().decode(bytes);
  } catch {
    return false;
  }

  const separator = decoded.indexOf(":");
  if (separator === -1) return false;
  const username = decoded.slice(0, separator);
  const password = decoded.slice(separator + 1);

  // Evaluate both comparisons so timing does not reveal which one failed.
  const usernameOk = constantTimeEqual(username, ADMIN_USERNAME);
  const passwordOk = constantTimeEqual(password, expectedPassword);
  return usernameOk && passwordOk;
}

function constantTimeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) {
    diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }
  return diff === 0;
}
