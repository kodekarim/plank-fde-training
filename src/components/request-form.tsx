"use client";

import { useActionState } from "react";
import { submitRequest } from "@/app/requests/new/actions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { NativeSelect } from "@/components/ui/native-select";
import { Textarea } from "@/components/ui/textarea";
import {
  initialRequestFormState,
  type RequestFormState,
} from "@/lib/requests/form-state";
import { REQUEST_PRIORITIES, REQUEST_TEAMS } from "@/lib/requests/schema";

function label(value: string): string {
  return value.charAt(0).toUpperCase() + value.slice(1);
}

export function RequestForm() {
  const [state, formAction, pending] = useActionState(
    submitRequest,
    initialRequestFormState,
  );

  return (
    <RequestFormFields state={state} action={formAction} pending={pending} />
  );
}

interface RequestFormFieldsProps {
  state: RequestFormState;
  action: (formData: FormData) => void;
  pending: boolean;
}

/**
 * Presentational form. Kept separate from the hook so it can be rendered with
 * any state, including errors.
 */
export function RequestFormFields({
  state,
  action,
  pending,
}: RequestFormFieldsProps) {
  const { values, errors = {} } = state;

  return (
    <form action={action} noValidate className="grid gap-5">
      <Field id="title" label="Title" error={errors.title?.[0]}>
        <Input
          id="title"
          name="title"
          defaultValue={values.title}
          aria-invalid={errors.title ? true : undefined}
          aria-describedby={errors.title ? "title-error" : undefined}
        />
      </Field>

      <Field id="details" label="Details" error={errors.details?.[0]}>
        <Textarea
          id="details"
          name="details"
          defaultValue={values.details}
          aria-invalid={errors.details ? true : undefined}
          aria-describedby={errors.details ? "details-error" : undefined}
        />
      </Field>

      <Field id="team" label="Team" error={errors.team?.[0]}>
        <NativeSelect
          id="team"
          name="team"
          defaultValue={values.team}
          aria-invalid={errors.team ? true : undefined}
          aria-describedby={errors.team ? "team-error" : undefined}
        >
          <option value="" disabled>
            Select a team
          </option>
          {REQUEST_TEAMS.map((team) => (
            <option key={team} value={team}>
              {label(team)}
            </option>
          ))}
        </NativeSelect>
      </Field>

      <Field id="priority" label="Priority" error={errors.priority?.[0]}>
        <NativeSelect
          id="priority"
          name="priority"
          defaultValue={values.priority}
          aria-invalid={errors.priority ? true : undefined}
          aria-describedby={errors.priority ? "priority-error" : undefined}
        >
          {REQUEST_PRIORITIES.map((priority) => (
            <option key={priority} value={priority}>
              {label(priority)}
            </option>
          ))}
        </NativeSelect>
      </Field>

      <div>
        <Button type="submit" disabled={pending}>
          {pending ? "Submitting…" : "Submit request"}
        </Button>
      </div>
    </form>
  );
}

function Field({
  id,
  label: text,
  error,
  children,
}: {
  id: string;
  label: string;
  error?: string;
  children: React.ReactNode;
}) {
  return (
    <div className="grid gap-1.5">
      <label htmlFor={id} className="text-sm font-medium">
        {text}
      </label>
      {children}
      {error ? (
        <p id={`${id}-error`} className="text-sm text-destructive">
          {error}
        </p>
      ) : null}
    </div>
  );
}
