"use server";

import { redirect } from "next/navigation";
import { z } from "zod";
import type {
  RequestFormState,
  RequestFormValues,
} from "@/lib/request-form-state";
import { requestSchema } from "@/lib/request-model";
import { track } from "@/lib/analytics";
import { createRequest } from "@/lib/requests";

function readField(formData: FormData, name: keyof RequestFormValues): string {
  const value = formData.get(name);
  return typeof value === "string" ? value : "";
}

/**
 * Validates the intake form and files the request. Returns field errors when
 * the input is invalid; redirects to the requests list on success.
 */
export async function submitRequest(
  _previousState: RequestFormState,
  formData: FormData,
): Promise<RequestFormState> {
  const values: RequestFormValues = {
    title: readField(formData, "title"),
    details: readField(formData, "details"),
    team: readField(formData, "team"),
    priority: readField(formData, "priority"),
  };

  const result = requestSchema.safeParse({
    ...values,
    // An absent priority falls back to the schema default.
    priority: values.priority || undefined,
  });
  if (!result.success) {
    return { values, errors: z.flattenError(result.error).fieldErrors };
  }

  const created = await createRequest(result.data);
  await track("request_submitted", {
    requestId: created.id,
    team: created.team,
  });
  redirect("/requests");
}
