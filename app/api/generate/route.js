// AI copywriting using a FREE, keyless API (Pollinations.ai — OpenAI-compatible).
// No API key, no signup. If you want higher quality, set GROQ_API_KEY in .env.local
// and it will automatically use Groq's free tier instead.
import { NextResponse } from "next/server";

export const runtime = "nodejs";
export const maxDuration = 60;

const SYSTEM = `You are an expert portfolio copywriter for software developers.
You turn raw resume text and GitHub data into polished, recruiter-ready portfolio content.
You ALWAYS respond with a single valid JSON object and nothing else — no markdown, no commentary.`;

function buildPrompt({ name, role, skills, resumeText, github }) {
  const gh = github
    ? `\nGITHUB PROFILE:\n${JSON.stringify(github.profile || {}, null, 0)}\nTOP REPOS:\n${JSON.stringify(
        (github.repos || []).map((r) => ({ name: r.name, description: r.description, language: r.language, stars: r.stars, topics: r.topics })),
        null,
        0
      )}`
    : "";

  return `Create portfolio content for this developer.

NAME: ${name || "(unknown)"}
ROLE/TITLE: ${role || "(infer from resume)"}
STATED SKILLS: ${skills || "(infer from resume & repos)"}
RESUME TEXT:
${(resumeText || "(none provided)").slice(0, 6000)}
${gh}

Return ONLY this JSON shape:
{
  "tagline": "one punchy sentence under the name, max 90 chars",
  "about": "2-3 sentence first-person 'about me' that sounds confident and human",
  "skills": ["8-14 concise skill tags, deduped, real technologies"],
  "caseStudies": [
    {
      "title": "project name",
      "tech": "comma separated key tech",
      "problem": "1 sentence: the problem / context",
      "approach": "1-2 sentences: what they built and how",
      "result": "1 sentence: impact, ideally with a metric (estimate reasonably if needed)"
    }
  ]
}
Rules: 3-4 caseStudies. Prefer real GitHub repos when present. Be specific, never generic filler. No trailing commas.`;
}

function extractJson(text) {
  if (!text) return null;
  // strip code fences
  let t = text.replace(/```json/gi, "```").replace(/```/g, "").trim();
  const start = t.indexOf("{");
  const end = t.lastIndexOf("}");
  if (start === -1 || end === -1) return null;
  let slice = t.slice(start, end + 1);
  try {
    return JSON.parse(slice);
  } catch {
    // best-effort: remove trailing commas
    try {
      return JSON.parse(slice.replace(/,\s*([}\]])/g, "$1"));
    } catch {
      return null;
    }
  }
}

async function callGroq(messages) {
  const res = await fetch("https://api.groq.com/openai/v1/chat/completions", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${process.env.GROQ_API_KEY}`,
    },
    body: JSON.stringify({
      model: "llama-3.3-70b-versatile",
      messages,
      temperature: 0.7,
      response_format: { type: "json_object" },
    }),
  });
  if (!res.ok) throw new Error("groq " + res.status);
  const j = await res.json();
  return j.choices?.[0]?.message?.content || "";
}

async function callPollinations(messages) {
  // OpenAI-compatible free endpoint, no key required.
  const res = await fetch("https://text.pollinations.ai/openai", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      model: "openai",
      messages,
      temperature: 0.7,
      jsonMode: true,
    }),
  });
  if (!res.ok) throw new Error("pollinations " + res.status);
  const j = await res.json();
  // pollinations returns OpenAI-style or raw text depending on model
  if (typeof j === "string") return j;
  return j.choices?.[0]?.message?.content || j.response || JSON.stringify(j);
}

// Deterministic fallback so the app ALWAYS returns something usable.
function fallback({ name, role, skills, resumeText, github }) {
  const skillList = (skills || "")
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);
  const ghSkills = github?.repos?.map((r) => r.language).filter(Boolean) || [];
  const finalSkills = [...new Set([...skillList, ...ghSkills])].slice(0, 12);
  const finalRole = role || github?.profile?.bio || "Software Engineer";

  const cs =
    (github?.repos || []).slice(0, 4).map((r) => ({
      title: r.name,
      tech: r.language || (r.topics || []).slice(0, 3).join(", "),
      problem: r.description || "A project addressing a real engineering need.",
      approach: `Designed and built ${r.name} with a focus on clean architecture and maintainability.`,
      result: r.stars ? `Earned ${r.stars}+ stars from the developer community.` : "Shipped and used in production-style scenarios.",
    })) || [];

  while (cs.length < 3) {
    cs.push({
      title: `Project ${cs.length + 1}`,
      tech: finalSkills.slice(0, 3).join(", ") || "Full-stack",
      problem: "Identified a workflow that was slow and error-prone.",
      approach: "Built a focused tool that automated the core of the process.",
      result: "Cut turnaround time significantly and reduced manual errors.",
    });
  }

  return {
    tagline: `${finalRole} who turns ideas into shipped products.`,
    about: `I'm ${name || "a developer"}, a ${finalRole.toLowerCase()} who loves building things that people actually use. I care about clean code, real impact, and shipping fast.`,
    skills: finalSkills.length ? finalSkills : ["JavaScript", "React", "Node.js", "Python", "SQL", "Git"],
    caseStudies: cs,
    _fallback: true,
  };
}

export async function POST(req) {
  let body = {};
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid request body" }, { status: 400 });
  }

  const messages = [
    { role: "system", content: SYSTEM },
    { role: "user", content: buildPrompt(body) },
  ];

  let raw = "";
  let provider = "";
  try {
    if (process.env.GROQ_API_KEY) {
      provider = "groq";
      raw = await callGroq(messages);
    } else {
      provider = "pollinations";
      raw = await callPollinations(messages);
    }
  } catch (e) {
    // try the other free provider before giving up
    try {
      provider = "pollinations";
      raw = await callPollinations(messages);
    } catch (e2) {
      const data = fallback(body);
      return NextResponse.json({ ...data, provider: "fallback" });
    }
  }

  const parsed = extractJson(raw);
  if (!parsed || !parsed.caseStudies) {
    const data = fallback(body);
    return NextResponse.json({ ...data, provider: "fallback" });
  }

  // sanitize shape
  const safe = {
    tagline: String(parsed.tagline || "").slice(0, 120),
    about: String(parsed.about || ""),
    skills: Array.isArray(parsed.skills) ? parsed.skills.map(String).slice(0, 16) : [],
    caseStudies: Array.isArray(parsed.caseStudies)
      ? parsed.caseStudies.slice(0, 5).map((c) => ({
          title: String(c.title || "Project"),
          tech: String(c.tech || ""),
          problem: String(c.problem || ""),
          approach: String(c.approach || ""),
          result: String(c.result || ""),
        }))
      : [],
    provider,
  };

  // attach repo links back when titles match a repo
  if (body.github?.repos) {
    safe.caseStudies = safe.caseStudies.map((c) => {
      const match = body.github.repos.find(
        (r) => r.name.toLowerCase() === c.title.toLowerCase()
      );
      return match ? { ...c, url: match.url, stars: match.stars } : c;
    });
  }

  return NextResponse.json(safe);
}
