"use server";

import { refresh } from "next/cache";
import type { RequestStatusState } from "@/lib/request-form-state";
import { requestStatusSchema } from "@/lib/request-model";
import { track } from "@/lib/analytics";
import { updateRequest } from "@/lib/requests";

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

  const updated = await updateRequest(typeof id === "string" ? id : "", {
    status: status.data,
  });
  if (!updated) {
    return { error: "This request no longer exists" };
  }

  await track("request_status_changed", {
    requestId: updated.id,
    team: updated.team,
    status: updated.status,
  });
  refresh();
  return {};
}
