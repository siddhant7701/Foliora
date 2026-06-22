// Storage for published portfolios with TWO interchangeable backends, chosen
// automatically by environment — the rest of the app uses the same API either way:
//
//   • Redis (serverless-safe)  — used when KV/Upstash env vars are present.
//        Works on Vercel & Netlify. Set either pair:
//          KV_REST_API_URL + KV_REST_API_TOKEN            (Vercel KV)
//          UPSTASH_REDIS_REST_URL + UPSTASH_REDIS_REST_TOKEN (Upstash)
//        Bonus: Redis key TTL auto-deletes expired sites — no cron required.
//
//   • Filesystem — used locally / on persistent-disk hosts (VPS, Render, Railway).

import { readFile, writeFile, readdir, mkdir, unlink } from "node:fs/promises";
import { existsSync } from "node:fs";
import path from "node:path";

export function retentionDays() {
  const n = Number(process.env.SITE_RETENTION_DAYS);
  return Number.isFinite(n) ? n : 30; // 0 or negative = never expire
}
const isExpired = (rec) => rec?.expiresAt && Date.now() > rec.expiresAt;

/* ============================ REDIS BACKEND ============================ */
const R_URL = process.env.KV_REST_API_URL || process.env.UPSTASH_REDIS_REST_URL;
const R_TOK = process.env.KV_REST_API_TOKEN || process.env.UPSTASH_REDIS_REST_TOKEN;
const USE_REDIS = Boolean(R_URL && R_TOK);

const K_SITE = (slug) => `foliora:site:${slug}`;
const K_SET = "foliora:sites";

async function rcmd(...args) {
  const res = await fetch(R_URL, {
    method: "POST",
    headers: { Authorization: `Bearer ${R_TOK}`, "Content-Type": "application/json" },
    body: JSON.stringify(args),
    cache: "no-store",
  });
  if (!res.ok) throw new Error(`redis ${res.status}`);
  return (await res.json()).result;
}

const redisBackend = {
  async exists(slug) {
    return (await rcmd("EXISTS", K_SITE(slug))) === 1;
  },
  async save(rec) {
    const ttl = rec.expiresAt ? Math.max(1, Math.ceil((rec.expiresAt - Date.now()) / 1000)) : 0;
    const val = JSON.stringify(rec);
    if (ttl) await rcmd("SET", K_SITE(rec.slug), val, "EX", ttl);
    else await rcmd("SET", K_SITE(rec.slug), val);
    await rcmd("SADD", K_SET, rec.slug);
    return rec;
  },
  async get(slug) {
    const v = await rcmd("GET", K_SITE(slug));
    if (!v) {
      await rcmd("SREM", K_SET, slug); // key gone (TTL) -> tidy index
      return null;
    }
    let rec;
    try {
      rec = JSON.parse(v);
    } catch {
      return null;
    }
    if (isExpired(rec)) {
      await this.del(slug);
      return null;
    }
    return rec;
  },
  async del(slug) {
    await rcmd("DEL", K_SITE(slug));
    await rcmd("SREM", K_SET, slug);
    return true;
  },
  async list() {
    const slugs = (await rcmd("SMEMBERS", K_SET)) || [];
    const out = [];
    for (const s of slugs) {
      const v = await rcmd("GET", K_SITE(s));
      if (!v) {
        await rcmd("SREM", K_SET, s);
        continue;
      }
      try {
        const rec = JSON.parse(v);
        if (isExpired(rec)) await this.del(s);
        else out.push(rec);
      } catch {
        /* skip */
      }
    }
    return out.sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
  },
};

/* ========================== FILESYSTEM BACKEND ========================= */
const DIR = path.join(process.cwd(), "data", "sites");
async function ensure() {
  if (!existsSync(DIR)) await mkdir(DIR, { recursive: true });
}
const fileFor = (slug) => path.join(DIR, `${slug}.json`);

const fsBackend = {
  async exists(slug) {
    await ensure();
    return existsSync(fileFor(slug));
  },
  async save(rec) {
    await ensure();
    await writeFile(fileFor(rec.slug), JSON.stringify(rec), "utf8");
    return rec;
  },
  async get(slug) {
    await ensure();
    if (!existsSync(fileFor(slug))) return null;
    try {
      const rec = JSON.parse(await readFile(fileFor(slug), "utf8"));
      if (isExpired(rec)) {
        await this.del(slug);
        return null;
      }
      return rec;
    } catch {
      return null;
    }
  },
  async del(slug) {
    try {
      await unlink(fileFor(slug));
      return true;
    } catch {
      return false;
    }
  },
  async list() {
    await ensure();
    const files = (await readdir(DIR)).filter((f) => f.endsWith(".json"));
    const out = [];
    for (const f of files) {
      try {
        out.push(JSON.parse(await readFile(path.join(DIR, f), "utf8")));
      } catch {
        /* skip */
      }
    }
    return out.sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
  },
};

/* ============================ PUBLIC API ============================ */
const backend = USE_REDIS ? redisBackend : fsBackend;
export const storageKind = USE_REDIS ? "redis" : "filesystem";

export async function siteExists(slug) {
  return backend.exists(slug);
}
export async function saveSite(rec) {
  return backend.save(rec);
}
export async function getSite(slug) {
  return backend.get(slug);
}
export async function deleteSite(slug) {
  return backend.del(slug);
}
export async function listSites() {
  return backend.list();
}
export async function uniqueSlug(base) {
  let s = base || "site";
  let i = 1;
  while (await backend.exists(s)) {
    i++;
    s = `${base}-${i}`;
  }
  return s;
}
export async function sweepExpired() {
  // Redis auto-expires via TTL; calling list() also reconciles its index.
  // Filesystem needs an explicit pass to remove expired records.
  if (USE_REDIS) {
    await backend.list(); // reconciles dangling index entries
    return 0;
  }
  await ensure();
  const files = (await readdir(DIR)).filter((f) => f.endsWith(".json"));
  let n = 0;
  for (const f of files) {
    try {
      const rec = JSON.parse(await readFile(path.join(DIR, f), "utf8"));
      if (isExpired(rec)) {
        await backend.del(rec.slug);
        n++;
      }
    } catch {
      /* skip */
    }
  }
  return n;
}
