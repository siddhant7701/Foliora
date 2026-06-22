// Serves a published portfolio live. Enforces expiry on access.
import { getSite, saveSite } from "@/lib/store";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function notFound(slug) {
  return `<!DOCTYPE html><html lang="en"><head><meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" /><title>Not found</title>
<style>body{margin:0;height:100vh;display:grid;place-items:center;background:#07070b;color:#f4f4fb;
font-family:Inter,system-ui,sans-serif;text-align:center}a{color:#22d3ee}h1{font-size:64px;margin:0;
background:linear-gradient(110deg,#7c5cff,#22d3ee);-webkit-background-clip:text;background-clip:text;color:transparent}</style>
</head><body><div><h1>404</h1>
<p>The portfolio <b>${slug ? slug.replace(/[<>&]/g, "") : ""}</b> isn't here — it may have expired or been removed.</p>
<p><a href="/">← Create your own with Foliora</a></p></div></body></html>`;
}

export async function GET(_req, { params }) {
  const rec = await getSite(params.slug);
  if (!rec) {
    return new Response(notFound(params.slug), {
      status: 404,
      headers: { "content-type": "text/html; charset=utf-8" },
    });
  }
  // best-effort view counter
  try {
    rec.views = (rec.views || 0) + 1;
    await saveSite(rec);
  } catch {
    /* ignore */
  }
  return new Response(rec.html, {
    headers: { "content-type": "text/html; charset=utf-8", "cache-control": "public, max-age=60" },
  });
}
