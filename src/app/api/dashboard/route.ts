import { NextResponse } from "next/server";
import { requireUser, userToday } from "@/lib/api";
import { getDashboard } from "@/lib/dashboard";

export async function GET() {
  const auth = await requireUser();
  if (!auth.user) return auth.response;
  return NextResponse.json(await getDashboard(auth.user.id, userToday(auth.user)));
}
