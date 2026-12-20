"use server";

import { redirect } from "next/navigation";
import { z } from "zod";
import type {
  RequestFormState,
  RequestFormValues,
} from "@/lib/requests/form-state";
import { requestSchema } from "@/lib/requests/schema";
import { createRequest } from "@/lib/requests/service";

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

  createRequest(result.data);
  redirect("/requests");
}
