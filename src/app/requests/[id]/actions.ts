"use server";

import { refresh } from "next/cache";
import type { RequestStatusState } from "@/lib/requests/form-state";
import { requestStatusSchema } from "@/lib/requests/schema";
import { updateRequestStatus } from "@/lib/requests/service";

/**
 * Validates the requested status and applies it to the request named by the
 * `id` field. Returns an error for an invalid status or an unknown request;
 * on success, refreshes the current route so it shows the new status.
 */
export async function changeRequestStatus(
  _previousState: RequestStatusState,
  formData: FormData,
): Promise<RequestStatusState> {
  const id = formData.get("id");
  const status = requestStatusSchema.safeParse(formData.get("status"));
  if (!status.success) {
    return { error: "Choose a valid status" };
  }

  const updated = updateRequestStatus(
    typeof id === "string" ? id : "",
    status.data,
  );
  if (!updated) {
    return { error: "This request no longer exists" };
  }

  refresh();
  return {};
}
