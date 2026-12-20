import type { Request } from "./schema";

export interface StoredRequest extends Request {
  id: string;
  createdAt: string;
}

declare global {
  var __workbotRequests: StoredRequest[] | undefined;
}

/**
 * Returns the shared in-memory request list. The list lives on `globalThis`
 * so it survives module reloads during `next dev`. It is not persisted, so
 * it resets on server restart.
 */
export function getRequestStore(): StoredRequest[] {
  globalThis.__workbotRequests ??= [];
  return globalThis.__workbotRequests;
}
