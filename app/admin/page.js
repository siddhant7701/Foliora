"use client";

import { useState, useEffect, useCallback } from "react";

const DOMAIN = process.env.NEXT_PUBLIC_SITE_DOMAIN || "";

export default function Admin() {
  const [token, setToken] = useState("");
  const [authed, setAuthed] = useState(false);
  const [sites, setSites] = useState([]);
  const [retention, setRetention] = useState(30);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const t = localStorage.getItem("foliora_admin_token");
    if (t) {
      setToken(t);
      load(t);
    }
  }, []);

  const load = useCallback(async (t) => {
    setLoading(true);
    setError("");
    try {
      const res = await fetch("/api/admin/sites", { headers: { Authorization: `Bearer ${t}` } });
      if (res.status === 401) {
        setError("Invalid token (or ADMIN_TOKEN is not set on the server).");
        setAuthed(false);
        setLoading(false);
        return;
      }
      const j = await res.json();
      setSites(j.sites || []);
      setRetention(j.retentionDays);
      setAuthed(true);
      localStorage.setItem("foliora_admin_token", t);
    } catch {
      setError("Could not reach the server.");
    }
    setLoading(false);
  }, []);

  async function remove(slug) {
    if (!confirm(`Delete "${slug}"? This takes the live site down immediately.`)) return;
    await fetch(`/api/admin/sites/${slug}`, {
      method: "DELETE",
      headers: { Authorization: `Bearer ${token}` },
    });
    setSites((s) => s.filter((x) => x.slug !== slug));
  }

  function logout() {
    localStorage.removeItem("foliora_admin_token");
    setAuthed(false);
    setToken("");
    setSites([]);
  }

  const fmt = (ms) => (ms ? new Date(ms).toLocaleDateString() : "—");
  const daysLeft = (ms) => (ms ? Math.max(0, Math.ceil((ms - Date.now()) / 86400000)) : "∞");
  const liveUrl = (slug) => (DOMAIN ? `https://${slug}.${DOMAIN}` : `/p/${slug}`);

  return (
    <>
      <div className="glow" />
      <nav>
        <div className="wrap">
          <a className="brand" href="/"><span className="logo">F</span> Foliora</a>
          <div className="navlinks"><a href="/">← Back to app</a></div>
          {authed && <button className="btn btn-ghost" onClick={logout}>Log out</button>}
        </div>
      </nav>

      <main className="wrap" style={{ position: "relative", zIndex: 1, paddingTop: 40, maxWidth: 1000 }}>
        <h1 style={{ fontSize: 30, fontWeight: 900 }}>Admin · published portfolios</h1>

        {!authed ? (
          <div className="builder" style={{ maxWidth: 460, marginTop: 24 }}>
            <h2>🔒 Admin sign-in</h2>
            <p className="hint">Enter your <code>ADMIN_TOKEN</code> to manage live client sites.</p>
            <div className="field">
              <label>Admin token</label>
              <input
                type="password"
                value={token}
                onChange={(e) => setToken(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && load(token)}
                placeholder="ADMIN_TOKEN"
              />
            </div>
            {error && <p className="err">{error}</p>}
            <button className="btn btn-primary" style={{ width: "100%", marginTop: 8 }} onClick={() => load(token)}>
              Sign in
            </button>
          </div>
        ) : (
          <>
            <p style={{ color: "var(--muted)", margin: "10px 0 20px" }}>
              {sites.length} live {sites.length === 1 ? "site" : "sites"} · auto-delete after{" "}
              <b>{retention > 0 ? `${retention} days` : "never"}</b>
              {loading && " · refreshing…"}
              <button className="btn btn-ghost btn-sm" style={{ marginLeft: 12 }} onClick={() => load(token)}>↻ Refresh</button>
            </p>

            {sites.length === 0 ? (
              <p style={{ color: "var(--muted)" }}>No published portfolios yet.</p>
            ) : (
              <div className="admin-table">
                <div className="admin-row admin-head">
                  <span>Name</span><span>Slug</span><span>Created</span><span>Expires</span><span>Views</span><span></span>
                </div>
                {sites.map((s) => (
                  <div className="admin-row" key={s.slug}>
                    <span><b>{s.name}</b><br /><small style={{ color: "var(--muted)" }}>{s.role}</small></span>
                    <span><a href={liveUrl(s.slug)} target="_blank" rel="noopener noreferrer">{s.slug} ↗</a></span>
                    <span>{fmt(s.createdAt)}</span>
                    <span>{fmt(s.expiresAt)}<br /><small style={{ color: "var(--muted)" }}>{daysLeft(s.expiresAt)} days left</small></span>
                    <span>{s.views || 0}</span>
                    <span><button className="btn btn-ghost btn-sm" onClick={() => remove(s.slug)}>🗑 Delete</button></span>
                  </div>
                ))}
              </div>
            )}
          </>
        )}
      </main>
    </>
  );
}
