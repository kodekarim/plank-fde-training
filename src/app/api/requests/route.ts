import { connection } from "next/server";
import { z } from "zod";
import { createRequest, listRequests } from "@/lib/requests";
import {
  requestBodySchema,
  type ErrorResponse,
  type ListRequestsResponse,
  type RequestResponse,
} from "./types";

export async function GET() {
  // Read the in-memory store per request so responses are never prerendered.
  await connection();
  const body: ListRequestsResponse = {
    requests: await listRequests(),
  };
  return Response.json(body);
}

export async function POST(request: Request) {
  let json: unknown;
  try {
    json = await request.json();
  } catch {
    const body: ErrorResponse = { error: "Request body must be valid JSON" };
    return Response.json(body, { status: 400 });
  }

  const parsed = requestBodySchema.safeParse(json);
  if (!parsed.success) {
    const body: ErrorResponse = {
      error: "Invalid request",
      issues: z.flattenError(parsed.error),
    };
    return Response.json(body, { status: 400 });
  }

  const created: RequestResponse = await createRequest(parsed.data);
  return Response.json(created, { status: 201 });
}
