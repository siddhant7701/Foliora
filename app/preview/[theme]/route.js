// Live preview of any design with sample data.
//   /preview/aurora                      -> design's default mode, violet palette
//   /preview/terminal?mode=light&palette=emerald
import { buildPortfolioHTML } from "@/lib/buildPortfolio";
import { SAMPLE } from "@/lib/sampleData";
import { getTheme } from "@/lib/themes";

export const runtime = "nodejs";

export async function GET(req, { params }) {
  const theme = getTheme(params.theme);
  const { searchParams } = new URL(req.url);
  const mode = searchParams.get("mode") || theme.defaultMode || "dark";
  const paletteId = searchParams.get("palette") || "violet";

  const html = buildPortfolioHTML({ ...SAMPLE, themeId: theme.id, paletteId, mode });
  return new Response(html, {
    headers: { "content-type": "text/html; charset=utf-8", "cache-control": "public, max-age=300" },
  });
}
