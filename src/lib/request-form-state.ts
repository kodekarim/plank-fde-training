/** Raw form field values, kept as strings so they can be redisplayed after an error. */
export interface RequestFormValues {
  title: string;
  details: string;
  team: string;
  priority: string;
}

export type RequestFormErrors = Partial<
  Record<keyof RequestFormValues, string[]>
>;

export interface RequestFormState {
  values: RequestFormValues;
  errors?: RequestFormErrors;
}

export const initialRequestFormState: RequestFormState = {
  values: { title: "", details: "", team: "", priority: "low" },
};

/** Result of a status change. `error` is set when the change was rejected. */
export interface RequestStatusState {
  error?: string;
}

export const initialRequestStatusState: RequestStatusState = {};
