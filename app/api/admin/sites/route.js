import { NextResponse } from "next/server";
import { listSites, sweepExpired, retentionDays } from "@/lib/store";
import { isAdmin } from "@/lib/adminAuth";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(req) {
  if (!isAdmin(req)) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const swept = await sweepExpired();
  // strip the heavy html blob from the listing
  const sites = (await listSites()).map(({ html, ...rest }) => rest);
  return NextResponse.json({ sites, retentionDays: retentionDays(), swept });
}
