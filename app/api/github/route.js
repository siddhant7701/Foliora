// Free, keyless GitHub fetch. Unauthenticated REST API (60 req/hr per IP).
// If you ever hit the limit, set GITHUB_TOKEN in .env.local for 5000 req/hr.
import { NextResponse } from "next/server";

export const runtime = "nodejs";

export async function GET(req) {
  const { searchParams } = new URL(req.url);
  let username = (searchParams.get("u") || "").trim();
  if (!username) {
    return NextResponse.json({ error: "Missing GitHub username" }, { status: 400 });
  }
  // accept a full URL or @handle
  username = username.replace(/^@/, "").replace(/^https?:\/\/(www\.)?github\.com\//i, "").split(/[/?#]/)[0];

  const headers = { Accept: "application/vnd.github+json", "User-Agent": "folio-ai" };
  if (process.env.GITHUB_TOKEN) headers.Authorization = `Bearer ${process.env.GITHUB_TOKEN}`;

  try {
    const userRes = await fetch(`https://api.github.com/users/${encodeURIComponent(username)}`, {
      headers,
      cache: "no-store",
    });
    if (userRes.status === 404) {
      return NextResponse.json({ error: `GitHub user "${username}" not found` }, { status: 404 });
    }
    if (userRes.status === 403) {
      return NextResponse.json(
        { error: "GitHub rate limit reached. Try again in a bit, or add a GITHUB_TOKEN." },
        { status: 429 }
      );
    }
    if (!userRes.ok) {
      return NextResponse.json({ error: "GitHub request failed" }, { status: 502 });
    }
    const user = await userRes.json();

    const reposRes = await fetch(
      `https://api.github.com/users/${encodeURIComponent(username)}/repos?per_page=100&sort=updated`,
      { headers, cache: "no-store" }
    );
    const reposRaw = reposRes.ok ? await reposRes.json() : [];

    const repos = (Array.isArray(reposRaw) ? reposRaw : [])
      .filter((r) => !r.fork)
      .sort((a, b) => (b.stargazers_count || 0) - (a.stargazers_count || 0))
      .slice(0, 6)
      .map((r) => ({
        name: r.name,
        description: r.description || "",
        language: r.language || "",
        stars: r.stargazers_count || 0,
        forks: r.forks_count || 0,
        url: r.html_url,
        topics: r.topics || [],
      }));

    return NextResponse.json({
      profile: {
        login: user.login,
        name: user.name || user.login,
        bio: user.bio || "",
        company: user.company || "",
        location: user.location || "",
        blog: user.blog || "",
        followers: user.followers || 0,
        public_repos: user.public_repos || 0,
        avatar: user.avatar_url || "",
        url: user.html_url,
      },
      repos,
    });
  } catch (e) {
    return NextResponse.json({ error: "Could not reach GitHub" }, { status: 502 });
  }
}
