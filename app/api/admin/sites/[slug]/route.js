import { NextResponse } from "next/server";
import { deleteSite, getSite } from "@/lib/store";
import { isAdmin } from "@/lib/adminAuth";

export const runtime = "nodejs";

export async function DELETE(req, { params }) {
  if (!isAdmin(req)) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const ok = await deleteSite(params.slug);
  return NextResponse.json({ ok });
}

export async function GET(req, { params }) {
  if (!isAdmin(req)) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const rec = await getSite(params.slug);
  if (!rec) return NextResponse.json({ error: "Not found" }, { status: 404 });
  const { html, ...rest } = rec;
  return NextResponse.json(rest);
}
