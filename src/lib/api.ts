import { NextResponse } from "next/server";
import type { ZodType } from "zod";
import { getSessionUser, type SessionUser } from "@/lib/auth";
import { parseDateKey, todayKey } from "@/lib/dates";

type Authed = { user: SessionUser; response: null } | { user: null; response: NextResponse };

export async function requireUser(): Promise<Authed> {
  const user = await getSessionUser();
  if (!user) {
    return { user: null, response: NextResponse.json({ error: "Please sign in again." }, { status: 401 }) };
  }
  return { user, response: null };
}

export function badRequest(message: string) {
  return NextResponse.json({ error: message }, { status: 400 });
}

export function notFound(message = "Not found") {
  return NextResponse.json({ error: message }, { status: 404 });
}

/**
 * Reads and validates a JSON body. Never throws: malformed JSON or invalid fields
 * become a 400 with a readable message instead of a 500.
 */
export async function parseBody<T>(
  req: Request,
  schema: ZodType<T>,
): Promise<{ data: T; response: null } | { data: null; response: NextResponse }> {
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return { data: null, response: badRequest("Request body must be valid JSON.") };
  }
  const parsed = schema.safeParse(body);
  if (!parsed.success) {
    const issue = parsed.error.issues[0];
    const field = issue?.path?.length ? `${issue.path.join(".")}: ` : "";
    return { data: null, response: badRequest(`${field}${issue?.message ?? "Invalid input"}`) };
  }
  return { data: parsed.data, response: null };
}

/** "Today" for this user, in their own timezone. */
export function userToday(user: Pick<SessionUser, "timezone">) {
  return todayKey(user.timezone);
}

/**
 * Validates a YYYY-MM-DD route param. With `allowFuture: false`, dates after the user's
 * "today" are rejected (you can't tick off tomorrow's routine yet).
 */
export function resolveDateParam(
  param: string,
  user: Pick<SessionUser, "timezone">,
  { allowFuture = false } = {},
): { key: string; today: string; response: null } | { key: null; today: string; response: NextResponse } {
  const today = userToday(user);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(param) || !parseDateKey(param)) {
    return { key: null, today, response: badRequest("Invalid date. Use YYYY-MM-DD.") };
  }
  if (!allowFuture && param > today) {
    return { key: null, today, response: badRequest("That day hasn't happened yet.") };
  }
  return { key: param, today, response: null };
}
