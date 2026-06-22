// Deletes expired portfolios. Hit this on a schedule (Vercel Cron, GitHub Action,
// system cron, or the /loop). Authorized by the Vercel cron header OR ADMIN_TOKEN.
import { NextResponse } from "next/server";
import { sweepExpired } from "@/lib/store";
import { isAdmin } from "@/lib/adminAuth";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(req) {
  const isVercelCron = req.headers.get("x-vercel-cron") != null;
  if (!isVercelCron && !isAdmin(req)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const deleted = await sweepExpired();
  return NextResponse.json({ deleted, at: new Date().toISOString() });
}
