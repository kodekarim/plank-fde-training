"use client";

import { useActionState } from "react";
import { changeRequestStatus } from "@/app/requests/[id]/actions";
import { Button } from "@/components/ui/button";
import {
  initialRequestStatusState,
  type RequestStatusState,
} from "@/lib/requests/form-state";
import { REQUEST_STATUSES } from "@/lib/requests/schema";
import type { StoredRequest } from "@/lib/requests/store";
import { label } from "@/components/requests-table";

export function RequestStatusActions({ request }: { request: StoredRequest }) {
  const [state, formAction, pending] = useActionState(
    changeRequestStatus,
    initialRequestStatusState,
  );

  return (
    <RequestStatusActionsFields
      requestId={request.id}
      currentStatus={request.status}
      state={state}
      action={formAction}
      pending={pending}
    />
  );
}

interface RequestStatusActionsFieldsProps {
  requestId: string;
  currentStatus: StoredRequest["status"];
  state: RequestStatusState;
  action: (formData: FormData) => void;
  pending: boolean;
}

/**
 * Presentational control with one button per status other than the current
 * one. Each button submits its own status as the `status` field.
 */
export function RequestStatusActionsFields({
  requestId,
  currentStatus,
  state,
  action,
  pending,
}: RequestStatusActionsFieldsProps) {
  const alternatives = REQUEST_STATUSES.filter(
    (status) => status !== currentStatus,
  );

  return (
    <form action={action} className="grid gap-3">
      <input type="hidden" name="id" value={requestId} />
      <div className="flex flex-wrap gap-2">
        {alternatives.map((status) => (
          <Button
            key={status}
            type="submit"
            name="status"
            value={status}
            variant="outline"
            disabled={pending}
          >
            Mark as {label(status).toLowerCase()}
          </Button>
        ))}
      </div>
      {state.error ? (
        <p role="alert" className="text-sm text-destructive">
          {state.error}
        </p>
      ) : null}
    </form>
  );
}
