// Publish a generated portfolio so it is LIVE at a real URL.
import { NextResponse } from "next/server";
import { buildPortfolioHTML } from "@/lib/buildPortfolio";
import { slugify } from "@/lib/slug";
import { saveSite, siteExists, uniqueSlug, retentionDays } from "@/lib/store";

export const runtime = "nodejs";

const RESERVED = new Set(["admin", "api", "p", "_next", "www", "static", "assets"]);

export async function POST(req) {
  const body = await req.json().catch(() => null);
  if (!body || !body.model) {
    return NextResponse.json({ error: "Missing portfolio data" }, { status: 400 });
  }
  const model = body.model;

  // resolve slug: custom (must be free) or auto from name (auto-suffixed)
  let slug;
  if (body.slug) {
    slug = slugify(body.slug);
    if (RESERVED.has(slug)) return NextResponse.json({ error: `"${slug}" is reserved` }, { status: 409 });
    if (await siteExists(slug)) return NextResponse.json({ error: `"${slug}" is taken — pick another` }, { status: 409 });
  } else {
    let base = slugify(model.name);
    if (RESERVED.has(base)) base = `${base}-portfolio`;
    slug = await uniqueSlug(base);
  }

  let html;
  try {
    html = buildPortfolioHTML(model);
  } catch {
    return NextResponse.json({ error: "Could not render portfolio" }, { status: 500 });
  }

  const now = Date.now();
  const days = retentionDays();
  const rec = {
    slug,
    name: model.name || "Portfolio",
    role: model.role || "",
    themeId: model.themeId,
    paletteId: model.paletteId,
    mode: model.mode,
    createdAt: now,
    expiresAt: days > 0 ? now + days * 86400000 : null,
    views: 0,
    html,
  };
  await saveSite(rec);

  const origin = new URL(req.url).origin;
  const domain = process.env.NEXT_PUBLIC_SITE_DOMAIN || "";
  return NextResponse.json({
    slug,
    url: `${origin}/p/${slug}`,
    subdomainUrl: domain ? `https://${slug}.${domain}` : "",
    expiresAt: rec.expiresAt,
    retentionDays: days,
  });
}
